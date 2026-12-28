#!/usr/bin/env node
// Real-stack run of Settings → Agent Runtimes (ticket runtime-lifecycle-review): one disposable backend node
// (`autobyteus-server-ts/dist/app.js`) on a fresh data root and a Nuxt frontend bound to it, driven in headless Chrome.
// The four runtime CLIs are the scripted `autobyteus-server-ts/tests/fixtures/agent-runtimes-fake-cli.mjs` (real
// signed-out answers, scripted update/login), selected through the runtime command overrides; the three vendor web
// sources are answered inside the backend by `fixtures/agent-runtimes-vendor-sources.mjs`. No network, no account.
// Cases: page open with one source failing and one slow, the table/stacked switch at the list's width (SR-012) at
// 1440/1280/1024/739/390 px, Update blocked by a running agent, Update success and failure, Sign in with Cancel and
// completion, zh-CN, a remote node window on a node without a desktop browser, a node that can't be read, and a
// secret scan. Ticket remote-node-runtime-sign-in adds a second backend that reports a desktop browser (`BROWSER` set,
// as on a Docker node) for a remote node window that signs in there (ARP-11, ARP-12). Every case records Pass/Fail
// (ARP-08: Not applicable on macOS/Windows, where every node has a desktop browser)
// in <output-dir>/result.json with screenshots; owned processes and the temp root are always removed.
//
// Prerequisite: a current server build (`pnpm -C autobyteus-server-ts build`, or drop --skip-server-build).
// Usage: node tests/e2e/runtime-availability/agent-runtimes-settings-probe.mjs [--skip-server-build] [--output-dir=...]
//        [--browser-executable=...] [--timeout-ms=30000]
import { accountFailureCase } from '../runtime-accounts/account-failure-cases.mjs';
import { createWriteStream, existsSync } from 'node:fs';
import fs from 'node:fs/promises';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import process from 'node:process';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { prepareOutputDir, probeOutputDir } from '../fixtures/probe-output-dir.mjs';
import { attachToBrowserContext, attachToProbeProcess, withNodeCredential } from '../fixtures/probe-node-access.mjs';
// Every node needs a credential (autobyteus-437): the probe's nodes start with its launch credential, and the probe's
// own calls and its desktop browser contexts carry it (fixtures/probe-node-access.mjs).
attachToProbeProcess();

const require = createRequire(import.meta.url);
const { chromium } = require('playwright-core');
const webDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const root = path.dirname(webDir);
const serverDir = path.join(root, 'autobyteus-server-ts');
const fakeCli = path.join(serverDir, 'tests/fixtures/agent-runtimes-fake-cli.mjs');
const sourcesStub = path.join(webDir, 'tests/e2e/fixtures/agent-runtimes-vendor-sources.mjs');
const arg = (name, fallback) => {
  const value = process.argv.find(item => item.startsWith(`--${name}=`));
  return value ? value.slice(name.length + 3) : fallback;
};
// A fresh per-run folder unless --output-dir names one; a non-empty folder is refused, never cleared.
const outputDir = prepareOutputDir(probeOutputDir(webDir, 'agent-runtimes-settings', arg('output-dir')));
const skipServerBuild = process.argv.includes('--skip-server-build');
const executablePath = arg('browser-executable', process.env.PLAYWRIGHT_CHROME_EXECUTABLE_PATH)
  || ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find(existsSync);
const timeoutMs = Number(arg('timeout-ms', '30000'));
const evidence = {
  startedAt: new Date().toISOString(), result: 'Fail', platform: `${process.platform}-${process.arch}`,
  node: process.version, browserExecutable: executablePath || 'playwright-default', cases: {}, browserErrors: [], cleanup: {}, error: null,
};
const CODEX = 'codex_app_server';
const CLAUDE = 'claude_agent_sdk';
const AGY = 'antigravity_cli';
const GROK = 'grok_build';

// ---------------------------------------------------------------- process helpers
const assert = (condition, message) => { if (!condition) throw new Error(message); };
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const waitFor = async (description, fn, ms = timeoutMs) => {
  const deadline = Date.now() + ms;
  let lastError;
  while (Date.now() < deadline) {
    try { if (await fn()) return; } catch (error) { lastError = error; }
    await sleep(200);
  }
  throw new Error(`Timed out waiting for ${description}${lastError ? `: ${lastError.message}` : ''}`);
};
const choosePort = () => new Promise((resolve, reject) => {
  const socket = net.createServer();
  socket.once('error', reject);
  socket.listen(0, '127.0.0.1', () => { const { port } = socket.address(); socket.close(() => resolve(port)); });
});
const exited = child => child.exitCode !== null || child.signalCode !== null;
const start = (command, args, cwd, env, logPath) => {
  const log = createWriteStream(logPath, { flags: 'a' });
  const child = spawn(command, args, { cwd, env, detached: process.platform !== 'win32', stdio: ['ignore', 'pipe', 'pipe'] });
  child.stdout.pipe(log);
  child.stderr.pipe(log);
  child.once('close', () => log.end());
  return child;
};
const run = (command, args, cwd, env, logPath) => new Promise((resolve, reject) => {
  const child = start(command, args, cwd, env, logPath);
  child.once('error', reject);
  child.once('close', (code, signal) => code === 0 ? resolve() : reject(new Error(`${command} ${args.join(' ')} exited ${code}/${signal}; see ${logPath}`)));
});
const stop = async child => {
  if (!child) return 'not-started';
  for (const signal of ['SIGTERM', 'SIGKILL']) {
    if (exited(child)) break;
    if (process.platform !== 'win32') process.kill(-child.pid, signal); else child.kill(signal);
    await Promise.race([new Promise(resolve => child.once('close', resolve)), sleep(8000)]);
  }
  assert(exited(child), `Owned child ${child.pid} did not exit`);
  return `terminated:${child.pid}`;
};
// A fresh node inherits neither feature flags, AutoByteus settings nor runtime overrides from the developer's shell.
const scrubbedEnv = () => Object.fromEntries(Object.entries(process.env).filter(([key]) =>
  !key.startsWith('ENABLE_') && !key.startsWith('AUTOBYTEUS_') && !/^(CODEX_|CLAUDE_|GROK_|ANTIGRAVITY_|FAKE_)/.test(key)));

