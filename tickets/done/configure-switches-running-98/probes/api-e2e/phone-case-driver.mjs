#!/usr/bin/env node
// TICKET PROBE (autobyteus-98, API/E2E: API-26): runs only the phone probe's MSP-98-1 case module, without the probe's
// own two nodes and dev server, to look at a screen while writing or debugging the case. The proof itself is the case run
// by `test:e2e:mobile-shell`. Before the browser closes it saves a screenshot and the screen state of every page.
//   env -i PATH=… HOME=<temp> TMPDIR=<short dir> node <this> --output-dir=<folder>   (server and phone bundle built)
import { spawn } from 'node:child_process';
import { createWriteStream } from 'node:fs';
import fs from 'node:fs/promises';
import net from 'node:net';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../../..');
const webDir = path.join(root, 'autobyteus-web'), serverDir = path.join(root, 'autobyteus-server-ts');
const { attachToProbeProcess, ownerHeaders, probeNodeEnvironment, redactCredentials } =
  await import(pathToFileURL(path.join(webDir, 'tests/e2e/fixtures/probe-node-access.mjs')).href);
attachToProbeProcess();
const { chromium } = createRequire(path.join(webDir, 'package.json'))('playwright-core');
const { runMobileApplications98Cases } = await import(pathToFileURL(path.join(webDir, 'tests/e2e/phone/mobile-applications-98-cases.mjs')).href);
const arg = name => process.argv.find(item => item.startsWith(`--${name}=`))?.slice(name.length + 3);
const outputDir = path.resolve(arg('output-dir'));
await fs.mkdir(outputDir, { recursive: true });
const work = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), 'ab98p-')));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const redact = text => redactCredentials(String(text)).replace(/pp\.device_[0-9a-f]+\.[A-Za-z0-9_-]+/g, 'pp.…').replace(/pairing=[^&\s"']+/g, 'pairing=…');
const waitFor = async (description, fn, timeoutMs = 60_000) => {
  const deadline = Date.now() + timeoutMs;
  let last;
  while (Date.now() < deadline) { try { if (await fn()) return; } catch (error) { last = error; } await sleep(200); }
  throw new Error(`Timed out: ${description}${last ? `: ${last.message}` : ''}`);
};
const assert = (condition, message, details) => { if (!condition) throw Object.assign(new Error(message), { details }); };
const freePort = () => new Promise((ok, no) => { const s = net.createServer(); s.once('error', no); s.listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => ok(port)); }); });

const serverAt = async (name, port, extraEnv = {}) => {
  const dataDir = path.join(work, name, 'data'), home = path.join(work, name, 'home');
  await fs.mkdir(dataDir, { recursive: true });
  await fs.mkdir(home, { recursive: true });
  const baseUrl = `http://127.0.0.1:${port}`;
  await fs.writeFile(path.join(dataDir, '.env'), `AUTOBYTEUS_SERVER_HOST=${baseUrl}\nAPP_ENV=test\nLOG_LEVEL=WARN\n`);
  const log = createWriteStream(path.join(outputDir, `server-${name}.log`), { flags: 'a' });
  const child = spawn(process.execPath, [path.join(serverDir, 'dist/app.js'), '--host', '127.0.0.1', '--port', String(port), '--data-dir', dataDir], {
    cwd: serverDir, stdio: ['ignore', 'pipe', 'pipe'],
    env: { PATH: process.env.PATH, HOME: home, TMPDIR: process.env.TMPDIR, APP_ENV: 'test', LOG_LEVEL: 'WARN', AUTOBYTEUS_HTTP_ACCESS_LOG_MODE: 'off', AUTOBYTEUS_SERVER_HOST: baseUrl,
      ANTIGRAVITY_CLI_COMMAND: path.join(serverDir, 'tests/fixtures/agy-failure-cli.mjs'), AGY_FAKE_CASE: 'linked_skills', ...probeNodeEnvironment(), ...extraEnv } });
  child.stdout.pipe(log); child.stderr.pipe(log);
  const exited = () => child.exitCode !== null || child.signalCode !== null;
  const node = { name, port, baseUrl, dataDir, child };
  node.stop = async () => {
    if (exited()) return;
    child.kill('SIGTERM');
    await Promise.race([new Promise(resolve => child.once('close', resolve)), sleep(30_000)]);
    if (!exited()) child.kill('SIGKILL');
  };
  try { await waitFor(`${name} health`, async () => { if (exited()) throw new Error(`${name} exited`); return (await fetch(`${baseUrl}/rest/health`)).ok; }, 420_000); }
  catch (error) { await node.stop(); throw error; }
  node.gql = async (query, variables) => {
    const body = await (await fetch(`${baseUrl}/graphql`, { method: 'POST', headers: ownerHeaders({ 'content-type': 'application/json' }), body: JSON.stringify({ query, variables }) })).json();
    if (body.errors?.length) throw new Error(`${name}: ${JSON.stringify(body.errors)}`);
    return body.data;
  };
  node.rest = async (method, route, body) => {
    const response = await fetch(`${baseUrl}/rest${route}`, { method, headers: ownerHeaders(body ? { 'content-type': 'application/json' } : {}), body: body ? JSON.stringify(body) : undefined });
    const text = await response.text();
    let parsed = null; try { parsed = JSON.parse(text); } catch { parsed = text; }
    return { status: response.status, body: parsed };
  };
  return node;
};

/** Before the case closes its browser, keeps what every page shows. */
const screens = [];
const watched = {
  launch: async options => {
    const browser = await chromium.launch(options);
    const close = browser.close.bind(browser);
    browser.close = async () => {
      for (const [c, context] of browser.contexts().entries()) {
        for (const [p, page] of context.pages().entries()) {
          await page.screenshot({ path: path.join(outputDir, `screen-${c}-${p}.png`) }).catch(() => undefined);
          screens.push(await page.evaluate(() => ({
            state: document.querySelector('[data-testid="mobile-application-screen"]')?.getAttribute('data-state') ?? null,
            testIds: [...new Set([...document.querySelectorAll('[data-testid]')].map(e => e.getAttribute('data-testid')))].filter(id => /application/.test(id)),
            text: document.body.innerText.replace(/\s+/g, ' ').slice(0, 600),
          })).catch(error => ({ error: error.message })));
        }
      }
      await close();
    };
    return browser;
  },
};

const results = {};
const evidence = { browserErrors: [] };
const runCase = async (id, fn) => {
  const started = Date.now();
  try { results[id] = { result: 'Pass', facts: await fn() }; }
  catch (error) { results[id] = { result: 'Fail', error: String(error.message).slice(0, 900), details: error.details ?? null }; }
  results[id].seconds = Math.round((Date.now() - started) / 1000);
};
try {
  await runMobileApplications98Cases({ runCase, serverAt, freePort, chromium: watched, executablePath: '/usr/bin/google-chrome', outputDir, evidence, waitFor, assert, sleep, redact });
} finally {
  await fs.writeFile(path.join(outputDir, 'result.json'), redact(JSON.stringify({ results, screens, browserErrors: evidence.browserErrors }, null, 1)).split(work).join('<test-data>').split(os.homedir()).join('~'));
  if (/\/ab98p-[A-Za-z0-9]{6}$/.test(work)) await fs.rm(work, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 });
}
console.log(JSON.stringify(results).slice(0, 1500));
console.log(JSON.stringify(screens).slice(0, 1500));
process.exit(Object.values(results).every(r => r.result === 'Pass') ? 0 : 1);
