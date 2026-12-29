// Applications on the phone's production bundle (autobyteus-781): the list, a page opened full screen under the phone's
// own page pass, setup from the phone, a stop and a restart of the node, outside links, the phone's removal, and the iPad
// split. Cases of `pnpm -C autobyteus-web test:e2e:mobile-shell`, run by `mobile-shell-probe.mjs` after its other modules
// (`--cases=MSP-781-1,…,MSP-781-8` runs only these).
//
// Stack (owned by these cases, removed at their end, inside the probe's temp root):
// - apps781, one more node from this worktree's `autobyteus-server-ts/dist/app.js` on the scripted AGY CLI (its own node:
//   the cases stop and start it and remove its phone without touching alpha and beta).
// - Four applications built from the configuration fixture (`autobyteus-server-ts/tests/fixtures/application-configuration/
//   build-package.mjs`) with a page that starts the real frontend SDK and a backend written here: a query `ping` (its
//   worker's pid), a query `notify` (publishes a notification), a WebSocket route `/echo`. The page subscribes to
//   notifications when it starts (as Lead Radar does) and has buttons for the query, the socket, a notification and an
//   outside link (`openExternalLink`).
//     Phone Probe   runnable, stopped at the start          (MSP-781-2: a tap starts it)
//     Phone Second  runnable, started by the owner first     (MSP-781-1: Running; MSP-781-2: one kept page)
//     Phone Model   a saved choice the node can't read                  (MSP-781-3 (i): the phone finishes setup)
//     Phone Key     a required key, not set                 (MSP-781-3 (ii): the computer finishes setup)
// - The phone: headless Chrome mapping 192.168.77.31 to 127.0.0.1, so the bundle is loaded from
//   `http://192.168.77.31:<port>/mobile` with that Host and Origin and paired through Phone Access (390×844). The outside
//   link goes to `http://links.example.test:<port>/781-link/…`, a recorder this module serves (mapped to 127.0.0.1 too).
//
// Cases:
//   MSP-781-1 AC-001, AC-010 (list)  Applications in the run list's menu opens the list: the four applications, Phone Second
//                  marked Running, Phone Model and Phone Key "Not set up", Phone Probe plain; no install, update or browse
//                  control; the router's `/applications` in the phone runtime opens the same screen; no sideways scroll at
//                  390 and 360 px.
//   MSP-781-2 AC-002, AC-006, AC-008 (UC-002, UC-003, UC-010, DS-008)  A tap on the stopped Phone Probe starts it and opens its
//                  page: the frame's address holds `pp.<device>.`, the page's query, its WebSocket and a notification work,
//                  and no request of the frame carries an Authorization header; ← and a tap again show the same page load;
//                  ⋮ › Reload page gives a new load on the same worker with no owner-only route called; opening Phone
//                  Second drops Phone Probe's page, and opening Phone Probe again loads it afresh.
//   MSP-781-3 AC-010, AC-011 (UC-011, UC-012, DEC-016, DEC-017)  (i) Phone Model: the not-set-up screen with Configure only;
//                  Configure shows the team's runtime and model rows, the settings, the key's state only ("Not set", a
//                  lock, no field); a model chosen and a setting changed, Save: the application starts and opens, and the
//                  owner's reads show the phone's model and setting. (ii) Phone Key: "Finish setting it up in AutoByteus
//                  on your computer." with Try again only; Try again does not start it; once the owner sets the key, Try
//                  again opens it.
//   MSP-781-4 AC-009 (UC-006, DEC-014)  The owner stops the open application on the computer: "<app> was stopped" /
//                  "Stopped from your computer.", the list's row loses Running; Try again starts a new page.
//   MSP-781-5 UC-006 (AR-005, AR-014, MP-001)  The node restarts (a) with the application open: "<node> restarted" /
//                  "<app> stopped.", the old pass is refused, Try again opens it under a new pass; (b) with the application
//                  kept and the phone on the run list: the restart still drops the kept page (a tap opens a new load under a
//                  new pass, never the dead page).
//   MSP-781-6 AC-007 (UC-004, DEC-006)  A click in the page asks for an outside link: the sheet "Open links.example.test in
//                  your browser?" with Cancel focused; Cancel opens nothing; Open opens the address in a new window; no
//                  request to `link-settings`.
//   MSP-781-8 UXJ-008 (iPad, 1180×820)  Applications in the right pane with the runs on the left and no ←; an application's
//                  page inside the right pane.
//   MSP-781-7 AC-003 (UC-005, TR-014)  The owner removes the phone while an application is open: every WebSocket in use closes
//                  at once (the page's route socket sees 4403 `REMOTE_ACCESS_DEVICE_REVOKED`), a request with the old pass is
//                  refused 403 `REMOTE_ACCESS_DEVICE_REVOKED`, and the phone's existing removed-phone path ends on its pairing
//                  screen with the session gone (by itself, or at ← and the node sheet's Check, as MSP-13; the steps between
//                  are recorded). Last: the phone is gone afterwards.
import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { ownerSocketUrl } from '../fixtures/probe-node-access.mjs';
import { MOBILE_APPLICATIONS_789_CASE_IDS, runMobileApplications789Cases } from './mobile-applications-789-cases.mjs';
import { MOBILE_APPLICATIONS_39_CASE_IDS, runMobileApplications39Cases } from './mobile-applications-39-cases.mjs';

const require = createRequire(import.meta.url);
const NodeWebSocket = require('ws');
const webDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const root = path.dirname(webDir);
const serverDir = path.join(root, 'autobyteus-server-ts');
const PHONE_HOST = '192.168.77.31';
const LINK_HOST = 'links.example.test';
const MODEL = 'gemini-3.8-flash-low';
const NODE_NAME = 'Apps Test Node';
const sel = id => `[data-testid="${id}"]`;
/** A page pass in any text: never kept in evidence. */
const hidePass = text => String(text).replace(/pp\.device_[0-9a-f]+\.[A-Za-z0-9_-]+/g, 'pp.…');

const BACKEND = `export default {
  definitionContractVersion: '7',
  queries: {
    ping: async (input) => ({ pong: true, echo: input?.text ?? null, pid: process.pid }),
    notify: async (input, context) => { await context.publishNotification('phone.probe', { n: input?.n ?? 1 }); return { published: true }; },
  },
  agentToolHandlers: { search_with_key: async () => ({ content: [{ type: 'text', text: 'ok' }] }) },
  webSocketRoutes: [{
    path: '/echo',
    async open(_request, session) {
      await session.send(JSON.stringify({ kind: 'opened' }));
      return { async onMessage(frame) { await session.send('echo:' + (frame.kind === 'text' ? frame.text : '')); } };
    },
  }],
};
`;

const pageSource = linkUrl => `
import { startApplication } from "@autobyteus/application-frontend-sdk";
startApplication({
  rootElement: document.getElementById("app"),
  onBootstrapped: ({ rootElement, applicationClient, openExternalLink }) => {
    const state = window.__phoneProbe = { loadId: Math.random().toString(36).slice(2), notifications: 0, ping: null, echo: null, echoClose: null, errors: [] };
    rootElement.innerHTML = '<div style="font:16px system-ui;padding:16px;display:grid;gap:12px;justify-items:start">'
      + '<h1 id="title" style="font-size:20px;margin:0">Phone probe page</h1>'
      + '<button id="ping" style="padding:10px 16px">Ping</button><button id="ws" style="padding:10px 16px">Echo</button>'
      + '<button id="notify" style="padding:10px 16px">Notify</button><button id="link" style="padding:10px 16px">Open the outside link</button>'
      + '<p id="out">ready</p></div>';
    const out = rootElement.querySelector("#out");
    const show = () => { out.textContent = JSON.stringify({ n: state.notifications, ping: state.ping, echo: state.echo }); };
    applicationClient.notifications.subscribe(() => { state.notifications += 1; show(); });
    rootElement.querySelector("#ping").onclick = async () => {
      try { state.ping = await applicationClient.backend.query("ping", { text: "from the phone" }); } catch (error) { state.errors.push(String(error)); }
      show();
    };
    rootElement.querySelector("#ws").onclick = async () => {
      try {
        const socket = await applicationClient.backend.connectWebSocket("/echo");
        socket.onMessage((frame) => { if (frame.kind === "text" && frame.text.startsWith("echo:")) { state.echo = frame.text; show(); } });
        socket.onClose((event) => { state.echoClose = { code: event.code, reason: event.reason }; show(); });
        await socket.ready;
        await socket.send({ kind: "text", text: "hello-781" });
      } catch (error) { state.errors.push(String(error)); show(); }
    };
    rootElement.querySelector("#notify").onclick = async () => {
      try { await applicationClient.backend.query("notify", { n: 1 }); } catch (error) { state.errors.push(String(error)); show(); }
    };
    rootElement.querySelector("#link").onclick = () => openExternalLink("${linkUrl}");
    document.body.dataset.ready = "1";
  },
});
`;

