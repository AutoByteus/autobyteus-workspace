// autobyteus-830 delivery, round 2 (AC-010): Lead Radar 1.2.1 -> 1.2.2 and Proofline 0.3.0 -> 0.3.1 on a RELEASED
// stable v1.5.16 server, isolated data only. Scripted model, Tavily stand-in, test keys. Never a real node or key.
// usage: node journey.mjs seed | update-test | fresh-test | update-live | fresh-live
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash, generateKeyPairSync, sign } from 'node:crypto';
import fs from 'node:fs';
import https from 'node:https';
import { DatabaseSync } from 'node:sqlite';

const { CODE, SERVER, WEB, ROOT, SHOTS } = process.env;
const mode = process.argv[2];
const { startStudioNode } = await import(`${CODE}/studio-node.js`);
const { startScriptedModel, scriptedModelIdentifier } = await import(`${CODE}/scripted-model.js`);
const { startTavilyStub, answerFromCorpus } = await import(`${CODE}/tavily-stub.js`);
const { ALL_POSTS, POSTS, quoteOf } = await import(`${CODE}/corpus.js`);
const { findFiles, PROFILE, SLOT_KEY, playSteps, callTool, closing, waitFor, appRows } = await import(`${CODE}/harness.js`);
const { startStudioWeb, reserveLoopbackPort, loadBrowser, warmStudioWeb } = await import(`${CODE}/studio-web.js`);

const LR = 'autobyteus/lead-radar';
const PL = 'autobyteus/proofline';
const OLD = { [LR]: '1.2.1', [PL]: '0.3.0' };
const NEW = { [LR]: '1.2.2', [PL]: '0.3.1' };
const NAME = { [LR]: 'Lead Radar', [PL]: 'Proofline' };
const ASSET = {
  [LR]: 'https://github.com/AutoByteus/autobyteus-lead-radar/releases/download/v1.2.2/lead-radar-1.2.2.tar.gz',
  [PL]: 'https://github.com/AutoByteus/autobyteus-proofline/releases/download/v0.3.1/proofline-0.3.1.tar.gz',
};
const SHA = {
  [LR]: '609f2f495b5e8f568174a896ccdaf6b54216a469b4510d4186b71fe21a1ab162',
  [PL]: 'e966bbc1712c92ddccebc0fd61656bf756683262574eff30dc224ea10f20b88f',
};
const TEST = 'test-key-not-real';
const PL_MODEL = 'nvidia/nemotron-test-830';
const LIVE_LIST = 'https://github.com/AutoByteus/autobyteus-applications/releases/download/listing/applications-listing.json';
const fresh = mode.startsWith('fresh');
const dataDir = `${ROOT}/${fresh ? `${mode}-data` : 'node-data'}`;
const snapshot = `${ROOT}/seeded`;
const hash = (data) => createHash('sha256').update(data).digest('hex');
const note = (...parts) => console.log(`[s1516 ${mode}]`, ...parts);
fs.mkdirSync(`${ROOT}/codex`, { recursive: true });
fs.mkdirSync(`${ROOT}/workspace`, { recursive: true });
fs.mkdirSync(SHOTS, { recursive: true });
// Lead Radar's default runtime is Codex: a synthetic login only; every run uses the scripted model on the slot.
fs.writeFileSync(`${ROOT}/codex/auth.json`, JSON.stringify({ auth_mode: 'apikey', OPENAI_API_KEY: TEST, tokens: null, last_refresh: null }), { mode: 0o600 });

const model = await startScriptedModel(() => ({ kind: 'text', text: 'Done.' }));
fs.writeFileSync(`${ROOT}/port`, new URL(model.origin).port);
const tavily = await startTavilyStub(ALL_POSTS);
tavily.setBehavior(answerFromCorpus);

