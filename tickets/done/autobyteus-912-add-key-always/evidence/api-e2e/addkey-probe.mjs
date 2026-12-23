// autobyteus-912 temporary browser probe (E2E-01 to E2E-07). Two built nodes with their own data folders and vaults,
// the worktree's `nuxt dev`, headless Chrome and made-up keys. Run from anywhere:
//   node addkey-probe.mjs --worktree=<worktree> --out=<new folder> --browser=<chrome> [--cases=E2E-01,...]
import { spawn, execFileSync } from 'node:child_process';
import { createWriteStream, existsSync } from 'node:fs';
import fs from 'node:fs/promises';
import http from 'node:http';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const arg = (name, fallback) => process.argv.find((item) => item.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const worktree = arg('worktree');
const out = path.resolve(arg('out'));
const chrome = arg('browser');
const wanted = (arg('cases') ?? 'E2E-01,E2E-02,E2E-03,E2E-04,E2E-05,E2E-06').split(',');
const webDir = path.join(worktree, 'autobyteus-web');
const serverDir = path.join(worktree, 'autobyteus-server-ts');
const here = path.dirname(fileURLToPath(import.meta.url));
const { attachToBrowserContext, attachToProbeProcess, redactCredentials, withNodeCredential } =
  await import(pathToFileURL(path.join(webDir, 'tests/e2e/fixtures/probe-node-access.mjs')).href);
attachToProbeProcess();
const { chromium } = createRequire(path.join(webDir, 'package.json'))('playwright-core');

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const redact = (text) => redactCredentials(String(text)).replace(/vak_[A-Za-z0-9_-]{10,}/g, 'vak_…');
const progress = (id, event, result = '', note = '') => execFileSync(path.join(here, 'progress-row.sh'), [id, event, result, note]);
const freePort = () => new Promise((resolve) => { const s = net.createServer(); s.listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => resolve(port)); }); });
const until = async (what, fn, ms = 90_000) => {
  const end = Date.now() + ms; let last;
  while (Date.now() < end) { try { const v = await fn(); if (v) return v; } catch (error) { last = error; } await sleep(150); }
  throw new Error(`timed out: ${what}${last ? ` (${last.message})` : ''}`);
};

const evidence = { startedAt: new Date().toISOString(), commit: execFileSync('git', ['-C', worktree, 'rev-parse', '--short', 'HEAD']).toString().trim(), cases: {}, browserErrors: [], cleanup: {} };
const children = [];
const spawnLogged = (command, args, cwd, env, log) => {
  const stream = createWriteStream(log);
  const child = spawn(command, args, { cwd, env, detached: true, stdio: ['ignore', 'pipe', 'pipe'] });
  child.stdout.pipe(stream); child.stderr.pipe(stream); children.push(child);
  return child;
};
const stopChild = async (child) => {
  if (!child || child.exitCode !== null || child.signalCode !== null) return 'exited';
  try { process.kill(-child.pid, 'SIGTERM'); } catch { /* gone */ }
  await Promise.race([new Promise((r) => child.once('close', r)), sleep(8000)]);
  if (child.exitCode === null && child.signalCode === null) { try { process.kill(-child.pid, 'SIGKILL'); } catch { /* gone */ } await sleep(1000); }
  return 'stopped';
};

await fs.mkdir(out, { recursive: true });
const root = await fs.mkdtemp(path.join(os.tmpdir(), 'ab912-probe-'));
const logs = path.join(root, 'logs'); await fs.mkdir(logs);
let browser, fake;
const fakeState = { delayMs: 0, hits: 0 };