const textField = { key: 'greeting', label: 'Greeting', kind: 'text', default: 'hello', maxLength: 40 };
const keyField = required => ({ key: 'apiKey', label: 'API key', kind: 'secret', ...(required ? { required: true } : {}) });
/** The four applications of the cases (the header's table). */
export const PHONE_PROBE_APPLICATIONS = [
  { localId: 'phone-probe', name: 'Phone Probe', fields: [textField, keyField(false)] },
  { localId: 'phone-second', name: 'Phone Second', fields: [textField] },
  { localId: 'phone-model', name: 'Phone Model', fields: [textField, keyField(false)], model: 'gemini-retired-781', unreadableSavedChoice: true },
  { localId: 'phone-key', name: 'Phone Key', fields: [textField, keyField(true)] },
];

/**
 * Leaves the team of the application `spec.localId` with a saved choice the node can no longer read, so the application is
 * "Not set up" and choosing a model on the phone fixes it. A model the runtime doesn't list no longer does that: no runtime
 * is asked before an agent starts (autobyteus-68).
 */
export const makeSavedTeamChoiceUnreadable = async ({ node, applicationId, localId }) => {
  const saved = await node.rest('PUT', `/applications/${encodeURIComponent(applicationId)}/execution-resource-configurations/probeTeam`,
    { launchOverride: { kind: 'AGENT_TEAM', defaults: { runtimeKind: 'antigravity_cli', llmModelIdentifier: MODEL }, memberProfiles: [] } });
  if (saved.status !== 200) throw new Error(`no saved choice for ${localId}: ${JSON.stringify(saved)}`);
  const db = new DatabaseSync(path.join(node.dataDir, 'applications', localId, 'db', 'platform.sqlite'));
  db.exec('PRAGMA busy_timeout = 5000');
  const changes = Number(db.prepare('UPDATE __autobyteus_resource_configurations SET launch_profile_json = ? WHERE slot_key = ?')
    .run(JSON.stringify({ kind: 'AGENT' }), 'probeTeam').changes);
  db.close();
  if (changes !== 1) throw new Error(`the saved row of ${localId} was not rewritten (${changes} changed)`);
};

/**
 * Builds `specs` (entries of `PHONE_PROBE_APPLICATIONS`) under `packagesRoot`, each with the probe page whose link button
 * asks for `linkUrl` (or with the spec's own `page` source), imports them into a node through its owner GraphQL (`gql(query, variables)` returning `data`), and
 * returns their application IDs by local ID. The native real-app runs of autobyteus-781 import Phone Probe the same way.
 */
export const importPhoneProbeApplications = async ({ gql, packagesRoot, linkUrl, specs = PHONE_PROBE_APPLICATIONS }) => {
  const { buildConfigurationProbePackage } = await import(pathToFileURL(path.join(serverDir, 'tests/fixtures/application-configuration/build-package.mjs')).href);
  const esbuild = createRequire(path.join(root, 'autobyteus-application-devkit/package.json'))('esbuild');
  const pageFile = path.join(packagesRoot, 'phone-probe-page.mjs');
  await fs.mkdir(packagesRoot, { recursive: true });
  const before = new Set((await gql('query{listApplications{id}}')).listApplications.map(app => app.id));
  for (const spec of specs) {
    await fs.writeFile(pageFile, spec.page ?? pageSource(linkUrl));
    const pkg = buildConfigurationProbePackage({ destination: path.join(packagesRoot, spec.localId), applicationId: spec.localId, fields: spec.fields, ...(spec.model ? { model: spec.model } : {}), ...(spec.runtimeKind ? { runtimeKind: spec.runtimeKind } : {}) });
    const manifest = JSON.parse(await fs.readFile(pkg.manifestPath, 'utf8'));
    await fs.writeFile(pkg.manifestPath, `${JSON.stringify({ ...manifest, name: spec.name, description: `${spec.name}: a test application of the phone probe (autobyteus-781).`,
      ...(spec.requiredExtensions ? { requiredExtensions: spec.requiredExtensions } : {}) }, null, 2)}\n`);
    await fs.writeFile(path.join(pkg.applicationRoot, 'backend', 'dist', 'entry.mjs'), BACKEND);
    await esbuild.build({ entryPoints: [pageFile], bundle: true, format: 'esm', outfile: path.join(pkg.applicationRoot, 'ui', 'app.js'),
      nodePaths: [path.join(root, 'autobyteus-application-devkit/node_modules'), path.join(root, 'node_modules')],
      // The folder, so that the package root and its `agent-chat` entry both resolve.
      alias: { '@autobyteus/application-frontend-sdk': path.join(root, 'autobyteus-application-frontend-sdk/dist') }, logLevel: 'silent' });
    await fs.writeFile(path.join(pkg.applicationRoot, 'ui', 'index.html'),
      `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${spec.name}</title></head><body><main id="app"></main><script type="module" src="./app.js"></script></body></html>\n`);
    await gql('mutation($input: ImportApplicationPackageInput!){importApplicationPackage(input:$input){packageId}}', { input: { sourceKind: 'LOCAL_PATH', source: pkg.packageRoot } });
  }
  const listed = (await gql('query{listApplications{id localApplicationId name}}')).listApplications.filter(app => !before.has(app.id));
  return { app: Object.fromEntries(specs.map(spec => [spec.localId, listed.find(entry => entry.localApplicationId === spec.localId)?.id])), listed };
};

/**
 * @param probe the probe's helpers: `runCase`, `serverAt`, `freePort`, `chromium`, `executablePath`, `outputDir`, `evidence`,
 *   `selected`, `sleep`, `waitFor`, `assert`, `redact`.
 */
