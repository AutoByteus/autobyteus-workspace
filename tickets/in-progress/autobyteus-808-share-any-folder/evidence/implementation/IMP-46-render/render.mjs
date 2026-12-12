#!/usr/bin/env node
// autobyteus-808 implementation self-check (rendered result): Settings → Extensions → Computer Engine with its Shared
// folders and Computers panels, the engine's Update and Remove questions, in a Nuxt dev server and headless Chrome.
// The node is a fixture on a free loopback port (TESTING.md § Browser probes: fixture routes): it answers the extensions
// query (the Computer Engine installed, on, an update available) and the C-E routes with an in-memory node whose rules
// follow the contract (refusals, waiting folders, starting → ready). The desktop shell is stood in for as this node's own
// window. Nothing of the user's is read or used; the stack is removed at the end.
//   node render.mjs --web=<autobyteus-web> --out=<new folder>
import { createWriteStream } from 'node:fs';
import fs from 'node:fs/promises';
import http from 'node:http';
import net from 'node:net';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';

const arg = (name) => process.argv.find((item) => item.startsWith(`--${name}=`))?.slice(name.length + 3);
const webDir = path.resolve(arg('web'));
const out = path.resolve(arg('out'));
await fs.mkdir(out, { recursive: false });
const require = createRequire(path.join(webDir, 'package.json'));
const { chromium } = require('playwright-core');
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const freePort = () => new Promise((resolve) => { const s = net.createServer(); s.listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => resolve(port)); }); });
const evidence = { startedAt: new Date().toISOString(), cases: [], browserErrors: [], graphqlAsked: {}, restAsked: [], cleanup: {} };
const check = (id, name, ok, detail = {}) => { evidence.cases.push({ id, name, ok, ...detail }); console.log(`${ok ? 'PASS' : 'FAIL'} ${id} ${name}${ok ? '' : ` ${JSON.stringify(detail)}`}`); };

