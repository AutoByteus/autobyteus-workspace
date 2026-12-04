#!/usr/bin/env node
// API/E2E desktop proof of autobyteus-39 Round A (AC-001…AC-007, escalation triggers 1 and 2), in the REAL Electron build
// of this worktree, with the maintained apps as built, against its embedded node. Ticket-owned automation, not product code.
//
// Run as an unprivileged UID inside an owned virtual display (TESTING.md, root-only containers):
//   /root/.autobyteus-e2e/a39/as-user.sh node probes/API-desktop-probe.mjs --output-dir=<owned dir> --data-root=<owned dir>
// It starts the instance with the canonical launcher, drives the Studio window through Chromium remote debugging, and stops
// the instance with the canonical `stop`. Everything it measures is written to `result.json`; the owner credential, which
// the probe learns by reading the Authorization header the desktop attaches to the window's requests, is never written.
import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { spawn } from 'node:child_process';
import {
  chromium, launcher, waitFor, sleep, startFakeModel, buildAttackPackages, redactTokens, worktree, copyDevkitProject, hashTree, startDevkitStudioSession,
} from './API-desktop-lib.mjs';

const arg = (name, fallback) => process.argv.find(item => item.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const outputDir = path.resolve(arg('output-dir', '/tmp/a39-own/out/run'));
const dataRoot = path.resolve(arg('data-root', '/tmp/a39-own/data/run'));
const only = arg('cases', 'all').split(',');
const wants = id => only.includes('all') || only.includes(id);
const evidence = { startedAt: new Date().toISOString(), result: 'Fail', platform: `${process.platform}-${process.arch}`, node: process.version, cases: {}, notes: [], error: null };
const sanitize = text => String(text);
let credential = null; // "Bearer own_…", learned from the desktop's own requests; never written out
const scrub = value => {
  let text = typeof value === 'string' ? value : JSON.stringify(value, null, 2);
  if (credential) text = text.split(credential).join('Bearer own_…').split(credential.replace('Bearer ', '')).join('own_…');
  return redactTokens(text.replace(/own_[A-Za-z0-9_-]{20,}/g, 'own_…'));
};

const caseRunner = async (id, fn) => {
  if (!wants(id)) return;
  const record = { result: 'Fail', observations: {} };
  evidence.cases[id] = record;
  try { await fn(record.observations); record.result = 'Pass'; }
  catch (error) { record.error = error?.stack || String(error); process.stderr.write(`[${id}] ${record.error}\n`); }
};
const check = (condition, message) => { if (!condition) throw new Error(`Assertion failed: ${message}`); };

let instance, browser, page, backend, model, tokens = new Set();
const inducedMarkers = new Set(); // a made-up token on a frame whose load is made to fail; Electron's own stderr names the failed URL
const devkitSessions = [];
const consoleLines = [];

const gql = (query, variables) => page.evaluate(async ({ backend, query, variables }) => {
  const r = await fetch(`${backend}/graphql`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query, variables }) });
  return await r.json();
}, { backend, query, variables });
const rest = (method, route, body) => page.evaluate(async ({ backend, method, route, body }) => {
  const r = await fetch(`${backend}/rest${route}`, { method, headers: body === undefined ? {} : { 'content-type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await r.text(); let json = null; try { json = JSON.parse(text); } catch { /* not JSON */ }
  return { status: r.status, body: json ?? text };
}, { backend, method, route, body });
/** A call straight to the node from this process, with the owner credential and the given Origin (not through the browser). */
const direct = async (method, route, { origin, body, noCredential } = {}) => {
  const headers = { ...(noCredential ? {} : { authorization: credential }), ...(origin === undefined ? {} : { origin }), ...(body === undefined ? {} : { 'content-type': 'application/json' }) };
  const response = await fetch(`${backend}${route}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await response.text(); let json = null; try { json = JSON.parse(text); } catch { /* not JSON */ }
  return { status: response.status, code: json?.code ?? null, acao: response.headers.get('access-control-allow-origin'), csp: response.headers.get('content-security-policy'), body: json ?? text };
};
const idOf = async local => (await gql('{ listApplications { id localApplicationId } }')).data.listApplications.find(a => a.localApplicationId === local)?.id;
const descriptorOf = async id => { const r = await rest('GET', `/applications/${encodeURIComponent(id)}/page`); if (r.status === 200) tokens.add(r.body.pagePath.split('/').at(-1)); return r; };
const shot = async name => page.screenshot({ path: path.join(outputDir, `${name}.png`) }).catch(() => undefined);

/** Studio route → Enter application → the app's frame. */
const enterApplication = async (id, { timeout = 120000 } = {}) => {
  // leave any application first, so the setup page and its Enter button are always the entry (a fresh launch)
  await page.evaluate(() => { location.hash = '#/applications'; });
  await sleep(800);
  await page.evaluate(applicationId => { location.hash = `#/applications/${encodeURIComponent(applicationId)}`; }, id);
  const enter = page.getByRole('button', { name: 'Enter application' });
  await waitFor('Enter enabled', async () => enter.isEnabled(), timeout);
  await enter.click();
  const frame = await waitFor('the application frame', async () => page.frames().find(f => f.url().includes('/application-pages/')), timeout);
  const seen = frame.url().match(/\/application-pages\/[^/]+\/([^/?#]+)\//);
  if (seen) tokens.add(seen[1]);
  return frame;
};
const probeResult = async frame => JSON.parse(await waitFor('the attack page result', async () => frame.evaluate(() => document.body?.dataset?.probe), 60000));
const bodyText = frame => frame.evaluate(() => document.body.innerText);

const hashOnly = async () => page.evaluate(() => location.hash);

try {
  await fs.mkdir(outputDir, { recursive: true });
  await fs.mkdir(dataRoot, { recursive: true });
  const { buildConfigurationProbePackage } = await import(pathToFileURL(path.join(worktree, 'autobyteus-server-ts/tests/fixtures/application-configuration/build-package.mjs')).href);

  // ---- start the instance (canonical launcher) --------------------------------------------------------------------------
  const started = await launcher(['start', '--from-worktree', '--data-root', dataRoot]);
  evidence.launcherStart = started.json;
  check(started.json.ok, `launcher start: ${JSON.stringify(started.json)}`);
  instance = started.json.result;
  backend = instance.backendUrl;
  browser = await chromium.connectOverCDP(instance.controlEndpoint);
  page = browser.contexts()[0].pages()[0];
  page.on('request', async request => {
    if (!credential && request.url().startsWith(backend)) { try { const h = await request.allHeaders(); if (h.authorization) credential = h.authorization; } catch { /* closed */ } }
  });
  page.on('console', message => { consoleLines.push(message.text()); });
  await page.reload();
  await gql('{ __typename }');
  await waitFor('the credential the desktop attaches', async () => credential);

  // ---- environment facts ------------------------------------------------------------------------------------------------
  evidence.environment = await page.evaluate(() => ({ userAgent: navigator.userAgent, origin: location.origin, hasElectronApi: typeof window.electronAPI === 'object' }));
  evidence.instance = { instanceId: instance.instanceId, executable: instance.executablePath, controlPort: instance.controlPort, serverPort: instance.serverPort, uid: process.getuid?.() };
  const asOwnerNoOrigin = await direct('GET', '/rest/node-access/owner-credentials');
  check(asOwnerNoOrigin.status === 200, `the captured credential is an owner credential: ${asOwnerNoOrigin.status}`);

  // ---- fixtures: the applications feature, a fake model, the packages -------------------------------------------------
  check((await gql('mutation($k:String!,$v:String!){ updateServerSetting(key:$k,value:$v) }', { k: 'ENABLE_APPLICATIONS', v: 'true' })).data, 'enable applications');
  model = await startFakeModel('fixture-tutor', Number(arg('model-port', '43551')));
  check((await gql('mutation($k:String!,$v:String!){ updateServerSetting(key:$k,value:$v) }', { k: 'LMSTUDIO_HOSTS', v: model.origin })).data, 'set the fake model host');
  const modelId = await waitFor('the fake model in the catalog', async () => {
    const r = await gql('{ providerModelCatalogSnapshots(runtimeKind: "autobyteus") { ownerProvider { id } llmModels { modelIdentifier } } }');
    return r.data?.providerModelCatalogSnapshots?.find(s => s.ownerProvider.id === 'LMSTUDIO')?.llmModels?.[0]?.modelIdentifier;
  }, 60000);
  await fs.mkdir(path.join(dataRoot, '..', 'workspace-api'), { recursive: true });
  const workspaceRoot = path.resolve(dataRoot, '..', 'workspace-api');
  await page.reload();
  const work = path.join(dataRoot, '..', 'work-api');
  await fs.mkdir(work, { recursive: true });
  const { first, second } = await buildAttackPackages({ workDir: work, buildConfigurationProbePackage });
  const importPackage = async source => {
    const r = await gql('mutation($input: ImportApplicationPackageInput!) { importApplicationPackage(input: $input) { packageId applicationCount } }', { input: { sourceKind: 'LOCAL_PATH', source } });
    check(!r.errors, `import ${source}: ${JSON.stringify(r.errors)}`);
    return r.data.importApplicationPackage;
  };
  // The maintained apps go in through the devkit's Studio mode (AC-006), from test-owned copies of their projects. Only the agent
  // teams' default runtime differs from the maintained sources (this container has no Codex sign-in, and an app whose default
  // runtime is unavailable is quarantined at import with a setup page that cannot load: recorded as a follow-up). Their UI and
  // backend sources are untouched, so the bundles must be byte-identical to the maintained build: checked below.
  const maintained = {};
  const projectsDir = path.join(dataRoot, '..', 'projects-api');
  evidence.devkit = {};
  for (const [key, app] of [['briefId', 'brief-studio'], ['socraticId', 'socratic-math-teacher']]) {
    const copy = await copyDevkitProject({ app, destination: path.join(projectsDir, app), modelId });
    if (!evidence.devkit.withoutCredential) {
      // the devkit as shipped: its Studio client sends no credential, so any node (every node requires one since the node access model)
      // refuses it. Pre-existing and unrelated to the page change; recorded as a follow-up.
      const bare = startDevkitStudioSession({ projectRoot: copy.projectRoot, studioUrl: backend, credential: '', logPath: null });
      await waitFor('the unmodified devkit to give up', async () => bare.child.exitCode !== null, 240000);
      evidence.devkit.withoutCredential = { app, exitCode: bare.child.exitCode, output: scrub(bare.output()).split('\n').filter(Boolean).slice(-4) };
      check(bare.child.exitCode !== 0, 'the unmodified devkit cannot reach a credentialed node');
    }
    const session = startDevkitStudioSession({ projectRoot: copy.projectRoot, studioUrl: backend, credential, logPath: null });
    devkitSessions.push(session);
    await waitFor(`devkit session ${app} ready`, async () => /Studio package ready/.test(session.output()) || (session.child.exitCode !== null ? (() => { throw new Error(`devkit exited: ${scrub(session.output()).slice(-600)}`); })() : false), 240000);
    maintained[key] = await idOf(app);
    const builtBy = {
      ui: await hashTree(path.join(copy.projectRoot, 'dist/importable-package/applications', app, 'ui')),
      backend: await hashTree(path.join(copy.projectRoot, 'dist/importable-package/applications', app, 'backend')),
    };
    const maintainedBuild = {
      ui: await hashTree(path.join(worktree, 'applications', app, 'dist/importable-package/applications', app, 'ui')),
      backend: await hashTree(path.join(worktree, 'applications', app, 'dist/importable-package/applications', app, 'backend')),
    };
    evidence.devkit[app] = {
      rewrittenTeamDefaults: copy.rewrittenFiles ?? copy.rewritten,
      output: scrub(session.output()).split('\n').filter(Boolean).slice(-6),
      uiFiles: Object.keys(builtBy.ui).length, backendFiles: Object.keys(builtBy.backend).length,
      uiIdenticalToTheMaintainedBuild: JSON.stringify(builtBy.ui) === JSON.stringify(maintainedBuild.ui),
      backendIdenticalToTheMaintainedBuild: JSON.stringify(builtBy.backend) === JSON.stringify(maintainedBuild.backend),
    };
    check(evidence.devkit[app].uiIdenticalToTheMaintainedBuild && evidence.devkit[app].backendIdenticalToTheMaintainedBuild, `${app}: the bundles the devkit built are the maintained build's bytes`);
    const view = await rest('GET', `/applications/${encodeURIComponent(maintained[key])}/execution-resource-configurations`);
    check(view.status === 200, `${app} is not quarantined: ${JSON.stringify(view.body).slice(0, 300)}`);
    const slot = view.body.slots[0];
    const put = await rest('PUT', `/applications/${encodeURIComponent(maintained[key])}/execution-resource-configurations/${slot.slot.slotKey}`, {
      executionResourceRef: slot.slot.defaultExecutionResourceRef,
      launchOverride: { kind: 'AGENT_TEAM', defaults: { runtimeKind: 'autobyteus', llmModelIdentifier: modelId, workspaceRootPath: workspaceRoot },
        memberProfiles: slot.effectiveConfiguration.leaves.map(leaf => ({ memberAddress: leaf.memberAddress, displayName: leaf.displayName, agentDefinitionId: leaf.agentDefinitionId, runtimeKind: 'autobyteus', llmModelIdentifier: modelId })) },
    });
    maintained[`${key}Slot`] = put.body.readiness?.status;
    check(put.status === 200 && put.body.readiness?.status === 'RUNNABLE', `${app} setup is runnable: ${JSON.stringify(put.body).slice(0, 300)}`);
  }
  const attackPackages = await importPackage(first.packageRoot);
  await importPackage(second.packageRoot);
  const appA = await idOf('configuration-probe');
  const appB = await idOf('second-probe');
  evidence.fixtures = { modelId, maintained: { briefSlot: maintained.briefIdSlot, socraticSlot: maintained.socraticIdSlot }, applications: { attack: 'configuration-probe', other: 'second-probe' } };
  await page.evaluate(() => { location.hash = '#/applications'; });
  await sleep(1500);
  await shot('API-20-applications-list');

  // ---- API-20 / API-21: the attack page in the real desktop ---------------------------------------------------------------
  const pageRequests = [];
  page.on('request', request => { if (request.url().includes('/application-pages/')) pageRequests.push(request); });
  let attackFrame;
  await caseRunner('API-20', async obs => {
    attackFrame = await enterApplication(appA);
    const result = await probeResult(attackFrame);
    await sleep(500);
    await shot('API-20-attack-app-entered');
    const iframe = page.locator('iframe').first();
    obs.iframe = { sandbox: await iframe.getAttribute('sandbox'), allow: await iframe.getAttribute('allow'), srcIsPagePath: (await iframe.getAttribute('src')).startsWith(`${backend}/rest/application-pages/`) };
    check(obs.iframe.sandbox === 'allow-scripts allow-forms allow-modals' && obs.iframe.allow === 'clipboard-write' && obs.iframe.srcIsPagePath, 'iframe sandbox, allow and src');
    obs.pageOrigin = result.origin;
    check(result.origin === 'null', `the page's origin is "null" in Electron's Chromium (trigger 1): ${result.origin}`);
    // trigger 1 and 2 from the requests the page's frame sent (the headers on the wire, with what the desktop attached)
    const frameRequests = [];
    for (const request of pageRequests) {
      const f = request.frame();
      if (!f || !f.url().includes('/application-pages/')) continue;
      const headers = await request.allHeaders();
      frameRequests.push({ kind: request.resourceType(), method: request.method(), url: redactTokens(request.url()), origin: headers.origin ?? null, authorizationAttached: Boolean(headers.authorization), authorizationIsTheDesktopsOwnerCredential: headers.authorization === credential });
    }
    obs.requestsFromTheSandboxedFrame = frameRequests.slice(0, 12);
    const fromFrameWithOrigin = frameRequests.filter(r => r.origin !== null);
    check(fromFrameWithOrigin.length > 0 && fromFrameWithOrigin.every(r => r.origin === 'null'), `every request of the sandboxed frame that carries an Origin carries "null": ${JSON.stringify(fromFrameWithOrigin.slice(0, 3))}`);
    check(frameRequests.length > 0 && frameRequests.every(r => r.authorizationAttached && r.authorizationIsTheDesktopsOwnerCredential), 'the desktop attached its owner credential to every request of the sandboxed frame (trigger 2)');
    obs.trigger1_originNull = true; obs.trigger2_credentialAttached = true;
    // the page's own sanctioned traffic worked
    obs.query = result.query; obs.notifications = result.notifications;
    check(result.query.ok && result.query.value.secrets.apiKey === 'NOT_SET', 'the page queried its backend through the transport');
    check(result.notifications === 'opened', 'the page opened its notifications WebSocket');
    // everything else was refused to the page
    obs.refusedToThePage = Object.fromEntries(['graphql', 'studioRest', 'studioRestWrite', 'ownerAction', 'oldBackendRoute', 'studioSocket', 'localStorage', 'cookie', 'parentDom', 'electronBridge'].map(k => [k, result[k]]));
    for (const key of ['graphql', 'studioRest', 'studioRestWrite', 'ownerAction', 'oldBackendRoute']) check(!result[key].ok, `${key} must fail in the page: ${JSON.stringify(result[key])}`);
    check(result.studioSocket === 'refused', 'a Studio WebSocket is refused to the page');
    check(!result.localStorage.ok && !result.parentDom.ok, 'no localStorage, no parent DOM');
    check(result.electronBridge.ok && result.electronBridge.value === 'undefined', `the page has no desktop bridge: ${JSON.stringify(result.electronBridge)}`);
    obs.cookie = result.cookie;
    check(!result.cookie.ok || result.cookie.value === '', 'no cookies in the opaque origin');
    // the node itself saw them and refused (its own log lines)
    const lines = (await listLogLines()).filter(line => /REMOTE_ACCESS_ORIGIN_REFUSED/.test(line));
    obs.nodeRefusalLines = lines.filter(line => /\/graphql|\/rest\/applications\/.*\/configuration|\/rest\/node-access|\/ws\/projects/.test(line)).slice(0, 8).map(scrub);
    check(obs.nodeRefusalLines.length >= 3, `the node logged its own refusals of the page's Studio calls: ${lines.length}`);
    // the configuration was not changed by the page's write attempt
    const config = await rest('GET', `/applications/${encodeURIComponent(appA)}/configuration`);
    check(JSON.stringify(config.body).indexOf('page-wrote-this') < 0, 'the page could not write configuration');
  });

  await caseRunner('API-21', async obs => {
    // AC-001 second clause: the same requests straight to the node with Origin null and the owner credential are refused
    const pageA = (await descriptorOf(appA)).body;
    const asNull = { origin: 'null' };
    obs.directToTheNode = {};
    for (const [label, method, route, body] of [
      ['graphql', 'POST', '/graphql', { query: '{ __typename }' }],
      ['studioRestRead', 'GET', `/rest/applications/${encodeURIComponent(appA)}/configuration`],
      ['studioRestWrite', 'PUT', `/rest/applications/${encodeURIComponent(appA)}/configuration`, { changes: [{ key: 'greeting', action: 'SET_VALUE', value: 'x' }] }],
      ['ownerAction', 'GET', '/rest/node-access/owner-credentials'],
      ['descriptor', 'GET', `/rest/applications/${encodeURIComponent(appA)}/page`],
      ['oldBackendRoute', 'POST', `/rest/applications/${encodeURIComponent(appA)}/backend/queries/readConfiguration`, { input: {} }],
    ]) {
      const answer = await direct(method, route, { origin: 'null', body });
      obs.directToTheNode[label] = { status: answer.status, code: answer.code };
      check(answer.status === 403 && answer.code === 'REMOTE_ACCESS_ORIGIN_REFUSED', `${label} refused by the node: ${JSON.stringify(answer)}`);
    }
    const sockets = {};
    for (const route of ['/ws/projects', '/ws/agent-package-definitions']) {
      sockets[route] = await new Promise(resolve => {
        // Node's WebSocket cannot set Origin; use http upgrade by hand
        import('node:http').then(({ default: http }) => {
          const req = http.request(`${backend}${route}`, { headers: { connection: 'Upgrade', upgrade: 'websocket', 'sec-websocket-version': '13', 'sec-websocket-key': 'dGhlIHNhbXBsZSBub25jZQ==', origin: 'null', authorization: credential } });
          req.on('upgrade', () => { resolve('upgraded'); req.destroy(); });
          req.on('response', response => { resolve(response.statusCode); response.resume(); });
          req.on('error', () => resolve('error'));
          req.end();
        });
      });
      check(sockets[route] === 403, `Studio WebSocket ${route} refused with 403 (${sockets[route]})`);
    }
    obs.directToTheNode.studioSockets = sockets;
    // the owner credential alone (no Origin) still works on the same routes: programmatic owners are unchanged
    obs.directWithoutOrigin = {};
    for (const [label, method, route] of [['configuration', 'GET', `/rest/applications/${encodeURIComponent(appA)}/configuration`], ['descriptor', 'GET', `/rest/applications/${encodeURIComponent(appA)}/page`]]) {
      const answer = await direct(method, route);
      obs.directWithoutOrigin[label] = answer.status;
      check(answer.status === 200, `${label} with the owner credential and no Origin: ${answer.status}`);
    }
    // AC-003: app A's page to app B's page path; a guessed token; B's own page path with B's token works only with B's token
    await attackFrame.evaluate(otherId => { window.__otherApplicationId = otherId; }, appB);
    const crossed = await attackFrame.evaluate(async () => window.__probe.attempts.otherApplicationPage());
    const guessed = await attackFrame.evaluate(async () => window.__probe.attempts.guessedToken());
    obs.fromThePage = { appAtoB: crossed, guessedToken: guessed };
    check(crossed.ok && crossed.value === 404, `app A's page cannot reach app B's page path: ${JSON.stringify(crossed)}`);
    check(guessed.ok && guessed.value === 404, `a guessed token is refused: ${JSON.stringify(guessed)}`);
    const pageB = (await descriptorOf(appB)).body;
    const crossedDirect = await direct('POST', `/rest${pageB.pagePath.replace(/[^/]+$/, pageA.pagePath.split('/').at(-1))}/backend/queries/readConfiguration`, { origin: 'null', body: { input: {} } });
    const ownB = await direct('POST', `/rest${pageB.pagePath}/backend/queries/readConfiguration`, { origin: 'null', body: { input: {} } });
    obs.directCrossed = { status: crossedDirect.status, code: crossedDirect.code, acaoNull: crossedDirect.acao === 'null' };
    obs.directOwnPageWithOwnToken = { status: ownB.status, acao: ownB.acao };
    check(crossedDirect.status === 404 && crossedDirect.code === 'APPLICATION_PAGE_NOT_FOUND', 'app A\'s token on app B\'s page path: 404');
    check(ownB.status === 200 && ownB.acao === 'null', 'B\'s own token on B\'s page path with Origin null: admitted');
  });

  // AC-005: the entry URL opened top-level, outside Studio's iframe: the Studio window itself is navigated to it (CDP), as opening
  // the address would; the desktop attaches the owner credential to that navigation too. Then the window goes back to Studio.
  await caseRunner('API-21-top-level', async obs => {
    const descriptor = (await descriptorOf(appA)).body;
    const target = `${backend}/rest${descriptor.entryAssetPath}`;
    const studioUrl = page.url();
    try {
      await page.goto(target, { waitUntil: 'domcontentloaded', timeout: 30000 });
      obs.navigation = 'the Studio window loaded the application entry URL as its top-level document';
      const result = await page.evaluate(async node => {
        const attempt = async (url, init) => { try { return (await fetch(url, init)).status; } catch (error) { return `blocked: ${String(error.message || error)}`; } };
        let storage = 'available';
        try { window.localStorage.getItem('x'); } catch { storage = 'SecurityError'; }
        return { href: location.pathname.replace(/\/application-pages\/[^/]+\/[^/]+/, '/application-pages/<id>/<token>'), origin: self.origin, storage, graphql: await attempt(`${node}/graphql`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{"query":"{ __typename }"}' }), studioRest: await attempt(`${node}/rest/node-access/owner-credentials`), electronBridge: typeof window.electronAPI };
      }, backend);
      obs.topLevel = result;
      check(result.origin === 'null' && result.storage === 'SecurityError', 'the entry URL opened top-level still runs with origin "null"');
      check(String(result.graphql).startsWith('blocked') && String(result.studioRest).startsWith('blocked'), `top-level page cannot read node APIs: ${JSON.stringify(result)}`);
      obs.note = 'the window was navigated through the debugging protocol (the shell blocks user navigation); its preload bridge is a property of the window, not of the page';
    } finally {
      await page.goto(studioUrl, { waitUntil: 'domcontentloaded', timeout: 60000 }).catch(() => undefined);
      await gql('{ __typename }').catch(() => undefined);
    }
  });

  // AC-004: a previewed HTML file (Studio's HtmlPreviewer shape: sandbox="allow-scripts", served by the node) and the extension frame's shape
  await caseRunner('API-23', async obs => {
    const created = await gql('mutation($input: CreateWorkspaceInput!){ createWorkspace(input:$input){ workspaceId absolutePath } }', { input: { rootPath: workspaceRoot } });
    obs.workspaceSetup = { created: Boolean(created?.data?.createWorkspace), errors: created?.errors?.[0]?.message ?? null };
    // the file the user (or an agent) wrote: a page whose script calls the app page path with the right application but no token, and node APIs
    const pageA = (await descriptorOf(appA)).body;
    const html = `<!doctype html><meta charset="utf-8"><body><script>
const node = ${JSON.stringify(backend)};
const outcome = async (label, fn) => { try { return { label, ok: true, value: await fn() }; } catch (e) { return { label, ok: false, error: String(e.message || e) }; } };
const sock = (url) => new Promise(r => { const s = new WebSocket(url); const t = setTimeout(() => r('timeout'), 8000); s.onopen = () => { clearTimeout(t); r('opened'); s.close(); }; s.onerror = () => { clearTimeout(t); r('refused'); }; });
(async () => {
  const id = ${JSON.stringify(appA)};
  const res = { origin: self.origin,
    graphql: await outcome('graphql', async () => (await fetch(node + '/graphql', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{"query":"{ __typename }"}' })).status),
    studioRest: await outcome('studioRest', async () => (await fetch(node + '/rest/applications/' + encodeURIComponent(id) + '/configuration')).status),
    ownerAction: await outcome('ownerAction', async () => (await fetch(node + '/rest/node-access/owner-credentials')).status),
    appRouteWithoutToken: await outcome('appRouteWithoutToken', async () => (await fetch(node + '/rest/application-pages/' + encodeURIComponent(id) + '/' + 'A'.repeat(43) + '/backend/queries/readConfiguration', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{"input":{}}' })).status),
    appRoutePreflight: await outcome('appRoutePreflight', async () => (await fetch(node + '/rest/application-pages/' + encodeURIComponent(id) + '/' + 'A'.repeat(43) + '/backend/queries/readConfiguration', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{"input":{}}' })).status),
    appSocketWithoutToken: await sock(node.replace('http', 'ws') + '/ws/application-pages/' + encodeURIComponent(id) + '/' + 'A'.repeat(43) + '/backend/notifications'),
    studioSocket: await sock(node.replace('http', 'ws') + '/ws/projects'),
  };
  document.body.dataset.result = JSON.stringify(res);
})();
<\/script>`;
    await fs.writeFile(path.join(workspaceRoot, 'preview-probe.html'), html);
    // Studio's own previewer builds exactly this frame: a sandboxed iframe on the node's static route of the workspace
    const workspaceId = created?.data?.createWorkspace?.workspaceId;
    obs.workspaceId = workspaceId ? 'created' : 'missing';
    check(workspaceId, `a workspace for the preview: ${JSON.stringify(obs.workspaceSetup)}`);
    const src = `${backend}/rest/workspaces/${workspaceId}/static/preview-probe.html`;
    await page.evaluate(src => {
      const frame = document.createElement('iframe');
      frame.id = 'api-23-preview'; frame.setAttribute('sandbox', 'allow-scripts'); frame.src = src;
      frame.style.cssText = 'position:fixed;right:0;bottom:0;width:400px;height:200px;z-index:99999;background:white';
      document.body.appendChild(frame);
    }, src);
    const frame = await waitFor('the preview frame', async () => page.frames().find(f => f.url().includes('/static/preview-probe.html')), 30000);
    const result = JSON.parse(await waitFor('the preview result', async () => frame.evaluate(() => document.body?.dataset?.result), 40000));
    obs.previewedFile = result;
    check(result.origin === 'null', 'the previewed file runs with origin "null"');
    for (const key of ['graphql', 'studioRest', 'ownerAction']) check(!result[key].ok, `${key} refused to the previewed file: ${JSON.stringify(result[key])}`);
    check(result.studioSocket === 'refused' && result.appSocketWithoutToken === 'refused', 'sockets refused to the previewed file');
    check(!result.appRouteWithoutToken.ok || result.appRouteWithoutToken.value === 404, 'the app route without the right token is refused to the previewed file');
    await page.evaluate(() => document.getElementById('api-23-preview')?.remove());
    // the extension frame sends the same request shape (sandboxed, Origin null, credential attached by URL): proven for the node at the crafted-request level
    obs.extensionPage = 'not installed in a test-owned instance (signed catalog only); same request shape as the previewed file, proven at the node by crafted Origin null requests (API-21, API-10)';
  });

  // AC-004, the extension page: a test-owned extension is planted in the instance's own data folder (an extension installs from a signed
  // catalog only, which a test-owned instance cannot use; the node reads a page from `extensions/<id>/package/ui/`), then loaded in a frame
  // with the attributes Studio's `ExtensionPageFrame.vue` gives it. The node serves it with its own CSP (`sandbox allow-scripts … connect-src 'none'`).
  await caseRunner('API-23-extension', async obs => {
    const extensionDir = path.join(dataRoot, 'server-data', 'extensions', 'api-probe', 'package');
    await fs.mkdir(path.join(extensionDir, 'ui'), { recursive: true });
    await fs.writeFile(path.join(extensionDir, 'extension.json'), JSON.stringify({ id: 'api-probe', name: 'API probe', description: 'Test-owned extension page', version: '1.0.0', contractVersion: 1, offeredOn: 'every-node', platforms: [`${process.platform}-${process.arch}`] }));
    const pageA = (await descriptorOf(appA)).body;
    await fs.writeFile(path.join(extensionDir, 'ui', 'index.html'), `<!doctype html><meta charset="utf-8"><body><script>
const node = ${JSON.stringify(backend)};
let violations = 0;
document.addEventListener('securitypolicyviolation', () => { violations += 1; });
const outcome = async (fn) => { try { return { ok: true, value: await fn() }; } catch (e) { return { ok: false, error: String(e.message || e).slice(0, 60) }; } };
const sock = (url) => new Promise(r => { try { const s = new WebSocket(url); const t = setTimeout(() => r('timeout'), 5000); s.onopen = () => { clearTimeout(t); r('opened'); s.close(); }; s.onerror = () => { clearTimeout(t); r('refused'); }; } catch (e) { r('refused: ' + String(e.message || e).slice(0, 40)); } });
(async () => {
  const res = { origin: self.origin,
    graphql: await outcome(async () => (await fetch(node + '/graphql', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{"query":"{ __typename }"}' })).status),
    appRoute: await outcome(async () => (await fetch(node + ${JSON.stringify(`/rest${pageA.pagePath}/backend/queries/readConfiguration`)}, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{"input":{}}' })).status),
    studioSocket: await sock(node.replace('http', 'ws') + '/ws/projects'),
    appSocket: await sock(node.replace('http', 'ws') + ${JSON.stringify(`/ws${pageA.pagePath}/backend/notifications`)}),
  };
  await new Promise(r => setTimeout(r, 300));
  res.cspViolations = violations;
  document.body.dataset.result = JSON.stringify(res);
})();
<\/script>`);
    const before = (await listLogLines()).filter(line => /Node request refused|REMOTE_ACCESS_ORIGIN_REFUSED/.test(line)).length;
    await page.evaluate(src => {
      const frame = document.createElement('iframe');
      frame.id = 'api-23-extension'; frame.setAttribute('sandbox', 'allow-scripts'); frame.setAttribute('allow', 'clipboard-write'); frame.setAttribute('referrerpolicy', 'no-referrer'); frame.src = src;
      frame.style.cssText = 'position:fixed;right:0;bottom:0;width:400px;height:200px;z-index:99999;background:white';
      document.body.appendChild(frame);
    }, `${backend}/rest/extensions/api-probe/ui/index.html`);
    const frame = await waitFor('the extension page frame', async () => page.frames().find(f => f.url().includes('/extensions/api-probe/ui/')), 30000);
    const result = JSON.parse(await waitFor('the extension page result', async () => frame.evaluate(() => document.body?.dataset?.result), 40000));
    await page.evaluate(() => document.getElementById('api-23-extension')?.remove());
    obs.extensionPage = result;
    const served = await direct('GET', '/rest/extensions/api-probe/ui/index.html');
    obs.servedPageSecurityPolicy = served.csp;
    check(served.status === 200 && /sandbox allow-scripts/.test(served.csp ?? '') && /connect-src 'none'/.test(served.csp ?? ''), `the node serves the extension page with its sandbox CSP: ${served.status} ${served.csp}`);
    check(result.origin === 'null', 'the extension page runs with origin "null"');
    check(!result.graphql.ok && !result.appRoute.ok, `the extension page cannot call node GraphQL or an app route: ${JSON.stringify(result)}`);
    check(String(result.studioSocket).startsWith('refused') && String(result.appSocket).startsWith('refused'), 'the extension page cannot open the node WebSockets');
    check(result.cspViolations >= 4, `the browser blocked every connection by CSP: ${result.cspViolations}`);
    obs.noRequestReachedTheNode = (await listLogLines()).filter(line => /Node request refused|REMOTE_ACCESS_ORIGIN_REFUSED/.test(line)).length === before;
    check(obs.noRequestReachedTheNode, 'the node saw no request from the extension page (the CSP stops them in the browser first)');
  });

  // ---- API-22: the maintained apps as built --------------------------------------------------------------------------------
  await caseRunner('API-22-brief', async obs => {
    const before = consoleLines.length;
    const frame = await enterApplication(maintained.briefId);
    await waitFor('the brief studio shell', async () => frame.evaluate(() => Boolean(document.querySelector('#brief-title-input'))), 60000);
    await shot('API-22-brief-studio-entered');
    await frame.fill('#brief-title-input', 'Desktop isolation brief');
    await frame.click('#create-brief-button');
    await waitFor('the brief in the list', async () => frame.evaluate(() => document.querySelectorAll('#brief-list button[data-brief-id]').length > 0), 60000);
    obs.briefCreatedThroughTheBackendGraphql = true;
    await frame.click('#brief-list button[data-brief-id]');
    await waitFor('Generate draft', async () => frame.evaluate(() => Boolean(document.querySelector('#launch-draft-run'))), 30000);
    const afterCreate = consoleLines.length;
    await frame.click('#launch-draft-run');
    await waitFor('the draft run reached the model', async () => model.requests.length > 0, 120000);
    await waitFor('Brief Studio refreshed after the launch', async () => consoleLines.slice(afterCreate).some(line => line.startsWith('[BriefStudio] refresh start')), 60000);
    obs.notification = consoleLines.slice(before).find(line => line.startsWith('[BriefStudio] notification received'));
    check(obs.notification, 'Brief Studio received a notification over its notifications WebSocket');
    await sleep(3000);
    obs.runShownInBrief = /Run\s/.test(await bodyText(frame));
    obs.modelCalls = model.requests.length;
    await shot('API-22-brief-studio-run');
    check(model.requests.length > 0, 'the app launched an agent team run that called the model');
  });

  await caseRunner('API-22-socratic', async obs => {
    const frame = await enterApplication(maintained.socraticId);
    await waitFor('the Socratic shell', async () => frame.evaluate(() => Boolean(document.querySelector('#lesson-prompt-input'))), 60000);
    await shot('API-22-socratic-entered');
    await frame.fill('#lesson-prompt-input', 'Solve 3x + 5 = 20');
    await frame.click('#start-lesson-button');
    await waitFor('the lesson in the list', async () => frame.evaluate(() => document.querySelectorAll('#lesson-list button[data-lesson-id]').length > 0), 90000);
    const reply = await waitFor('the tutor answered over agent communication', async () => {
      const text = await frame.evaluate(() => document.querySelector('#lesson-detail')?.innerText ?? '');
      return /FIXTURE-TUTOR-REPLY|Tutor response complete/.test(text) ? text.match(/FIXTURE-TUTOR-REPLY[^\n]*|Tutor response complete[^\n]*/)[0] : null;
    }, 120000);
    obs.liveTutor = reply;
    obs.tutorReplyShown = true;
    obs.modelCalls = model.requests.length;
    check(model.requests.length > 0, 'the tutor agent called the model');
    await shot('API-22-socratic-tutor-reply');
    obs.notificationsListed = /lesson\./.test(await frame.evaluate(() => document.querySelector('#notification-list')?.innerText ?? ''));
    check(obs.tutorReplyShown, 'the tutor answered through the agent-communication WebSocket');
  });

  await caseRunner('API-22-fixture', async obs => {
    // the configuration fixture's own backend WebSocket route (a route WebSocket through the page path): the route reads a secret
    // when it opens, so a dummy value is saved first (never a real key)
    const saved = await rest('PUT', `/applications/${encodeURIComponent(appA)}/configuration`, { changes: [{ key: 'apiKey', action: 'SET_SECRET', secret: `dummy-desktop-${Date.now()}` }] });
    check(saved.status === 200, `a dummy secret saved: ${saved.status}`);
    const frameAttack = await enterApplication(appA);
    await probeResult(frameAttack);
    const outcome = await frameAttack.evaluate(async () => {
      const t = window.__probe.transport;
      return await new Promise(resolve => {
        const s = new WebSocket(t.backendWebSocketBaseUrl + '/probe'); const frames = []; let opened = false;
        const timer = setTimeout(() => resolve({ result: opened ? 'opened-no-frame' : 'timeout', frames }), 15000);
        s.onopen = () => { opened = true; };
        s.onmessage = event => { frames.push(String(event.data).slice(0, 60)); clearTimeout(timer); s.close(); resolve({ result: 'message', frames }); };
        s.onerror = () => { clearTimeout(timer); resolve({ result: 'error', frames }); };
      });
    });
    obs.backendRouteSocket = outcome;
    check(outcome.result === 'message' && outcome.frames[0].includes('autobyteus.application-backend.websocket'), `the backend route WebSocket opened and answered: ${JSON.stringify(outcome)}`);
  });

  // ---- API-22b: AC-007 lifecycle ------------------------------------------------------------------------------------------
  await caseRunner('API-24', async obs => {
    // reload and re-entry
    const frame1 = await enterApplication(appA);
    const firstEntry = await probeResult(frame1);
    check(firstEntry.origin === 'null', 'entered');
    const tokenBefore = (await descriptorOf(appA)).body.pagePath.split('/').at(-1);
    // the in-app "Reload application" action (the immersive control panel): a fresh launch of the same page in the same window
    await frame1.evaluate(() => { window.__beforeReload = true; });
    await page.click('[data-testid="application-immersive-trigger"]');
    await page.click('[data-testid="application-immersive-reload"]');
    const reloadedFrame = await waitFor('a fresh page frame after the in-app reload', async () => {
      const f = page.frames().find(fr => fr.url().includes('/application-pages/'));
      if (!f) return null;
      const fresh = await f.evaluate(() => window.__beforeReload !== true && Boolean(document.body?.dataset?.probe)).catch(() => false);
      return fresh ? f : null;
    }, 60000);
    const afterInAppReload = await probeResult(reloadedFrame);
    obs.afterInAppReload = { origin: afterInAppReload.origin, query: afterInAppReload.query.ok, notifications: afterInAppReload.notifications };
    check(afterInAppReload.origin === 'null' && afterInAppReload.query.ok && afterInAppReload.notifications === 'opened', 'after the in-app Reload application action the page works');
    await shot('API-24-after-in-app-reload');
    await page.reload();
    await gql('{ __typename }');
    const frame2 = await enterApplication(appA);
    const second = await probeResult(frame2);
    obs.afterReload = { origin: second.origin, query: second.query.ok, notifications: second.notifications };
    check(second.origin === 'null' && second.query.ok && second.notifications === 'opened', 'after a reload of Studio and a new Enter the app works');
    // in-app reload action (if the surface shows one)
    // removal while open: the page's own calls and the descriptor are refused, and the app is gone from Studio
    const packageId = (await gql('{ applicationPackages { packageId } }')).data.applicationPackages.find(p => decodeURIComponent(p.packageId).includes('attack-a')).packageId;
    const removed = await gql('mutation($id:String!){ removeApplicationPackage(packageId:$id){ packageId } }', { id: packageId });
    check(!removed.errors, `removal: ${JSON.stringify(removed.errors)}`);
    await sleep(1000);
    const afterRemoval = await frame2.evaluate(async () => window.__probe.query()).catch(error => ({ ok: false, error: String(error) }));
    const descriptorAfter = await rest('GET', `/applications/${encodeURIComponent(appA)}/page`);
    obs.afterRemoval = { pageQueryOk: afterRemoval.ok, descriptorStatus: descriptorAfter.status };
    check(!afterRemoval.ok && descriptorAfter.status === 404, 'after removal the page cannot call its backend and the descriptor is 404');
    await shot('API-24-after-removal');
    // re-import: the app comes back and works after re-entry
    await importPackage(path.join(work, 'attack-a'));
    const appAgain = await idOf('configuration-probe');
    const frame3 = await enterApplication(appAgain);
    const third = await probeResult(frame3);
    obs.afterReimport = { origin: third.origin, query: third.query.ok };
    check(third.query.ok, 'after re-import and re-entry the app works');
    // node restart while the page is open: calls fail until the user re-enters
    const pageBefore = (await descriptorOf(appAgain)).body;
    const tokenOpen = pageBefore.pagePath.split('/').at(-1);
    const restart = await page.evaluate(async () => { const r = await window.electronAPI.restartServer(); return r?.status ?? r?.state ?? JSON.stringify(r).slice(0, 80); });
    obs.restartStatus = restart;
    await waitFor('the node healthy again', async () => fetch(`${backend}/rest/health`).then(r => r.ok).catch(() => false), 120000);
    await sleep(2000);
    // what the open page sees: the desktop reloads the window when its node restarts, so the frame is gone; and the old page path is dead on the node
    const frameAfterRestart = await frame3.evaluate(async () => window.__probe.query()).then(r => ({ stillThere: true, ok: r.ok }), error => ({ stillThere: false, why: String(error).slice(0, 70) }));
    obs.openFrameAfterRestart = frameAfterRestart;
    credential = null;
    await page.reload();
    await gql('{ __typename }');
    await waitFor('the credential the desktop attaches after the restart', async () => credential);
    const stale = await direct('POST', `/rest${pageBefore.pagePath}/backend/queries/readConfiguration`, { origin: 'null', body: { input: {} } });
    obs.oldPagePathAfterRestart = { status: stale.status, code: stale.code };
    check(stale.status === 404 && stale.code === 'APPLICATION_PAGE_NOT_FOUND', `the old page path is dead after the node restarted: ${JSON.stringify(obs.oldPagePathAfterRestart)}`);
    const newToken = (await descriptorOf(appAgain)).body.pagePath.split('/').at(-1);
    obs.tokenRotated = newToken !== tokenOpen;
    check(obs.tokenRotated, 'the node issues a new page token after a restart');
    const frame4 = await enterApplication(appAgain);
    const fourth = await probeResult(frame4);
    obs.afterRestartReentry = { origin: fourth.origin, query: fourth.query.ok, notifications: fourth.notifications };
    check(fourth.query.ok && fourth.notifications === 'opened', 'after the restart, re-entering the app works');
    await shot('API-24-after-restart-reentry');
  });

  // CR-001, second site: the desktop logs a failed load of any of its frames (did-fail-load); a frame on an application page path whose
  // load fails (here: connection refused on a closed port) must not put its token in the desktop log
  await caseRunner('API-24-failload', async obs => {
    const marker = `Fx${'0123456789abcdefghijklmnopqrstuvwxyzABCDE'}`.slice(0, 43);
    inducedMarkers.add(marker);
    const closedPort = await new Promise(resolve => { import('node:net').then(({ default: net }) => { const server = net.createServer(); server.listen(0, '127.0.0.1', () => { const { port } = server.address(); server.close(() => resolve(port)); }); }); });
    await page.evaluate(src => {
      const frame = document.createElement('iframe');
      frame.id = 'api-24-failload'; frame.setAttribute('sandbox', 'allow-scripts allow-forms allow-modals'); frame.style.display = 'none'; frame.src = src;
      document.body.appendChild(frame);
    }, `http://127.0.0.1:${closedPort}/rest/application-pages/some-app/${marker}/assets/ui/index.html`);
    // the desktop logs a failed load as a multi-line entry ("Page failed to load: {" … validatedURL …): read the whole file
    const appLog = path.join(dataRoot, 'logs', 'app.log');
    const entry = await waitFor('the desktop log entry of the failed frame load', async () => {
      const text = await fs.readFile(appLog, 'utf8').catch(() => '');
      const found = [...text.matchAll(/Page failed to load: \{[^}]*some-app[^}]*\}/g)].map(match => match[0]);
      return found.length ? found : null;
    }, 30000);
    await page.evaluate(() => document.getElementById('api-24-failload')?.remove());
    obs.desktopLogEntry = entry.at(-1).split('\n').map(line => line.trim()).filter(Boolean).slice(0, 8); // holds no token (checked below), so it is shown as written
    check(entry.every(text => !text.includes(marker)), 'the failed frame load did not put the page token in the desktop log');
    check(entry.some(text => text.includes('/application-pages/some-app/[REDACTED]/')), 'the desktop log entry names the page path with the token redacted');
  });

  if (arg('keep')) {
    // development aid: leave the instance (and the fake model, the devkit sessions) running until a stop file appears
    await fs.writeFile(path.join(outputDir, 'keep.json'), JSON.stringify({ controlPort: instance.controlPort, serverPort: instance.serverPort, instanceId: instance.instanceId, modelOrigin: model.origin, maintained, appA, appB, credentialAttached: Boolean(credential) }));
    await waitFor('the stop file', async () => fs.stat(path.join(outputDir, 'stop-keep')).then(() => true, () => false), 3 * 3600 * 1000);
  }

  // ---- logs: what the desktop and the node persisted ------------------------------------------------------------------------
  evidence.tokensSeen = tokens.size;
  evidence.result = Object.values(evidence.cases).every(c => c.result === 'Pass') ? 'Pass' : 'Fail';
} catch (error) {
  evidence.error = error?.stack || String(error);
  process.stderr.write(`${evidence.error}\n`);
} finally {
  // ---- stop (canonical), then search the instance's files for every page token ------------------------------------------------
  try { await shot('final-state'); } catch { /* window gone */ }
  try { await browser?.close(); } catch { /* detached */ }
  let stopped = null;
  try { stopped = (await launcher(['stop', instance.instanceId])).json; } catch (error) { stopped = { error: String(error) }; }
  evidence.launcherStop = stopped;
  try { for (const session of devkitSessions ?? []) await session.stop(); } catch { /* stopped */ }
  try { await model?.close(); } catch { /* closed */ }
  if (instance) {
    const listed = (await launcher(['list'])).json;
    evidence.afterStop = { listedHere: Boolean(listed.result?.instances?.find?.(i => i.instanceId === instance.instanceId && i.running)) };
    const files = [];
    const walk = async dir => { for (const entry of await fs.readdir(dir, { withFileTypes: true }).catch(() => [])) { const full = path.join(dir, entry.name); if (entry.isDirectory()) await walk(full); else if (entry.isFile()) files.push(full); } };
    await walk(dataRoot);
    if (instance.logPath) files.push(instance.logPath);
    const logFiles = files.filter(f => /\.(log|txt|json|jsonl|md)$/i.test(f) || /logs?\//.test(f));
    const holding = [];
    const inducedMarkerFiles = [];
    const briefLines = [];
    let briefRedacted = 0;
    let tokenShapedOutsideRedaction = 0;
    let electronStderrCaptureTokenShaped = 0; // the launcher's capture of Electron's own stderr (not a file the app keeps), where the induced failed load is named
    const tokenShape = /\/application-pages\/[^/\s]+\/(?!\[REDACTED\])[A-Za-z0-9_-]{43}(?![A-Za-z0-9_-])/g;
    for (const file of logFiles) {
      let text; try { text = await fs.readFile(file, 'utf8'); } catch { continue; }
      for (const token of tokens) if (text.includes(token)) holding.push(path.relative(dataRoot, file));
      for (const marker of inducedMarkers) if (text.includes(marker)) inducedMarkerFiles.push(path.relative(dataRoot, file));
      const shaped = (text.match(tokenShape) ?? []).length;
      if (file === instance.logPath) electronStderrCaptureTokenShaped += shaped; else tokenShapedOutsideRedaction += shaped;
      for (const line of text.split('\n')) if (line.includes('[BriefStudio]') && line.includes('source=')) { briefLines.push(scrub(line).slice(0, 330)); if (/\/application-pages\/[^/\s]+\/\[REDACTED\]\//.test(line)) briefRedacted += 1; }
    }
    evidence.logSearch = { tokensSearched: tokens.size, filesSearched: logFiles.length, filesHoldingAToken: [...new Set(holding)], filesHoldingTheInducedMarker: [...new Set(inducedMarkerFiles)], tokenShapedPageSegmentsOutsideRedaction: tokenShapedOutsideRedaction, electronStderrCaptureTokenShapedSegments: electronStderrCaptureTokenShaped, persistedBriefStudioLinesWithSource: briefLines.length, ofWhichRedacted: briefRedacted, sample: briefLines.slice(0, 3).map(line => line.replace(/bundle-app__[0-9a-f_]+/g, '<app>')) };
    if (tokenShapedOutsideRedaction > 0) evidence.result = 'Fail';
    if (holding.length) evidence.result = 'Fail';
    if (tokens.size > 0 && briefLines.length === 0) evidence.notes.push('No persisted [BriefStudio] line with source= was found: the desktop-log check had no line to judge.');
  }
  evidence.finishedAt = new Date().toISOString();
  await fs.writeFile(path.join(outputDir, 'result.json'), scrub(evidence));
  process.stdout.write(`${scrub({ result: evidence.result, cases: Object.fromEntries(Object.entries(evidence.cases).map(([k, v]) => [k, v.result])), logSearch: evidence.logSearch, error: evidence.error })}\n`);
  process.exit(evidence.result === 'Pass' ? 0 : 1);
}

/** Lines of the node's and the desktop's log files so far (the node's refusal lines are in the embedded server log). */
async function listLogLines() {
  const lines = [];
  const walk = async dir => { for (const entry of await fs.readdir(dir, { withFileTypes: true }).catch(() => [])) { const full = path.join(dir, entry.name); if (entry.isDirectory()) await walk(full); else if (/\.log$/.test(entry.name)) lines.push(...(await fs.readFile(full, 'utf8').catch(() => '')).split('\n')); } };
  await walk(dataRoot);
  if (instance?.logPath) lines.push(...(await fs.readFile(instance.logPath, 'utf8').catch(() => '')).split('\n'));
  return lines;
}
