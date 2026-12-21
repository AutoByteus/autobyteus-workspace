// From repo root after server build, env -i PATH=... HOME=<temp> TMPDIR=... node <probe> <fresh output>.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { existsSync, createWriteStream } from 'node:fs';
import os from 'node:os';
import net from 'node:net';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { attachToBrowserContext, attachToProbeProcess, withNodeCredential } from '../../../../autobyteus-web/tests/e2e/fixtures/probe-node-access.mjs';
const web = path.resolve('autobyteus-web');
const { chromium } = createRequire(path.join(web, 'package.json'))('playwright-core');
attachToProbeProcess();
const root = path.dirname(web), server = path.join(root, 'autobyteus-server-ts');
const out = path.resolve(process.argv[2] || path.join(web, 'test-results/account-rows-line'));
assert(!existsSync(out), 'Use a fresh output directory');
await fs.mkdir(out, { recursive: true });
const evidence = { startedAt: new Date().toISOString(), cases: {}, pageErrors: [], cleanup: {} };
const save = () => fs.writeFile(path.join(out, 'result.json'), JSON.stringify(evidence, null, 2) + '\n');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const wait = async (label, fn, ms = 30000) => { const end = Date.now() + ms; while (Date.now() < end) { if (await fn()) return; await sleep(100); } throw new Error('Timeout: ' + label); };
const freePort = () => new Promise(resolve => { const s = net.createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => resolve(p)); }); });
const children = [];
const env = Object.fromEntries(['PATH', 'HOME', 'TMPDIR', 'LANG'].filter(k => process.env[k]).map(k => [k, process.env[k]]));
const start = (cmd, args, cwd, extra, name) => {
  const log = createWriteStream(path.join(out, name + '.log'), { flags: 'a' });
  const child = spawn(cmd, args, { cwd, env: { ...env, ...extra }, detached: true, stdio: ['ignore', 'pipe', 'pipe'] });
  child.stdout.pipe(log); child.stderr.pipe(log); child.once('close', () => log.end()); children.push(child); return child;
};
const stop = async child => {
  if (!child || child.exitCode !== null || child.signalCode !== null) return;
  process.kill(-child.pid, 'SIGTERM');
  await wait('owned process exit', () => child.exitCode !== null || child.signalCode !== null, 12000).catch(async () => {
    process.kill(-child.pid, 'SIGKILL'); await wait('owned killed process exit', () => child.exitCode !== null || child.signalCode !== null);
  });
};

let owned, browser, page, base;

