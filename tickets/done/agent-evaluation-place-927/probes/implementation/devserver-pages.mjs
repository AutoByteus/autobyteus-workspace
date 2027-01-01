// Does the web app open on the Nuxt development server? (CR-006)
// usage: node devserver-pages.mjs <autobyteus-web folder> [route ...]
// Starts `nuxi dev` with every backend address on a port nothing listens on, so no node is reached, visits each route
// once to warm the server, then opens each in a new page of headless Chrome and reports what stops a module from
// loading. Exit 0: every route showed the app and none had a module error.
import net from 'node:net';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';

const webDir = path.resolve(process.argv[2]);
const routes = process.argv.length > 3 ? process.argv.slice(3) : ['/', '/chat', '/agent-builder'];
const { chromium } = createRequire(path.join(webDir, 'package.json'))('playwright-core');
const executablePath = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const moduleError = /does not provide an export|Failed to fetch dynamically imported module|SyntaxError|Importing a module script failed/;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const freePort = () => new Promise((resolve) => {
  const server = net.createServer();
  server.listen(0, '127.0.0.1', () => { const { port } = server.address(); server.close(() => resolve(port)); });
});

const port = await freePort();
const nobody = await freePort();
const http = `http://127.0.0.1:${nobody}`;
const ws = `ws://127.0.0.1:${nobody}`;
const server = spawn('pnpm', ['exec', 'nuxi', 'dev', '--host', '127.0.0.1', '--port', String(port)], {
  cwd: webDir,
  detached: true,
  stdio: ['ignore', 'pipe', 'pipe'],
  env: {
    PATH: process.env.PATH, HOME: process.env.HOME, TMPDIR: process.env.TMPDIR,
    BACKEND_NODE_BASE_URL: http, BACKEND_REST_BASE_URL: `${http}/rest`, BACKEND_GRAPHQL_BASE_URL: `${http}/graphql`,
    BACKEND_AGENT_WS_ENDPOINT: `${ws}/ws/agent`, BACKEND_TEAM_WS_ENDPOINT: `${ws}/ws/agent-team`,
    BACKEND_GRAPHQL_WS_ENDPOINT: `${ws}/graphql`, BACKEND_TERMINAL_WS_ENDPOINT: `${ws}/ws/terminal`,
    BACKEND_FILE_EXPLORER_WS_ENDPOINT: `${ws}/ws/file-explorer`,
  },
});
let serverOutput = '';
server.stdout.on('data', (chunk) => { serverOutput += chunk; });
server.stderr.on('data', (chunk) => { serverOutput += chunk; });

let browser = null;
const stop = async (code) => {
  await browser?.close().catch(() => {});
  try { process.kill(-server.pid, 'SIGTERM'); } catch { /* already gone */ }
  process.exit(code);
};
setTimeout(() => { console.log('time limit of 8 minutes reached'); console.log(serverOutput.slice(-2000)); stop(2); }, 480_000).unref();

try {
  const base = `http://127.0.0.1:${port}`;
  for (let tries = 0; ; tries += 1) {
    const ok = await fetch(`${base}/`).then((response) => response.ok, () => false);
    if (ok) break;
    if (tries > 180) throw new Error('the development server did not answer');
    await sleep(1000);
  }
  browser = await chromium.launch({ executablePath, headless: true });

  // Warm-up: a cold development server optimizes dependencies as pages ask for them and reloads.
  for (const route of routes) {
    const page = await browser.newPage();
    await page.goto(`${base}${route}`, { waitUntil: 'load', timeout: 180_000 }).catch(() => {});
    await sleep(15_000);
    await page.close();
  }

  let failed = false;
  for (const route of routes) {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    const errors = [];
    page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
    page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
    await page.goto(`${base}${route}`, { waitUntil: 'load', timeout: 180_000 });
    await page.waitForFunction(() => /Error 500|does not provide|Agent Builder/.test(document.body.innerText), null, { timeout: 60_000 }).catch(() => {});
    await sleep(5_000);
    const body = await page.evaluate(() => document.body.innerText.replace(/\s+/g, ' '));
    const result = {
      route,
      landed: new URL(page.url()).pathname,
      showsApp: body.includes('Agent Builder') && !body.includes('Error 500'),
      messageFields: await page.locator('textarea').count(),
      moduleErrors: [...new Set(errors.filter((text) => moduleError.test(text)).map((text) => text.slice(0, 220)))],
      bodyStart: body.slice(0, 110),
    };
    failed ||= !result.showsApp || result.moduleErrors.length > 0;
    console.log(JSON.stringify(result));
    await page.close();
  }

  const served = await (await fetch(`${base}/_nuxt/components/chat/chatDraftModelControls.ts`)).text();
  console.log('injected imports of "actions" in the served module:',
    served.split('\n').filter((line) => /^import \{[^}]*\bactions\b[^}]*\} from/.test(line)));
  console.log(failed ? 'RESULT Fail' : 'RESULT Pass');
  await stop(failed ? 1 : 0);
} catch (error) {
  console.log(`probe stopped: ${error.message}`);
  console.log(serverOutput.slice(-2000));
  await stop(2);
}
