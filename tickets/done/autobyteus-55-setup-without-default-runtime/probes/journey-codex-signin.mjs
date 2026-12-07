// API-10, API-11, API-12, API-13: the notice's "Sign in to Codex App Server" on a real node with the real codex CLI.
// Brief Studio (the sample application, default Codex App Server), Codex really signed out (empty CODEX_HOME).
import fs from 'node:fs/promises';
import path from 'node:path';
import { createWorld, readNotice, writeResult, test, assert, waitFor, sleep, portFree, ROOT, TICKET } from './harness.mjs';

const outputDir = path.resolve(process.argv[2]);
const only = process.argv[3] ?? 'all';
const BRIEF = `${ROOT}/applications/brief-studio/dist/importable-package`;
const result = { startedAt: new Date().toISOString(), cases: {}, errors: [] };
const SIGN_IN_FAILED = /Sign-in didn't finish\. Try again\.|登录未完成。请重试。/;

/** The mutations the page sends for sign-in and the node's answers, keyed by the request object. */
const watchSignInTraffic = (page, log) => {
  const pending = new Map();
  page.on('request', (request) => {
    if (!request.url().endsWith('/graphql') || request.method() !== 'POST') return;
    const body = request.postData() ?? '';
    const name = /"operationName":"(\w*(?:SignIn|CheckAgentRuntimes)\w*)"/.exec(body)?.[1];
    if (name) pending.set(request, { operation: name, sentAt: new Date().toISOString() });
  });
  page.on('response', async (response) => {
    const entry = pending.get(response.request());
    if (!entry) return;
    const body = await response.json().catch(() => null);
    log.push({ ...entry, errors: body?.errors?.map((error) => ({ message: error.message, code: error.extensions?.code })) ?? null, data: body?.data ?? null });
  });
};

/** The state parameter of the sign-in URL the CLI opened. Never written to evidence. */
const openedState = async (world, countBefore) => {
  const line = await waitFor('the CLI opening the sign-in page', async () => {
    const lines = (await fs.readFile(world.browserRecord, 'utf8').catch(() => '')).split('\n').filter(Boolean);
    return lines.length > countBefore ? lines[lines.length - 1] : null;
  }, 30000);
  const url = new URL(line);
  return { host: url.host, redirect: url.searchParams.get('redirect_uri'), state: url.searchParams.get('state') };
};
const openedCount = async (world) => (await fs.readFile(world.browserRecord, 'utf8').catch(() => '')).split('\n').filter(Boolean).length;
const declineInBrowser = async (opened) => {
  const target = new URL(opened.redirect);
  target.searchParams.set('error', 'access_denied');
  target.searchParams.set('state', opened.state);
  const response = await fetch(target, { redirect: 'manual' }).catch((error) => ({ status: `error ${error.cause?.code ?? error.message}` }));
  return response.status;
};
const codexLoginProcesses = async () => {
  const found = [];
  for (const entry of await fs.readdir('/proc')) {
    if (!/^\d+$/.test(entry)) continue;
    const argv = (await fs.readFile(`/proc/${entry}/cmdline`, 'utf8').catch(() => '')).split('\0').filter(Boolean);
    if (argv.some((a) => /(^|\/)codex(\.js)?$/.test(a)) && argv.includes('login')) found.push(Number(entry));
  }
  return found;
};
const runtimeSummary = async (world) => {
  const { signInBrowserAvailable, runtimes } = await world.runtimeRows();
  const row = runtimes.find((r) => r.runtimeKind === 'codex_app_server');
  return { signInBrowserAvailable, installed: row.installed, installedVersion: row.installedVersion, account: row.account.state, signInRoute: row.signInRoute, operation: row.operation, checkedAt: row.checkedAt };
};

const briefId = async (world) => {
  await world.importPackage(BRIEF);
  return (await world.applications()).find((app) => app.localApplicationId === 'brief-studio').id;
};
const shot = (page, name) => page.screenshot({ path: path.join(outputDir, `${name}.png`) });

const signInArea = async (page) => {
  const fix = page.locator(test('application-runtime-sign-in-fix'));
  return {
    present: await fix.count(),
    text: (await fix.count()) ? (await fix.first().innerText()).replace(/\s+/g, ' ').trim() : null,
    button: await page.locator(test('application-sign-in-button')).count(),
    waiting: await page.locator(test('application-sign-in-waiting')).count(),
    cancel: await page.locator(test('application-sign-in-cancel')).count(),
    command: (await page.locator(test('application-sign-in-command')).count()) ? await page.locator(test('application-sign-in-command')).innerText() : null,
  };
};