// A test-signed listing that is the live one with both entries pointing at the published new release files.
let publisher;
const testListing = async () => {
  const live = await (await fetch(LIVE_LIST)).json();
  for (const id of [LR, PL]) {
    const entry = live.applications.find((item) => item.id === id);
    Object.assign(entry, { version: NEW[id], packageUrl: ASSET[id], sha256: SHA[id] });
    assert.equal(entry.minimumAutoByteus, '1.5.16-beta.9');
  }
  const tls = fs.mkdtempSync(`${ROOT}/tls-`);
  execFileSync('openssl', ['req', '-x509', '-newkey', 'ec', '-pkeyopt', 'ec_paramgen_curve:prime256v1', '-nodes', '-days', '2', '-keyout', `${tls}/key`, '-out', `${tls}/cert`, '-subj', '/CN=127.0.0.1', '-addext', 'subjectAltName=IP:127.0.0.1'], { stdio: 'ignore' });
  const keys = generateKeyPairSync('ed25519');
  const files = new Map();
  publisher = https.createServer({ key: fs.readFileSync(`${tls}/key`), cert: fs.readFileSync(`${tls}/cert`) }, (request, response) => {
    const body = files.get(request.url);
    if (!body) return response.writeHead(404).end();
    response.writeHead(200, { 'content-length': body.length }).end(body);
  });
  await new Promise((resolve) => publisher.listen(0, '127.0.0.1', resolve));
  const list = Buffer.from(JSON.stringify(live));
  files.set('/applications-listing.json', list);
  files.set('/applications-listing.json.sig', Buffer.from(sign(null, list, keys.privateKey).toString('base64')));
  note('test-signed listing offers', live.applications.map((e) => `${e.id} ${e.version} min ${e.minimumAutoByteus}`).join(', '));
  return {
    AUTOBYTEUS_APPLICATIONS_LISTING_URL: `https://127.0.0.1:${publisher.address().port}/applications-listing.json`,
    AUTOBYTEUS_APPLICATIONS_LISTING_PUBLIC_KEY: keys.publicKey.export({ type: 'spki', format: 'pem' }).toString(),
    NODE_EXTRA_CA_CERTS: `${tls}/cert`,
  };
};

