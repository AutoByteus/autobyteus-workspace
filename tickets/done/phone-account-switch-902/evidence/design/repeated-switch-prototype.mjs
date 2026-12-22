// Design prototype (autobyteus-902, API-F-001 / CR-002): a real Chromium behind the ticket's network-loss relay, and a small
// stand-in node that runs a switch as useAccount does (busy flag, a while to stop agents). One tap per case; the browser may
// repeat the request by itself. Compares: as built; one ID per tap; the page ends the request when it gives up; both.
// Run from the worktree's root: node <this file> <path of a chrome-headless-shell>
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
const web = path.resolve('autobyteus-web');
const { chromium } = createRequire(path.join(web, 'package.json'))('playwright-core');
const { startNetworkLossRelay } = await import(pathToFileURL(path.join(web, 'tests/e2e/fixtures/network-loss-relay.mjs')));
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
const OP = 'UseAgentRuntimeAccount';

const startNode = async (stopMs) => {
  const node = { active: 'A', changing: false, sent: 0, runs: 0 };
  const seen = new Map();
  const run = async (account) => {
    if (node.changing) return { code: 'AGENT_RUNTIME_BUSY' };
    node.changing = true; node.runs++; node.active = account;
    await sleep(stopMs);
    node.changing = false;
    return { code: null };
  };
  /** One ID, one switch: a repeat gets the first one's answer, also while that one still runs. */
  node.use = (account, id) => {
    if (!id) return run(account);
    if (!seen.has(id)) seen.set(id, run(account));
    return seen.get(id);
  };
  const server = http.createServer((request, response) => {
    let body = '';
    request.on('data', (chunk) => { body += chunk; }).on('end', async () => {
      if (request.method !== 'POST') return response.setHeader('content-type', 'text/html').end('<p>phone</p>');
      const { account, id } = JSON.parse(body);
      node.sent++;
      const answer = await node.use(account, id);
      response.end(JSON.stringify(answer));
    });
  });
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  return Object.assign(node, { port: server.address().port, close: () => { server.closeAllConnections(); server.close(); } });
};

const browser = await chromium.launch({ executablePath: process.argv[2] });
const CASES = {
  'heard by the node, answer lost; the computer then chooses C; the dead connection closes': async ({ node, relay, tap, giveUp }) => {
    const cut = relay.cutAfter(OP); await tap(); await cut; await sleep(1000); // the node is finished
   
    await giveUp(); relay.restore(); await node.use('C', 'computer'); await sleep(700);
    relay.dropDead(); await sleep(1500);
    return { ok: node.active === 'C' };
  },
  'never heard by the node; the computer then chooses C; the dead connection closes': async ({ node, relay, tap, giveUp }) => {
    const cut = relay.cutBefore(OP); await tap(); await cut; await sleep(300);
    await giveUp(); relay.restore(); await node.use('C', 'computer'); await sleep(700);
    relay.dropDead(); await sleep(1500);
    return { ok: node.active === 'C' };
  },
  'the connection breaks while the switch runs, app in front, nothing given up yet': async ({ node, relay, tap, answer }) => {
    const lost = relay.loseAnswer(OP); await tap(); const link = await lost; link.dead = true; await sleep(150);
    relay.dropDead(); await sleep(1500);
    const heard = await answer();
    return { ok: node.active === 'B' && node.runs === 1 && heard === '{"code":null}', heard };
  },
};
const WAYS = { 'as built': {}, 'ID per tap': { id: true }, 'request ended': { end: true }, 'both': { id: true, end: true } };
let bothFail = 0;
for (const [name, play] of Object.entries(CASES)) {
  console.log(name);
  for (const [way, { id, end }] of Object.entries(WAYS)) {
    const node = await startNode(600);
    const relay = await startNetworkLossRelay({ targetPort: node.port });
    const page = await browser.newPage();
    await page.goto(`http://127.0.0.1:${relay.port}/`);
    await page.evaluate(() => fetch('/', { cache: 'no-store' }).then((reply) => reply.text())); // the connection is in use already
    const { ok, heard } = await play({
      node, relay,
      tap: () => page.evaluate(([op, tapId]) => {
        window.request = new AbortController(); window.heard = 'nothing';
        void fetch('/graphql', { method: 'POST', signal: window.request.signal, body: JSON.stringify({ operationName: op, account: 'B', ...tapId && { id: tapId } }) })
          .then((reply) => reply.text()).then((text) => { window.heard = text; }, (error) => { window.heard = error.name; });
      }, [OP, id ? 'tap-1' : null]),
      giveUp: () => end ? page.evaluate(() => window.request.abort()) : undefined,
      answer: () => page.evaluate(() => window.heard),
    });
    if (way === 'both' && !ok) bothFail++;
    console.log(`  ${ok ? 'right' : 'WRONG'}  ${way.padEnd(14)} in use ${node.active}, requests the node got ${node.sent}, switches run ${node.runs}${heard ? `, page heard ${heard}` : ''}`);
    await page.close(); await relay.close(); node.close();
  }
}
await browser.close();
process.exit(bothFail ? 1 : 0);