export const runMobileApplications781Cases = async (probe) => {
  const { runCase, serverAt, freePort, chromium, executablePath, outputDir, evidence, sleep, waitFor, assert, redact } = probe;
  const ids = ['MSP-781-1', 'MSP-781-2', 'MSP-781-3', 'MSP-781-4', 'MSP-781-5', 'MSP-781-6', 'MSP-781-8', 'MSP-781-7'];
  if (probe.selected && ![...ids, ...MOBILE_APPLICATIONS_789_CASE_IDS, ...MOBILE_APPLICATIONS_39_CASE_IDS].some(id => probe.selected.has(id))) return;
  const t0 = Date.now();
  const log = [];
  const note = (event, details = {}) => { log.push({ t: Date.now() - t0, event, ...details }); };
  const ev = evidence.mobileApplications781 = { log };
  const clean = text => hidePass(redact(text));

  const node = await serverAt('apps781', await freePort());
  const phoneOrigin = `http://${PHONE_HOST}:${node.port}`;
  const linkPort = await freePort();
  const linkHits = [];
  const linkServer = http.createServer((request, response) => { linkHits.push({ at: Date.now(), path: request.url }); response.end('<!doctype html><title>outside</title>outside link'); });
  await new Promise(resolve => linkServer.listen(linkPort, '127.0.0.1', resolve));
  const linkUrl = `http://${LINK_HOST}:${linkPort}/781-link/lead?q=phone`;

  /** Windows in which a browser error has a stated cause (the case stopped, restarted or removed something on purpose). */
  const expected = [];
  const expectErrors = (cause) => { const window = { from: Date.now(), until: Number.POSITIVE_INFINITY, cause }; expected.push(window); return () => { window.until = Date.now() + 8_000; }; };
  let currentCase = 'apps781-setup';
  let browser = null;
  const requests = [];
  const sockets = [];
  const popups = [];
  let phone = null;
  try {
    // ---- the applications --------------------------------------------------------------------------------------------
    const specs = PHONE_PROBE_APPLICATIONS;
    const { app, listed } = await importPhoneProbeApplications({ gql: node.gql, packagesRoot: path.join(path.dirname(node.dataDir), 'packages'), linkUrl, specs });
    assert(specs.every(spec => app[spec.localId]), 'apps781: the four applications imported', { listed });
    for (const spec of specs.filter(entry => entry.unreadableSavedChoice)) await makeSavedTeamChoiceUnreadable({ node, applicationId: app[spec.localId], localId: spec.localId });
    ev.applications = app;
    const route = (id, suffix) => `/applications/${encodeURIComponent(id)}${suffix}`;
    const owner = (method, id, suffix, body) => node.rest(method, route(id, suffix), body);
    const started = await owner('POST', app['phone-second'], '/backend/ensure-ready');
    assert(started.status === 200, 'the owner starts Phone Second', started);

    /** The node's running applications, as the owner's feed states them (its first frame). */
    const runningFrame = async () => {
      const socket = new NodeWebSocket(ownerSocketUrl(`${node.baseUrl.replace(/^http/, 'ws')}/ws/applications/running`));
      try {
        return await new Promise((resolve, reject) => {
          socket.once('message', data => resolve(JSON.parse(String(data)).payload));
          socket.once('error', reject);
          setTimeout(() => reject(new Error('no running-applications frame in 10 s')), 10_000);
        });
      } finally { socket.close(); }
    };
    const runningIds = async () => (await runningFrame()).applications.map(entry => entry.applicationId ?? entry.id);

    // ---- the phone ---------------------------------------------------------------------------------------------------
    browser = await chromium.launch({ headless: true, executablePath,
      args: ['--no-sandbox', '--disable-dev-shm-usage', `--host-resolver-rules=MAP ${PHONE_HOST} 127.0.0.1, MAP ${LINK_HOST} 127.0.0.1`] });
    const settings = await node.rest('PUT', '/remote-access/settings', { phoneAccessEnabled: true });
    assert(settings.status === 200, 'apps781 Phone Access on', settings);
    const pairing = await node.rest('POST', '/remote-access/pairing-sessions', { connectionWay: 'local_network', serverBaseUrl: phoneOrigin, serverName: NODE_NAME, trustedPrivateHttpAcknowledged: true });
    assert(pairing.status === 201 && pairing.body.mobileUrl, 'apps781 pairing session', pairing.status);
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, locale: 'en-US', timezoneId: 'UTC' });
    const page = await context.newPage();
    page.setDefaultTimeout(30_000);
    phone = { context, page };
    const browserError = (text, sourceUrl = '') => {
      const line = clean(`apps781 phone console: ${text}`);
      const window = expected.find(entry => Date.now() >= entry.from && Date.now() <= entry.until);
      let cause = window?.cause ?? null;
      if (!cause && /: Failed to load resource: the server responded with a status of 401 \(Unauthorized\)$/.test(line)
        && sourceUrl.startsWith(phoneOrigin) && new URL(sourceUrl).pathname === '/favicon.ico') cause = 'the browser\'s favicon request at the origin root (401 /favicon.ico, no credential)';
      evidence.browserErrors.push({ case: currentCase, line, known: Boolean(cause), ...(cause ? { cause } : {}) });
    };
    page.on('console', message => { if (message.type() === 'error') browserError(message.text(), message.location()?.url ?? ''); });
    page.on('pageerror', error => browserError(`pageerror ${error.message}`));
    page.on('requestfailed', request => evidence.failedRequests.push({ case: currentCase, label: 'apps781-phone', url: clean(request.url()), error: request.failure()?.errorText ?? null }));
    page.on('request', async (request) => {
      const url = request.url();
      if (!url.startsWith(phoneOrigin)) return;
      const headers = await request.allHeaders().catch(() => ({}));
      const pathname = new URL(url).pathname;
      let fromFrame = null;
      try { fromFrame = request.frame() !== page.mainFrame(); } catch { fromFrame = null; }
      requests.push({ at: Date.now(), case: currentCase, method: request.method(), path: hidePass(pathname), pagePass: /\/pp\.device_/.test(pathname),
        fromFrame, authorization: Boolean(headers.authorization) });
    });
    page.on('websocket', (socket) => {
      const entry = { at: Date.now(), case: currentCase, path: hidePass(new URL(socket.url()).pathname), pagePass: /\/pp\.device_/.test(socket.url()), closedAt: null };
      sockets.push(entry);
      socket.on('close', () => { entry.closedAt = Date.now(); });
    });
    context.on('page', (popup) => { popups.push({ at: Date.now(), case: currentCase, url: null }); const entry = popups.at(-1); popup.on('framenavigated', f => { if (f === popup.mainFrame()) entry.url = f.url(); }); });

    await page.goto(pairing.body.mobileUrl, { waitUntil: 'domcontentloaded', timeout: 120_000 });
    await page.locator(sel('mobile-pair-button')).click({ timeout: 60_000 });
    await page.locator(sel('mobile-run-list')).waitFor({ timeout: 60_000 });
    note('phone paired');

    const shot = name => page.screenshot({ path: path.join(outputDir, `${name}.png`) }).catch(() => undefined);
    const text = async id => (await page.locator(sel(id)).first().textContent({ timeout: 2_000 }).catch(() => null))?.replace(/\s+/g, ' ').trim() ?? null;
    const screenState = () => page.evaluate(() => document.querySelector('[data-testid="mobile-application-screen"]')?.getAttribute('data-state') ?? null);
    const shownScreen = () => page.evaluate(() => {
      // The phone screens are `position: fixed` (no offsetParent) and stack (z-20 over the run list): a screen is shown
      // when it renders and the element at its centre belongs to it.
      const visible = (el) => {
        if (!el || !el.checkVisibility({ visibilityProperty: true, opacityProperty: true })) return false;
        const box = el.getBoundingClientRect();
        if (box.width === 0 || box.height === 0) return false;
        const top = document.elementFromPoint(box.left + box.width / 2, box.top + Math.min(box.height / 2, 200));
        return Boolean(top) && el.contains(top);
      };
      return { app: visible(document.querySelector('[data-testid="mobile-application-screen"]')), list: visible(document.querySelector('[data-testid="mobile-applications"]')),
        runs: visible(document.querySelector('[data-testid="mobile-run-list"]')), configure: visible(document.querySelector('[data-testid="mobile-application-configure"]')),
        sheet: [...document.querySelectorAll('[role="dialog"]')].some(el => el.checkVisibility()) };
    });
    /** Applications is a row of the run list's menu (autobyteus-902). */
    const openApplicationsFromMenu = async () => {
      await page.locator(sel('mobile-menu-button')).click();
      await page.locator(sel('mobile-menu-applications')).click();
    };
    const waitState = (label, states, timeout = 60_000) => waitFor(`${label}: ${states.join('|')}`, async () => states.includes(await screenState()), timeout);
    const toApplications = async () => {
      // From wherever the previous step left the phone (a sheet, Configure, an application, the run list), as a person
      // backs out: close the sheet, ← out of Configure and the application, or open Applications from the run list.
      for (let step = 0; step < 6 && !(await shownScreen()).list; step += 1) {
        const shown = await shownScreen();
        if (shown.sheet) {
          const close = page.locator(`${sel('mobile-sheet-close')}:visible, ${sel('mobile-application-link-cancel')}:visible`).first();
          if (await close.count()) await close.click(); else await page.keyboard.press('Escape');
        }
        else if (shown.configure) await page.locator(sel('mobile-application-configure-back')).click();
        else if (shown.app) await page.locator(sel('mobile-application-back')).click();
        else if (shown.runs) await openApplicationsFromMenu();
        await sleep(400);
      }
      await page.locator(sel('mobile-applications-list')).waitFor({ timeout: 30_000 });
    };
    const rowFacts = id => page.evaluate((rowId) => {
      const row = document.querySelector(`[data-testid="mobile-application-row-${rowId}"]`);
      return row ? { text: row.textContent.replace(/\s+/g, ' ').trim(), running: Boolean(row.querySelector('[data-testid="application-running-chip"]')),
        runningText: row.querySelector('[data-testid="application-running-chip"]')?.textContent?.trim() ?? null,
        notSetUp: Boolean(row.querySelector(`[data-testid="mobile-application-not-set-up-${rowId}"]`)) } : null;
    }, id);
    /** A tap on the application's row; returns once the application screen shows that application (its state is its own, not the previous one's). */
    const nameOf = Object.fromEntries(specs.map(spec => [app[spec.localId], spec.name]));
    const openRow = async (id) => {
      await toApplications();
      await page.locator(sel(`mobile-application-row-${id}`)).click();
      await waitFor(`the screen of ${nameOf[id]}`, async () => (await text('mobile-application-title')) === nameOf[id] && (await shownScreen()).app, 20_000);
    };
    /** The application frame (the sandboxed iframe under the page path) and what its page reports. */
    const appFrame = async (id) => {
      let frame = null;
      await waitFor(`the frame of ${id}`, async () => {
        frame = page.frames().find(f => f.url().includes(`/application-pages/${encodeURIComponent(id)}/`) && f.url().includes('/assets/')) ?? null;
        return Boolean(frame) && (await frame.evaluate(() => document.body?.dataset.ready === '1').catch(() => false));
      }, 60_000);
      return frame;
    };
    const frameFacts = async frame => ({ pass: /\/pp\.device_[0-9a-f]+\./.test(frame.url()), passValue: /\/(pp\.device_[^/]+)\//.exec(frame.url())?.[1] ?? null,
      ...(await frame.evaluate(() => ({ loadId: window.__phoneProbe?.loadId ?? null, origin: window.origin }))) });
    const framesOf = id => page.frames().filter(f => f.url().includes(`/application-pages/${encodeURIComponent(id)}/`)).length;
    const pinia = (expression) => page.evaluate(expression);
    const nodeRestarts = () => pinia(() => document.querySelector('#__nuxt').__vue_app__.config.globalProperties.$pinia._s.get('runningApplications')?.nodeRestarts ?? null);
    const layout = () => page.evaluate(() => ({ scrollWidth: document.documentElement.scrollWidth, clientWidth: document.documentElement.clientWidth }));

    await runCase('MSP-781-1', async () => {
      currentCase = 'MSP-781-1';
      await openApplicationsFromMenu();
      await page.locator(sel('mobile-applications-list')).waitFor({ timeout: 30_000 });
      await waitFor('Phone Second marked Running', async () => (await rowFacts(app['phone-second']))?.running === true, 30_000);
      await waitFor('the not-set-up rows', async () => (await rowFacts(app['phone-model']))?.notSetUp && (await rowFacts(app['phone-key']))?.notSetUp, 30_000).catch(() => undefined);
      const rows = Object.fromEntries(await Promise.all(specs.map(async spec => [spec.localId, await rowFacts(app[spec.localId])])));
      const controls = await page.evaluate(() => [...document.querySelectorAll('[data-testid="mobile-applications"] button, [data-testid="mobile-applications"] a')]
        .map(el => el.textContent.replace(/\s+/g, ' ').trim()).filter(Boolean));
      const widths = {};
      for (const [width, height] of [[390, 844], [360, 780]]) { await page.setViewportSize({ width, height }); await sleep(300); widths[width] = await layout(); }
      await page.setViewportSize({ width: 390, height: 844 });
      await shot('MSP-781-1-applications-list');
      // The router's `/applications` (a link the desktop routes use) opens the same phone screen in the phone runtime.
      await page.evaluate(() => document.querySelector('#__nuxt').__vue_app__.config.globalProperties.$router.push('/'));
      await page.locator(sel('mobile-run-list')).waitFor();
      await page.evaluate(() => document.querySelector('#__nuxt').__vue_app__.config.globalProperties.$router.push('/applications'));
      await sleep(1_000);
      const routed = { url: new URL(page.url()).search, shown: await shownScreen(), unsupported: await page.locator(sel('mobile-unsupported-notice')).count() };
      const facts = { rows, controls, widths, routed };
      assert(Object.values(rows).every(Boolean), 'AC-001 every installed application is listed', facts);
      assert(rows['phone-second'].running && /Running/.test(rows['phone-second'].runningText ?? ''), 'AC-001 the running application is marked Running', facts);
      assert(!rows['phone-probe'].running && !rows['phone-probe'].notSetUp, 'AC-001 a stopped, set-up application is plain', facts);
      assert(rows['phone-model'].notSetUp && rows['phone-key'].notSetUp && !rows['phone-model'].running, 'AC-010 the not-set-up applications say "Not set up" in the list', facts);
      assert(!controls.some(label => /install|update|browse|available|remove/i.test(label)), 'AC-001 no install, update or browse control', facts);
      assert(Object.values(widths).every(w => w.scrollWidth <= w.clientWidth), 'no sideways scroll at 390 and 360 px', facts);
      assert(routed.shown.list && /screen=applications/.test(routed.url), '`/applications` opens the phone Applications screen (the removed gate)', facts);
      return facts;
    });

    let probePage = null;
    await runCase('MSP-781-2', async () => {
      currentCase = 'MSP-781-2';
      const id = app['phone-probe'];
      const runningBefore = await runningIds();
      const states = [];
      const recordStates = setInterval(async () => { const state = await screenState().catch(() => null); const busy = await text('mobile-application-busy'); if (states.at(-1)?.state !== state || states.at(-1)?.busy !== busy) states.push({ state, busy }); }, 100);
      await openRow(id);
      await waitState('Phone Probe open', ['open', 'start_failed', 'open_failed', 'not_set_up'], 90_000);
      clearInterval(recordStates);
      await shot('MSP-781-2-page-open');
      const frame = await appFrame(id);
      const first = await frameFacts(frame);
      const sinceOpen = requests.length;
      await frame.locator('#ping').click();
      await frame.locator('#ws').click();
      await frame.locator('#notify').click();
      await waitFor('the page\'s query, socket and notification', async () => {
        const s = await frame.evaluate(() => window.__phoneProbe);
        return s.ping?.pong === true && s.echo === 'echo:hello-781' && s.notifications >= 1;
      }, 30_000).catch(() => undefined);
      const pageState = await frame.evaluate(() => ({ ...window.__phoneProbe }));
      const frameRequests = requests.filter(entry => entry.pagePass);
      const pageSockets = sockets.filter(entry => entry.pagePass).map(entry => entry.path);
      const runningAfterOpen = await runningIds();
      // ← and a tap again: the same page (DS-008, DEC-012).
      await page.locator(sel('mobile-application-back')).click();
      await page.locator(sel('mobile-applications-list')).waitFor();
      await waitFor('Phone Probe marked Running', async () => (await rowFacts(id))?.running === true, 30_000).catch(() => undefined);
      const rowAfterBack = await rowFacts(id);
      await openRow(id);
      await waitState('Phone Probe shown again', ['open']);
      const again = await frameFacts(await appFrame(id));
      // ⋮ › Reload page: a new load of the running application; no owner-only route.
      const beforeReload = requests.length;
      await page.locator(sel('mobile-application-menu-button')).click();
      const menu = await text('mobile-application-menu');
      await page.locator(sel('mobile-application-reload')).click();
      await waitFor('a new page load', async () => {
        const f = page.frames().find(x => x.url().includes(`/application-pages/${encodeURIComponent(id)}/`) && x.url().includes('/assets/'));
        const loadId = f ? await f.evaluate(() => window.__phoneProbe?.loadId ?? null).catch(() => null) : null;
        return Boolean(loadId) && loadId !== again.loadId;
      }, 60_000);
      const reloadedFrame = await appFrame(id);
      const reloaded = await frameFacts(reloadedFrame);
      await reloadedFrame.locator('#ping').click();
      await waitFor('ping after reload', async () => (await reloadedFrame.evaluate(() => window.__phoneProbe.ping))?.pong === true, 20_000).catch(() => undefined);
      const pingAfterReload = await reloadedFrame.evaluate(() => window.__phoneProbe.ping);
      const reloadRequests = requests.slice(beforeReload).map(entry => `${entry.method} ${entry.path}`);
      const runningAfterReload = await runningIds();
      // Another application: Phone Probe's page is dropped (one kept page); opening Phone Probe again loads it afresh.
      await openRow(app['phone-second']);
      await waitState('Phone Second open', ['open']);
      await appFrame(app['phone-second']);
      const probeFramesWhileSecond = framesOf(id);
      const keptWhileSecond = await page.evaluate(() => document.querySelector('#__nuxt').__vue_app__.config.globalProperties.$pinia._s.get('applicationHost')?.keptApplicationIds ?? null);
      await openRow(id);
      await waitState('Phone Probe open again', ['open']);
      probePage = await frameFacts(await appFrame(id));
      const secondFramesAfter = framesOf(app['phone-second']);
      const facts = { runningBefore, states, first: { ...first, passValue: undefined }, pageState, frameRequests: frameRequests.length,
        frameRequestsWithAuthorization: frameRequests.filter(entry => entry.authorization).map(entry => entry.path),
        frameRequestsFromFrame: frameRequests.filter(entry => entry.fromFrame).length, pageSockets, runningAfterOpen, rowAfterBack,
        again: { ...again, passValue: undefined }, menu, reloaded: { ...reloaded, passValue: undefined }, pingAfterReload, reloadRequests, runningAfterReload,
        probeFramesWhileSecond, keptWhileSecond, reopened: { ...probePage, passValue: undefined }, secondFramesAfter, sinceOpen };
      assert(!runningBefore.includes(id) && states.some(entry => /Starting Phone Probe/.test(entry.busy ?? '')), 'AC-006 a tap on a stopped application starts it ("Starting Phone Probe…")', facts);
      assert(runningAfterOpen.includes(id), 'AC-006 the node runs it after the tap', facts);
      assert(first.pass && first.origin === 'null', 'AC-002 the page runs in the sandboxed frame under the phone\'s page pass', facts);
      assert(pageState.ping?.pong === true && pageState.echo === 'echo:hello-781' && pageState.notifications >= 1 && pageState.errors.length === 0,
        'AC-002 the page\'s backend query, its WebSocket and a notification work on the phone', facts);
      assert(frameRequests.length > 0 && facts.frameRequestsWithAuthorization.length === 0, 'AC-002 no frame request carries an Authorization header (the pass alone)', facts);
      assert(pageSockets.some(p => /\/backend\/notifications$/.test(p)) && pageSockets.some(p => /\/echo$/.test(p)), 'AC-002 the notifications and the route WebSockets open under the pass', facts);
      assert(rowAfterBack?.running && again.loadId === first.loadId, 'DS-008 ← keeps it running; a tap again shows the same page load', facts);
      assert(/Reload page/.test(menu ?? '') && /Configure/.test(menu ?? ''), 'the ⋮ menu offers Configure and Reload page', facts);
      assert(reloaded.loadId !== again.loadId && pingAfterReload?.pid === pageState.ping?.pid, 'AC-008 Reload page gives a new page of the same running worker', facts);
      assert(!reloadRequests.some(r => /\/backend\/(stop|reload|ensure-ready)|link-settings/.test(r)) && runningAfterReload.includes(id), 'AC-008 no owner route; the node\'s running state unchanged', facts);
      assert(probeFramesWhileSecond === 0 && probePage.loadId !== reloaded.loadId && secondFramesAfter === 0, 'DS-008 one kept page: another application drops it; it opens afresh', facts);
      return facts;
    });

    await runCase('MSP-781-3', async () => {
      currentCase = 'MSP-781-3';
      // (i) the saved choice can't be read: the phone finishes setup.
      const modelId = app['phone-model'];
      await openRow(modelId);
      await waitState('Phone Model', ['not_set_up', 'open', 'start_failed'], 60_000);
      const modelScreen = { state: await screenState(), title: await text('mobile-application-state-title'), text: await text('mobile-application-state-text'),
        configure: await page.locator(sel('mobile-application-state-configure')).count(), tryAgain: await page.locator(sel('mobile-application-state-try-again')).count(),
        running: (await runningIds()).includes(modelId) };
      await shot('MSP-781-3-model-not-set-up');
      await page.locator(sel('mobile-application-state-configure')).click();
      await page.locator(sel('mobile-application-configure')).waitFor();
      const slotSection = page.locator('[data-testid^="mobile-application-slot-"]').first();
      await slotSection.waitFor();
      await waitFor('the runtime row loaded', async () => !/Loading|Choose/.test((await slotSection.locator(sel('mobile-run-runtime-select-value')).textContent()) ?? 'Loading'), 30_000).catch(() => undefined);
      const configureBefore = await page.evaluate(() => {
        const root = document.querySelector('[data-testid="mobile-application-configure"]');
        const value = id => root.querySelector(`[data-testid="${id}"]`)?.textContent?.replace(/\s+/g, ' ').trim() ?? null;
        return { runtime: value('mobile-run-runtime-select-value'), model: value('mobile-run-model-select-value'), notice: value('mobile-application-readiness-notice'),
          keyState: value('mobile-application-setting-apiKey-value'), keyInput: Boolean(root.querySelector('[data-testid="mobile-application-setting-apiKey"] input')),
          keyLock: Boolean(root.querySelector('[data-testid="mobile-application-setting-apiKey"] [aria-label="Changed on your computer"]')),
          keyTap: Boolean(root.querySelector('[data-testid="mobile-application-setting-apiKey-toggle"]')),
          settings: [...root.querySelectorAll('section[data-testid^="mobile-application-setting-"]')].map(el => el.getAttribute('data-testid')), saveDisabled: root.querySelector('[data-testid="mobile-application-configure-save"]')?.disabled ?? null };
      });
      await shot('MSP-781-3-configure');
      await slotSection.locator(sel('mobile-run-model-select-toggle')).click();
      const sheet = page.locator(sel('mobile-run-model-select-sheet'));
      await sheet.waitFor({ timeout: 10_000 });
      const options = sheet.locator(sel('mobile-run-model-select-option'));
      await waitFor('the runtime\'s models in the sheet', async () => (await options.count()) > 0, 30_000).catch(() => undefined);
      const modelRows = (await options.allInnerTexts()).map(entry => entry.replace(/\s+/g, ' ').trim());
      note('model sheet', { modelRows });
      const pick = options.filter({ hasText: /gemini-3\.8-flash-low|3\.8 Flash/i });
      await ((await pick.count()) > 0 ? pick.first() : options.first()).click();
      await sheet.waitFor({ state: 'detached', timeout: 10_000 }).catch(() => undefined);
      // A text setting is a row (autobyteus-789): a tap opens its sheet with the field; Done puts the value on the row.
      await page.locator(sel('mobile-application-setting-greeting-toggle')).click();
      await page.locator(sel('mobile-application-setting-greeting-input')).fill('hi from the phone');
      await page.locator(sel('mobile-application-setting-greeting-done')).click();
      await page.locator(sel('mobile-application-setting-greeting-sheet')).waitFor({ state: 'detached', timeout: 10_000 });
      const greetingRow = await text('mobile-application-setting-greeting-value');
      const chosen = await slotSection.locator(sel('mobile-run-model-select-value')).textContent();
      await page.locator(sel('mobile-application-configure-save')).click();
      await waitState('Phone Model starts and opens after Save', ['open', 'start_failed'], 90_000);
      const afterSave = { state: await screenState(), configureOpen: await page.locator(sel('mobile-application-configure')).count() };
      await appFrame(modelId);
      await shot('MSP-781-3-model-open-after-save');
      const ownerConfiguration = (await owner('GET', modelId, '/configuration')).body;
      const ownerResources = (await owner('GET', modelId, '/execution-resource-configurations')).body;
      const savedGreeting = ownerConfiguration.fields?.find(entry => entry.field.key === 'greeting')?.state ?? null;
      const savedModel = JSON.stringify((ownerResources.slots ?? []).map(slot => slot.savedOverride ?? null)).match(/"llmModelIdentifier":"([^"]+)"/g) ?? [];
      const readinessAfterSave = ownerResources.readiness?.status ?? null;
      const runningModel = (await runningIds()).includes(modelId);

      // (ii) a required key is missing: the computer finishes setup.
      const keyId = app['phone-key'];
      await openRow(keyId);
      await waitState('Phone Key', ['not_set_up', 'open'], 60_000);
      const keyScreen = { state: await screenState(), title: await text('mobile-application-state-title'), text: await text('mobile-application-state-text'),
        configure: await page.locator(sel('mobile-application-state-configure')).count(), tryAgain: await page.locator(sel('mobile-application-state-try-again')).count() };
      await shot('MSP-781-3-key-not-set-up');
      await page.locator(sel('mobile-application-state-try-again')).click();
      await sleep(2_000);
      await waitState('Phone Key still not set up', ['not_set_up'], 20_000).catch(() => undefined);
      const afterTryAgain = { state: await screenState(), running: (await runningIds()).includes(keyId) };
      const keySet = await owner('PUT', keyId, '/configuration', { changes: [{ key: 'apiKey', action: 'SET_SECRET', secret: 'made-up-781-test-value' }] });
      await page.locator(sel('mobile-application-state-try-again')).click();
      await waitState('Phone Key opens once the owner set the key', ['open', 'start_failed'], 90_000);
      await appFrame(keyId);
      const keyOpened = { state: await screenState(), running: (await runningIds()).includes(keyId) };
      const facts = { modelScreen, configureBefore, modelRows, chosen, greetingRow, readinessAfterSave, afterSave, savedGreeting, savedModel, runningModel, keyScreen, afterTryAgain, keySet: keySet.status, keyOpened };
      assert(modelScreen.state === 'not_set_up' && /Phone Model isn.t set up yet/.test(modelScreen.title ?? '') && modelScreen.configure === 1 && modelScreen.tryAgain === 0 && !modelScreen.running,
        'AC-010 (i) an unreadable saved choice: the not-set-up screen offers Configure, nothing started', facts);
      assert(configureBefore.keyState === 'Not set' && !configureBefore.keyInput && configureBefore.keyLock && !configureBefore.keyTap
        && configureBefore.settings.includes('mobile-application-setting-greeting'),
        'AC-011 Configure: settings editable, the key shown by its state only (a lock, nothing to tap)', facts);
      assert(greetingRow === 'hi from the phone', 'autobyteus-789 AC-013 the text setting\'s sheet: Done puts the value on its row', facts);
      assert(afterSave.state === 'open' && afterSave.configureOpen === 0 && runningModel, 'AC-010 (i) after Save the application starts and opens', facts);
      assert(savedGreeting?.value === 'hi from the phone' || JSON.stringify(savedGreeting).includes('hi from the phone'), 'AC-011 the owner reads the setting the phone saved', facts);
      assert(savedModel.length > 0 && savedModel.every(entry => entry.includes(MODEL)) && readinessAfterSave === 'RUNNABLE',
        'AC-011 the owner reads the model the phone chose', facts);
      assert(keyScreen.state === 'not_set_up' && keyScreen.text === 'Finish setting it up in AutoByteus on your computer.' && keyScreen.configure === 0 && keyScreen.tryAgain === 1,
        'AC-010 (ii) a missing key: the computer sentence and Try again only', facts);
      assert(afterTryAgain.state === 'not_set_up' && !afterTryAgain.running, 'AC-010 (ii) Try again does not start it', facts);
      assert(keySet.status === 200 && keyOpened.state === 'open' && keyOpened.running, 'AC-010 (ii) after the key is set on the computer, Try again opens it', facts);
      return facts;
    });

    await runCase('MSP-781-4', async () => {
      currentCase = 'MSP-781-4';
      const id = app['phone-key'];
      if (await screenState() !== 'open') { await openRow(id); await waitState('Phone Key open', ['open']); }
      const before = await frameFacts(await appFrame(id));
      const done = expectErrors('the owner stopped the open application on purpose (its page and sockets end)');
      const stop = await owner('POST', id, '/backend/stop');
      await waitState('the stopped screen', ['stopped'], 30_000).catch(() => undefined);
      const stopped = { state: await screenState(), title: await text('mobile-application-state-title'), text: await text('mobile-application-state-text'),
        actions: await page.evaluate(() => [...document.querySelectorAll('[data-testid^="mobile-application-state-"][data-testid$="try-again"], [data-testid="mobile-application-state-configure"]')].map(el => el.textContent.trim())) };
      await shot('MSP-781-4-stopped');
      await page.locator(sel('mobile-application-back')).click();
      await page.locator(sel('mobile-applications-list')).waitFor();
      await waitFor('the row loses Running', async () => (await rowFacts(id))?.running === false, 20_000).catch(() => undefined);
      const row = await rowFacts(id);
      done();
      await openRow(id);
      await waitState('Phone Key starts again', ['open'], 90_000);
      const after = await frameFacts(await appFrame(id));
      const facts = { stop: stop.status, stopped, row, newLoad: after.loadId !== before.loadId, running: (await runningIds()).includes(id) };
      assert(stop.status === 200 && stopped.state === 'stopped' && stopped.title === 'Phone Key was stopped' && stopped.text === 'Stopped from your computer.',
        'AC-009 the phone says the application was stopped from the computer', facts);
      assert(row && !row.running, 'AC-009 the list shows it not running', facts);
      assert(facts.newLoad && facts.running, 'AC-009 reopening starts it with a fresh page', facts);
      return facts;
    });

    await runCase('MSP-781-5', async () => {
      currentCase = 'MSP-781-5';
      const id = app['phone-probe'];
      await openRow(id);
      await waitState('Phone Probe open', ['open'], 90_000);
      const before = await frameFacts(await appFrame(id));
      const oldAsset = `${phoneOrigin}/rest/application-pages/${encodeURIComponent(id)}/${before.passValue}/assets/ui/index.html`;
      const restartsBefore = await nodeRestarts();
      // (a) with the application open.
      let done = expectErrors('the case restarted the node on purpose (the page and the phone\'s streams lose it)');
      await node.stop();
      await node.start();
      await waitState('the restarted screen', ['restarted'], 90_000).catch(() => undefined);
      const restarted = { state: await screenState(), title: await text('mobile-application-state-title'), text: await text('mobile-application-state-text'), restarts: await nodeRestarts() };
      await shot('MSP-781-5-restarted');
      const oldPass = await fetch(oldAsset.replace(phoneOrigin, node.baseUrl));
      const oldPassAnswer = { status: oldPass.status, code: (await oldPass.json().catch(() => ({}))).code ?? null };
      await page.locator(sel('mobile-application-state-try-again')).click();
      await waitState('Try again opens it', ['open'], 90_000);
      const reopened = await frameFacts(await appFrame(id));
      done();
      // (b) kept, the phone on the run list.
      await page.locator(sel('mobile-application-back')).click();
      await page.locator(sel('mobile-applications-list')).waitFor();
      await page.locator(`${sel('mobile-applications')} ${sel('mobile-screen-back')}`).click();
      await page.locator(sel('mobile-run-list')).waitFor();
      await sleep(500);
      const restartsB = await nodeRestarts();
      done = expectErrors('the case restarted the node on purpose while the page was kept');
      await node.stop();
      await node.start();
      await waitFor('the phone saw the restart from the run list', async () => (await nodeRestarts()) > restartsB, 60_000).catch(() => undefined);
      const restartsSeen = await nodeRestarts();
      await openRow(id);
      await waitState('Phone Probe after the second restart', ['open', 'open_failed', 'start_failed'], 90_000);
      const afterKept = { state: await screenState(), ...(await screenState() === 'open' ? await frameFacts(await appFrame(id)) : {}) };
      done();
      const facts = { restartsBefore, restarted, oldPassAnswer, reopened: { pass: reopened.pass, newPass: reopened.passValue !== before.passValue, newLoad: reopened.loadId !== before.loadId },
        restartsB, restartsSeen, afterKept: { state: afterKept.state, newPass: afterKept.passValue !== reopened.passValue, newLoad: afterKept.loadId !== reopened.loadId } };
      assert(restarted.state === 'restarted' && restarted.title === `${NODE_NAME} restarted` && restarted.text === 'Phone Probe stopped.', 'UC-006 the phone says the node restarted', facts);
      assert(oldPassAnswer.status === 401, 'UC-006 the old pass died with the old process', facts);
      assert(facts.reopened.newPass && facts.reopened.newLoad, 'UC-006 Try again opens it under a new pass', facts);
      assert(restartsSeen > restartsB && afterKept.state === 'open' && facts.afterKept.newPass && facts.afterKept.newLoad, 'AR-014 a restart while the phone is on the run list still drops the kept page', facts);
      return facts;
    });

    await runCase('MSP-781-6', async () => {
      currentCase = 'MSP-781-6';
      const id = app['phone-probe'];
      if (await screenState() !== 'open') { await openRow(id); await waitState('Phone Probe open', ['open'], 90_000); }
      const frame = await appFrame(id);
      const since = requests.length;
      const popupsBefore = popups.length;
      await frame.locator('#link').click();
      await page.locator(sel('mobile-application-link-confirm')).waitFor({ timeout: 10_000 });
      const sheet = { title: await text('mobile-application-link-title'), focused: await page.evaluate(() => document.activeElement?.getAttribute('data-testid') ?? null) };
      await shot('MSP-781-6-link-sheet');
      await page.locator(sel('mobile-application-link-cancel')).click();
      await sleep(1_000);
      const afterCancel = { sheet: await page.locator(sel('mobile-application-link-confirm')).count(), popups: popups.length - popupsBefore, hits: linkHits.length };
      // Within the quiet time after a Cancel (APPLICATION_LINK_QUIET_MS, 3 s) the page's request is refused: no sheet.
      await frame.locator('#link').click();
      await sleep(1_000);
      const quiet = await page.locator(sel('mobile-application-link-confirm')).count();
      await sleep(2_500);
      await frame.locator('#link').click();
      await page.locator(sel('mobile-application-link-confirm')).waitFor({ timeout: 10_000 });
      await sleep(700); // Open ignores input for its first 500 ms (APPLICATION_LINK_OPEN_GUARD_MS), as a person reads the sheet first.
      await page.locator(sel('mobile-application-link-open')).click();
      await waitFor('the outside link opened', async () => linkHits.length > afterCancel.hits, 20_000).catch(() => undefined);
      const opened = { popups: popups.slice(popupsBefore).map(entry => entry.url), hits: linkHits.map(entry => entry.path), sheet: await page.locator(sel('mobile-application-link-confirm')).count() };
      const linkSettings = requests.slice(since).filter(entry => /link-settings/.test(entry.path)).length;
      const facts = { sheet, afterCancel, quiet, opened, linkSettings };
      assert(sheet.title === `Open ${new URL(linkUrl).host} in your browser?` && sheet.focused === 'mobile-application-link-cancel', 'AC-007 the phone asks, with Cancel focused first', facts);
      assert(afterCancel.sheet === 0 && afterCancel.popups === 0 && afterCancel.hits === 0, 'AC-007 Cancel opens nothing', facts);
      assert(quiet === 0, 'a request right after Cancel is not asked again (the quiet time)', facts);
      assert(opened.hits.some(entry => entry.startsWith('/781-link/lead?q=phone')) && opened.sheet === 0, 'AC-007 Open opens the address in a new window', facts);
      assert(linkSettings === 0, 'DEC-006 the phone never reads link settings', facts);
      return facts;
    });

    // autobyteus-789: phone Configure on this stack (`mobile-applications-789-cases.mjs`), before the iPad split and the removal.
    await runMobileApplications789Cases({ runCase, selected: probe.selected, page, node, makeSavedTeamChoiceUnreadable, probeId: app['phone-probe'], shot, text, waitFor, assert, sleep, toApplications, waitState, layout, outputDir,
      importApplications: specs789 => importPhoneProbeApplications({ gql: node.gql, packagesRoot: path.join(path.dirname(node.dataDir), 'packages-789'), linkUrl, specs: specs789 }),
      setCase: (id) => { currentCase = id; } });

    // autobyteus-39: dictation in an application's agent chat (`mobile-applications-39-cases.mjs`), its own browser context.
    await runMobileApplications39Cases({ runCase, selected: probe.selected, browser, page, outputDir, waitFor, assert, sleep,
      importApplications: specs39 => importPhoneProbeApplications({ gql: node.gql, packagesRoot: path.join(path.dirname(node.dataDir), 'packages-39'), linkUrl, specs: specs39 }),
      setCase: (id) => { currentCase = id; } });

    await runCase('MSP-781-8', async () => {
      currentCase = 'MSP-781-8';
      const id = app['phone-probe'];
      await page.setViewportSize({ width: 1180, height: 820 });
      await sleep(800);
      if ((await shownScreen()).app) await page.locator(sel('mobile-application-back')).click().catch(() => undefined);
      await openApplicationsFromMenu().catch(() => undefined);
      await page.locator(sel('mobile-applications-list')).waitFor({ timeout: 30_000 });
      const split = await page.evaluate(() => {
        const box = id => { const el = document.querySelector(`[data-testid="${id}"]`); if (!el) return null; const r = el.getBoundingClientRect(); return { x: Math.round(r.x), w: Math.round(r.width), visible: r.width > 0 && getComputedStyle(el).visibility !== 'hidden' }; };
        return { runs: box('mobile-run-list'), pane: box('mobile-screen-pane'), list: box('mobile-applications'), back: document.querySelector('[data-testid="mobile-applications"] [data-testid="mobile-screen-back"]') ? 'shown' : 'none' };
      });
      await shot('MSP-781-8-ipad-applications');
      await page.locator(sel(`mobile-application-row-${id}`)).click();
      await waitFor('the right pane shows Phone Probe', async () => (await text('mobile-application-title')) === nameOf[id], 20_000);
      await waitState('Phone Probe in the right pane', ['open'], 60_000);
      await appFrame(id);
      const measure = () => page.evaluate((appId) => {
        // The first element of the selector that is laid out (a hidden copy has no box).
        const box = sel => { const el = [...document.querySelectorAll(sel)].find(e => e.getBoundingClientRect().width > 0); if (!el) return null; const r = el.getBoundingClientRect(); return { x: Math.round(r.x), w: Math.round(r.width) }; };
        return { runs: box('[data-testid="mobile-run-list"]'), page: box(`iframe[src*="/application-pages/${encodeURIComponent(appId)}/"]`), back: box('[data-testid="mobile-application-back"]') };
      }, id);
      // The open screen may still be laying out right after the frame attaches (the whole probe saw no box once);
      // wait until the page has its box, as a person sees it a moment later.
      let appPane = await measure();
      await waitFor('the application page laid out in the right pane', async () => Boolean((appPane = await measure()).page), 10_000).catch(() => undefined);
      await shot('MSP-781-8-ipad-application');
      await page.setViewportSize({ width: 390, height: 844 });
      await sleep(800);
      const facts = { split, appPane };
      assert(split.runs?.visible && split.list?.visible && split.list.x >= (split.runs.x + split.runs.w - 1) && split.back === 'none', 'UXJ-008 Applications in the right pane beside the runs, with no ←', facts);
      assert(appPane.runs && appPane.page && appPane.page.w > 0 && appPane.page.x >= appPane.runs.x + appPane.runs.w - 1, 'UXJ-008 the application\'s page inside the right pane, the runs stay', facts);
      return facts;
    });

    await runCase('MSP-781-7', async () => {
      currentCase = 'MSP-781-7';
      const id = app['phone-probe'];
      if (await screenState() !== 'open') { await openRow(id); await waitState('Phone Probe open', ['open'], 90_000); }
      const frame = await appFrame(id);
      const current = await frameFacts(frame);
      const deviceId = /^pp\.(device_[0-9a-f]+)\./.exec(current.passValue ?? '')?.[1];
      // The page's route socket open too, so the removal meets a page socket of each kind.
      await frame.locator('#ws').click();
      await waitFor('the route socket answers', async () => (await frame.evaluate(() => window.__phoneProbe.echo)) === 'echo:hello-781', 20_000).catch(() => undefined);
      // The sockets in use now: the latest of each address (an earlier one belonged to a page load already gone; a socket
      // of a removed frame never reports its close to the browser tooling).
      const latest = () => Object.values(Object.fromEntries(sockets.map(entry => [entry.path, entry])));
      const pagePath = `/application-pages/${encodeURIComponent(id)}/`;
      const inUse = latest().filter(entry => entry.closedAt === null && (!entry.path.includes('/application-pages/') || entry.path.includes(pagePath)));
      const openBefore = inUse.map(entry => entry.path);
      const done = expectErrors('the owner removed the phone on purpose (its requests and sockets are refused)');
      const revoke = await node.rest('DELETE', `/remote-access/devices/${encodeURIComponent(deviceId)}`);
      const revokedAt = Date.now();
      await waitFor('every phone socket in use closed', async () => inUse.every(entry => entry.closedAt !== null), 20_000).catch(() => undefined);
      const stillOpen = inUse.filter(entry => entry.closedAt === null).map(entry => entry.path);
      const closedWithin = inUse.map(entry => ({ path: entry.path, ms: entry.closedAt ? entry.closedAt - revokedAt : null }));
      const pageSaw = await frame.evaluate(() => window.__phoneProbe.echoClose).catch(() => 'frame gone');
      const reopenedAfter = sockets.filter(entry => entry.at > revokedAt).map(entry => entry.path);
      // The phone's existing removed-phone path (TR-014): the pairing screen comes from the phone's next read or check
      // (MSP-13); here by itself within 10 s, or at the person's next step, ← to Applications (which reads the list).
      await page.locator(sel('mobile-pairing-bootstrap')).waitFor({ timeout: 10_000 }).catch(() => undefined);
      const pairingByItself = await page.locator(sel('mobile-pairing-bootstrap')).count();
      await shot('MSP-781-7-after-removal');
      if (!pairingByItself) {
        await page.locator(sel('mobile-application-back')).click().catch(() => undefined);
        await page.locator(sel('mobile-pairing-bootstrap')).waitFor({ timeout: 30_000 }).catch(() => undefined);
      }
      const pairingShown = await page.locator(sel('mobile-pairing-bootstrap')).count();
      const sessionLeft = await page.evaluate(() => localStorage.getItem('autobyteus.remote_access.mobile_session'));
      await shot('MSP-781-7-pairing');
      // Where the person goes from there when it is not the pairing screen (facts for the report): Retry, then ← to the runs.
      const further = {};
      if (!pairingShown) {
        further.applicationsScreen = (await page.evaluate(() => document.querySelector('[data-testid="mobile-applications"]')?.innerText?.replace(/\s+/g, ' ').trim() ?? null))?.slice(0, 160) ?? null;
        const retry = page.getByRole('button', { name: 'Retry' });
        if (await retry.count()) { await retry.first().click(); await sleep(5_000); }
        further.afterRetry = { pairing: await page.locator(sel('mobile-pairing-bootstrap')).count(), text: (await page.evaluate(() => document.querySelector('[data-testid="mobile-applications"]')?.innerText?.replace(/\s+/g, ' ').trim() ?? null))?.slice(0, 160) ?? null };
        await shot('MSP-781-7-after-retry');
        await page.locator(`${sel('mobile-applications')} ${sel('mobile-screen-back')}`).click().catch(() => undefined);
        await page.locator(sel('mobile-pairing-bootstrap')).waitFor({ timeout: 30_000 }).catch(() => undefined);
        further.onRunList = { pairing: await page.locator(sel('mobile-pairing-bootstrap')).count(), sessionLeft: Boolean(await page.evaluate(() => localStorage.getItem('autobyteus.remote_access.mobile_session'))),
          text: (await page.evaluate(() => document.body.innerText.replace(/\s+/g, ' ').trim())).slice(0, 200) };
        await shot('MSP-781-7-run-list-after-removal');
        // The phone's existing path (MSP-13): its credential check, from the node sheet's Check.
        if (!further.onRunList.pairing) {
          await page.locator(sel('mobile-node-button')).click();
          await page.locator(sel('mobile-connection-sheet')).waitFor();
          await page.locator(sel('mobile-check-connection')).click();
          await page.locator(sel('mobile-pairing-bootstrap')).waitFor({ timeout: 30_000 }).catch(() => undefined);
        }
        further.afterCheck = { pairing: await page.locator(sel('mobile-pairing-bootstrap')).count(), sessionLeft: Boolean(await page.evaluate(() => localStorage.getItem('autobyteus.remote_access.mobile_session'))) };
        await shot('MSP-781-7-pairing-after-check');
      }
      const asset = `${node.baseUrl}/rest/application-pages/${encodeURIComponent(id)}/${current.passValue}/assets/ui/index.html`;
      const old = await fetch(asset);
      const oldAnswer = { status: old.status, code: (await old.json().catch(() => ({}))).code ?? null };
      done();
      const facts = { revoke: revoke.status, openBefore, stillOpen, closedWithin, pageSaw, reopenedAfter, pairingByItself, pairingShown, sessionLeft: Boolean(sessionLeft), further, oldAnswer };
      assert(revoke.status === 200 && openBefore.some(p => /\/pp\.…\/backend\/notifications$/.test(p)) && openBefore.some(p => /\/pp\.…\/backend\/routes\/echo$/.test(p))
        && openBefore.includes('/ws/applications/running'), 'the phone had the page\'s sockets and the feed open before the removal', facts);
      assert(stillOpen.length === 0, 'AC-003 every WebSocket of the phone closed (the page\'s and the feed)', facts);
      assert(pageSaw === 'frame gone' || pageSaw?.code === 4403, 'AC-003 the page\'s route socket closed 4403 (or the page is gone with the phone\'s session)', facts);
      assert(oldAnswer.status === 403 && oldAnswer.code === 'REMOTE_ACCESS_DEVICE_REVOKED', 'AC-003 the next request with the pass is refused', facts);
      const landed = pairingShown === 1 ? !sessionLeft : (further.afterCheck?.pairing === 1 && !further.afterCheck.sessionLeft);
      assert(landed, 'TR-014 the phone\'s existing removed-phone path ends on its pairing screen, its session gone', facts);
      return facts;
    });
  } finally {
    ev.requests = requests.map(entry => ({ ...entry, path: clean(entry.path) }));
    ev.sockets = sockets;
    ev.popups = popups.map(entry => ({ ...entry, url: entry.url ? clean(entry.url) : null }));
    ev.linkHits = linkHits;
    if (browser) await browser.close().catch(() => undefined);
    linkServer.close();
    await node.stop();
    ev.cleanup = { browserClosed: true, linkServerClosed: true, nodeStopped: node.child?.exitCode !== null || node.child?.signalCode !== null };
    await fs.writeFile(path.join(outputDir, 'mobile-applications-781-log.json'), `${clean(JSON.stringify(log, null, 2))}\n`);
  }
};