let node, web, browser, page;
const gql = async (query, variables = {}) => {
  const result = await node.graphql(query, variables);
  if (result.errors?.length) throw new Error(result.errors.map((error) => error.message).join('; '));
  return result.data;
};
const view = async () => (await gql('{ applicationListing(refresh:true){status items{listingId installedVersion version updateAvailable needsNewerAutoByteus minimumAutoByteus}}}')).applicationListing;
const itemOf = (listing, id) => listing.items.find((item) => item.listingId === id);
const appId = async (id) => (await gql('{listApplications{id localApplicationId}}')).listApplications.find((app) => app.localApplicationId === id.split('/')[1])?.id;
const call = async (method, route, body) => {
  const result = await node.rest(method, route, body);
  if (result.status !== 200) throw new Error(`${method} ${route} ${result.status} ${result.body?.message ?? result.body?.code ?? ''}`);
  return result.body;
};
const query = async (id, name, input = {}) => {
  const reply = await node.query(id, name, input);
  if (reply.status !== 200) throw new Error(`${name} ${reply.status} ${reply.body?.message ?? reply.body?.code ?? ''}`);
  return reply.body.result ?? reply.body;
};
const reload = () => gql('mutation{ reloadProviderModelCatalog(providerId:"LMSTUDIO",runtimeKind:"autobyteus"){llmModels{modelIdentifier}}}');
const route = (id) => `/applications/${encodeURIComponent(id)}`;
const configureRadar = async (id) => {
  await call('PUT', `${route(id)}/configuration`, { changes: [
    { key: 'tavilyApiKey', action: 'SET_SECRET', secret: TEST },
    { key: 'disclosureName', action: 'SET_VALUE', value: 'Ryan' },
    { key: 'maxLeads', action: 'SET_VALUE', value: 8 },
  ] });
  await reload();
  await call('PUT', `${route(id)}/execution-resource-configurations/${SLOT_KEY}`, {
    executionResourceRef: { source: 'bundle', kind: 'AGENT', localId: 'lead-radar' },
    launchOverride: { kind: 'AGENT', runtimeKind: 'autobyteus', llmModelIdentifier: scriptedModelIdentifier(model.origin), workspaceRootPath: `${ROOT}/workspace` },
  });
};
const configureProofline = (id) => call('PUT', `${route(id)}/configuration`, { changes: [
  { key: 'nebiusApiKey', action: 'SET_SECRET', secret: TEST },
  { key: 'model', action: 'SET_VALUE', value: PL_MODEL },
  { key: 'ncbiApiKey', action: 'SET_SECRET', secret: TEST },
] });
const search = async (id, index) => {
  const q = 'scheduling tool double booking';
  const leads = [POSTS.redditAsk, POSTS.redditPain, POSTS.hnAsk].map((post, j) => ({ url: post.url, platform: post.url.includes('reddit') ? 'reddit' : 'hackernews', title: post.title, quote: quoteOf(post, 0, 10), reason: `Reason ${9 - j}`, score: 9 - j, kind: 'asking' }));
  model.setScript(playSteps([
    () => callTool('submit_profile', PROFILE),
    () => callTool('search_tavily', { query: q, scope: 'posts' }),
    () => callTool('submit_leads', { queriesRun: [q], leads }),
    () => callTool('submit_drafts', { drafts: leads.map((lead, j) => ({ leadUrl: lead.url, text: `Reply ${index}.${j}. disclosure: I'm Ryan and I work on Cal.com` })) }),
    () => closing,
  ]));
  const reply = await node.command(id, 'startSearch', { request: `cal.com: agencies that lose calls to double booking (${index})` });
  assert.equal(reply.status, 200, JSON.stringify(reply.body));
  const { searchId } = reply.body.result ?? reply.body;
  const detail = await waitFor('search to finish', async () => {
    const current = await query(id, 'getSearch', { searchId });
    return current.status === 'running' ? null : current;
  }, 180_000);
  assert.equal(detail.status, 'done', JSON.stringify(detail).slice(0, 400));
  await waitFor('the run to be freed', () => findFiles(dataDir, (file) => file.endsWith('lead-radar/db/platform.sqlite')).some((file) => appRows(file, 'SELECT status FROM __autobyteus_run_bindings WHERE launch_request_id = ?', searchId)[0]?.status !== 'ATTACHED'), 60_000);
  note('search', index, detail.status, detail.leads.length, 'leads');
};
const configOf = async (id) => Object.fromEntries((await call('GET', `${route(id)}/configuration`)).fields.map((field) => [field.field.key, field.state]));
const capture = async ({ radar = true } = {}) => {
  const lrId = await appId(LR);
  const plId = await appId(PL);
  const details = [];
  if (radar) for (const item of await query(lrId, 'listSearches')) details.push(await query(lrId, 'getSearch', { searchId: item.searchId }));
  const database = new DatabaseSync(`${dataDir}/db/test.db`, { readOnly: true });
  const rows = database.prepare("SELECT * FROM secret_entries WHERE secret_id LIKE 'app-config.%' ORDER BY secret_id").all();
  database.close();
  const records = JSON.parse(fs.readFileSync(`${dataDir}/application-packages/registry.json`, 'utf8')).filter((record) => record.sourceKind === 'LISTING').map((record) => [record.listingId, record.version]).sort();
  return {
    ids: { [LR]: lrId, [PL]: plId },
    records,
    searches: details.map((detail) => ({ searchId: detail.searchId, request: detail.request, status: detail.status, leads: detail.leads })),
    settings: radar ? await query(lrId, 'getSettings') : null,
    radarConfig: await configOf(lrId),
    prooflineConfig: await configOf(plId),
    vault: { count: rows.length, digest: hash(JSON.stringify(rows)) },
  };
};
const summary = (data) => JSON.stringify({ records: data.records, searches: data.searches.length, leads: data.searches.flatMap((s) => s.leads).length, drafts: data.searches.flatMap((s) => s.leads).filter((lead) => lead.draft?.text).length, prooflineModel: data.prooflineConfig.model?.value ?? data.prooflineConfig.model, vaultEntries: data.vault.count, detailsDigest: hash(JSON.stringify(data.searches)).slice(0, 16) });