// ---- API-12: the button on a just-started node (background runtime check not yet run), and with update checks off ----
const buttonBeforeAnyCheck = async (label, options, waitBeforeClickMs, record) => {
  const world = await createWorld(label, outputDir, options);
  try {
    await world.startBackend();
    const id = await briefId(world);
    await world.startFrontend();
    // warm the Nuxt dev server up (first compile), then restart the node so it is "just started" for the journey
    const warm = await world.openStudio();
    await world.openApplication(warm, id);
    await warm.context().close();
    await world.stopBackend();
    await world.startBackend();
    if (waitBeforeClickMs) await sleep(waitBeforeClickMs);
    const page = await world.openStudio();
    const traffic = [];
    watchSignInTraffic(page, traffic);
    await world.openApplication(page, id);
    await page.locator(test('application-sign-in-button')).waitFor({ timeout: 60000 });
    record.secondsAfterNodeStartAtClick = Math.round((Date.now() - world.backendStartedAt) / 1000);
    record.nodeBeforeClick = await runtimeSummary(world);
    record.pageBeforeClick = { notice: await readNotice(page), signIn: await signInArea(page) };
    await shot(page, `${label}-1-before-click`);
    const opensBefore = await openedCount(world);
    await page.locator(test('application-sign-in-button')).click();
    await sleep(5000);
    record.fiveSecondsAfterClick = {
      signIn: await signInArea(page), notice: await readNotice(page), node: await runtimeSummary(world),
      codexLoginProcesses: (await codexLoginProcesses()).length, browserPagesOpened: (await openedCount(world)) - opensBefore,
    };
    await shot(page, `${label}-2-five-seconds-after-click`);
    record.pageSignInTraffic = traffic;
    record.pageErrors = page.pageErrors;
    record.signInStarted = record.fiveSecondsAfterClick.signIn.waiting === 1;
    for (const pid of await codexLoginProcesses()) { try { process.kill(pid, 'SIGTERM'); } catch {} }
  } finally {
    await world.close();
  }
};

// ---- API-10 + API-11 on a node that has checked its runtimes (as after opening Settings → Agent Runtimes) ----
const signInJourneys = async () => {
  const world = await createWorld('codex', outputDir, {});
  try {
    assert(await portFree(1455), 'port 1455 is free');
    await world.startBackend();
    const id = await briefId(world);
    await world.startFrontend();
    const page = await world.openStudio();
    const traffic = [];
    watchSignInTraffic(page, traffic);
    // the user's own route to a check: Settings → Agent Runtimes
    await page.goto(`${world.frontendUrl}/settings?section=agent-runtimes`, { waitUntil: 'domcontentloaded', timeout: 180000 });
    await waitFor('the node has checked Codex', async () => (await runtimeSummary(world)).installed, 90000);
    const checked = await runtimeSummary(world);
    await world.openApplication(page, id);
    await page.locator(test('application-sign-in-button')).waitFor({ timeout: 60000 });

    // API-10 a: button → waiting → Cancel
    const cancel = result.cases['API-10'] = { nodeChecked: checked };
    cancel.before = { notice: await readNotice(page), signIn: await signInArea(page) };
    await shot(page, 'API-10-1-signed-out-button');
    let opens = await openedCount(world);
    await page.locator(test('application-sign-in-button')).click();
    await page.locator(test('application-sign-in-waiting')).waitFor({ timeout: 30000 });
    let opened = await openedState(world, opens);
    cancel.signInPageOpened = { host: opened.host, redirectUri: opened.redirect, stateParameterPresent: Boolean(opened.state) };
    cancel.waiting = { signIn: await signInArea(page), node: await runtimeSummary(world), codexLoginProcesses: (await codexLoginProcesses()).length };
    await shot(page, 'API-10-2-waiting');
    await page.locator(test('application-sign-in-cancel')).click();
    await page.locator(test('application-sign-in-button')).waitFor({ timeout: 30000 });
    await waitFor('the login process is gone', async () => (await codexLoginProcesses()).length === 0 && await portFree(1455), 20000);
    cancel.afterCancel = { signIn: await signInArea(page), node: await runtimeSummary(world), codexLoginProcesses: 0, port1455Free: true, notice: await readNotice(page) };
    await shot(page, 'API-10-3-after-cancel');

    // API-11: the sign-in does not finish (declined in the browser)
    const failed = result.cases['API-11'] = {};
    opens = await openedCount(world);
    await page.locator(test('application-sign-in-button')).click();
    await page.locator(test('application-sign-in-waiting')).waitFor({ timeout: 30000 });
    opened = await openedState(world, opens);
    failed.declineCallbackStatus = await declineInBrowser(opened);
    await waitFor('the node says the sign-in did not finish', async () => (await runtimeSummary(world)).operation?.state === 'DID_NOT_FINISH', 40000);
    await sleep(5000);
    failed.node = await runtimeSummary(world);
    const panelText = (await page.locator(test('application-setup-phase')).innerText()).replace(/\s+/g, ' ');
    failed.page = { signIn: await signInArea(page), notice: await readNotice(page), failureTextShown: SIGN_IN_FAILED.test(panelText) };
    await shot(page, 'API-11-1-after-declined-sign-in');
    // API-10 b: sign in completes → the page reads the setup again by itself
    const done = result.cases['API-10'].completes = {};
    await world.openApplication(page, id);
    await page.locator(test('application-sign-in-button')).waitFor({ timeout: 60000 });
    const reads = [];
    page.on('request', (request) => { if (/execution-resource-configurations$/.test(request.url()) && request.method() === 'GET') reads.push(new Date().toISOString()); });
    opens = await openedCount(world);
    await page.locator(test('application-sign-in-button')).click();
    await page.locator(test('application-sign-in-waiting')).waitFor({ timeout: 30000 });
    opened = await openedState(world, opens);
    const readsWhileWaiting = reads.length;
    // what a finished sign-in leaves behind: an auth.json in CODEX_HOME (a link to the host account's), and the login process ending
    await world.signInCodex();
    done.callbackStatus = await declineInBrowser(opened);
    await waitFor('the notice goes away by itself', async () => (await page.locator(test('application-launch-readiness-notice')).count()) === 0, 60000);
    await waitFor('Enter enables', async () => !(await page.locator(test('application-page-enter')).isDisabled()), 30000);
    done.node = await runtimeSummary(world);
    done.setupReadsByThePageAfterSignIn = reads.length - readsWhileWaiting;
    done.enterDisabled = await page.locator(test('application-page-enter')).isDisabled();
    done.readiness = (await world.launchView(id)).body.readiness.status;
    done.reasonUnderEnter = await page.locator(test('application-page-entry-reason')).count();
    await shot(page, 'API-10-4-signed-in-notice-gone');
    result.cases['API-10'].pageSignInTraffic = traffic;
    result.cases['API-10'].pageErrors = page.pageErrors;
  } finally {
    await world.close();
  }
};