// ---------------------------------------------------------------- fake runtimes and vendor sources
const createFakes = async ownedRoot => {
  const binDir = path.join(ownedRoot, 'bin');
  const stateDir = path.join(ownedRoot, 'state');
  for (const dir of [binDir, stateDir, path.join(stateDir, 'claude-config')]) await fs.mkdir(dir, { recursive: true });
  for (const name of ['codex', 'claude', 'agy', 'grok']) await fs.symlink(fakeCli, path.join(binDir, name));
  const sourcesFile = path.join(stateDir, 'vendor-sources.json');
  await fs.writeFile(path.join(stateDir, 'grok-channel'), 'stable');
  await fs.writeFile(path.join(stateDir, 'interactive'), 'yes');
  const sources = {
    grok: { status: 200, body: '2.0.25' },
    codex: { status: 200, body: 'rust-v0.163.0' },
    claude: { status: 503, body: 'Service Unavailable' },
    antigravity: { status: 200, body: JSON.stringify({ version: '1.4.3' }), delayMs: 6000 },
  };
  const writeSources = () => fs.writeFile(sourcesFile, JSON.stringify(sources));
  await writeSources();
  return {
    binDir, stateDir, sourcesFile, sources, writeSources,
    set: (file, value) => fs.writeFile(path.join(stateDir, file), value),
    secrets: async () => (await fs.readFile(path.join(stateDir, 'emitted-secrets.log'), 'utf8').catch(() => '')).split('\n').filter(Boolean),
  };
};

// ---------------------------------------------------------------- backend node
// `desktop`: the node's server reports a desktop browser for its runtimes' logins (`BROWSER` set, as the Docker image
// does; the scripted logins never run it). Otherwise BROWSER/DISPLAY/WAYLAND_DISPLAY are empty: a headless Linux node.
const createNode = async (ownedRoot, fakes, { name = 'backend', desktop = false, grokInstalled = false } = {}) => {
  const dataRoot = path.join(ownedRoot, 'node');
  for (const folder of ['logs', 'memory', 'temp_workspace', 'home', 'workspace']) await fs.mkdir(path.join(dataRoot, folder), { recursive: true });
  const port = await choosePort();
  const url = `http://127.0.0.1:${port}`;
  const env = {
    ...scrubbedEnv(), BROWSER: desktop ? path.join(fakes.binDir, 'node-desktop-browser') : '', DISPLAY: '', WAYLAND_DISPLAY: '', HOME: path.join(dataRoot, 'home'), AUTOBYTEUS_AGENT_PACKAGE_ROOTS: '', AUTOBYTEUS_APPLICATION_PACKAGE_ROOTS: '', AUTOBYTEUS_SKILLS_PATHS: '',
    APP_ENV: 'development', AUTOBYTEUS_SERVER_HOST: url,
    AUTOBYTEUS_TEMP_WORKSPACE_DIR: path.join(dataRoot, 'temp_workspace'),
    CODEX_APP_SERVER_COMMAND: path.join(fakes.binDir, 'codex'), CLAUDE_CODE_EXECUTABLE_PATH: path.join(fakes.binDir, 'claude'),
    ANTIGRAVITY_CLI_COMMAND: path.join(fakes.binDir, 'agy'), GROK_BUILD_COMMAND: grokInstalled ? path.join(fakes.binDir, 'grok') : path.join(ownedRoot, 'not-installed', 'grok'),
    // DeepSeek Harness (autobyteus-387) is not installed for the node: its command is pinned, so a `dsh` on this computer's
    // PATH (one installed here on 2026-11-19) never adds a row, or its networked update check, the cases do not set up
    // (autobyteus-697 I-2).
    DEEPSEEK_HARNESS_COMMAND: path.join(ownedRoot, 'not-installed', 'dsh'),
    FAKE_RUNTIME_STATE_DIR: fakes.stateDir, CLAUDE_CONFIG_DIR: path.join(fakes.stateDir, 'claude-config'), FAKE_VENDOR_SOURCES_FILE: fakes.sourcesFile,
  };
  await fs.writeFile(path.join(dataRoot, '.env'), ['APP_ENV=development', `AUTOBYTEUS_SERVER_HOST=${url}`].join('\n') + '\n');
  return { name, dataRoot, port, url, env, process: null };
};
const startNode = async node => {
  node.process = start(process.execPath, ['--import', pathToFileURL(sourcesStub).href, path.join(serverDir, 'dist/app.js'), '--host', '127.0.0.1', '--port', String(node.port), '--data-dir', node.dataRoot],
    serverDir, withNodeCredential(node.env), path.join(outputDir, `${node.name}.log`));
  await waitFor('backend health', async () => {
    if (exited(node.process)) throw new Error(`backend exited ${node.process.exitCode}/${node.process.signalCode}`);
    return fetch(`${node.url}/rest/health`).then(response => response.ok).catch(() => false);
  }, 120000);
};
const gql = async (node, query, variables = {}) => {
  const response = await fetch(`${node.url}/graphql`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query, variables }) });
  const body = await response.json();
  if (!response.ok || body.errors?.length) throw new Error(`GraphQL failed: ${JSON.stringify(body.errors ?? body)}`);
  return body.data;
};
const apiRows = async node => Object.fromEntries((await gql(node, '{agentRuntimes{runtimeKind installed installedVersion updates{state latestVersion} accounts{state} runningAgentCount operation{kind state}}}'))
  .agentRuntimes.map(row => [row.runtimeKind, row]));

