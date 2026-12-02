// api685 (autobyteus-685 Round E3, AC-E3-1): Remove a paired node from the real desktop app (isolated instance) and see
// every step, including "Revoke this app's access on <node>", end Done; then neither node holds a record of the other and
// node B holds no owner credential of the desktop. Temporary validation script; never prints or stores a credential or code.
// Usage: node desk-remove.mjs <controlPort> <desktopServerPort> <outDir>
import { spawn, execFileSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire('/tmp/api685/clone-e/autobyteus-web/package.json');
const { chromium } = require('playwright-core');
const [controlPort, deskServerPort, out] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const serverDir = '/private/tmp/api685/clone-e/autobyteus-server-ts';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const facts = { startedAt: new Date().toISOString() };
const save = () => fs.writeFileSync(path.join(out, 'facts.json'), `${JSON.stringify(facts, null, 1)}\n`);
const step = (what) => { fs.appendFileSync(path.join(out, 'steps.log'), `${new Date().toISOString()} ${what}\n`); save(); };
const waitFor = async (what, fn, ms) => { const end = Date.now() + ms; while (Date.now() < end) { try { if (await fn()) return true; } catch {} await sleep(250); } throw new Error(`timed out: ${what}`); };
const freePort = () => new Promise((r) => { const s = net.createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => r(p)); }); });

// Node B: a test node from the clone's build, its own data and HOME, its own launch owner credential (never printed).
const credB = `own_${randomBytes(32).toString('base64url')}`;
const root = fs.mkdtempSync('/private/tmp/api685-nodeb-');
const dataDir = path.join(root, 'data'); const home = path.join(root, 'home');
fs.mkdirSync(dataDir, { recursive: true }); fs.mkdirSync(home, { recursive: true });
const portB = await freePort();
const baseB = `http://127.0.0.1:${portB}`;
fs.writeFileSync(path.join(dataDir, '.env'), `AUTOBYTEUS_SERVER_HOST=${baseB}\nAPP_ENV=test\nLOG_LEVEL=WARN\nHTTP_ACCESS_LOG_MODE=off\n`);
const logB = fs.openSync(path.join(out, 'nodeb-server.log'), 'a');
const nodeB = spawn(process.execPath, [path.join(serverDir, 'dist', 'app.js'), '--host', '127.0.0.1', '--port', String(portB), '--data-dir', dataDir], {
  cwd: serverDir, stdio: ['ignore', logB, logB],
  env: { PATH: process.env.PATH, HOME: home, TMPDIR: process.env.TMPDIR ?? os.tmpdir(), APP_ENV: 'test', LOG_LEVEL: 'WARN', HTTP_ACCESS_LOG_MODE: 'off',
    AUTOBYTEUS_SERVER_HOST: baseB, AUTOBYTEUS_LAUNCH_OWNER_CREDENTIAL: credB } });