// ---- control for API-11: Studio's own sign-in on Settings → Agent Runtimes, declined the same way, shows its failure text ----
const settingsControl = async () => {
  const world = await createWorld('settingscontrol', outputDir, {});
  const record = (result.cases['API-11'] ??= {}).settingsControl = {};
  try {
    assert(await portFree(1455), 'port 1455 is free');
    await world.startBackend();
    await world.startFrontend();
    const page = await world.openStudio();
    await page.goto(`${world.frontendUrl}/settings?section=agent-runtimes`, { waitUntil: 'domcontentloaded', timeout: 180000 });
    const row = page.locator('[data-testid="runtime-codex_app_server"], [data-testid="runtime-codex"]').first();
    const button = row.locator('[data-testid$="-signin-button"]');
    await button.waitFor({ timeout: 90000 });
    const opens = await openedCount(world);
    await button.click();
    await row.locator('[data-testid$="-signin-waiting"]').waitFor({ timeout: 30000 });
    const opened = await openedState(world, opens);
    record.declineCallbackStatus = await declineInBrowser(opened);
    await waitFor('the row shows the failure text', async () => SIGN_IN_FAILED.test(await row.innerText()), 40000);
    record.rowText = (await row.innerText()).replace(/\s+/g, ' ');
    record.node = await runtimeSummary(world);
    await shot(page, 'API-11-2-settings-agent-runtimes-control');
  } finally {
    await world.close();
  }
};

// ---- API-13: a node that cannot open a browser ----
const noBrowserNode = async () => {
  const world = await createWorld('nobrowser', outputDir, { browser: false });
  const record = result.cases['API-13'] = {};
  try {
    await world.startBackend();
    const id = await briefId(world);
    await world.startFrontend();
    for (const locale of ['en', 'zh-CN']) {
      const page = await world.openStudio({ locale });
      await world.openApplication(page, id);
      await page.locator(test('application-sign-in-command')).waitFor({ timeout: 60000 });
      const firstText = (await signInArea(page)).text;
      await sleep(3000); // the node's runtime reading arrives after the first render
      record[locale] = { firstRenderText: firstText, signIn: await signInArea(page), notice: await readNotice(page), node: await runtimeSummary(world) };
      await page.locator(test('application-sign-in-copy')).click();
      record[locale].clipboard = await page.evaluate(() => navigator.clipboard.readText());
      record[locale].copyLabelAfterClick = (await page.locator(test('application-sign-in-copy')).innerText()).trim();
      await shot(page, `API-13-${locale}-node-command`);
      await page.context().close();
    }
  } finally {
    await world.close();
  }
};

const step = async (name, fn) => {
  if (only !== 'all' && only !== name) return;
  try { await fn(); } catch (error) { result.errors.push({ step: name, error: error.stack ?? String(error) }); }
};
await step('signin', signInJourneys);
await step('settings-control', settingsControl);
await step('fresh', async () => { await buttonBeforeAnyCheck('API-12-just-started', {}, 0, (result.cases['API-12'] ??= {}).justStarted = {}); });
await step('checks-off', async () => { await buttonBeforeAnyCheck('API-12-checks-off', { envLines: ['ENABLE_UPDATE_CHECKS=false'] }, 135000, (result.cases['API-12'] ??= {}).updateChecksOff = {}); });
await step('nobrowser', noBrowserNode);
result.finishedAt = new Date().toISOString();
await writeResult(path.join(outputDir, `codex-signin-${only}.json`), result);
console.log(JSON.stringify({ errors: result.errors.map((e) => `${e.step}: ${e.error.split('\n')[0]}`), file: path.join(outputDir, `codex-signin-${only}.json`) }));
process.exit(result.errors.length ? 1 : 0);