const record = async (id, fn) => {
  evidence.cases[id] = { result: 'Running' }; await save();
  try { evidence.cases[id].observed = await fn(); evidence.cases[id].result = 'Pass'; await page.screenshot({ path: path.join(out, id + '.png'), fullPage: true }); }
  catch (e) { evidence.cases[id] = { result: 'Fail', error: e.stack, body: await page.locator('body').innerText().catch(() => '') }; await page.screenshot({ path: path.join(out, id + '-failure.png') }).catch(() => {}); throw e; }
  finally { await save(); }
};
try {
  owned = await fs.mkdtemp(path.join(os.tmpdir(), 'account-rows-web-'));
  const data = path.join(owned, 'data'); await fs.mkdir(path.join(data, 'db'), { recursive: true });
  const port = await freePort(), webPort = await freePort(); const backendUrl = `http://127.0.0.1:${port}`;
  await fs.mkdir(path.join(owned, 'home'));
  const backendEnv = { HOME: path.join(owned, 'home'), APP_ENV: 'development', AUTOBYTEUS_SERVER_HOST: backendUrl,
    AUTOBYTEUS_ALLOWED_ORIGINS: `http://127.0.0.1:${webPort}`,
    AUTOBYTEUS_TEMP_WORKSPACE_DIR: path.join(data, 'workspaces') };
  await fs.writeFile(path.join(data, '.env'), `APP_ENV=development\nAUTOBYTEUS_SERVER_HOST=${backendUrl}\n`);

  // Scripted status only. No CLI login, no model.
  for (const [command, key] of Object.entries({ codex: 'CODEX_APP_SERVER_COMMAND', claude: 'CLAUDE_CODE_EXECUTABLE_PATH', agy: 'ANTIGRAVITY_CLI_COMMAND' })) {
    backendEnv[key] = path.join(owned, command);
    await fs.symlink(path.join(server, 'tests/fixtures/agent-runtimes-fake-cli.mjs'), backendEnv[key]);
  }
  backendEnv.GROK_BUILD_COMMAND = path.join(owned, 'missing-grok');
  backendEnv.FAKE_RUNTIME_STATE_DIR = owned;
  backendEnv.CLAUDE_CONFIG_DIR = path.join(owned, 'claude-config');
  await fs.mkdir(backendEnv.CLAUDE_CONFIG_DIR);
  backendEnv.DEEPSEEK_HARNESS_COMMAND = path.join(owned, 'dsh');
  await fs.writeFile(backendEnv.DEEPSEEK_HARNESS_COMMAND, '#!/bin/sh\n[ "$1" = --version ] && echo "dsh 1.0.0"\n', {mode:0o700});
  await fs.writeFile(path.join(owned, 'codex-account'), 'error');
  await fs.writeFile(path.join(owned, 'claude-account'), 'signedIn');
  const backend = start(process.execPath, [path.join(server, 'dist/app.js'), '--host', '127.0.0.1', '--port', String(port), '--data-dir', data],
    server, withNodeCredential(backendEnv), 'backend');
  await wait('backend health', async () => { assert.equal(backend.exitCode, null); return fetch(backendUrl + '/rest/health').then(r => r.ok).catch(() => false); }, 120000);
  const frontend = start('pnpm', ['exec', 'nuxt', 'dev', '--host', '127.0.0.1', '--port', String(webPort)], web, { NODE_ENV: 'development', BACKEND_NODE_BASE_URL: backendUrl }, 'frontend');
  base = `http://127.0.0.1:${webPort}`;
  evidence.isolation = { owned, data, backendUrl, frontendUrl: base };
  await wait('Nuxt ready', async () => { assert.equal(frontend.exitCode, null); return fetch(base + '/settings').then(r => r.ok).catch(() => false); }, 240000);
  const executablePath = process.env.PLAYWRIGHT_CHROME_EXECUTABLE_PATH || ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'].find(existsSync);
  browser = await chromium.launch({ executablePath, headless: true });
  const newPage = async (locale) => {
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, locale: locale === 'zh-CN' ? 'zh-CN' : 'en-US' });
    await attachToBrowserContext(context);
    await context.addInitScript((mode) => localStorage.setItem('autobyteus.localization.preference-mode', mode), locale);
    const created = await context.newPage(); created.setDefaultTimeout(30000);
    created.on('pageerror', e => evidence.pageErrors.push(e.message));
    return created;
  };
  page = await newPage('en');
  // Warm-up: a cold Nuxt dev server re-optimizes dependencies and reloads once.
  await page.goto(base + '/settings'); await sleep(3000);
  const ids = ['codex_app_server','claude_agent_sdk','antigravity_cli','grok_build','deepseek_harness'];
  for (const keyed of [false,true]) {
    if (keyed) {
      const add = await fetch(backendUrl + '/rest/vault/keyrings/provider.deepseek.api-key/keys', {
        method:'POST', headers:{ 'content-type':'application/json' }, body:JSON.stringify({label:'Work', value:'fixture-deepseek-only'}) });
      assert.equal(add.status,201);
    }
    for (const locale of ['en','zh-CN']) {
      const zh = locale !== 'en';
      page = await newPage(locale);
      const writes = [];
      page.on('request', r => { if (r.url().endsWith('/graphql') && /updateServerSetting/.test(r.postData() || '')) writes.push('setting'); });
      await page.goto(base + '/settings?section=agent-runtimes', { waitUntil:'domcontentloaded' });
      const states = zh ? ['登录状态未知','已登录','未登录','– 不适用'] : ['Sign-in unknown','Signed in','Not signed in','– Not applicable'];
      const expected = [...states, keyed ? (zh ? 'DeepSeek 密钥：Work' : 'DeepSeek key: Work')
        : (zh ? '没有使用中的 DeepSeek 密钥 打开密钥库' : 'No DeepSeek key in use Open Key Vault')];
      const readings = async () => Promise.all(ids.map(async id => (await page.getByTestId('runtime-' + id + '-signin').innerText()).replace(/\s+/g,' ').trim()));
      for (const width of [1440,390]) {
        await record(locale+'-'+width+(keyed?'-key':'-missing'), async () => {
          await page.setViewportSize({ width, height: 1100 });
          await wait('account readings', async () => JSON.stringify(await readings()) === JSON.stringify(expected));
          assert.deepEqual(await readings(), expected);
          assert.equal(await page.locator('[data-testid^="runtime-"][data-testid$="-account"] :is(button,input,select,[role="switch"])').count(),0);
          assert.equal(await page.locator('[data-testid$="-open-vault"]').count(),keyed ? 0 : 1);
          assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),true);
          assert.deepEqual(writes,[]);
          await page.getByTestId('runtime-deepseek_harness-signin').scrollIntoViewIfNeeded();
          return { expected, writes };
        });
      }
      if (!keyed) {
        const link = page.getByTestId('runtime-deepseek_harness-open-vault');
        await link.focus(); await page.keyboard.press('Enter');
        await page.waitForURL('**/settings?section=vault&provider=DEEPSEEK');
        evidence[locale+'-link'] = page.url();
      }
      await page.context().close();
    }
  }
  assert.deepEqual(evidence.pageErrors, []);
  evidence.result = 'Pass';
} catch (e) { evidence.result = 'Fail'; evidence.error = e.stack; }
finally {
  if (browser) await browser.close(); evidence.cleanup.browserClosed = true;
  for (const child of children.toReversed()) await stop(child);
  evidence.cleanup.childrenStopped = children.every(c => c.exitCode !== null || c.signalCode !== null);
  const listening = address => new Promise(resolve => { const url = new URL(address); const socket = net.connect(Number(url.port), '127.0.0.1'); socket.once('connect', () => { socket.destroy(); resolve(true); }); socket.once('error', () => resolve(false)); });
  if (evidence.isolation) {
    evidence.cleanup.backendPortReleased = !(await listening(evidence.isolation.backendUrl));
    evidence.cleanup.frontendPortReleased = !(await listening(evidence.isolation.frontendUrl));
    if (!evidence.cleanup.backendPortReleased || !evidence.cleanup.frontendPortReleased) evidence.result = 'Fail';
  }
  if (owned) await fs.rm(owned, { recursive: true });
  evidence.cleanup.dataRemoved = !owned || !existsSync(owned);
  evidence.finishedAt = new Date().toISOString(); await save(); console.log(JSON.stringify({ result: evidence.result, cases: Object.fromEntries(Object.entries(evidence.cases).map(([id, c]) => [id, c.result])), error: evidence.error }));
}
if (evidence.result !== 'Pass') process.exitCode = 1;