nodeB.on('exit', (code, signal) => { facts.nodeBExit = { code, signal }; });
nodeB.on('error', (e) => { facts.nodeBSpawnError = String(e); });
const gqlB = async (query, variables = {}) => {
  const res = await fetch(`${baseB}/graphql`, { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${credB}` }, body: JSON.stringify({ query, variables }) });
  const body = await res.json(); if (body.errors) throw new Error(JSON.stringify(body.errors).slice(0, 300)); return body.data;
};
const credentialRows = () => { const p = path.join(dataDir, 'node-access', 'owner-credentials.json');
  if (!fs.existsSync(p)) return [];
  return JSON.parse(fs.readFileSync(p, 'utf8')).map((row) => ({ credentialId: row.credentialId, desktopName: row.desktopName })); };
let browser;
try {
  await waitFor('node B health', async () => { if (facts.nodeBExit || facts.nodeBSpawnError) throw new Error(`node B ended: ${JSON.stringify(facts.nodeBExit ?? facts.nodeBSpawnError)}`); return (await fetch(`${baseB}/rest/health`)).ok; }, 120_000);
  const nodeIdB = (await (await fetch(`${baseB}/rest/remote-access/status`)).json()).nodeId;
  facts.nodeB = { port: portB, nodeId: nodeIdB };
  // An access code for this desktop (held in memory only).
  const cliOut = execFileSync(process.execPath, [path.join(serverDir, 'dist', 'node-access-cli.js'), 'access-code', '--data-dir', dataDir, '--address', `127.0.0.1:${portB}`],
    { cwd: serverDir, env: { PATH: process.env.PATH, HOME: home, TMPDIR: process.env.TMPDIR ?? os.tmpdir() }, encoding: 'utf8' });
  const code = cliOut.split(/\s+/).find((word) => /^abps_/.test(word) || /^[A-Za-z0-9_-]{40,}$/.test(word));
  if (!code) throw new Error('no access code in the CLI output');
  facts.accessCodeObtained = true;

  browser = await chromium.connectOverCDP(`http://127.0.0.1:${controlPort}`);
  const pages = browser.contexts().flatMap((c) => c.pages());
  const page = pages.find((p) => !p.url().startsWith('devtools')) ?? pages[0];
  page.setDefaultTimeout(30_000);
  step(`window ${pages.length} pages`);
  await page.setViewportSize?.({ width: 1440, height: 900 }).catch(() => undefined);
  facts.windowUrl = page.url().replace(/[?#].*$/, '');
  // The Nodes page, as the user opens it: the sidebar's Nodes item.
  await page.getByText('Nodes', { exact: true }).first().click();
  await page.locator('[data-testid="add-node-panel"]').waitFor({ timeout: 60_000 });
  await page.screenshot({ path: path.join(out, '01-nodes-page.png') });
  facts.credentialRowsBeforeAdd = credentialRows();
  step('nodes page open');

  // Add node B with its access code (fills the address), named "nodeb".
  await page.locator('[data-testid="add-node-code"]').fill(code);
  step('code filled');
  await sleep(800);
  const address = page.locator('[data-testid="add-node-address"]');
  if (!(await address.inputValue())) await address.fill(baseB);
  await page.locator('[data-testid="add-node-name"]').fill('nodeb');
  await page.locator('[data-testid="add-node-submit"]').click();
  step('add submitted');
  // A confirmation (pair / turn on) may follow: confirm what the page asks.
  const confirm = page.locator('[data-testid="node-change-confirm"]');
  const row = page.locator('[data-testid^="node-row-"]', { hasText: 'nodeb' }).first();
  await waitFor('nodeb listed', async () => (await row.count()) > 0, 60_000);
  await sleep(1_500);
  if (await confirm.count()) { await page.screenshot({ path: path.join(out, '02-add-confirm.png') }); await confirm.click(); }
  await waitFor('the add dialog closed', async () => (await page.locator('[data-testid^="node-change-dialog-"]').count()) === 0
    || (await page.locator('[data-testid="node-change-partial"]').count()) > 0, 60_000).catch(() => undefined);
  facts.credentialRowsAfterAdd = credentialRows();
  step('add finished');
  // Pair the two nodes from the row, as the user does, when not paired yet.
  const pairButton = row.locator('[data-testid^="node-pair-"]');
  if (await pairButton.count()) {
    await pairButton.first().click();
    await sleep(800);
    if (await confirm.count()) { await page.screenshot({ path: path.join(out, '03-pair-confirm.png') }); await confirm.click(); }
    await waitFor('the pair dialog closed', async () => (await page.locator('[data-testid^="node-change-dialog-"]').count()) === 0, 60_000).catch(() => undefined);
  }
  await waitFor('paired on B', async () => (await gqlB('{ peerNodes { nodeId name paired } }')).peerNodes.some((p) => p.paired), 60_000).catch(() => undefined);
  const deskNodeId = (await (await fetch(`http://127.0.0.1:${deskServerPort}/rest/remote-access/status`)).json()).nodeId;
  facts.desktopNode = { serverPort: Number(deskServerPort), nodeId: deskNodeId };
  facts.beforeRemove = { bPeers: (await gqlB('{ peerNodes { nodeId name paired } }')).peerNodes, credentialRowsOnB: credentialRows(),
    rowText: (await row.innerText()).replace(/\s+/g, ' ').slice(0, 300) };
  await page.screenshot({ path: path.join(out, '04-paired.png') });
  step('paired');
  save();

  // Remove nodeb from the desktop: the row's remove button, the dialog, Confirm; every step's status recorded as it runs.
  await row.locator('[data-testid^="node-remove-"]').first().click();
  const dialog = page.locator('[data-testid^="node-change-dialog-"]');
  await dialog.waitFor({ timeout: 25_000 });
  facts.removeDialogText = (await dialog.innerText()).replace(/\s+/g, ' ');
  step('remove dialog open');
  await page.screenshot({ path: path.join(out, '05-remove-dialog.png') });
  const readSteps = () => page.evaluate(() => [...document.querySelectorAll('[data-testid^="node-change-step-"]')].map((li) => ({
    id: li.getAttribute('data-testid').replace('node-change-step-', ''), status: li.querySelector('[aria-label]')?.getAttribute('aria-label') ?? null,
    text: (li.innerText ?? '').replace(/\s+/g, ' ').trim() })));
  // Every change of a step line, recorded inside the page by a MutationObserver (the dialog can close within a second).
  await page.evaluate(() => {
    window.__api685Steps = [];
    const t0 = performance.now();
    const snap = () => [...document.querySelectorAll('[data-testid^="node-change-step-"]')].map((li) => ({
      id: li.getAttribute('data-testid').replace('node-change-step-', ''), status: li.querySelector('[aria-label]')?.getAttribute('aria-label') ?? null,
      text: (li.innerText ?? '').replace(/\s+/g, ' ').trim() }));
    let last = '';
    const record = () => { const steps = snap(); const key = JSON.stringify(steps); if (key !== last && steps.length) { window.__api685Steps.push({ at: Math.round(performance.now() - t0), steps }); last = key; } };
    window.__api685Observer = new MutationObserver(record);
    window.__api685Observer.observe(document.body, { subtree: true, childList: true, attributes: true, characterData: true });
  });
  const timeline = [];
  await confirm.click();
  const t0 = Date.now();
  let last = '';
  let shotDone = false;
  while (Date.now() - t0 < 60_000) {
    const open = (await dialog.count()) > 0;
    if (!open) break;
    const steps = await readSteps().catch(() => []);
    const key = JSON.stringify(steps);
    if (key !== last) { timeline.push({ at: Date.now() - t0, steps }); last = key; }
    if (!shotDone && steps.length && steps.every((s) => !/running|pending|waiting/i.test(s.status ?? ''))) { await page.screenshot({ path: path.join(out, '06-remove-steps-final.png') }).catch(() => undefined); shotDone = true; }
    if (await page.locator('[data-testid="node-change-partial"]').count()) { facts.failedSummary = (await dialog.innerText()).replace(/\s+/g, ' '); await page.screenshot({ path: path.join(out, '06-remove-failed.png') }); break; }
    await sleep(50);
  }
  facts.removeTimeline = timeline;
  facts.observedSteps = await page.evaluate(() => { window.__api685Observer?.disconnect(); return window.__api685Steps; });
  step('remove finished');
  facts.dialogClosedAfterMs = Date.now() - t0;
  await sleep(1_500);
  await page.screenshot({ path: path.join(out, '07-after-remove.png') });

  // After: neither node holds a record of the other; B keeps no owner credential of the desktop; nodeb is off the list.
  const deskPeers = await page.evaluate(async (port) => {
    const res = await fetch(`http://127.0.0.1:${port}/graphql`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query: '{ peerNodes { nodeId name paired } }' }) });
    return { status: res.status, body: await res.json().catch(() => null) };
  }, deskServerPort);
  facts.after = {
    bPeers: (await gqlB('{ peerNodes { nodeId name paired } }')).peerNodes,
    deskPeers,
    credentialRowsOnB: credentialRows(),
    rowStillListed: (await page.locator('[data-testid^="node-row-"]', { hasText: 'nodeb' }).count()) > 0,
  };
  facts.finishedAt = new Date().toISOString();
  save();
  console.log(JSON.stringify({ failedSummary: facts.failedSummary ?? null, observed: facts.observedSteps, after: facts.after,
    credentialRowsAfterAdd: facts.credentialRowsAfterAdd?.length, beforeRemoveBPeers: facts.beforeRemove?.bPeers }, null, 1));
} catch (error) {
  facts.error = String(error?.stack ?? error).slice(0, 1500);
  save();
  console.error(facts.error);
  process.exitCode = 1;
} finally {
  await browser?.close().catch(() => undefined);
  nodeB.kill('SIGTERM');
  await sleep(1_500);
  fs.rmSync(root, { recursive: true, force: true });
}