// ---------------------------------------------------------------- browser helpers
let page;
const shot = async name => { await page.screenshot({ path: path.join(outputDir, `${name}.png`), fullPage: true }); };
const locate = testId => page.locator(`[data-testid="${testId}"]`).first();
const text = async testId => (await locate(testId).innerText()).replace(/\s+/g, ' ').trim();
const present = async testId => (await page.locator(`[data-testid="${testId}"]`).count()) > 0;
const rowState = runtime => locate(`runtime-${runtime}`).getAttribute('data-state');
const waitState = (runtime, expected, ms = timeoutMs) => waitFor(`${runtime} ${expected}`, async () => (await rowState(runtime)) === expected, ms);
const click = testId => locate(testId).click();
const graphqlResponses = [];
const mutationsSent = [];
const kase = async (id, title, body) => {
  const started = Date.now();
  try {
    await body();
    evidence.cases[id] = { title, result: 'Pass', ms: Date.now() - started };
  } catch (error) {
    if (error.notApplicable) evidence.cases[id] = { title, result: 'Not applicable', ms: Date.now() - started, error: error.message };
    else {
      evidence.cases[id] = { title, result: 'Fail', ms: Date.now() - started, error: error.message };
      await shot(`${id}-failure`).catch(() => undefined);
    }
  }
  console.log(`${evidence.cases[id].result} ${id} ${title}${evidence.cases[id].error ? `: ${evidence.cases[id].error}` : ''}`);
};
const notApplicable = reason => { throw Object.assign(new Error(reason), { notApplicable: true }); };
/** Binds this window to another node, as a remote node's window is bound (the node id is not the embedded one). */
const bindWindow = (entryId, url) => page.evaluate(([id, base]) => {
  const pinia = document.querySelector('#__nuxt').__vue_app__.config.globalProperties.$pinia;
  pinia._s.get('windowNodeContext').bindNodeContext(id, base);
}, [entryId, url]);
/** Layout facts of the list at the current window width. */
const layout = () => page.evaluate(() => {
  const list = document.querySelector('[data-testid="agent-runtimes-list"]');
  const columns = document.querySelector('[data-testid="agent-runtimes-columns"]');
  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
  const rows = [...document.querySelectorAll('[data-testid^="runtime-"][data-state]')];
  const box = el => el?.getBoundingClientRect();
  const overlaps = rows.flatMap((row) => {
    const id = row.getAttribute('data-testid');
    const cells = ['installed', 'updates', 'account', 'actions'].map(part => row.querySelector(`[data-testid="${id}-${part}"]`)).map(box);
    const issues = [];
    for (let i = 0; i < cells.length - 1; i += 1) {
      const [a, b] = [cells[i], cells[i + 1]];
      if (!a || !b) continue;
      const sameLine = a.top < b.bottom && b.top < a.bottom;
      if (sameLine && a.right > b.left + 1 && b.width > 0 && a.width > 0) issues.push(`${id}: cell ${i} overlaps cell ${i + 1}`);
    }
    return issues;
  });
  // The account hover background extends into the 8px gutter (-mx-2). It must
  // never extend the scrollable page, and the actual content must fit the list.
  const right = box(list).right;
  const beyond = [...list.querySelectorAll('*')].filter(el => box(el).right > right + 1);
  const gutterOnly = beyond.length > 0 && beyond.every(el =>
    el.matches('.ra-list, .ra-list > li') && box(el).right <= right + rem / 2 + 1);
  const scrollParent = list.closest('.overflow-auto');
  const label = document.querySelector('.agent-runtime-label');
  return {
    windowWidth: window.innerWidth,
    listWidthPx: Math.round(box(list).width),
    listWidthRem: Math.round((box(list).width / rem) * 10) / 10,
    columnsDisplay: columns ? getComputedStyle(columns).display : null,
    labelsVisible: label ? box(label).width > 1 : null,
    pageOverflowX: document.documentElement.scrollWidth > window.innerWidth,
    listOverflowX: list.scrollWidth > list.clientWidth + (gutterOnly ? rem / 2 : 0) + 1
      || Boolean(scrollParent && scrollParent.scrollWidth > scrollParent.clientWidth + 1),
    overlaps,
  };
});