const boot = async (listing = {}) => {
  const port = await reserveLoopbackPort();
  node = await startStudioNode({ serverDir: SERVER, dataDir, codexHome: `${ROOT}/codex`, modelOrigin: model.origin, tavilyUrl: tavily.url, allowedOrigin: `http://127.0.0.1:${port}`, environment: listing });
  web = await startStudioWeb(WEB, port, node.baseUrl, node.credential);
  const { chromium, executablePath } = loadBrowser(WEB);
  browser = await chromium.launch({ executablePath, headless: true });
  await warmStudioWeb(browser, web.url);
  page = await browser.newPage({ viewport: { width: 1420, height: 910 }, locale: 'en-US' });
  page.setDefaultTimeout(60_000);
  await page.addInitScript(() => { try { localStorage.setItem('autobyteus.localization.preference-mode', 'en'); } catch {} });
  const health = await (await fetch(`${node.baseUrl}/rest/health`)).json().catch(() => ({}));
  note('node up', JSON.stringify(health).slice(0, 200));
};
const shot = (name) => page.screenshot({ path: `${SHOTS}/${mode}-${name}.png`, animations: 'disabled' });
const listPage = async () => {
  await page.goto(`${web.url}/applications`, { waitUntil: 'domcontentloaded', timeout: 180_000 });
  await page.waitForSelector('[data-testid="applications-installed"], [data-testid="applications-available"]', { timeout: 180_000 });
};
const openApplication = async (id) => {
  await page.goto(`${web.url}/applications/${encodeURIComponent(id)}`, { waitUntil: 'domcontentloaded', timeout: 180_000 });
  await page.waitForSelector('[data-testid="application-full-mode"], [data-testid="application-page-enter"]', { timeout: 120_000 });
  // The full-mode layer is always in the layout and only hidden until the application is entered.
  if (!(await page.locator('[data-testid="application-full-mode"]').isVisible())) {
    await waitFor('Enter to open', async () => page.locator('[data-testid="application-page-enter"]').isEnabled().catch(() => false), 60_000);
    await page.locator('[data-testid="application-page-enter"]').click();
    await page.waitForSelector('[data-testid="application-full-mode"]', { timeout: 120_000 });
  }
  return page.frameLocator('iframe').first();
};
const boxOf = (locator) => locator.evaluate((element) => { const box = element.getBoundingClientRect(); return { top: Math.round(box.top * 10) / 10, height: Math.round(box.height * 10) / 10 }; });
// Lead Radar's page as the released node serves it; `after` asserts the new look.
const lookRadar = async (id, searches, after, label) => {
  const app = await openApplication(id);
  await app.locator('section.hero h1').waitFor({ timeout: 120_000 });
  await waitFor('the searches listed', async () => (await app.locator('.history-item').count()) === searches, 60_000);
  const launcher = app.locator('[data-testid="agent-chat-launcher"]');
  await launcher.waitFor();
  await page.mouse.move(2, 2);
  await page.waitForTimeout(800);
  const facts = { topRows: await app.locator('header.topbar, .brand').count(), heroTop: (await boxOf(app.locator('section.hero'))).top, headlineTop: (await boxOf(app.locator('section.hero h1'))).top, launcher: await launcher.evaluate((button) => ({ name: button.getAttribute('aria-label'), words: button.innerText.trim(), width: button.getBoundingClientRect().width })) };
  note('Lead Radar', label, JSON.stringify(facts));
  if (after) {
    assert.equal(facts.topRows, 0);
    assert.equal(facts.heroTop, 0);
    assert.equal(facts.launcher.words, '');
    assert.equal(facts.launcher.width, 48);
  } else {
    assert.equal(facts.topRows > 0, true);
  }
  await shot(`radar-${label}`);
};
const lookProofline = async (id, after, label) => {
  const app = await openApplication(id);
  await app.locator('header.bar').waitFor({ timeout: 120_000 });
  await app.locator('#hero h1').waitFor();
  await page.mouse.move(2, 2);
  await page.waitForTimeout(800);
  const facts = { rowHeight: (await boxOf(app.locator('header.bar'))).height, headlineTop: (await boxOf(app.locator('#hero h1'))).top, link: (await app.locator('#nav-view').innerText()).trim() };
  note('Proofline', label, JSON.stringify(facts));
  assert.equal(facts.link, 'How we measure');
  assert(Math.abs(facts.rowHeight - (after ? 48.8 : 60.8)) < 0.6, `row height ${facts.rowHeight}`);
  assert(Math.abs(facts.headlineTop - (after ? 72.8 : 116.8)) < 0.6, `headline top ${facts.headlineTop}`);
  await shot(`proofline-${label}`);
  if (after) {
    await app.locator('#nav-view').click();
    await app.getByText('Measured, not claimed.').waitFor();
    assert.match((await app.locator('#nav-view').innerText()).trim(), /Back to the app/);
    await app.locator('#nav-view').click();
    await app.locator('#hero h1').waitFor({ state: 'visible' });
    note('Proofline "How we measure" and "Back to the app" work');
  }
};
const finishUpdate = async (before) => {
  await reload();
  const offered = await view();
  for (const id of [LR, PL]) {
    const item = itemOf(offered, id);
    note('listing item', JSON.stringify(item));
    assert.equal(item.installedVersion, OLD[id]);
    assert.equal(item.version, NEW[id]);
    assert.equal(item.updateAvailable, true);
    assert.equal(item.needsNewerAutoByteus, false);
  }
  await listPage();
  await shot('cards-update-offered');
  for (const id of [LR, PL]) {
    const card = page.locator('[data-testid="application-card"]').filter({ hasText: NAME[id] });
    const button = card.locator('[data-testid="application-card-update"]');
    await button.waitFor();
    const label = await button.getAttribute('aria-label');
    note('card button', label);
    assert(label.includes(NEW[id]), label);
    await button.click();
    await button.waitFor({ state: 'detached', timeout: 180_000 });
    await page.waitForTimeout(1_500);
  }
  await shot('cards-after-update');
  const after = await capture();
  note('after ', summary(after));
  assert.deepStrictEqual(after.records, [[LR, NEW[LR]], [PL, NEW[PL]]]);
  for (const key of ['ids', 'searches', 'settings', 'radarConfig', 'prooflineConfig', 'vault']) assert.deepStrictEqual(after[key], before[key], `${key} changed`);
  note('kept: app IDs, searches, leads, drafts, settings, both configurations, stored keys');
  await lookRadar(after.ids[LR], before.searches.length, true, 'new');
  await lookProofline(after.ids[PL], true, 'new');
};