try {
  if (!existsSync(path.join(serverDir, 'dist/app.js'))) throw new Error('server not built');
  // A local OpenAI-compatible endpoint: Qwen's key check and a custom provider ask it for its models.
  fake = http.createServer((req, res) => {
    fakeState.hits += 1;
    setTimeout(() => { res.writeHead(200, { 'content-type': 'application/json' }); res.end(JSON.stringify({ object: 'list', data: [{ id: 'fake-model', object: 'model' }] })); }, fakeState.delayMs);
  });
  await new Promise((r) => fake.listen(0, '127.0.0.1', r));
  const fakeUrl = `http://127.0.0.1:${fake.address().port}/v1`;

  const frontPort = await freePort();
  const frontendUrl = `http://127.0.0.1:${frontPort}`;
  const node = async (name) => {
    const port = await freePort();
    const url = `http://127.0.0.1:${port}`;
    const data = path.join(root, name);
    for (const folder of ['logs', 'memory', 'temp_workspace']) await fs.mkdir(path.join(data, folder), { recursive: true });
    await fs.writeFile(path.join(data, '.env'), `APP_ENV=development\nAUTOBYTEUS_SERVER_HOST=${url}\n`);
    const env = { ...process.env, APP_ENV: 'development', AUTOBYTEUS_SERVER_HOST: url, AUTOBYTEUS_ALLOWED_ORIGINS: frontendUrl, AUTOBYTEUS_TEMP_WORKSPACE_DIR: path.join(data, 'temp_workspace') };
    delete env.AUTOBYTEUS_TEST_VAULT;
    const child = spawnLogged(process.execPath, [path.join(serverDir, 'dist/app.js'), '--host', '127.0.0.1', '--port', String(port), '--data-dir', data], serverDir, withNodeCredential(env), path.join(logs, `${name}.log`));
    await until(`${name} health`, () => fetch(`${url}/rest/health`).then((r) => r.ok));
    return { name, url, port, child };
  };
  const A = await node('node-a');
  const B = await node('node-b');
  const rest = async (n, route, method = 'GET', body) => {
    const response = await fetch(`${n.url}/rest/vault${route}`, { method, ...(body && { headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }) });
    const json = await response.json();
    if (!response.ok) throw new Error(`${method} ${route} -> ${response.status} ${json.code}`);
    return json;
  };
  const ringPath = (id) => `/keyrings/${encodeURIComponent(id)}`;
  const addKey = (n, ring, label) => rest(n, `${ringPath(ring)}/keys`, 'POST', { label, value: `synthetic-${label}` });
  const ringOf = async (n, id) => {
    const ring = (await rest(n, '')).keyrings.find((entry) => entry.id === id);
    return { labels: (ring?.keys ?? []).map((k) => k.label), inUse: ring?.keys.find((k) => k.id === ring.inUse)?.label ?? null };
  };
  const reset = async (n) => {
    for (const ring of (await rest(n, '')).keyrings) for (const key of ring.keys) await rest(n, `${ringPath(ring.id)}/keys/${encodeURIComponent(key.id)}`, 'DELETE');
  };
  const nodeChoice = async (n) => {
    const response = await fetch(`${n.url}/graphql`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query: '{ activeSearchProvider getGeminiSetupConfig { activeMode } }' }) });
    const { data } = await response.json();
    return { search: data?.activeSearchProvider ?? null, gemini: data?.getGeminiSetupConfig?.activeMode ?? null };
  };

  const webEnv = path.join(root, 'web.env'); await fs.writeFile(webEnv, '');
  const front = spawnLogged('pnpm', ['exec', 'nuxt', 'dev', '--dotenv', webEnv, '--host', '127.0.0.1', '--port', String(frontPort)], webDir,
    { ...process.env, NODE_ENV: 'development', BACKEND_NODE_BASE_URL: A.url }, path.join(logs, 'frontend.log'));
  await until('frontend', () => fetch(`${frontendUrl}/settings?section=vault`).then((r) => r.ok), 180_000);
  browser = await chromium.launch({ headless: true, executablePath: chrome, args: ['--use-mock-keychain', '--password-store=basic'] });
  evidence.browser = browser.version();

  const SIZES = { wide: { width: 1512, height: 859 }, stacked: { width: 900, height: 800 }, phone: { width: 390, height: 844 } };
  let currentCase = '';
  const openWindow = async (size = 'wide', lang = 'en') => {
    const context = await browser.newContext({ viewport: SIZES[size], locale: lang === 'en' ? 'en-US' : 'zh-CN', timezoneId: 'UTC' });
    await attachToBrowserContext(context);
    await context.addInitScript((mode) => localStorage.setItem('autobyteus.localization.preference-mode', mode), lang);
    const page = await context.newPage();
    page.setDefaultTimeout(60_000);
    page.on('pageerror', (error) => evidence.browserErrors.push({ case: currentCase, text: redact(`pageerror: ${error.message}`) }));
    page.on('console', (m) => { if (m.type() === 'error') evidence.browserErrors.push({ case: currentCase, text: redact(`console: ${m.text()}`) }); });
    return { context, page };
  };
  const ui = (page) => {
    const id = (name) => page.getByTestId(`vault-${name}`);
    const rows = id('form-add');
    const nameOf = (i) => rows.nth(i).getByTestId('vault-label-input');
    const keyOf = (i) => rows.nth(i).getByTestId('vault-key-input');
    return {
      id, rows, nameOf, keyOf, add: id('add'),
      save: (i) => rows.nth(i).getByTestId('vault-save'),
      cancel: (i) => rows.nth(i).getByTestId('vault-add-cancel'),
      typed: async () => Promise.all((await rows.all()).map(async (row) => [await row.getByTestId('vault-label-input').inputValue(), await row.getByTestId('vault-key-input').inputValue()])),
      errors: async () => Promise.all((await rows.all()).map(async (row) => (await row.getByTestId('vault-form-error').count()) ? row.getByTestId('vault-form-error').innerText() : '')),
      focused: (locator) => locator.evaluate((element) => element === document.activeElement),
      go: async (provider) => {
        await page.goto(`${frontendUrl}/settings?section=vault&provider=${provider}`, { waitUntil: 'domcontentloaded', timeout: 180_000 });
        const probe = provider === 'GEMINI' ? id('options-gemini') : provider === 'WEB_SEARCH' ? id('options-search') : provider === 'OLLAMA' ? id('ollama') : page.getByTestId(`vault-keys-${provider}`);
        await probe.waitFor({ timeout: 180_000 });
      },
      side: (provider) => page.getByTestId(`vault-provider-${provider}`),
    };
  };
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const shot = (page, name) => page.screenshot({ path: path.join(out, `${currentCase}-${name}.png`) });

  const cases = {};
  const record = () => { const data = { checks: [], observed: {} }; data.check = (name, ok, got) => { data.checks.push({ name, ok: Boolean(ok), ...(got === undefined ? {} : { got }) }); }; return data; };

  // Warm the dev server: a cold one re-optimises dependencies and reloads pages.
  { const { context, page } = await openWindow(); await ui(page).go('OPENAI'); await sleep(8000); await ui(page).go('GEMINI'); await sleep(3000); await context.close(); evidence.browserErrors.length = 0; }

  // E2E-01: AC-001 and AC-002 at three widths, in two languages, against the same page of a provider with a key.
  cases['E2E-01'] = async (r) => {
    await reset(A);
    await addKey(A, 'provider.openai.api-key', 'Work');
    for (const size of ['wide', 'stacked', 'phone']) for (const lang of ['en', 'zh-CN']) {
      const tag = `${size}-${lang}`;
      const { context, page } = await openWindow(size, lang);
      const u = ui(page);
      const measure = async () => {
        const add = await u.add.boundingBox();
        const lastBox = await page.locator('[data-testid^="vault-keys-"] ul.vault-rows > li').last().boundingBox();
        return { add: { x: Math.round(add.x), y: Math.round(add.y), w: Math.round(add.width), h: Math.round(add.height) }, gapBelowLastRow: Math.round(add.y - (lastBox.y + lastBox.height)) };
      };
      await u.go('OPENAI');
      await u.add.waitFor();
      const ref = await measure();
      const observed = { reference_OpenAI_with_key: ref, text: (await u.add.innerText()).trim() };
      r.check(`${tag} button text`, observed.text === (lang === 'en' ? 'Add key' : '添加密钥'), observed.text);
      const defaultName = lang === 'en' ? 'Default' : '默认';
      for (const provider of ['MINIMAX', 'GEMINI', 'WEB_SEARCH']) {
        await u.go(provider);
        await u.rows.first().waitFor(); await u.add.waitFor();
        const before = await measure();
        observed[provider] = { noKey: before };
        r.check(`${tag} ${provider}: button visible, one "${defaultName}" row, no Cancel`, await u.add.isVisible() && await u.rows.count() === 1 && same(await u.typed(), [[defaultName, '']]) && await u.id('add-cancel').count() === 0);
        const samePlace = size === 'phone'
          ? before.add.x === ref.add.x && before.add.w === ref.add.w && before.gapBelowLastRow === ref.gapBelowLastRow
          : before.add.x === ref.add.x && before.add.y === ref.add.y && before.add.w === ref.add.w;
        r.check(`${tag} ${provider}: button at the place of a provider with keys`, samePlace, before);
        await u.keyOf(0).fill('synthetic-typed');
        await u.add.click();
        const focusAfterOne = await u.focused(u.nameOf(1));
        await u.add.click();
        r.check(`${tag} ${provider}: two clicks give three rows, focus in the last name`, await u.rows.count() === 3 && focusAfterOne && await u.focused(u.nameOf(2)), await u.rows.count());
        r.check(`${tag} ${provider}: button still visible, typed text kept, each row has Cancel`, await u.add.isVisible() && same(await u.typed(), [[defaultName, 'synthetic-typed'], ['', ''], ['', '']]) && await u.id('add-cancel').count() === 3);
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        r.check(`${tag} ${provider}: no horizontal overflow, no "no key in use" notice`, overflow <= 0 && await u.id('no-key-in-use').count() === 0, overflow);
        observed[provider].threeRows = await measure();
        if (provider === 'GEMINI' || (provider === 'MINIMAX' && size === 'phone')) { await u.add.scrollIntoViewIfNeeded(); await shot(page, `${tag}-${provider}-three-rows`); }
      }
      r.observed[tag] = observed;
      await context.close();
    }
  };

  // E2E-02: AC-003 through real saves on every kind of list; the node's choice is read again 2.5 s late.
  cases['E2E-02'] = async (r) => {
    await reset(A);
    const { context, page } = await openWindow();
    const u = ui(page);
    let delayChoice = 0;
    await page.route('**/graphql', async (route) => {
      const body = route.request().postData() ?? '';
      if (delayChoice && /"operationName":"(GetGeminiSetupConfig|ActiveSearchProvider)"/.test(body)) await sleep(delayChoice);
      await route.fallback();
    });
    const targets = [
      { name: 'MiniMax', provider: 'MINIMAX', ring: 'provider.minimax.api-key' },
      { name: 'Gemini AI Studio', provider: 'GEMINI', option: 'GEMINI_AI_STUDIO', ring: 'provider.google.ai-studio.api-key', reread: true },
      { name: 'Gemini Vertex Express', provider: 'GEMINI', option: 'GEMINI_VERTEX_EXPRESS', ring: 'provider.google.vertex-express.api-key', reread: true },
      { name: 'Serper', provider: 'WEB_SEARCH', option: 'SERPER', ring: 'search.serper.api-key', reread: true },
      { name: 'Qwen', provider: 'QWEN', ring: 'provider.qwen.api-key', baseUrl: true },
    ];
    for (const t of targets) {
      const seen = { choiceBefore: await nodeChoice(A) };
      await u.go(t.provider);
      if (t.option) await u.id(`choice-${t.option}`).click();
      await page.getByTestId(`vault-keys-${t.option ?? t.provider}`).waitFor();
      await u.rows.first().waitFor();
      if (t.baseUrl) await u.rows.nth(0).getByTestId('vault-extra-input').fill(fakeUrl);
      await u.keyOf(0).fill('synthetic-default-typed');
      await u.add.click();
      await u.nameOf(1).fill('Work');
      await u.keyOf(1).fill('synthetic-work-typed');
      if (t.baseUrl) await u.rows.nth(1).getByTestId('vault-extra-input').fill(fakeUrl);
      await u.rows.nth(0).evaluate((element) => { element.dataset.probeMark = 'kept'; });
      const marked = () => u.rows.nth(0).evaluate((element) => element.dataset.probeMark === 'kept');
      delayChoice = t.reread ? 2500 : 0;
      fakeState.delayMs = t.baseUrl ? 2500 : 0;
      await u.save(1).click();
      if (t.reread || t.baseUrl) {
        await (t.reread ? page.getByTestId('vault-key-Work').waitFor() : u.id('testing').waitFor());
        seen.during = { rows: await u.rows.count(), typed: await u.typed(), firstRowSaveDisabled: await u.save(0).isDisabled(), sameElement: await marked() };
        r.check(`${t.name}: while ${t.reread ? "the node's choice is read again" : 'the key is tried'}, the Default row keeps its text`, seen.during.sameElement && same(seen.during.typed[0], ['Default', 'synthetic-default-typed']), seen.during.typed);
        await shot(page, `${t.name.replace(/ /g, '_')}-during`);
      }
      await until(`${t.name}: the saved row closes`, async () => (await u.rows.count()) === 1);
      delayChoice = 0; fakeState.delayMs = 0;
      await page.getByTestId('vault-key-Work').waitFor();
      seen.afterSecondSaved = { typed: await u.typed(), sameElement: await marked(), server: await ringOf(A, t.ring) };
      r.check(`${t.name}: second row saved first is a saved key and in use`, same(seen.afterSecondSaved.server, { labels: ['Work'], inUse: 'Work' }), seen.afterSecondSaved.server);
      r.check(`${t.name}: the Default row and its typed key are still there (same row), Add key visible`, seen.afterSecondSaved.sameElement && same(seen.afterSecondSaved.typed, [['Default', 'synthetic-default-typed']]) && await u.add.isVisible(), seen.afterSecondSaved.typed);
      await shot(page, `${t.name.replace(/ /g, '_')}-second-saved`);
      await u.save(0).click();
      await until(`${t.name}: the Default row closes`, async () => (await u.rows.count()) === 0);
      await page.getByTestId('vault-key-Default').waitFor();
      seen.afterDefaultSaved = { server: await ringOf(A, t.ring), inUseShownOnWork: await page.getByTestId('vault-key-Work').getByTestId('vault-in-use').or(page.getByTestId('vault-key-Work').getByTestId('vault-used-with')).count(), choiceAfter: await nodeChoice(A) };
      r.check(`${t.name}: "Default" saved as a second key; the first saved key stays in use`, same(seen.afterDefaultSaved.server, { labels: ['Work', 'Default'], inUse: 'Work' }) && seen.afterDefaultSaved.inUseShownOnWork === 1 && await u.add.isVisible(), seen.afterDefaultSaved);
      r.observed[t.name] = seen;
    }
    await context.close();
  };

  // E2E-03: AC-004, same-name refusal, keyboard, and what leaving drops.
  cases['E2E-03'] = async (r) => {
    await reset(A);
    const { context, page } = await openWindow();
    const u = ui(page);
    const fill = async (i, name, key) => { await u.nameOf(i).fill(name); await u.keyOf(i).fill(key); };
    await u.go('MINIMAX'); await u.rows.first().waitFor();
    await u.add.click(); await u.add.click();
    await fill(0, 'One', 'k-one'); await fill(1, 'Two', 'k-two'); await fill(2, 'Three', 'k-three');
    r.check('keyless, three rows: each has Cancel', await u.id('add-cancel').count() === 3);
    await u.cancel(1).click();
    r.check('Cancel on the middle row closes only that row', same(await u.typed(), [['One', 'k-one'], ['Three', 'k-three']]), await u.typed());
    await u.cancel(0).click();
    r.check('Cancel on the first row closes only that row; the last one has no Cancel', same(await u.typed(), [['Three', 'k-three']]) && await u.id('add-cancel').count() === 0 && await u.add.isVisible(), await u.typed());
    await shot(page, 'last-row-no-cancel');

    await u.add.click();
    await fill(0, 'Same', 'k-first'); await fill(1, 'Same', 'k-second');
    await u.save(1).click();
    await page.getByTestId('vault-key-Same').waitFor();
    await u.save(0).click();
    await until('the refusal', async () => (await u.errors())[0] !== '');
    r.check('a name saved a moment ago is refused under its own row, text kept', /already exists/.test((await u.errors())[0]) && same(await u.typed(), [['Same', 'k-first']]) && (await ringOf(A, 'provider.minimax.api-key')).labels.length === 1, await u.errors());
    await u.add.click();
    await u.keyOf(1).fill('k-unnamed');
    await u.save(1).click();
    await until('the label message', async () => (await u.errors())[1] !== '');
    r.observed.messages = await u.errors();
    r.check('each message is under its own row only', /already exists/.test(r.observed.messages[0]) && /label/i.test(r.observed.messages[1]), r.observed.messages);
    await shot(page, 'two-row-messages');
    await u.nameOf(0).fill('Other');
    r.check('typing a new name clears only that row\'s message', (await u.errors())[0] === '' && (await u.errors())[1] !== '', await u.errors());
    await u.save(0).click();
    await page.getByTestId('vault-key-Other').waitFor();
    r.check('the renamed row saves; the unnamed row keeps its key', same(await u.typed(), [['', 'k-unnamed']]) && same(await ringOf(A, 'provider.minimax.api-key'), { labels: ['Same', 'Other'], inUse: 'Same' }), await u.typed());

    await u.cancel(0).click();
    await u.add.click(); await u.add.click();
    await u.cancel(0).click(); await u.cancel(0).click();
    r.check('provider with keys: every added row can be cancelled, button stays', await u.rows.count() === 0 && await u.add.isVisible());

    await u.add.focus(); await page.keyboard.press('Enter');
    const focusEnter = await u.focused(u.nameOf(0));
    await u.add.focus(); await page.keyboard.press(' ');
    const focusSpace = await u.focused(u.nameOf(1));
    r.check('keyboard: Enter and Space on the button each add a focused row', await u.rows.count() === 2 && focusEnter && focusSpace, await u.rows.count());
    await u.nameOf(1).focus(); await page.keyboard.type('Keys'); await page.keyboard.press('Tab'); await page.keyboard.type('synthetic-keyboard'); await page.keyboard.press('Enter');
    await page.getByTestId('vault-key-Keys').waitFor();
    r.check('keyboard: the second row saves with Enter, the other row stays', await u.rows.count() === 1, await u.typed());

    // Preserved: leaving drops unsaved rows.
    await reset(A);
    const dirty = async () => { await u.keyOf(0).fill('synthetic-unsaved'); await u.add.click(); await u.keyOf(1).fill('synthetic-unsaved-2'); };
    const fresh = async () => same(await u.typed(), [['Default', '']]);
    await u.go('MINIMAX'); await u.rows.first().waitFor(); await dirty();
    await u.side('MISTRAL').click(); await page.getByTestId('vault-keys-MISTRAL').waitFor();
    r.check('another provider starts with its own single row', await fresh(), await u.typed());
    await u.side('MINIMAX').click(); await page.getByTestId('vault-keys-MINIMAX').waitFor();
    r.check('leaving the provider dropped its rows', await fresh(), await u.typed());
    await dirty(); await u.id('tab-sharing').click(); await u.id('sharing').waitFor(); await u.id('tab-keys').click(); await page.getByTestId('vault-keys-MINIMAX').waitFor();
    r.check('leaving the API keys tab dropped the rows', await fresh(), await u.typed());
    await dirty(); await page.reload({ waitUntil: 'domcontentloaded' }); await page.getByTestId('vault-keys-MINIMAX').waitFor(); await u.rows.first().waitFor();
    r.check('a reload starts with one row', await fresh(), await u.typed());
    await u.go('GEMINI'); await u.id('choice-GEMINI_AI_STUDIO').click(); await dirty();
    await u.id('choice-GEMINI_VERTEX_EXPRESS').click(); await page.getByTestId('vault-keys-GEMINI_VERTEX_EXPRESS').waitFor();
    r.check('another Gemini mode starts with its own single row', await fresh(), await u.typed());

    // Observed only: the window is resized with rows open.
    await u.go('MINIMAX'); await u.rows.first().waitFor(); await dirty();
    const typedBefore = await u.typed();
    r.observed.resize = { before: typedBefore };
    for (const size of ['stacked', 'phone', 'wide']) {
      await page.setViewportSize(SIZES[size]); await sleep(800);
      r.observed.resize[size] = { rows: await u.rows.count(), keptText: same(await u.typed(), typedBefore), addVisible: await u.add.isVisible().catch(() => false) };
    }
    await context.close();
  };

  // E2E-04: AC-005, Remove with rows open.
  cases['E2E-04'] = async (r) => {
    await reset(A);
    await addKey(A, 'provider.minimax.api-key', 'Work'); await addKey(A, 'provider.minimax.api-key', 'Personal');
    const { context, page } = await openWindow();
    const u = ui(page);
    const remove = async (label) => page.getByTestId(`vault-key-${label}`).getByTestId('vault-remove').click();
    const gone = (label) => until(`${label} removed`, async () => (await page.getByTestId(`vault-key-${label}`).count()) === 0);
    await u.go('MINIMAX'); await page.getByTestId('vault-key-Work').waitFor();
    await u.add.click(); await u.nameOf(0).fill('Third'); await u.keyOf(0).fill('synthetic-third');
    const want = [['Third', 'synthetic-third']];
    await remove('Personal'); await u.id('remove-confirm').waitFor();
    r.check('Remove question: the open row stays with its text', same(await u.typed(), want), await u.typed());
    await u.id('remove-confirm').getByRole('button', { name: 'Cancel' }).click();
    r.check('cancelling the question keeps the row', same(await u.typed(), want));
    await remove('Personal'); await u.id('remove-yes').click(); await gone('Personal');
    r.check('after removing a key the open row and its text stay', same(await u.typed(), want), await u.typed());
    await u.add.click(); await u.nameOf(1).fill('Fourth'); await u.keyOf(1).fill('synthetic-fourth');
    await remove('Work'); await u.id('remove-yes').click(); await gone('Work');
    const two = [['Third', 'synthetic-third'], ['Fourth', 'synthetic-fourth']];
    r.check('last key removed with two rows open: both stay, no "Default" added', same(await u.typed(), two) && await u.id('add-cancel').count() === 2 && await u.id('no-key-in-use').count() === 0 && await u.add.isVisible(), await u.typed());
    await shot(page, 'last-key-removed-two-rows');
    await u.cancel(0).click();
    r.check('the last row of a provider now without a key has no Cancel, text kept', same(await u.typed(), [['Fourth', 'synthetic-fourth']]) && await u.id('add-cancel').count() === 0, await u.typed());
    await u.save(0).click(); await page.getByTestId('vault-key-Fourth').waitFor();
    r.check('that row saves and becomes the key in use', same(await ringOf(A, 'provider.minimax.api-key'), { labels: ['Fourth'], inUse: 'Fourth' }) && await u.rows.count() === 0);
    await remove('Fourth'); await u.add.click();
    r.check('Add key closes an open Remove question', await u.id('remove-confirm').count() === 0 && await u.rows.count() === 1);
    await u.cancel(0).click();
    await remove('Fourth'); await u.id('remove-yes').click(); await gone('Fourth');
    await u.rows.first().waitFor();
    r.check('last key removed with no row open: a "Default" row appears, no Cancel, button', same(await u.typed(), [['Default', '']]) && await u.id('add-cancel').count() === 0 && await u.add.isVisible(), await u.typed());
    await shot(page, 'last-key-removed-default');
    await context.close();
  };

  // E2E-05: AC-006, the places of this node where no key can be added.
  cases['E2E-05'] = async (r) => {
    await reset(A);
    const { context, page } = await openWindow();
    const u = ui(page);
    const none = async (where) => r.check(`${where}: no Add key, no new-key row`, await u.add.count() === 0 && await u.rows.count() === 0, { add: await u.add.count(), rows: await u.rows.count() });
    await u.go('OLLAMA'); await sleep(500); await none('Ollama'); await shot(page, 'ollama');
    await u.go('GEMINI'); await u.id('choice-GEMINI_AI_STUDIO').click(); await u.rows.first().waitFor(); await u.add.click();
    await u.id('choice-VERTEX_PROJECT').click(); await u.id('vertex-project').waitFor(); await sleep(500); await none('Vertex project'); await shot(page, 'vertex-project');
    await u.id('choice-GEMINI_AI_STUDIO').click(); await u.rows.first().waitFor();
    r.check('back on a Gemini mode: button and one row again', await u.add.isVisible() && await u.rows.count() === 1);
    await u.side('__new_custom_provider__').click(); await page.getByTestId('vault-new-provider').waitFor(); await sleep(500); await none('New Provider form');
    await page.getByTestId('custom-provider-name').fill('Probe gateway');
    await page.getByTestId('custom-provider-base-url').fill(fakeUrl);
    await page.getByTestId('custom-provider-key').fill('synthetic-custom');
    await page.getByTestId('custom-provider-load').click();
    await page.getByTestId('custom-provider-save').click();
    await page.getByTestId('custom-provider-address').waitFor(); await sleep(500); await none('custom provider'); await shot(page, 'custom-provider');
    await u.side('MINIMAX').click(); await u.rows.first().waitFor();
    r.check('a keyless built-in provider next: button and Default row', await u.add.isVisible() && same(await u.typed(), [['Default', '']]));
    await context.close();
  };

  // E2E-06: AC-006, another node's vault connected, unreachable, then disconnected.
  cases['E2E-06'] = async (r) => {
    await reset(A); await reset(B);
    await addKey(B, 'provider.openai.api-key', 'Studio-one'); await addKey(B, 'provider.openai.api-key', 'Studio-two');
    await addKey(B, 'provider.google.ai-studio.api-key', 'Studio-gemini');
    await addKey(A, 'provider.anthropic.api-key', 'Own');
    await rest(B, `/sharing?address=${encodeURIComponent(B.url)}`, 'PUT', { sharing: true });
    const { accessKey } = await rest(B, '/sharing/access-keys', 'POST', { name: 'Probe' });
    const { context, page } = await openWindow();
    const u = ui(page);
    await u.go('MINIMAX'); await u.rows.first().waitFor(); await u.keyOf(0).fill('synthetic-typed'); await u.add.click();
    r.check('before connecting: button and rows', await u.add.isVisible() && await u.rows.count() === 2);
    await u.id('tab-sharing').click(); await u.id('open-connect').click();
    await u.id('address').fill(`https://127.0.0.1:${B.port}`);
    await u.id('token').fill(accessKey);
    await u.id('connect').click();
    await u.id('disconnect').waitFor();
    await u.id('tab-keys').click(); await u.id('providers').waitFor();
    const sweep = async (tag) => {
      const ids = await page.locator('[data-testid^="vault-provider-"]').evaluateAll((items) => items.map((item) => item.getAttribute('data-testid').replace('vault-provider-', '')));
      const seen = {};
      for (const provider of ids) {
        await u.side(provider).click(); await sleep(350);
        const tabs = await page.locator('[data-testid^="vault-choice-GEMINI"], [data-testid="vault-choice-VERTEX_PROJECT"], [data-testid="vault-choice-SERPER"], [data-testid="vault-choice-SERPAPI"], [data-testid="vault-choice-VERTEX_AI_SEARCH"]').all();
        const views = tabs.length ? await Promise.all(tabs.map((t) => t.getAttribute('data-testid'))) : [null];
        for (const view of views) {
          if (view) { await page.getByTestId(view).click(); await sleep(250); }
          const key = view ? `${provider}/${view.replace('vault-choice-', '')}` : provider;
          seen[key] = { add: await u.add.count(), newRows: await u.rows.count(), remove: await u.id('remove').count(), save: await u.id('save').count(), savedKeys: await page.locator('[data-testid^="vault-key-"].vault-row').count(), noKeyText: await u.id('keys-none').count() };
        }
      }
      r.observed[tag] = seen;
      const offenders = Object.entries(seen).filter(([, v]) => v.add || v.newRows);
      r.check(`${tag}: no Add key and no new-key row on any of ${Object.keys(seen).length} views`, offenders.length === 0, offenders);
      return seen;
    };
    const seen = await sweep('connected');
    r.check('connected: the other node\'s keys are listed, without Remove or Save', seen.OPENAI?.savedKeys === 2 && seen.OPENAI.remove === 0 && seen.OPENAI.save === 0, seen.OPENAI);
    r.check('connected: a provider the other node has no key for says so', seen.MINIMAX?.noKeyText === 1, seen.MINIMAX);
    await u.side('OPENAI').click(); await sleep(300); await shot(page, 'connected-openai');
    await u.side('MINIMAX').click(); await sleep(300); await shot(page, 'connected-minimax');
    for (const size of ['stacked', 'phone']) {
      const other = await openWindow(size);
      const o = ui(other.page);
      for (const provider of ['OPENAI', 'MINIMAX']) {
        await other.page.goto(`${frontendUrl}/settings?section=vault&provider=${provider}`, { waitUntil: 'domcontentloaded' });
        await other.page.getByTestId(`vault-keys-${provider}`).waitFor(); await sleep(500);
        r.check(`connected ${size} ${provider}: no Add key, no new-key row`, await o.add.count() === 0 && await o.rows.count() === 0);
      }
      await shot(other.page, `connected-${size}`);
      await other.context.close();
    }
    await stopChild(B.child);
    await u.go('MINIMAX').catch(() => {});
    await page.reload({ waitUntil: 'domcontentloaded' });
    await u.id('connection').waitFor();
    const problem = await until('the node shows as unreachable', async () => {
      const value = await u.id('connection').first().getAttribute('data-problem');
      return value !== 'connected' ? value : null;
    }, 30_000).catch(() => 'connected');
    r.observed.problemAfterStop = problem;
    await u.id('providers').waitFor();
    await sweep(`other node stopped (${problem})`);
    await shot(page, 'other-node-stopped');
    await u.id('tab-sharing').click(); await u.id('disconnect').click(); await u.id('disconnect-yes').click();
    await u.id('open-connect').waitFor();
    await u.id('tab-keys').click(); await u.side('MINIMAX').click();
    await u.rows.first().waitFor();
    r.check('after disconnecting: button back, one empty "Default" row (rows typed before are gone)', await u.add.isVisible() && same(await u.typed(), [['Default', '']]), await u.typed());
    await shot(page, 'disconnected-minimax');
    await u.side('ANTHROPIC').click(); await page.getByTestId('vault-key-Own').waitFor();
    r.check('after disconnecting: this node\'s own key and Add key are back', await u.add.isVisible());
    await context.close();
  };

  // E2E-07: what a resize across the layout breakpoints does to a typed row. Observation only, so that the same steps
  // can be run against the base components: one typed row for a provider without a key, one added row for one with a key.
  cases['E2E-07'] = async (r) => {
    await reset(A);
    await addKey(A, 'provider.openai.api-key', 'Work');
    const journeys = [['wide', ['stacked', 'phone', 'stacked', 'wide']], ['stacked', ['phone', 'stacked']], ['phone', ['stacked', 'phone']]];
    for (const provider of ['MINIMAX', 'OPENAI']) for (const [start, steps] of journeys) {
      const { context, page } = await openWindow(start);
      const u = ui(page);
      await u.go(provider);
      if (provider === 'OPENAI') await u.add.click();
      await u.rows.first().waitFor();
      await u.keyOf(0).fill('synthetic-resize');
      const seen = [];
      for (const size of steps) {
        await page.setViewportSize(SIZES[size]); await sleep(1000);
        const rows = await u.rows.count();
        seen.push({ to: size, rows, keptText: rows > 0 && (await u.keyOf(0).inputValue()) === 'synthetic-resize' });
      }
      r.observed[`${provider} loaded ${start}`] = seen;
      r.check(`${provider} loaded ${start}: observed`, seen.length === steps.length, seen);
      await context.close();
    }
  };

  for (const id of wanted) {
    currentCase = id;
    const r = record();
    progress(id, 'Started', '', 'addkey-probe.mjs');
    try { await cases[id](r); } catch (error) { r.error = redact(error.stack ?? error); }
    const failed = r.checks.filter((c) => !c.ok);
    const result = !r.error && failed.length === 0 && r.checks.length ? 'Pass' : 'Fail';
    evidence.cases[id] = { result, checks: r.checks.length, failed: failed.length, ...(r.error && { error: r.error }), list: r.checks, observed: r.observed, browserErrors: evidence.browserErrors.filter((e) => e.case === id).length };
    progress(id, 'Completed', result, `${r.checks.length} checks, ${failed.length} failed${r.error ? ', error' : ''}`);
    console.log(id, result, `${r.checks.length - failed.length}/${r.checks.length}`, r.error ? r.error.split('\n')[0] : '', failed.map((c) => c.name).join(' | '));
    for (const context of browser.contexts()) await context.close().catch(() => {});
  }
} catch (error) {
  evidence.error = redact(error.stack ?? error);
  console.error(evidence.error);
} finally {
  if (browser) await browser.close().catch(() => {});
  for (const child of children) await stopChild(child);
  evidence.cleanup.processes = children.map((c) => `${c.pid}:${c.exitCode ?? c.signalCode}`);
  if (fake) fake.close();
  for (const name of ['frontend.log', 'node-a.log', 'node-b.log']) {
    const file = path.join(logs, name);
    if (!existsSync(file)) continue;
    const lines = (await fs.readFile(file, 'utf8')).split('\n').filter((line) => /\bERROR\b|"level":(50|60)|Unhandled|TypeError|\[Vue warn\]/.test(line));
    evidence[`errorLines:${name}`] = { count: lines.length, first: lines.slice(0, 12).map((line) => redact(line).slice(0, 300)) };
  }
  await fs.rm(root, { recursive: true, force: true }); evidence.cleanup.tempRoot = 'removed';
  evidence.finishedAt = new Date().toISOString();
  await fs.writeFile(path.join(out, `result-${wanted.join('_')}.json`), redact(JSON.stringify(evidence, null, 1)));
  console.log('written', out);
}