let ownedRoot, fakes, node, desktopFakes, desktopNode, frontend, browser;
try {
  if (!skipServerBuild) await run('corepack', ['pnpm', '-C', serverDir, 'build'], root, process.env, path.join(outputDir, 'server-build.log'));
  ownedRoot = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), 'autobyteus-agent-runtimes-e2e-')));
  fakes = await createFakes(ownedRoot);
  const frontendPort = await choosePort();
  const frontendUrl = `http://127.0.0.1:${frontendPort}`;
  node = await createNode(ownedRoot, fakes);
  node.env.AUTOBYTEUS_ALLOWED_ORIGINS = frontendUrl; // the node accepts its frontend's origin (autobyteus-416)
  await startNode(node);
  // A second node with a desktop browser, its own scripted runtimes (Grok installed) and plain vendor sources.
  desktopFakes = await createFakes(path.join(ownedRoot, 'desktop'));
  desktopFakes.sources.claude = { status: 200, body: '2.1.304\n' };
  desktopFakes.sources.antigravity = { status: 200, body: JSON.stringify({ version: '1.4.3' }) };
  await desktopFakes.writeSources();
  desktopNode = await createNode(path.join(ownedRoot, 'desktop'), desktopFakes, { name: 'desktop-backend', desktop: true, grokInstalled: true });
  desktopNode.env.AUTOBYTEUS_ALLOWED_ORIGINS = frontendUrl; // the node accepts its frontend's origin (autobyteus-416)
  await startNode(desktopNode);
  evidence.isolation = { tempRoot: ownedRoot, backend: node.url, desktopBackend: desktopNode.url, frontend: frontendUrl };
  frontend = start('corepack', ['pnpm', 'dev', '--host', '127.0.0.1', '--port', String(frontendPort)], webDir, { ...scrubbedEnv(), NODE_ENV: 'development', BACKEND_NODE_BASE_URL: node.url }, path.join(outputDir, 'frontend.log'));
  await waitFor('frontend', async () => { if (exited(frontend)) throw new Error('frontend exited'); return fetch(frontendUrl).then(r => r.ok).catch(() => false); }, 240000);
  browser = await chromium.launch({ headless: true, executablePath, args: ['--disable-dev-shm-usage'] });
  evidence.browserVersion = browser.version();
  const context = await browser.newContext({ viewport: { width: 1440, height: 1100 }, locale: 'en-US', timezoneId: 'Europe/Berlin' });
  await attachToBrowserContext(context);
  await context.addInitScript(() => { if (!localStorage.getItem('autobyteus.localization.preference-mode')) localStorage.setItem('autobyteus.localization.preference-mode', 'en'); });
  page = await context.newPage();
  page.on('pageerror', e => evidence.browserErrors.push(e.message));
  page.on('request', request => {
    if (!request.url().includes('/graphql') || request.method() !== 'POST') return;
    const body = request.postDataJSON();
    if (/mutation\b/.test(body?.query || '')) mutationsSent.push(body.operationName ?? body.query.slice(0, 60));
  });
  page.on('response', async response => {
    if (!response.url().includes('/graphql')) return;
    graphqlResponses.push(await response.text().catch(() => ''));
  });
  const runtimesUrl = `${frontendUrl}/settings?section=agent-runtimes`;
  const open = async () => {
    await page.goto(runtimesUrl, { waitUntil: 'domcontentloaded' });
    await locate('agent-runtimes-card').waitFor({ timeout: 120000 });
  };
  // A cold Nuxt dev server re-optimizes dependencies and reloads once: warm it up before asserting (TESTING.md).
  await open();
  await sleep(4000);
  await fakes.set('claude-update', 'fail');

  const accounts = runtime => locate('runtime-' + runtime + '-accounts');
  const signIn = runtime => accounts(runtime).getByTestId('account-sign-in');
  const terminal = runtime => locate('runtime-' + runtime + '-sign-in-terminal');
  const prompt = async runtime => {
    await terminal(runtime).waitFor({ timeout: 15000 });
    await waitFor('PTY prompt', async () => (await terminal(runtime).locator('.xterm-rows').textContent()).includes('FAKE-SECRET-pty-prompt'), 15000);
  };
  const cancel = async runtime => {
    await terminal(runtime).getByTestId('sign-in-cancel').click();
    await terminal(runtime).waitFor({ state: 'detached', timeout: 15000 });
    await signIn(runtime).waitFor();
  };
  const complete = async runtime => {
    await terminal(runtime).locator('textarea').focus();
    await page.keyboard.type('FAKE-SECRET-input');
    await page.keyboard.press('Enter');
    await terminal(runtime).waitFor({ state: 'detached', timeout: 15000 });
  };
  await kase('ARP-01', 'Open: runtime rows; one source failing, one slow, one runtime missing; table at 1440 px (AC-001, AC-002, AC-005, AC-006, AC-009, VIS-001)', async () => {
    await open();
    const nav = await page.locator('nav li, aside li').allInnerTexts().catch(() => []);
    const labels = nav.map(item => item.trim()).filter(Boolean);
    assert(labels.includes('Key Vault') && labels[labels.indexOf('Key Vault') + 1] === 'Agent Runtimes', `menu: ${labels.join(' | ')}`);
    assert(/^Embedded Node\s*·\s*This computer$/.test(await text('agent-runtimes-node')), `node line ${await text('agent-runtimes-node')}`);
    // Codex resolves while the Antigravity source is still held back (6 s).
    await waitState(CODEX, 'update_available');
    assert(await rowState(AGY) === 'checking', `Antigravity while its source is slow: ${await rowState(AGY)}`);
    assert(await text(`runtime-${AGY}-status`) === 'Checking for updates…', 'checking copy');
    await shot('ARP-01a-antigravity-still-checking');
    await waitState(AGY, 'up_to_date', 20000);
    await waitState(CLAUDE, 'check_failed');
    assert(await text(`runtime-${CODEX}-status`) === 'Update available (version 0.163.0)', `codex status ${await text(`runtime-${CODEX}-status`)}`);
    assert(!await accounts(CODEX).getByTestId('account-add').count(), 'no Add before first sign-in');
    assert(await text(`runtime-${CLAUDE}-status`) === 'Check failed', 'claude check failed');
    assert(await text(`runtime-${CLAUDE}-check-failed-note`) === "Couldn't reach the update source. Claude Agent SDK still works.", 'claude note');
    assert((await text(`runtime-${CLAUDE}-installed`)).includes('2.1.200'), 'claude version kept');
    for (const runtime of [CODEX, CLAUDE, AGY]) {
      assert(await signIn(runtime).innerText() === 'Sign in', runtime + ' sign-in button');
    }
    assert(await rowState(GROK) === 'not_installed', 'grok not installed');
    assert(await text(`runtime-${GROK}-not-installed`) === 'Not installed', 'not installed copy');
    assert(await locate(`runtime-${GROK}-install-link`).getAttribute('href') === 'https://docs.x.ai/build/overview', 'grok link (DEC-004)');
    assert(await locate(`runtime-${GROK}-install-link`).getAttribute('target') === '_blank', 'link opens in the browser');
    assert(await text(`runtime-${GROK}-restart-hint`) === 'After installing, restart AutoByteus.', 'restart hint (SR-010)');
    assert(!(await present(`runtime-${GROK}-update`)) && !(await signIn(GROK).count()), 'no action for a missing runtime');
    await waitFor('checked line', async () => (await present('agent-runtimes-checked')) && (await text('agent-runtimes-checked')) === 'Checked just now');
    const facts = await layout();
    evidence.cases['ARP-01-layout'] = facts;
    assert(facts.columnsDisplay === 'grid' && !facts.labelsVisible, `table expected at 1440: ${JSON.stringify(facts)}`);
    assert(!facts.pageOverflowX && !facts.listOverflowX && facts.overlaps.length === 0, `overflow/overlap at 1440: ${JSON.stringify(facts)}`);
    await shot('ARP-01b-VIS-001-table-1440-en');
  });

  await kase('ARP-02', 'Table/stacked follows the list width (~58 rem), never overflowing: 1280 table; 1024, 739, 390 stacked (SR-012, VIS-022)', async () => {
    const results = {};
    for (const [width, expected] of [[1280, 'grid'], [1100, null], [1024, 'none'], [739, 'none'], [390, 'none']]) {
      await page.setViewportSize({ width, height: 1100 });
      await sleep(400);
      const facts = await layout();
      results[width] = facts;
      if (expected) assert(facts.columnsDisplay === expected, `${width}px: columns ${facts.columnsDisplay} (list ${facts.listWidthRem} rem)`);
      assert((facts.columnsDisplay === 'grid') === (facts.listWidthRem >= 58), `${width}px: switch does not follow the list width: ${JSON.stringify(facts)}`);
      if (facts.columnsDisplay === 'none') assert(facts.labelsVisible, `${width}px: stacked rows need visible labels`);
      assert(!facts.pageOverflowX && !facts.listOverflowX, `${width}px overflow: ${JSON.stringify(facts)}`);
      assert(facts.overlaps.length === 0, `${width}px overlap: ${facts.overlaps.join('; ')}`);
      await shot(`ARP-02-${width}px-${facts.columnsDisplay === 'grid' ? 'table' : 'stacked'}`);
    }
    // The window width where the table starts (beside the Settings menu), found by bisection.
    let [stacked, table] = [1100, 1280];
    while (table - stacked > 2) {
      const middle = Math.round((stacked + table) / 2);
      await page.setViewportSize({ width: middle, height: 1100 });
      await sleep(150);
      if ((await layout()).columnsDisplay === 'grid') table = middle; else stacked = middle;
    }
    await page.setViewportSize({ width: table, height: 1100 });
    await sleep(150);
    results.tableFromWindowPx = { stackedAt: stacked, tableAt: table, listWidthRemAtTable: (await layout()).listWidthRem };
    evidence.cases['ARP-02-layout'] = results;
    await page.setViewportSize({ width: 1440, height: 1100 });
  });

  await kase('ARP-03', 'Update stays visible but inert while a Codex agent runs, with the count; enabled after it ends (AC-004)', async () => {
    const agentId = (await gql(node, 'mutation($i:CreateAgentDefinitionInput!){createAgentDefinition(input:$i){id}}',
      { i: { name: 'Probe agent', role: 'assistant', description: 'AC-004 probe', instructions: 'Help.', toolNames: [] } })).createAgentDefinition.id;
    const created = (await gql(node, 'mutation($i:CreateAgentRunInput!){createAgentRun(input:$i){success message runId}}',
      { i: { agentDefinitionId: agentId, workspaceRootPath: path.join(node.dataRoot, 'workspace'), llmModelIdentifier: 'gpt-5.6-luna', llmConfig: null, autoExecuteTools: true, runtimeKind: CODEX } })).createAgentRun;
    assert(created.success, created.message);
    // The page polls every 10 s while idle; the count arrives with the next poll.
    await waitFor('blocked line', async () => present(`runtime-${CODEX}-blocked`), 25000);
    assert(await text(`runtime-${CODEX}-blocked`) === 'Update unavailable while 1 agent is running.', `blocked copy ${await text(`runtime-${CODEX}-blocked`)}`);
    assert(await locate(`runtime-${CODEX}-update`).getAttribute('aria-disabled') === 'true', 'Update is aria-disabled');
    assert(await locate(`runtime-${CODEX}-update`).getAttribute('aria-describedby') === `runtime-${CODEX}-blocked`, 'reason linked');
    const before = mutationsSent.length;
    // A user can still press it (it stays focusable); Playwright treats aria-disabled as not enabled, so force the click.
    await locate(`runtime-${CODEX}-update`).click({ force: true });
    await sleep(800);
    assert(mutationsSent.length === before, 'a blocked Update sent a mutation');
    assert(await rowState(CODEX) === 'update_available', 'blocked Update changed the row');
    await shot('ARP-03-VIS-007-blocked-by-agent');
    const terminated = (await gql(node, 'mutation($id:String!){terminateAgentRun(agentRunId:$id){success message}}', { id: created.runId })).terminateAgentRun;
    assert(terminated.success, terminated.message);
    await waitFor('Update enabled again', async () => !(await present(`runtime-${CODEX}-blocked`)), 25000);
    assert(await locate(`runtime-${CODEX}-update`).getAttribute('aria-disabled') === null, 'Update enabled');
  });

  await kase('ARP-04', 'Update: Updating… with the command and the vendor step, then "Updated from 0.150.0 to 0.163.0." and Up to date, announced (AC-003, VIS-004/005)', async () => {
    await click(`runtime-${CODEX}-update`);
    await waitState(CODEX, 'update_running');
    assert(await text(`runtime-${CODEX}-updating`) === 'Updating…', 'updating button');
    await waitFor('vendor step', async () => (await text(`runtime-${CODEX}-progress`)).startsWith('codex update · '), 10000);
    evidence.cases['ARP-04-progress'] = await text(`runtime-${CODEX}-progress`);
    await shot('ARP-04a-VIS-004-updating');
    await waitFor('updated', async () => present(`runtime-${CODEX}-updated`), 20000);
    assert(await text(`runtime-${CODEX}-updated`) === 'Updated from 0.150.0 to 0.163.0.', `updated copy ${await text(`runtime-${CODEX}-updated`)}`);
    await waitFor('up to date after re-check', async () => (await text(`runtime-${CODEX}-status`)) === 'Up to date');
    assert((await text(`runtime-${CODEX}-installed`)).includes('0.163.0'), 'new version shown');
    assert(await text(`runtime-${CODEX}-updated`) === 'Updated from 0.150.0 to 0.163.0.', 'result kept after the re-check (AR-006)');
    await waitFor('announcement', async () => (await page.locator('[data-testid="agent-runtimes-announce"]').textContent()).includes('Codex App Server updated to 0.163.0.'));
    await shot('ARP-04b-VIS-005-updated');
  });

  await kase('ARP-05', "Check again: Claude's source recovers; its update fails with the vendor's message and Try again (AC-002, AC-003, VIS-006)", async () => {
    fakes.sources.claude = { status: 200, body: '2.1.304\n' };
    await fakes.writeSources();
    await click('agent-runtimes-check-again');
    await waitFor('claude update available', async () => (await text(`runtime-${CLAUDE}-status`)) === 'Update available (version 2.1.304)', 20000);
    assert(!(await present(`runtime-${CODEX}-updated`)), 'Check again cleared the finished update');
    await click(`runtime-${CLAUDE}-update`);
    await waitFor('claude failed', async () => present(`runtime-${CLAUDE}-update-failed`), 20000);
    assert((await text(`runtime-${CLAUDE}-update-failed`)).startsWith('Update failed. Version 2.1.200 is unchanged.'), 'failed copy');
    assert((await text(`runtime-${CLAUDE}-update-error`)).includes("EACCES: permission denied"), 'vendor message shown');
    assert(await text(`runtime-${CLAUDE}-update`) === 'Try again', 'Try again');
    await shot('ARP-05-VIS-006-update-failed');
  });

  await kase('ARP-06', 'Sign in, cancel, reload, finish in the PTY; add, switch, switch back and remove', async () => {
    await signIn(CODEX).click();
    await prompt(CODEX);
    await shot('ARP-06a-terminal');
    await cancel(CODEX);
    await signIn(CODEX).click();
    await prompt(CODEX);
    await open();
    await prompt(CODEX);
    await complete(CODEX);
    const list = accounts(CODEX);
    const own = list.getByTestId('account-default');
    assert(await own.getByTestId('account-email').innerText() === 'codex-own@example.invalid', 'own email');
    assert(await own.getAttribute('data-active') === 'true', 'own active');
    await list.getByTestId('account-add').click();
    await prompt(CODEX);
    await complete(CODEX);
    const added = list.locator('li').filter({ hasText: 'codex-added@example.invalid' });
    assert(await added.getAttribute('data-active') === 'false', 'Add did not switch');
    await added.getByTestId('account-switch').click();
    await waitFor('switched', async () => (await added.getAttribute('data-active')) === 'true');
    assert(!await list.getByTestId('account-remove').count(), 'no removal of own or active');
    await shot('ARP-06b-switched');
    await own.getByTestId('account-switch').click();
    await added.getByTestId('account-remove').click();
    await list.getByTestId('account-remove-yes').click();
    await added.waitFor({ state: 'detached' });
    assert(await own.getAttribute('data-active') === 'true', 'own active after removal');
  });

  await kase('ARP-07', 'zh-CN: menu, title, hints and statuses in Chinese at 1440 px (table) and 739 px (stacked)', async () => {
    await page.evaluate(() => localStorage.setItem('autobyteus.localization.preference-mode', 'zh-CN'));
    await open();
    await waitFor('rows', async () => (await rowState(AGY)) === 'up_to_date', 20000);
    assert(await text('settings-nav-agent-runtimes') === '智能体运行时', `zh nav ${await text('settings-nav-agent-runtimes')}`);
    assert((await page.locator('#agent-runtimes-heading').innerText()).trim() === '智能体运行时', 'zh title');
    assert(await text(`runtime-${GROK}-restart-hint`) === '安装后请重启 AutoByteus。', 'zh restart hint');
    assert(await signIn(AGY).innerText() === '登录', 'zh Sign in');
    assert((await layout()).columnsDisplay === 'grid', 'zh table at 1440');
    await shot('ARP-07a-zh-CN-1440');
    await page.setViewportSize({ width: 739, height: 1100 });
    await sleep(400);
    const facts = await layout();
    assert(facts.columnsDisplay === 'none' && !facts.pageOverflowX && facts.overlaps.length === 0, `zh 739: ${JSON.stringify(facts)}`);
    await shot('ARP-07b-zh-CN-739-stacked');
    await page.setViewportSize({ width: 1440, height: 1100 });
    await page.evaluate(() => localStorage.setItem('autobyteus.localization.preference-mode', 'en'));
    // Reload, so the page is English for the next cases on every platform (ARP-08, which also reopens, does not run
    // on macOS or Windows).
    await open();
  });

  await kase('ARP-08', 'A remote node window on a node without a desktop browser: same rows and statuses, no Update, no Sign in, no hint, the status-only note (AC-010, VIS-019; remote-node-runtime-sign-in AC-005)', async () => {
    if (process.platform === 'darwin' || process.platform === 'win32') notApplicable(`a ${process.platform} node always has a desktop browser`);
    assert((await gql(node, '{agentRuntimeSignInBrowserAvailable}')).agentRuntimeSignInBrowserAvailable === false, 'the headless node reports no sign-in browser');
    await open();
    await waitFor('rows', async () => (await rowState(AGY)) === 'up_to_date', 20000);
    const ownStates = {};
    for (const runtime of [CODEX, CLAUDE, AGY, GROK]) ownStates[runtime] = await rowState(runtime);
    // Bind this window to a node other than the embedded one (same backend), as a remote node's window is bound.
    await bindWindow('remote-probe-node', node.url);
    await waitFor('remote note', async () => present('agent-runtimes-remote-note'), 20000);
    await waitFor('rows re-read', async () => (await rowState(AGY)) === 'up_to_date', 20000);
    assert(await text('agent-runtimes-remote-note') === "Update these runtimes on that node's computer.", 'remote note copy');
    // The probe's node is not in the window's node registry, so its name reads as unknown; a real remote window has its name.
    assert(/·\s*Remote node$/.test(await text('agent-runtimes-node')), `node line ${await text('agent-runtimes-node')}`);
    for (const runtime of [CODEX, CLAUDE, AGY, GROK]) {
      assert(await rowState(runtime) === ownStates[runtime].replace(/^update_(succeeded|failed)$/, 'update_available'), `${runtime} state ${await rowState(runtime)} vs own ${ownStates[runtime]}`);
      assert(!(await signIn(runtime).count()), 'no remote sign-in without a browser');
      for (const suffix of ['update', 'blocked', 'sign-in-terminal']) {
        assert(!(await present(`runtime-${runtime}-${suffix}`)), `${runtime}-${suffix} shown on a remote node`);
      }
    }
    assert(await page.locator('[data-testid$="-actions"] button').count() === 0, 'no action buttons on a remote node');
    await shot('ARP-08-VIS-019-remote-node');
  });

  await kase('ARP-09', "A node that can't be read: the error with Retry (VIS-018)", async () => {
    await page.evaluate(() => {
      const pinia = document.querySelector('#__nuxt').__vue_app__.config.globalProperties.$pinia;
      pinia._s.get('windowNodeContext').bindNodeContext('unreachable-probe-node', 'http://127.0.0.1:9');
    });
    await waitFor('load error', async () => present('agent-runtimes-load-error'), 30000);
    assert((await text('agent-runtimes-load-error')).startsWith("Couldn't read the agent runtimes on this node."), 'error copy');
    assert(await text('agent-runtimes-load-retry') === 'Retry', 'retry');
    await shot('ARP-09-VIS-018-load-error');
    await page.evaluate((url) => {
      const pinia = document.querySelector('#__nuxt').__vue_app__.config.globalProperties.$pinia;
      pinia._s.get('windowNodeContext').bindNodeContext('embedded-local', url);
    }, node.url);
  });

  const REMOTE_DESKTOP_NOTE = "Sign-in opens the browser on that node; finish it in the Computers tab. Update these runtimes on that node's computer.";
  const remoteDesktopRowsRead = async () => {
    await waitFor('remote desktop note', async () => (await present('agent-runtimes-remote-note')) && (await text('agent-runtimes-remote-note')) === REMOTE_DESKTOP_NOTE, 20000);
    // Every account the case reads next is read (Rule 12): Codex's as well as Grok's (autobyteus-697 I-2).
    await waitFor('desktop node rows read', async () => (await rowState(AGY)) === 'up_to_date'
      && await signIn(GROK).isVisible() && await signIn(CODEX).isVisible(), 30000);
  };

  const grokId = suffix => 'runtime-' + GROK + '-' + suffix;
  const remoteGrok = async zh => {
    await waitState(GROK, 'up_to_date');
    const note = locate(grokId('newer-channel'));
    const status = await text(grokId('status'));
    const hint = await note.locator('p').innerText();
    const command = await note.locator('code').innerText();
    assert(status === (zh ? '已是 stable 渠道的最新版本' : 'Up to date on the stable channel'), status);
    assert(hint === (zh ? '版本 2.0.25 在 unified 渠道上提供。如需切换，请在该节点的计算机终端中运行：'
      : "Version 2.0.25 is on the unified channel. To switch, run this in a terminal on that node's computer:"), hint);
    assert(command === path.join(desktopFakes.binDir, 'grok') + ' update --channel unified', command);
    assert(!(await present(grokId('switch'))), 'No remote switch button');
    evidence.cases[zh ? 'ARP-12-channel' : 'ARP-11-channel'] = { status, hint, command };
  };

  await kase('ARP-11', 'Remote desktop: only the bound node signs in, no update actions; running agent and PTY cancel', async () => {
    assert((await gql(desktopNode, '{agentRuntimeSignInBrowserAvailable}')).agentRuntimeSignInBrowserAvailable === true, 'the desktop node reports a sign-in browser');
    await open();
    await bindWindow('remote-desktop-probe-node', desktopNode.url);
    await remoteDesktopRowsRead();
    await remoteGrok(false);
    assert(/·\s*Remote node$/.test(await text('agent-runtimes-node')), `node line ${await text('agent-runtimes-node')}`);
    for (const runtime of [CODEX, GROK, CLAUDE, AGY]) {
      assert(await signIn(runtime).innerText() === 'Sign in', runtime + ' remote sign in');
      assert((await signIn(runtime).getAttribute('aria-label')).includes('Sign in'), runtime + ' label');
    }
    assert(await text(`runtime-${CODEX}-status`) === 'Update available (version 0.163.0)', 'status shown, update not offered');
    assert(!await page.locator('[data-testid$="-actions"] button').count(), 'no remote version actions');
    await shot('ARP-11a-remote-desktop-node');

    // A running Codex agent on that node: the page reads the count, and still offers no Update and no blocked line (REQ-005).
    const agentId = (await gql(desktopNode, 'mutation($i:CreateAgentDefinitionInput!){createAgentDefinition(input:$i){id}}',
      { i: { name: 'Probe agent', role: 'assistant', description: 'REQ-005 probe', instructions: 'Help.', toolNames: [] } })).createAgentDefinition.id;
    const created = (await gql(desktopNode, 'mutation($i:CreateAgentRunInput!){createAgentRun(input:$i){success message runId}}',
      { i: { agentDefinitionId: agentId, workspaceRootPath: path.join(desktopNode.dataRoot, 'workspace'), llmModelIdentifier: 'gpt-5.6-luna', llmConfig: null, autoExecuteTools: true, runtimeKind: CODEX } })).createAgentRun;
    assert(created.success, created.message);
    const seen = graphqlResponses.length;
    const readsRunningAgent = (body) => {
      try {
        const data = JSON.parse(body).data;
        return data?.agentRuntimeSignInBrowserAvailable === true && data.agentRuntimes?.some(row => row.runtimeKind === CODEX && row.runningAgentCount === 1);
      } catch { return false; }
    };
    await waitFor('the page reads the running agent', async () => graphqlResponses.slice(seen).some(readsRunningAgent), 25000);
    await sleep(300);
    for (const runtime of [CODEX, CLAUDE, AGY, GROK]) {
      for (const suffix of ['update', 'blocked']) assert(!(await present(`runtime-${runtime}-${suffix}`)), `${runtime}-${suffix} shown on a remote node`);
    }
    const terminated = (await gql(desktopNode, 'mutation($id:String!){terminateAgentRun(agentRunId:$id){success message}}', { id: created.runId })).terminateAgentRun;
    assert(terminated.success, terminated.message);

    // Sign in runs on the bound node: its scripted login starts there.
    await signIn(CODEX).click();
    await prompt(CODEX);
    assert(existsSync(path.join(desktopFakes.stateDir, 'codex-login.pid')), 'login started on desktop');
    assert((await apiRows(desktopNode))[CODEX].operation?.kind === 'SIGN_IN', 'desktop runs login');
    assert((await apiRows(node))[CODEX].operation?.state !== 'RUNNING', 'other node runs nothing');
    await shot('ARP-11b-remote-desktop-signing-in');
    await cancel(CODEX);
    await signIn(CODEX).click();
    await prompt(CODEX);
    await complete(CODEX);
    assert(await accounts(CODEX).getByTestId('account-email').innerText() === 'codex-own@example.invalid', 'remote identity');
    await shot('ARP-11c-remote-desktop-codex-signed-in');
    await signIn(GROK).click();
    await prompt(GROK);
    await cancel(GROK);

    // The same window bound to a node without a desktop browser: status only, nothing of the previous node kept.
    if (process.platform !== 'darwin' && process.platform !== 'win32') {
      await bindWindow('remote-probe-node', node.url);
      await waitFor('status-only note', async () => (await present('agent-runtimes-remote-note')) && (await text('agent-runtimes-remote-note')) === "Update these runtimes on that node's computer.", 20000);
      await waitFor('rows re-read', async () => (await rowState(AGY)) === 'up_to_date', 20000);
      assert(await page.locator('[data-testid$="-actions"] button').count() === 0, 'no action buttons after rebinding');
      assert(!await signIn(GROK).count(), 'no remote login after rebinding');
      await shot('ARP-11d-rebound-to-headless-node');
    }
  });

  await kase('ARP-12', 'zh-CN on a remote node with a desktop browser: note, sign-in and terminal in Chinese at 1440 px (table) and 739 px (stacked)', async () => {
    await page.evaluate(() => localStorage.setItem('autobyteus.localization.preference-mode', 'zh-CN'));
    await open();
    await bindWindow('remote-desktop-probe-node', desktopNode.url);
    await waitFor('zh note', async () => (await present('agent-runtimes-remote-note')) && (await text('agent-runtimes-remote-note')) === '登录会在该节点的浏览器中打开，请在“电脑”标签页中完成。请在该节点所在的电脑上更新这些运行时。', 20000);
    await waitFor('rows', async () => (await rowState(AGY)) === 'up_to_date', 30000);
    for (const runtime of [CLAUDE, AGY, GROK]) assert(await signIn(runtime).innerText() === '登录', 'zh Sign in');
    await remoteGrok(true);
    await signIn(GROK).click();
    await prompt(GROK);
    assert((await layout()).columnsDisplay === 'grid', 'zh table at 1440');
    await shot('ARP-12a-zh-CN-remote-desktop-1440');
    for (const width of [739, 390]) {
      await page.setViewportSize({ width, height: 1100 });
      await sleep(400);
      const facts = await layout();
      await terminal(GROK).scrollIntoViewIfNeeded();
      await shot(`ARP-12b-zh-CN-remote-desktop-${width}-stacked`);
      assert(facts.columnsDisplay === 'none' && !facts.pageOverflowX && !facts.listOverflowX && facts.overlaps.length === 0, `zh ${width}: ${JSON.stringify(facts)}`);
      assert(await terminal(GROK).locator('.xterm-rows > div').count() === 8, 'terminal height');
    }
    await cancel(GROK);
    assert(await signIn(GROK).innerText() === '登录', 'zh Sign in after cancel');
    await page.setViewportSize({ width: 1440, height: 1100 });
    await page.evaluate(() => localStorage.setItem('autobyteus.localization.preference-mode', 'en'));
  });

  await kase('ARP-882', 'Own window: offer → signed-out refusal → retry → switch and check again (AC-001,011,012)', async () => {
    // Install only in this test node after its missing-runtime cases. The vendor source stub is already active.
    await fakes.set('grok-version', '1.0.116');
    await fs.mkdir(path.dirname(node.env.GROK_BUILD_COMMAND), { recursive: true });
    await fs.symlink(fakeCli, node.env.GROK_BUILD_COMMAND);
    await page.evaluate(() => localStorage.setItem('autobyteus.localization.preference-mode', 'en'));
    await open();
    const action = grokId('switch');
    const count = () => mutationsSent.filter(name => name === 'SwitchAgentRuntimeChannel').length;
    await waitFor('local offer', () => present(action));
    const status = await text(grokId('status'));
    const hint = await text(grokId('newer-channel'));
    assert(status === 'Up to date on the stable channel', status);
    assert(hint === 'Version 2.0.25 is on the unified channel.', hint);
    assert(await text(action) === 'Switch to 2.0.25' && count() === 0, 'local offer, no automatic switch');
    await shot('ARP-882-offer');
    await click(action);
    await waitFor('refusal and offer restored', async () => (await present(grokId('update-error'))) && (await present(action)));
    const refusal = await text(grokId('update-failed'));
    assert(refusal.includes("Couldn't switch. Version 1.0.116 is unchanged.") && refusal.includes('unknown channel "unified"'), refusal);
    assert(count() === 1 && await text(grokId('status')) === status, 'one mutation, status restored');
    await shot('ARP-882-refused');

    await fakes.set('grok-switch', 'succeed');
    await fakes.set('grok-switch-finish', 'wait');
    await click(action);
    let progress;
    try {
      await waitFor('switch progress', async () => (await present(grokId('progress')))
        && (await text(grokId('progress'))).includes('Installing Grok 2.0.25'));
      progress = await text(grokId('progress'));
      assert(await text(grokId('switching')) === 'Switching…' && progress.startsWith('grok update --channel unified'), progress);
      await shot('ARP-882-progress');
    } finally {
      await fakes.set('grok-switch-finish', 'complete');
    }
    await waitFor('success and refresh', async () => (await present(grokId('updated'))) && (await text(grokId('status'))) === 'Up to date');
    const result = await text(grokId('updated'));
    assert(result === 'Switched from 1.0.116 to 2.0.25.', result);
    assert(!(await present(action)) && !(await present(grokId('newer-channel'))), 'no stale offer');
    assert(count() === 2, 'one mutation per click');
    evidence.cases['ARP-882-channel'] = { status, hint, refusal, progress, successText: result, mutations: count() };
    await shot('ARP-882-switched');
  });

  await kase('ARP-498', 'Stay on Settings across a restart during Add, then check again and confirm pending cleanup', async () => {
    const list = accounts(CODEX);
    await list.getByTestId('account-add').click();
    await prompt(CODEX);
    const dir = path.join(node.dataRoot, 'agent-runtime-accounts', CODEX);
    const pending = (await fs.readdir(dir)).find(name => name.endsWith('.pending'));
    assert(pending, 'expected a pending Add');
    const before = graphqlResponses.length;
    await stop(node.process);
    await startNode(node);
    await waitFor('first poll after server restart', async () => graphqlResponses.slice(before).some(body => {
      try {
        const row = JSON.parse(body).data?.agentRuntimes?.find(r => r.runtimeKind === CODEX);
        return row?.operation === null && !row.checkInProgress && !row.installed;
      } catch { return false; }
    }), 30000);
    await terminal(CODEX).waitFor({ state: 'detached' });
    const check = locate('agent-runtimes-check-again');
    assert(await check.isEnabled(), 'an unread account must not disable Check again');
    await check.click();
    await waitFor('rechecked identity', async () => (await list.getByTestId('account-email').innerText()) === 'codex-own@example.invalid');
    assert(!existsSync(path.join(dir, pending)) && !existsSync(path.join(dir, pending.slice(0, -8))), 'no abandoned Add');
    await shot('ARP-498-restarted');
  });

  await kase('ARP-card', 'Same email, two workspaces: limit, Switch, Continue, second reset and removal',
    () => accountFailureCase({ page, node, fakes, frontendUrl, gql, accounts, prompt, complete, open, waitFor, assert, shot }));

  await kase('ARP-10', 'Only Settings and the private file carry emails; no terminal marker outside xterm (AC-011)', async () => {
    const secrets = [...await fakes.secrets(), ...await desktopFakes.secrets()];
    assert(secrets.includes('FAKE-SECRET-pty-prompt') && secrets.includes('codex-own@example.invalid'), 'markers actually emitted');
    const markers = [...secrets, 'FAKE-SECRET', Buffer.from('FAKE-SECRET-input').toString('base64')];
    const logFiles = [];
    const walk = async dir => {
      for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) await walk(full);
        else if (entry.isFile()) logFiles.push(full); // The running node's local control socket isn't a file.
      }
    };
    await walk(node.dataRoot);
    await walk(desktopNode.dataRoot);
    const sanitized = graphqlResponses.map(body => {
      try {
        const response = JSON.parse(body);
        for (const row of response.data?.agentRuntimes ?? []) for (const account of row.accounts) delete account.email;
        for (const identity of response.data?.agentRuntimeAccountIdentities ?? []) delete identity.email;
        return JSON.stringify(response);
      } catch { return body; }
    });
    const corpora = { page: await page.content(), graphqlResponses: sanitized.join('\n') };
    for (const name of ['backend', 'desktop-backend']) corpora[`${name}Stdout`] = await fs.readFile(path.join(outputDir, `${name}.log`), 'utf8');
    for (const file of logFiles) corpora[path.relative(ownedRoot, file)] = await fs.readFile(file, 'latin1');
    const hits = Object.entries(corpora).flatMap(([where, content]) => markers.filter(marker => {
      if ((where === 'page' || where.endsWith(path.join('agent-runtime-accounts', 'accounts.json'))) && marker.endsWith('@example.invalid')) return false;
      return content.includes(marker);
    }).map(marker => `${where}: ${marker}`));
    evidence.cases['ARP-10-scan'] = { markers: markers.length, graphqlResponses: graphqlResponses.length, dataFiles: logFiles.length, hits };
    assert(graphqlResponses.length > 20, 'responses captured');
    assert(graphqlResponses.some(body => body.includes('"agentRuntimeSignInBrowserAvailable":true')), 'responses from the desktop node captured');
    assert(hits.length === 0, `secrets found: ${hits.join('; ')}`);
  });

  evidence.apiAtEnd = await apiRows(node);
  evidence.result = Object.values(evidence.cases).filter(entry => entry && entry.result).every(entry => entry.result === 'Pass' || entry.result === 'Not applicable') && !evidence.browserErrors.length ? 'Pass' : 'Fail';
} catch (error) {
  evidence.error = error.stack || error.message;
  console.error(error);
} finally {
  evidence.cleanup.browser = browser ? await browser.close().then(() => 'closed', e => e.message) : 'not-started';
  evidence.cleanup.frontend = await stop(frontend).catch(e => e.message);
  evidence.cleanup.backend = await stop(node?.process).catch(e => e.message);
  evidence.cleanup.desktopBackend = await stop(desktopNode?.process).catch(e => e.message);
  if (ownedRoot) evidence.cleanup.tempRoot = await fs.rm(ownedRoot, { recursive: true, force: true }).then(() => 'removed', e => e.message);
  evidence.finishedAt = new Date().toISOString();
  await fs.mkdir(outputDir, { recursive: true });
  await fs.writeFile(path.join(outputDir, 'result.json'), JSON.stringify(evidence, null, 2));
  console.log(`Result: ${evidence.result} (${outputDir}/result.json)`);
  process.exitCode = evidence.result === 'Pass' ? 0 : 1;
}