try {
  if (mode === 'seed') {
    assert(!fs.existsSync(snapshot), 'never overwrite a seeded snapshot');
    await boot();
    const listing = await view();
    assert.equal(listing.status, 'VERIFIED');
    for (const id of [LR, PL]) {
      assert.equal(itemOf(listing, id).version, OLD[id]);
      await gql('mutation($id:String!){installListedApplication(listingId:$id){status}}', { id });
    }
    await configureRadar(await appId(LR));
    await configureProofline(await appId(PL));
    await search(await appId(LR), 1);
    await search(await appId(LR), 2);
    const data = await capture();
    assert.deepStrictEqual(data.records, [[LR, OLD[LR]], [PL, OLD[PL]]]);
    note('seeded from the live list', summary(data));
    fs.writeFileSync(`${ROOT}/before.json`, JSON.stringify(data), { mode: 0o600 });
    await lookRadar(data.ids[LR], 2, false, 'old');
    await lookProofline(data.ids[PL], false, 'old');
    await node.stop();
    node = null;
    fs.cpSync(dataDir, snapshot, { recursive: true });
    note('snapshot saved');
  } else if (mode === 'update-test' || mode === 'update-live') {
    // The registry holds absolute paths: restore the stopped snapshot at exactly the same path.
    assert(fs.existsSync(`${snapshot}/application-packages/registry.json`));
    if (fs.existsSync(dataDir)) fs.renameSync(dataDir, `${ROOT}/retired-${Date.now()}`);
    fs.cpSync(snapshot, dataDir, { recursive: true });
    await boot(mode === 'update-test' ? await testListing() : {});
    await finishUpdate(JSON.parse(fs.readFileSync(`${ROOT}/before.json`, 'utf8')));
  } else if (mode === 'fresh-test' || mode === 'fresh-live') {
    assert(!fs.existsSync(dataDir));
    await boot(mode === 'fresh-test' ? await testListing() : {});
    const listing = await view();
    assert.equal(listing.status, 'VERIFIED');
    for (const id of [LR, PL]) {
      const item = itemOf(listing, id);
      assert.equal(item.version, NEW[id]);
      assert.equal(item.installedVersion, null);
      assert.equal(item.needsNewerAutoByteus, false);
      await gql('mutation($id:String!){installListedApplication(listingId:$id){status}}', { id });
    }
    await configureRadar(await appId(LR));
    await configureProofline(await appId(PL));
    await search(await appId(LR), 1);
    const data = await capture();
    assert.deepStrictEqual(data.records, [[LR, NEW[LR]], [PL, NEW[PL]]]);
    note('fresh install', summary(data));
    await lookRadar(data.ids[LR], 1, true, 'new');
    await lookProofline(data.ids[PL], true, 'new');
  } else {
    throw new Error(`unknown mode ${mode}`);
  }
  note('PASS');
} catch (error) {
  await page?.screenshot({ path: `${SHOTS}/${mode}-FAILED.png` }).catch(() => undefined);
  console.error(`[s1516 ${mode}] FAIL`, error.stack?.split('\n').slice(0, 14).join('\n'));
  process.exitCode = 1;
} finally {
  await browser?.close().catch(() => undefined);
  await web?.stop().catch(() => undefined);
  await node?.stop().catch(() => undefined);
  await model.stop().catch(() => undefined);
  await tavily.stop().catch(() => undefined);
  publisher?.close();
  process.exit(process.exitCode ?? 0);
}
