# J-CL-04 phone browser script (kept so the phone check can be repeated)
command: node phone.mjs <run id> <screenshot base>   commit: 3d220edb44   environment: headless Chrome 390x844 against isolated node iso-51747-2df7   date: 2026-12-24

```js
// Pair a headless phone-size Chrome with the isolated node through Phone Access and read one run's Activity page.
// Usage: node phone.mjs <run title or id needle> <screenshot base path>.  The pairing URL and credential are never printed.
import { createRequire } from 'node:module';
const require = createRequire('/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-925-message-to-busy-agent/autobyteus-web/package.json');
const { chromium } = require('playwright-core');
const base = 'http://127.0.0.1:51748';
// The phone's origin: a private address the browser forwards to the node itself, as the repo's phone probe does.
const origin = 'http://192.168.77.10:51748';
const host = '192.168.77.10:51748';
const Upstream = require('ws');
const [needle, shot] = process.argv.slice(2);
const { execFileSync } = require('node:child_process');
// The owner routes refuse a bare caller (401): the app's own window turns Phone Access on and makes the single-use code.
const script = `async () => { const json = (method, body) => ({ method, headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  const on = await fetch('${base}/rest/remote-access/settings', json('PUT', { phoneAccessEnabled: true }));
  const made = await fetch('${base}/rest/remote-access/pairing-sessions', json('POST', { serverBaseUrl: '${origin}', serverName: 'api925', connectionWay: 'local_network', trustedPrivateHttpAcknowledged: true }));
  const body = await made.json(); return JSON.stringify({ on: on.status, made: made.status, why: body.code || body.message, mobileUrl: body.mobileUrl }); }`;
const out = execFileSync('bash', ['/Users/normy/autobyteus_org/autobyteus-skills/browser-automation/scripts/browser', 'run-script', '--tab-id', '54C6C7165CC05B8BCEEE0377EA900E72', '--script', script],
  { env: { ...process.env, CHROME_REMOTE_DEBUGGING_PORT: '51747', BROWSER_AUTOMATION_ATTACH_ONLY: '1' }, encoding: 'utf8' });
const reply = JSON.parse(out).result?.result;
const session = typeof reply === 'string' ? JSON.parse(reply) : reply ?? {};
console.log("phone access", session.on, "pairing session", session.made, session.why || "");
const mobileUrl = session.mobileUrl;
const browser = await chromium.launch({ headless: true, executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, locale: 'en-US', timezoneId: 'UTC' });
await context.route(`${origin}/**`, async (route) => {
  const request = route.request();
  try { await route.fulfill({ response: await route.fetch({ url: request.url().replace(origin, base), headers: { ...request.headers(), host } }) }); } catch { await route.abort().catch(() => undefined); }
});
const wsOrigin = origin.replace(/^http/, 'ws');
await context.routeWebSocket((url) => url.href.startsWith(wsOrigin), (ws) => {
  const queued = [];
  const upstream = new Upstream(ws.url().replace(wsOrigin, base.replace(/^http/, 'ws')), { headers: { origin, host } });
  upstream.on('open', () => { for (const message of queued.splice(0)) upstream.send(message); });
  upstream.on('message', (data, isBinary) => ws.send(isBinary ? data : String(data)));
  upstream.on('close', () => { try { ws.close(); } catch { /* closed */ } });
  upstream.on('error', () => { try { ws.close(); } catch { /* closed */ } });
  ws.onMessage((message) => { if (upstream.readyState === 1) upstream.send(message); else queued.push(message); });
  ws.onClose(() => upstream.close());
});
const page = await context.newPage();
const text = async (label, n = 1400) => console.log(`--- ${label}\n` + (await page.evaluate(() => document.body.innerText)).slice(0, n));
const buttons = async () => console.log('buttons: ' + (await page.evaluate(() => [...document.querySelectorAll('button,[role=button],a')].map(b => (b.getAttribute('aria-label') || b.innerText || '').replace(/\s+/g, ' ').slice(0, 50)).filter(Boolean).join(' | '))).slice(0, 1500));
try {
  await page.goto(mobileUrl, { waitUntil: 'load' });
  await page.getByRole('button', { name: /^Connect to/ }).click({ timeout: 20000 });
  await page.waitForTimeout(3500);
  await text('after connect', 900); await buttons();
  const row = page.locator(`[data-testid*="${needle}"]`); console.log("rows for run: " + await row.count() + " " + JSON.stringify(await row.evaluateAll((els) => els.map((e) => e.getAttribute("data-testid"))))); await row.first().click({ timeout: 10000 });
  await page.waitForTimeout(2500);
  await text('run opened', 700); await buttons();
  await page.getByRole('button', { name: 'More', exact: true }).click({ timeout: 10000 }); await page.waitForTimeout(800); await text('more menu', 0); await page.getByText('Activity', { exact: true }).last().click({ timeout: 10000 });
  await page.waitForTimeout(3000);
  await text('activity page'); 
  console.log('started lines: ' + JSON.stringify(await page.locator('[data-testid="mobile-background-task-started"]').allInnerTexts()));
  console.log('status: ' + JSON.stringify(await page.locator('[data-testid="mobile-background-task"]').evaluateAll(els => els.map(e => e.getAttribute('data-status')))));
  await page.screenshot({ path: `${shot}.png` });
} catch (error) {
  console.log('error: ' + String(error.message).split('\n')[0].replace(/pairing=[^\s"&]+/g, 'pairing=<redacted>'));
  await text('at error', 900); await buttons();
  await page.screenshot({ path: `${shot}-error.png` });
} finally { await browser.close(); }
```
