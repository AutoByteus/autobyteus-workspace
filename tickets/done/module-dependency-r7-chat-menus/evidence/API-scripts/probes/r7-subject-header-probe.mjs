// Diagnostic differential probe (never committed to the repo): renders the real RunSubjectHeader for a fixed set of names
// in headless Chromium and asserts the avatar text initialsFor serves. Usage: node r7-subject-header-probe.mjs <outDir>
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import fs from 'node:fs/promises';
import net from 'node:net';
import path from 'node:path';
const web = '/tmp/api100r7/gate/clone/autobyteus-web';
const { chromium } = createRequire(path.join(web, 'package.json'))('playwright-core');
const out = path.resolve(process.argv[2]);
const pagePath = path.join(web, 'pages/api-e2e-r7-subject.vue');
const evidence = { startedAt: new Date().toISOString(), cases: {}, consoleErrors: [], cleanup: {} };
const pause = ms => new Promise(r => setTimeout(r, ms));
const free = () => new Promise(resolve => { const s = net.createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => resolve(p)); }); });
let child, browser, installed = false;
try {
  await fs.mkdir(out, { recursive: true });
  await fs.copyFile('/tmp/api100r7/probes/r7-subject-header.page.vue', pagePath); installed = true;
  const port = await free();
  const url = `http://127.0.0.1:${port}/api-e2e-r7-subject`;
  const env = Object.fromEntries(['HOME', 'PATH', 'USER', 'LANG', 'TMPDIR', 'SHELL', 'TERM'].filter(k => process.env[k] !== undefined).map(k => [k, process.env[k]]));
  child = spawn(path.join(web, 'node_modules/.bin/nuxi'), ['dev', '--host', '127.0.0.1', '--port', String(port)], { cwd: web, detached: true, env: { ...env, NUXT_TELEMETRY_DISABLED: '1', BACKEND_NODE_BASE_URL: 'http://127.0.0.1:65534' }, stdio: ['ignore', 'ignore', 'ignore'] });
  for (let i = 0; i < 240; i += 1) { try { if ((await fetch(url)).ok) break; } catch {} await pause(1000); }
  browser = await chromium.launch({ executablePath: '/usr/bin/chromium', headless: true });
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, locale: 'en-US' });
  await context.route('**/rest/health', r => r.fulfill({ status: 200, contentType: 'application/json', body: '{"status":"ok"}', headers: { 'access-control-allow-origin': '*' } }));
  await context.route('**/graphql', r => r.fulfill({ status: 200, contentType: 'application/json', body: '{"data":{}}', headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' } }));
  const page = await context.newPage();
  page.on('console', m => { if (m.type() === 'error') evidence.consoleErrors.push(m.text().slice(0, 160)); });
  const readAll = () => page.locator('[data-case]').evaluateAll(els => els.map(e => ({ id: e.getAttribute('data-case'), avatar: e.querySelector('[data-test="run-subject-header"] > span')?.textContent?.trim() ?? null, hasIcon: !!e.querySelector('[data-test="run-subject-header"] > span svg, [data-test="run-subject-header"] > span iconify-icon, [data-test="run-subject-header"] > span [class*="icon"]'), name: e.querySelector('[data-test="run-subject-name"]')?.textContent?.trim() ?? null })));
  // Nuxt dev re-optimizes dependencies on first use and reloads once: retry the whole read until it settles.
  let rows;
  for (let attempt = 0; attempt < 6; attempt += 1) {
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    try { await page.locator('main[data-ready="true"]').waitFor({ timeout: 60000 }); await page.locator('[data-case="empty"] [data-test="run-subject-header"]').waitFor({ timeout: 30000 }); rows = await readAll(); break; } catch { await pause(5000); }
  }
  if (!rows) throw new Error('page never rendered');
  const expected = { 'two-words': 'BP', 'many-words': 'PR', 'extra-space': 'RL', 'one-word': 'C', 'lower-case': 'CR', blank: 'AI', empty: 'AI' };
  for (const row of rows) {
    const want = expected[row.id];
    const ok = want !== undefined ? row.avatar === want : (row.avatar === '' || row.avatar === null || row.hasIcon);
    evidence.cases[row.id] = { ...row, expected: want ?? '(icon, no initials)', result: ok ? 'Pass' : 'Fail' };
  }
  await page.locator('main').screenshot({ path: path.join(out, 'subject-headers.png') });
  if (Object.values(evidence.cases).some(c => c.result !== 'Pass')) process.exitCode = 1;
} catch (error) { evidence.failure = String(error.stack || error); process.exitCode = 1; }
finally {
  if (browser) { await browser.close(); evidence.cleanup.browser = 'closed'; }
  if (child && child.exitCode === null) { try { process.kill(-child.pid, 'SIGTERM'); } catch {} await pause(3000); try { process.kill(-child.pid, 'SIGKILL'); } catch {} evidence.cleanup.nuxt = 'stopped'; }
  if (installed) { await fs.unlink(pagePath); evidence.cleanup.page = 'removed'; }
  evidence.finishedAt = new Date().toISOString();
  await fs.writeFile(path.join(out, 'evidence.json'), JSON.stringify(evidence, null, 2) + '\n');
  console.log(JSON.stringify({ cases: Object.fromEntries(Object.entries(evidence.cases).map(([k, v]) => [k, `${v.avatar ?? 'null'} (want ${v.expected}) ${v.result}`])), failure: evidence.failure?.slice(0, 300), consoleErrors: evidence.consoleErrors.length, cleanup: evidence.cleanup }, null, 1));
}