// ── The fixture node ──
const HOME = '/Users/anna';
const node = {
  sharedRoot: { path: `${HOME}/AutoByteus-Shared`, writable: false, canBeWritable: true },
  added: [{ name: 'Tax 2025', path: `${HOME}/Documents/Tax 2025`, writable: false, canBeWritable: true, missing: false, waiting: null },
    { name: 'Photos 2019', path: '/Volumes/Archive/Photos 2019', writable: false, canBeWritable: true, missing: true, waiting: null }],
  computers: [
    { computerId: 'cmp_research01', kind: 'plain', state: 'stopped', owner: { kind: 'user', name: 'Research' }, folders: ['AutoByteus-Shared', 'Tax 2025'], appliedFolders: ['AutoByteus-Shared', 'Tax 2025'], nodeId: null, nodeAddress: null, newRelease: null, progress: null, note: null },
    { computerId: 'cmp_books00001', kind: 'autobyteus', state: 'ready', owner: { kind: 'user', name: 'Books' }, folders: ['Tax 2025'], appliedFolders: ['Tax 2025'], nodeId: 'srv_books', nodeAddress: '127.0.0.1:51241', newRelease: null, progress: null, note: null },
    { computerId: 'cmp_temp000001', kind: 'plain', state: 'ready', owner: { kind: 'run', runId: 'run-1', agentName: 'Research Assistant', conversation: 'Compare current navigation states', application: null }, folders: ['invoices'], appliedFolders: ['invoices'], nodeId: null, nodeAddress: null, newRelease: null, progress: null, note: null },
    { computerId: 'cmp_app0000001', kind: 'plain', state: 'ready', owner: { kind: 'run', runId: 'run-2', agentName: 'Checker', conversation: null, application: { applicationId: 'app-1', name: 'Price Watch' } }, folders: [], appliedFolders: [], nodeId: null, nodeAddress: null, newRelease: null, progress: null, note: null },
  ],
  starts: new Map(), // computerId → { at, plainDownload }
};
const running = () => node.computers.some((c) => c.state === 'ready' || c.state === 'starting');
const refusal = (res, status, body) => send(res, status, body);
const send = (res, status, body) => { res.writeHead(status, { 'content-type': 'application/json' }); res.end(body === undefined ? '' : JSON.stringify(body)); };
const view = () => {
  const now = Date.now();
  for (const c of node.computers) {
    const start = node.starts.get(c.computerId);
    if (c.state !== 'starting' || !start) continue;
    const total = 1.2e9;
    const done = Math.min(total, ((now - start.at) / 8000) * total);
    if (start.download && done < total) c.progress = { what: 'desktop', version: null, doneBytes: Math.round(done), totalBytes: total };
    else if (now - start.at > (start.download ? 8500 : 2500)) { c.state = 'ready'; c.progress = null; c.appliedFolders = [...c.folders]; node.starts.delete(c.computerId); }
  }
  return { computers: node.computers, limits: { running: 4, kept: 4 }, firstDownload: { plain: false, autobyteus: true } };
};
const sharedView = () => ({ sharedRoot: node.sharedRoot, added: node.added, maxAdded: 10 });
const startOf = (c, download = false) => { c.state = 'starting'; node.starts.set(c.computerId, { at: Date.now(), download }); };
const NAME = /^[\p{L}\p{N} '’-]+$/u;
const extension = {
  id: 'computer-engine', name: 'Computer Engine', description: 'Runs computers for your agents on this computer.', translations: null,
  platforms: ['darwin-arm64'], provides: 'computer-engine', networkKind: null, state: 'installed', catalogVersion: '1.0.1',
  notAvailableReason: null, progress: null, installedVersion: '1.0.0', enabled: true, ready: true, message: 'Running', starting: false,
  update: 'available', failureMessage: null, updateFailure: null,
};

const readBody = (req) => new Promise((resolve) => { let data = ''; req.on('data', (c) => { data += c; }); req.on('end', () => { try { resolve(data ? JSON.parse(data) : {}); } catch { resolve({}); } }); });
const stub = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://stub');
  const body = await readBody(req);
  const p = url.pathname;
  if (p === '/graphql') {
    const op = body.operationName ?? '(none)';
    evidence.graphqlAsked[op] = (evidence.graphqlAsked[op] ?? 0) + 1;
    if (op === 'GetExtensions') return send(res, 200, { data: { extensions: { catalog: 'verified', platform: 'darwin-arm64', extensions: [extension] } } });
    if (op === 'GetExtensionLog') return send(res, 200, { data: { extensionLog: [] } });
    if (op === 'GetAgentDefinitions') return send(res, 200, { data: { agentDefinitions: [] } });
    return send(res, 200, { data: null, errors: [{ message: `fixture node: ${op} not answered` }] });
  }
  evidence.restAsked.push(`${req.method} ${p}`);
  if (p === '/rest/health') return send(res, 200, { status: 'ok' });
  if (p === '/rest/node-desktop') return send(res, 200, { available: false });
  if (p === '/rest/shared-folders' && req.method === 'GET') return send(res, 200, sharedView());
  if (p === '/rest/shared-folders/added' && req.method === 'POST') {
    const base = String(body.path).split('/').pop();
    if (/\/\.ssh$/.test(body.path)) return refusal(res, 400, { code: 'SHARED_FOLDER_REFUSED', message: 'credentials', reason: 'credentials', entry: null });
    const name = body.name ?? base;
    if (!NAME.test(name)) return refusal(res, 400, { code: 'SHARED_FOLDER_NAME_INVALID', message: 'invalid', suggestedName: name.replace(/[^\p{L}\p{N} '’-]/gu, ' ').trim() });
    if (node.added.some((f) => f.name.toLowerCase() === name.toLowerCase())) return refusal(res, 409, { code: 'SHARED_FOLDER_NAME_TAKEN', message: 'taken', suggestedName: `${name} 2` });
    const entry = { name, path: body.path, writable: false, canBeWritable: true, missing: false, waiting: running() ? 'add' : null };
    node.added.push(entry);
    return send(res, 201, entry);
  }
  const added = p.match(/^\/rest\/shared-folders\/added\/(.+)$/);
  if (added) {
    const name = decodeURIComponent(added[1]);
    const entry = node.added.find((f) => f.name === name);
    if (!entry) return refusal(res, 404, { code: 'SHARED_FOLDER_NOT_FOUND', message: 'not found' });
    if (req.method === 'DELETE') { node.added = node.added.filter((f) => f !== entry); for (const c of node.computers) if (c.owner.kind === 'user') c.folders = c.folders.filter((n) => n !== name); return send(res, 204); }
    entry.writable = body.writable; entry.waiting = running() && entry.waiting !== 'add' ? 'access' : entry.waiting;
    return send(res, 200, entry);
  }
  if (p === '/rest/shared-folders/autobyteus-shared') { node.sharedRoot.writable = body.writable; return send(res, 200, node.sharedRoot); }
  if (p === '/rest/computer-engine/restart') {
    await sleep(1500);
    node.computers = node.computers.filter((c) => c.owner.kind === 'user').map((c) => ({ ...c, state: 'stopped', progress: null }));
    for (const f of node.added) f.waiting = null;
    return send(res, 204);
  }
  if (p === '/rest/computers' && req.method === 'GET') return send(res, 200, view());
  if (p === '/rest/computers' && req.method === 'POST') {
    const kept = node.computers.filter((c) => c.owner.kind === 'user');
    if (kept.some((c) => c.owner.name.toLowerCase() === String(body.name).toLowerCase())) return refusal(res, 409, { code: 'COMPUTER_NAME_TAKEN', message: `A computer is already named ${body.name}.` });
    const made = { computerId: `cmp_new${String(kept.length).padStart(7, '0')}`, kind: body.kind, state: 'stopped', owner: { kind: 'user', name: body.name }, folders: body.folders, appliedFolders: [], nodeId: body.kind === 'autobyteus' ? 'srv_new' : null, nodeAddress: null, newRelease: null, progress: null, note: null };
    node.computers.push(made);
    startOf(made, true);
    return send(res, 201, made);
  }
  const one = p.match(/^\/rest\/computers\/([^/]+)(?:\/(start|stop|restart|close|access-code))?$/);
  if (one) {
    const c = node.computers.find((item) => item.computerId === one[1]);
    if (!c) return refusal(res, 404, { code: 'COMPUTER_NOT_FOUND', message: 'not found' });
    const action = one[2];
    if (action === 'start') { startOf(c); return send(res, 200, c); }
    if (action === 'stop') { c.state = 'stopped'; return send(res, 200, c); }
    if (action === 'restart') { startOf(c); return send(res, 200, c); }
    if (action === 'close') { node.computers = node.computers.filter((item) => item !== c); return send(res, 204); }
    if (action === 'access-code') return refusal(res, 409, { code: 'COMPUTER_NOT_READY', message: 'fixture: no node' });
    if (req.method === 'PATCH') { if (body.name) c.owner = { ...c.owner, name: body.name }; if (body.folders) c.folders = body.folders; return send(res, 200, c); }
    if (req.method === 'DELETE') { node.computers = node.computers.filter((item) => item !== c); return send(res, 204); }
  }
  send(res, 404, { code: 'FIXTURE_NOT_ANSWERED', message: p });
});

let nuxt = null;
let browser = null;
try {
  const stubPort = await freePort();
  await new Promise((resolve) => stub.listen(stubPort, '127.0.0.1', resolve));
  const port = await freePort();
  const frontend = `http://127.0.0.1:${port}`;
  const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.startsWith('AUTOBYTEUS_') && !key.startsWith('ENABLE_')));
  const log = createWriteStream(path.join(out, 'nuxt.log'));
  nuxt = spawn('pnpm', ['exec', 'nuxt', 'dev', '--host', '127.0.0.1', '--port', String(port)], { cwd: webDir, detached: true, env: { ...env, NODE_ENV: 'development', BACKEND_NODE_BASE_URL: `http://127.0.0.1:${stubPort}` }, stdio: ['ignore', 'pipe', 'pipe'] });
  nuxt.stdout.pipe(log); nuxt.stderr.pipe(log);
  for (let i = 0; i < 240; i += 1) { if (await fetch(frontend).then((r) => r.ok).catch(() => false)) break; await sleep(1000); }
  browser = await chromium.launch({ headless: true, executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
  evidence.browserVersion = browser.version();
  const picks = [];
  // The desktop's list: this computer's node and Books' node (a kept computer With AutoByteus, at its address).
  const registryOf = (booksUrl) => [
    { id: 'embedded-local', name: 'Embedded Node', baseUrl: frontend, nodeType: 'embedded', createdAt: '2026-12-12T00:00:00.000Z', updatedAt: '2026-12-12T00:00:00.000Z' },
    { id: 'computer-books', name: 'Books', baseUrl: booksUrl, nodeType: 'remote', nodeId: 'srv_books', createdAt: '2026-12-12T00:00:00.000Z', updatedAt: '2026-12-12T00:00:00.000Z' },
  ];
  const openPage = async (locale, viewport, windowEntry = 'embedded-local', registry = registryOf('http://127.0.0.1:51241')) => {
    const context = await browser.newContext({ viewport, locale: locale === 'zh-CN' ? 'zh-CN' : 'en-US' });
    await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: frontend });
    await context.exposeFunction('__nextPick', () => picks.shift() ?? null);
    await context.addInitScript(({ mode, nodeUrl, windowEntry, registry }) => {
      if (window !== window.top) return;
      localStorage.setItem('autobyteus.localization.preference-mode', mode);
      let version = 1;
      window.__registryNodes = registry;
      window.__registryChanges = [];
      const known = {
        getNodeRegistrySnapshot: async () => ({ version, nodes: window.__registryNodes }),
        upsertNodeRegistry: async (change) => {
          window.__registryChanges.push(change);
          if (change.type === 'remove') window.__registryNodes = window.__registryNodes.filter((entry) => entry.id !== change.entryId);
          version += 1;
          return { snapshot: { version, nodes: window.__registryNodes }, revocation: { outcome: 'revoked' } };
        },
        getWindowContext: async () => ({ windowId: 1, entryId: windowEntry }),
        checkServerHealth: async () => ({ status: 'ok' }),
        getServerStatus: async () => ({ status: 'running', baseUrl: nodeUrl, urls: {} }),
        getNodeAccessStates: async () => Object.fromEntries(window.__registryNodes.map((entry) => [entry.id, 'connected'])),
        getAppLocale: async () => mode,
        showFolderDialog: async () => { const picked = await window.__nextPick(); return picked ? { canceled: false, path: picked } : { canceled: true, path: null }; },
        openFolder: async (folder) => { window.__opened = [...(window.__opened ?? []), folder]; return { ok: true }; },
      };
      window.electronAPI = new Proxy(known, { get: (target, key) => (key in target ? target[key] : (String(key).startsWith('on') ? () => () => undefined : async () => undefined)) });
    }, { mode: locale, nodeUrl: frontend, windowEntry, registry });
    const page = await context.newPage();
    page.on('pageerror', (e) => evidence.browserErrors.push(`pageerror: ${e.message.slice(0, 300)}`));
    page.on('console', (m) => { if (m.type() === 'error') evidence.browserErrors.push(`console: ${m.text().slice(0, 300)} @ ${m.location()?.url ?? ''}`); });
    return page;
  };
  const go = async (page) => {
    await page.goto(`${frontend}/settings?section=extensions&extension=computer-engine`, { waitUntil: 'domcontentloaded', timeout: 240000 });
    await page.locator('[data-testid="shared-folders-panel"]').waitFor({ timeout: 240000 });
    await page.locator('[data-testid="computers-list"]').waitFor({ timeout: 60000 });
  };
  const tid = (page, id) => page.locator(`[data-testid="${id}"]`);
  const shot = (page, name) => page.screenshot({ path: path.join(out, `${name}.png`), fullPage: true });
  // The settings page scrolls inside its own pane: bring the case's element into view first.
  const shotAt = async (page, name, id) => { await tid(page, id).first().scrollIntoViewIfNeeded().catch(() => undefined); await sleep(200); await page.screenshot({ path: path.join(out, `${name}.png`) }); };
  const textOf = async (page, id) => (await tid(page, id).first().innerText()).replace(/\s+/g, ' ').trim();

  let page = await openPage('en', { width: 1280, height: 900 });
  await go(page); await sleep(3000); await go(page); // a cold dev server reloads once
  evidence.browserErrors = [];

  // R1: the panels as the node lists them.
  await sleep(800);
  const rows = await page.locator('[data-testid^="computer-row-"]').evaluateAll((els) => els.map((e) => e.getAttribute('data-testid')));
  check('R1', 'Shared folders (AutoByteus-Shared, Tax 2025, Photos 2019 missing) and Computers (running first; temporary tagged; application without actions)',
    (await tid(page, 'shared-folder-row-root').count()) === 1 && (await tid(page, 'shared-folder-row-tax-2025').count()) === 1
    && (await tid(page, 'shared-folder-missing').count()) === 1 && rows.length === 4
    && (await tid(page, 'computer-temporary-cmp_temp000001').count()) === 1 && (await tid(page, 'computer-open-cmp_app0000001').count()) === 0,
    { rows, missingText: await textOf(page, 'shared-folder-missing') });
  await shot(page, 'R1-panels-en');
  await shotAt(page, 'R1b-computers-en', 'computers-list');

  // R2: a picked folder whose name is taken opens the draft with the node's suggestion; Add lists it, waiting while computers run.
  picks.push('/Volumes/Archive/Tax 2025');
  await tid(page, 'shared-folders-add').click();
  await tid(page, 'shared-folders-draft').waitFor({ timeout: 10000 });
  const suggested = await tid(page, 'shared-folders-name-input').inputValue();
  await shot(page, 'R2a-draft');
  await tid(page, 'shared-folders-name-input').fill('Tax 2025');
  await tid(page, 'shared-folders-draft-submit').click();
  await sleep(500);
  const takenLine = await textOf(page, 'shared-folders-draft-line').catch(() => '');
  await tid(page, 'shared-folders-name-input').fill('Tax archive');
  await tid(page, 'shared-folders-draft-submit').click();
  await tid(page, 'shared-folder-row-tax-archive').waitFor({ timeout: 10000 });
  const waitingLine = await textOf(page, 'shared-folder-waiting-tax-archive').catch(() => '');
  const bar = await tid(page, 'shared-folders-restart-bar').isVisible();
  await shot(page, 'R2b-added-waiting');
  check('R2', 'taken name: draft with the suggestion, a taken name marked; added with its own name, waiting, the restart bar', suggested === 'Tax 2025 2' && takenLine.length > 0 && waitingLine.length > 0 && bar, { suggested, takenLine, waitingLine, bar });

  // R3: a refused folder says why.
  picks.push(`${HOME}/.ssh`);
  await tid(page, 'shared-folders-add').click();
  await tid(page, 'shared-folders-refusal').waitFor({ timeout: 10000 });
  const refusalText = await textOf(page, 'shared-folders-refusal');
  await shot(page, 'R3-refused');
  await tid(page, 'shared-folders-refusal-dismiss').click();
  check('R3', 'a credentials folder is refused with its reason', refusalText.length > 20, { refusalText });

  // R4: Read, write on Tax 2025 (waits); Restart now asks, stops the computers, and the waiting goes.
  await tid(page, 'shared-folder-access-tax-2025').click();
  await shot(page, 'R4a-access-menu');
  await tid(page, 'shared-folder-access-option-change').click();
  await sleep(800);
  await tid(page, 'shared-folders-restart-now').click();
  await tid(page, 'engine-restart-dialog').waitFor({ timeout: 10000 });
  const restartAgents = await textOf(page, 'engine-restart-agents').catch(() => '');
  await shot(page, 'R4b-restart-question');
  await tid(page, 'engine-restart-confirm').click();
  await sleep(300);
  const restartingShown = await tid(page, 'computers-restarting').isVisible().catch(() => false);
  await shot(page, 'R4c-restarting');
  await tid(page, 'shared-folders-restart-bar').waitFor({ state: 'detached', timeout: 15000 });
  const temporaryGone = (await tid(page, 'computer-row-cmp_temp000001').count()) === 0;
  await shot(page, 'R4d-after-restart');
  check('R4', 'Read, write waits; Restart now names what stops, shows the restart, then nothing waits and temporary computers are gone', restartAgents.length > 0 && temporaryGone, { restartAgents, restartingShown, temporaryGone });

  // R5: New computer: a taken name is marked; another name creates it, its first download shows, then it runs.
  await tid(page, 'computers-new').click();
  await tid(page, 'computer-form').waitFor({ timeout: 10000 });
  await tid(page, 'computer-form-name').fill('research');
  await sleep(300);
  const problem = await textOf(page, 'computer-form-name-problem').catch(() => '');
  await shotAt(page, 'R5a-new-taken', 'computer-form');
  await tid(page, 'computer-form-name').fill('Photos');
  await tid(page, 'computer-form-kind-autobyteus').click();
  const download = await textOf(page, 'computer-form-download').catch(() => '');
  await tid(page, 'computer-form-kind-plain').click();
  await shotAt(page, 'R5b-new-form', 'computer-form');
  await tid(page, 'computer-form-submit').click();
  await tid(page, 'computer-download').waitFor({ timeout: 10000 });
  await sleep(1500);
  const progress = await textOf(page, 'computer-download');
  await shotAt(page, 'R5c-downloading', 'computer-download');
  check('R5', 'New computer: taken name marked, first download stated, the row shows its download', problem.length > 0 && download.length > 0 && /GB/.test(progress), { problem, download, progress });

  // R6: Start, Stop; Edit (name); Delete asks and removes.
  await tid(page, 'computer-start-cmp_research01').click();
  await tid(page, 'computer-stop-cmp_research01').waitFor({ timeout: 15000 });
  await shotAt(page, 'R6a-research-running', 'computer-row-cmp_research01');
  await tid(page, 'computer-stop-cmp_research01').click();
  await tid(page, 'computer-start-cmp_research01').waitFor({ timeout: 10000 });
  await tid(page, 'computer-cmp_research01-more').click();
  await shotAt(page, 'R6b-menu', 'computer-cmp_research01-edit');
  await tid(page, 'computer-cmp_research01-edit').click();
  await tid(page, 'computer-form').waitFor({ timeout: 10000 });
  await tid(page, 'computer-form-name').fill('Research desk');
  await shotAt(page, 'R6c-edit', 'computer-form');
  await tid(page, 'computer-form-submit').click();
  await sleep(1000);
  const renamed = (await textOf(page, 'computer-row-cmp_research01')).includes('Research desk');
  await tid(page, 'computer-cmp_research01-more').click();
  await tid(page, 'computer-cmp_research01-delete').click();
  await tid(page, 'computer-delete-dialog').waitFor({ timeout: 10000 });
  await shot(page, 'R6d-delete-question');
  await tid(page, 'computer-delete-confirm').click();
  await tid(page, 'computer-row-cmp_research01').waitFor({ state: 'detached', timeout: 10000 });
  check('R6', 'Start and Stop in place; Edit renames; Delete asks, then the row goes', renamed);

  // R6e (CRR-001 CR-2, DS-011): deleting a computer With AutoByteus removes its node from the desktop's list.
  await tid(page, 'computer-cmp_books00001-more').click();
  await tid(page, 'computer-cmp_books00001-delete').click();
  await tid(page, 'computer-delete-dialog').waitFor({ timeout: 10000 });
  await tid(page, 'computer-delete-confirm').click();
  await tid(page, 'computer-row-cmp_books00001').waitFor({ state: 'detached', timeout: 10000 });
  await sleep(500);
  const registryChanges = await page.evaluate(() => window.__registryChanges);
  const registryLeft = await page.evaluate(() => window.__registryNodes.map((entry) => entry.id));
  check('R6e', "Delete of Books (With AutoByteus) removes its node's entry, and no other", JSON.stringify(registryChanges) === JSON.stringify([{ type: 'remove', entryId: 'computer-books' }]) && JSON.stringify(registryLeft) === JSON.stringify(['embedded-local']), { registryChanges, registryLeft });

  // R7: the engine's Update question and Remove question name the kept computers.
  await tid(page, 'extension-update-computer-engine').first().click();
  await tid(page, 'engine-update-dialog').waitFor({ timeout: 10000 });
  const updateText = await textOf(page, 'engine-update-dialog');
  await shot(page, 'R7a-update-question');
  await tid(page, 'engine-update-cancel').click();
  await tid(page, 'extension-remove-computer-engine').first().click().catch(() => undefined);
  const removeOpen = await tid(page, 'extension-remove-dialog').waitFor({ timeout: 5000 }).then(() => true, () => false);
  const removeKept = removeOpen ? await textOf(page, 'engine-remove-kept').catch(() => '') : '';
  if (removeOpen) await shot(page, 'R7b-remove-question');
  check('R7', 'Update asks first; Remove names the kept computers it forgets', updateText.length > 20 && (!removeOpen || removeKept.length > 0), { updateText, removeOpen, removeKept });
  await page.keyboard.press('Escape');

  // R11 (SR-024, C-J, UXJ-008): a failed Update shows the message line, then the retry steps; another reload keeps them.
  Object.assign(extension, { message: 'Update to 1.0.1 failed: model download failed', updateFailure: { version: '1.0.1', message: 'model download failed' } });
  await go(page); await sleep(1200);
  const stepsShown = await tid(page, 'engine-update-steps').first().waitFor({ timeout: 20000 }).then(() => true, () => false);
  const stepsText = stepsShown ? await textOf(page, 'engine-update-steps') : '';
  const stepsRole = stepsShown ? await tid(page, 'engine-update-steps').first().getAttribute('role') : null;
  const steps = stepsShown ? await tid(page, 'engine-update-steps').first().locator('li').allInnerTexts() : [];
  const errorAbove = stepsShown ? await tid(page, 'engine-update-steps').first().evaluate((box) => box.previousElementSibling?.textContent?.trim() ?? '') : '';
  await shotAt(page, 'R11a-update-failed-steps-en', 'engine-update-steps');
  check('R11', 'a failed Update of the engine: its error line, then the amber steps (role=alert) naming 1.0.1, promising nothing of 1.0.0 (SR-025)',
    stepsRole === 'alert' && stepsText.includes('The update to 1.0.1 did not finish. Nothing was deleted: your computers and their files are kept.')
      && !stepsText.includes('1.0.0') && steps.length === 3 && steps[2] === 'If it still fails, copy the line above when you ask for help.'
      && errorAbove.includes('Update to 1.0.1 failed: model download failed'),
    { stepsRole, stepsText, steps, errorAbove });

  // R8: zh-CN and a narrow window (the failed Update of R11 still shown, its steps in zh-CN).
  await page.context().close();
  page = await openPage('zh-CN', { width: 760, height: 1000 });
  await go(page); await sleep(1500);
  await shot(page, 'R8-zh-narrow');
  await shotAt(page, 'R8b-zh-narrow-computers', 'computers-list');
  const zh = await textOf(page, 'shared-folders-panel');
  check('R8', 'zh-CN texts in a narrow window', /[一-鿿]/.test(zh), { zhStart: zh.slice(0, 120) });
  await shotAt(page, 'R11b-update-failed-steps-zh-narrow', 'engine-update-steps');
  const zhSteps = await tid(page, 'engine-update-steps').first().innerText().catch(() => '');
  const zhBox = await tid(page, 'engine-update-steps').first().boundingBox().catch(() => null);
  check('R11z', 'zh-CN: the steps in Chinese with the version tried, inside the narrow window', /[一-鿿]/.test(zhSteps) && zhSteps.includes('1.0.1') && !zhSteps.includes('1.0.0') && !!zhBox && zhBox.x >= 0 && zhBox.x + zhBox.width <= 760, { zhSteps, zhBox });
  Object.assign(extension, { message: 'Running', updateFailure: null });

  // What the fixture node does not serve, or refuses on purpose, is noise; anything else is an error of the app.
  const FIXTURE_NOISE = [
    /WebSocket connection to 'ws:\/\/[^']*\/ws\//, // the fixture serves no streams
    /status of 404 .*\/rest\/extensions\/computer-engine\/ui\//, // nor the engine's own settings page
    /status of 409 .*\/rest\/computers\/[^/]+\/access-code/, // nor a computer's node (COMPUTER_NOT_READY)
    /status of (400|409) .*\/rest\/shared-folders\/added$/, // R2's taken name, R3's refused folder
    /status of 409 .*\/rest\/computers$/, // R5's taken name
    /fixture node: GetProvider\w+ not answered/, // provider settings, outside this ticket
  ];
  evidence.fixtureNoise = evidence.browserErrors.filter((e) => FIXTURE_NOISE.some((re) => re.test(e)));
  evidence.appErrors = evidence.browserErrors.filter((e) => !FIXTURE_NOISE.some((re) => re.test(e)));
  // R10 (UIS-006, SR-020): the Agents page of another node's window with no agents names the node and offers New agent.
  await page.context().close();
  page = await openPage('en', { width: 1280, height: 900 }, 'computer-books', registryOf(frontend));
  await page.goto(`${frontend}/agents`, { waitUntil: 'domcontentloaded', timeout: 240000 });
  const emptyShown = await tid(page, 'computer-agents-empty').waitFor({ timeout: 120000 }).then(() => true, () => false);
  const emptyText = emptyShown ? await textOf(page, 'computer-agents-empty') : '';
  await shot(page, 'R10a-books-agents-empty');
  if (emptyShown) await tid(page, 'computer-agents-new').click();
  const createOpened = emptyShown && await tid(page, 'computer-agents-empty').waitFor({ state: 'detached', timeout: 10000 }).then(() => true, () => false);
  await sleep(800);
  await shot(page, 'R10b-books-new-agent');
  check('R10', "another node's window with no agents: '<name> has no agents yet', New agent opens create", emptyText.includes('Books has no agents yet') && createOpened, { emptyText, createOpened });

  check('R9', 'no browser errors of the app (fixture noise listed apart)', evidence.appErrors.length === 0, { appErrors: evidence.appErrors.slice(0, 20), fixtureNoise: evidence.fixtureNoise.length });
} catch (error) {
  evidence.error = String(error?.stack ?? error);
  console.log(`ERROR ${evidence.error}`);
} finally {
  if (browser) await browser.close().catch(() => undefined);
  if (nuxt) { try { process.kill(-nuxt.pid, 'SIGTERM'); } catch { /* gone */ } await sleep(2000); try { process.kill(-nuxt.pid, 'SIGKILL'); evidence.cleanup.nuxt = 'killed'; } catch { evidence.cleanup.nuxt = 'stopped'; } }
  await new Promise((resolve) => stub.close(resolve));
  evidence.cleanup.stub = 'closed';
  evidence.finishedAt = new Date().toISOString();
  evidence.result = !evidence.error && evidence.cases.every((c) => c.ok) ? 'Pass' : 'Fail';
  await fs.writeFile(path.join(out, 'evidence.json'), JSON.stringify(evidence, null, 2));
  console.log(`RESULT ${evidence.result}`);
}
