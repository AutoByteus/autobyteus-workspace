// Round 2, API-12, API-11, API-10: the notice's "Sign in to Codex App Server" on real nodes with the real codex CLI.
// Brief Studio (default Codex App Server), Codex really signed out (empty CODEX_HOME).
//   usage: node journey-r2-signin.mjs <out> <unchecked|just-started>
import fs from 'node:fs/promises';
import path from 'node:path';
import { createWorld, readNotice, writeResult, test, assert, waitFor, sleep, portFree, ROOT } from './harness.mjs';

const outputDir = path.resolve(process.argv[2]);
const only = process.argv[3];
const BRIEF = `${ROOT}/applications/brief-studio/dist/importable-package`;
const result = { startedAt: new Date().toISOString(), checks: [], observed: {}, errors: [] };
const check = (name, ok, detail) => result.checks.push({ name, ok: Boolean(ok), ...(detail === undefined ? {} : { detail }) });
const FAILED = { en: "Sign-in didn't finish. Try again.", 'zh-CN': '登录未完成。请重试。' };
const WAITING = 'Finish signing in to Codex App Server in your browser.';

const world = await createWorld(only === 'unchecked' ? 'r2unchecked' : 'r2started', outputDir,
  only === 'unchecked' ? { envLines: ['ENABLE_UPDATE_CHECKS=false'] } : {});
const opened = async () => (await fs.readFile(world.browserRecord, 'utf8').catch(() => '')).split('\n').filter(Boolean);
/** What the CLI opened in the "browser". The URL and its state are used for the callback only, never recorded. */
const openedPage = async (countBefore) => {
  const url = new URL(await waitFor('the CLI opening its sign-in page', async () => (await opened())[countBefore] ?? null, 30000));
  return { host: url.host, redirect: url.searchParams.get('redirect_uri'), state: url.searchParams.get('state') };
};
const declineInBrowser = async (page) => {
  const target = new URL(page.redirect);
  target.searchParams.set('error', 'access_denied');
  target.searchParams.set('state', page.state);
  return (await fetch(target, { redirect: 'manual' })).status;
};
/** Only the `codex login` processes of THIS node: other work on this host may run its own. */
const ownLoginProcesses = async () => {
  const found = [];
  for (const entry of await fs.readdir('/proc')) {
    if (!/^\d+$/.test(entry)) continue;
    const argv = (await fs.readFile(`/proc/${entry}/cmdline`, 'utf8').catch(() => '')).split('\0').filter(Boolean);
    if (!argv.includes('login') || !argv.some((a) => /(^|\/)codex(\.js)?$/.test(a))) continue;
    const environ = await fs.readFile(`/proc/${entry}/environ`, 'utf8').catch(() => '');
    if (environ.includes(`CODEX_HOME=${world.codexHome}`)) found.push(Number(entry));
  }
  return found;
};
const rows = async () => (await world.runtimeRows()).runtimes.map((r) => ({
  runtimeKind: r.runtimeKind, installed: r.installed, installedVersion: r.installedVersion, account: r.account.state, operation: r.operation, checkedAt: r.checkedAt,
}));
const codexRow = async () => (await rows()).find((r) => r.runtimeKind === 'codex_app_server');
const fix = async (page) => {
  const area = page.locator(test('application-runtime-sign-in-fix'));
  const button = page.locator(test('application-sign-in-button'));
  return {
    text: (await area.count()) ? (await area.innerText()).replace(/\s+/g, ' ').trim() : null,
    problem: await page.locator(test('application-sign-in-problem')).allInnerTexts(),
    command: await page.locator(test('application-sign-in-command')).allInnerTexts(),
    button: await button.count(),
    buttonDisabled: (await button.count()) ? await button.isDisabled() : null,
    waiting: await page.locator(test('application-sign-in-waiting')).count(),
  };
};
const shot = (page, name) => page.locator(test('application-launch-readiness-notice')).screenshot({ path: path.join(outputDir, `${name}.png`) });
/** The runtime mutations the page sends and the node's answers, keyed by the request object. */
const watchTraffic = (page, log) => {
  const pending = new Map();
  page.on('request', (request) => {
    const name = /"operationName":"(\w*(?:SignIn|CheckAgentRuntimes|UpdateAgentRuntime)\w*)"/.exec(request.postData() ?? '')?.[1];
    if (name) pending.set(request, name);
  });
  page.on('response', async (response) => {
    const name = pending.get(response.request());
    if (!name) return;
    const body = await response.json().catch(() => null);
    log.push({ operation: name, errorCodes: body?.errors?.map((e) => e.extensions?.code ?? e.message) ?? null });
  });
};
const pressAndReadWaiting = async (page) => {
  const before = (await opened()).length;
  await page.locator(test('application-sign-in-button')).click();
  await page.locator(test('application-sign-in-waiting')).waitFor({ timeout: 30000 });
  return openedPage(before);
};

try {
  assert(await portFree(1455), 'port 1455 (the Codex login callback) is free');
  await world.startBackend();
  await world.importPackage(BRIEF);
  const id = (await world.applications()).find((app) => app.localApplicationId === 'brief-studio').id;
  await world.startFrontend();
  // Warm the dev server (first compile), then restart the node so it is "just started" and has checked nothing.
  const warm = await world.openStudio();
  await world.openApplication(warm, id);
  await warm.context().close();
  await world.stopBackend();
  await world.startBackend();
  if (only === 'unchecked') await sleep(135000);

  const page = await world.openStudio();
  const traffic = [];
  watchTraffic(page, traffic);
  await world.openApplication(page, id);
  await page.locator(test('application-sign-in-button')).waitFor({ timeout: 60000 });
  const before = await rows();
  const label = only === 'unchecked' ? 'API-12-r2-checks-off' : 'API-12-r2-just-started';
  result.observed[label] = { secondsAfterNodeStartAtClick: Math.round((Date.now() - world.backendStartedAt) / 1000), rowsBefore: before };
  check(`${label}: the node has checked no runtime before the press`, before.every((r) => r.checkedAt === null && !r.installed), before.map((r) => [r.runtimeKind, r.installed, r.checkedAt]));

  let signInPage = await pressAndReadWaiting(page);
  await sleep(2500);
  const after = await rows();
  const codex = after.find((r) => r.runtimeKind === 'codex_app_server');
  const waiting = await fix(page);
  Object.assign(result.observed[label], { signInPageHost: signInPage.host, page: waiting, rowsAfter: after, ownCodexLoginProcesses: (await ownLoginProcesses()).length });
  check(`${label}: the press shows "waiting" with the approved text`, waiting.waiting === 1 && waiting.text.startsWith(WAITING) && waiting.problem.length === 0, waiting.text);
  check(`${label}: the real codex login runs and opened the vendor's sign-in page`, result.observed[label].ownCodexLoginProcesses >= 1 && signInPage.host === 'auth.openai.com', [result.observed[label].ownCodexLoginProcesses, signInPage.host]);
  check(`${label}: the node's Codex row signs in, installed version read, still never checked`, codex.operation?.kind === 'SIGN_IN' && codex.operation.state === 'RUNNING' && codex.installed && codex.installedVersion && codex.checkedAt === null, codex);
  check(`${label}: no other runtime row was touched`, JSON.stringify(after.filter((r) => r !== codex)) === JSON.stringify(before.filter((r) => r.runtimeKind !== 'codex_app_server')));
  check(`${label}: the page started no check`, !traffic.some((t) => t.operation === 'CheckAgentRuntimes'), traffic);
  await shot(page, `${label}-waiting`);

  if (only === 'just-started') {
    await page.locator(test('application-sign-in-cancel')).click();
    await page.locator(test('application-sign-in-button')).waitFor({ timeout: 30000 });
    await waitFor('the login is gone', async () => (await ownLoginProcesses()).length === 0 && await portFree(1455), 20000);
    check('API-10 (just started): Cancel returns the button with no failure text', (await fix(page)).problem.length === 0, await fix(page));
  } else {
    // ---- API-11: declined in the browser ----
    const status = await declineInBrowser(signInPage);
    await page.locator(test('application-sign-in-problem')).waitFor({ timeout: 40000 });
    await sleep(4000); // later readings keep it
    const failed = await fix(page);
    const node = await codexRow();
    result.observed['API-11'] = { declineCallbackStatus: status, page: failed, node, notice: await readNotice(page) };
    check('API-11: the node says the sign-in did not finish', node.operation?.kind === 'SIGN_IN' && node.operation.state === 'DID_NOT_FINISH', node.operation);
    check("API-11: the notice says Studio's text, with the button again and no command", failed.problem[0] === FAILED.en && failed.button === 1 && failed.buttonDisabled === false && failed.command.length === 0 && failed.waiting === 0, failed);
    await shot(page, 'API-11-r2-did-not-finish-en');
    await world.openApplication(page, id);
    await page.locator(test('application-sign-in-problem')).waitFor({ timeout: 40000 });
    check('API-11: still said after the page is opened again', (await fix(page)).problem[0] === FAILED.en);
    const zh = await world.openStudio({ locale: 'zh-CN' });
    await world.openApplication(zh, id);
    await zh.locator(test('application-sign-in-problem')).waitFor({ timeout: 40000 });
    result.observed['API-11'].zh = await fix(zh);
    check('API-11: zh-CN says its text', result.observed['API-11'].zh.problem[0] === FAILED['zh-CN'], result.observed['API-11'].zh.problem);
    await shot(zh, 'API-11-r2-did-not-finish-zh');
    await zh.context().close();

    // ---- API-10: try again → Cancel; then declined again → try again → completes ----
    await pressAndReadWaiting(page);
    check('API-11: trying again shows "waiting" and drops the failure text', (await fix(page)).problem.length === 0 && (await fix(page)).waiting === 1);
    await page.locator(test('application-sign-in-cancel')).click();
    await page.locator(test('application-sign-in-button')).waitFor({ timeout: 30000 });
    await waitFor('the login is gone', async () => (await ownLoginProcesses()).length === 0 && await portFree(1455), 20000);
    await sleep(3000);
    result.observed['API-10'] = { afterCancel: await fix(page), nodeAfterCancel: await codexRow() };
    check('API-10: Cancel stops the login and returns the button with no failure text', result.observed['API-10'].afterCancel.problem.length === 0 && result.observed['API-10'].nodeAfterCancel.operation === null, result.observed['API-10']);

    signInPage = await pressAndReadWaiting(page);
    await declineInBrowser(signInPage);
    await page.locator(test('application-sign-in-problem')).waitFor({ timeout: 40000 });
    await waitFor('port 1455 free again', () => portFree(1455), 20000);
    const reads = [];
    page.on('request', (request) => { if (/execution-resource-configurations$/.test(request.url()) && request.method() === 'GET') reads.push(1); });
    signInPage = await pressAndReadWaiting(page);
    // What a finished sign-in leaves: an auth.json in CODEX_HOME (a link to the host account's) and the login ending.
    await world.signInCodex();
    await declineInBrowser(signInPage);
    await waitFor('the notice goes away by itself', async () => (await page.locator(test('application-launch-readiness-notice')).count()) === 0, 60000);
    await waitFor('Enter enables', async () => !(await page.locator(test('application-page-enter')).isDisabled()), 30000);
    result.observed['API-10'].completed = { node: await codexRow(), setupReadsByThePage: reads.length, readiness: (await world.launchView(id)).body.readiness.status, reasonUnderEnter: await page.locator(test('application-page-entry-reason')).count() };
    check('API-10: a completed sign-in re-reads the setup by itself; the notice goes and Enter enables', reads.length >= 1 && result.observed['API-10'].completed.readiness === 'RUNNABLE' && result.observed['API-10'].completed.node.account === 'SIGNED_IN', result.observed['API-10'].completed);
    await page.screenshot({ path: path.join(outputDir, 'API-10-r2-signed-in.png') });

    // Settings → Agent Runtimes afterwards: its own check fills every row (the version read it shares was moved).
    await page.goto(`${world.frontendUrl}/settings?section=agent-runtimes`, { waitUntil: 'domcontentloaded', timeout: 180000 });
    await waitFor('every row checked', async () => (await rows()).every((r) => r.checkedAt !== null), 90000);
    const settled = await rows();
    const rowText = (await page.locator('[data-testid="runtime-codex_app_server"], [data-testid="runtime-codex"]').first().innerText()).replace(/\s+/g, ' ');
    result.observed.settingsAfter = { rows: settled.map((r) => [r.runtimeKind, r.installed, r.installedVersion, r.account]), codexRowText: rowText };
    check('API-12: Settings afterwards checks every runtime; Codex reads installed and signed in, no failure text', settled.find((r) => r.runtimeKind === 'codex_app_server').account === 'SIGNED_IN' && settled.find((r) => r.runtimeKind === 'claude_agent_sdk').installed && !rowText.includes(FAILED.en), result.observed.settingsAfter);
    await page.screenshot({ path: path.join(outputDir, 'API-12-r2-settings-afterwards.png') });
  }
  result.observed.pageSignInTraffic = traffic;
  result.observed.pageErrors = page.pageErrors;
  check(`${only}: no page error`, page.pageErrors.length === 0, page.pageErrors);
} catch (error) {
  result.errors.push(error.stack ?? String(error));
} finally {
  for (const pid of await ownLoginProcesses()) { try { process.kill(pid, 'SIGTERM'); } catch {} }
  await world.close();
}
result.finishedAt = new Date().toISOString();
await writeResult(path.join(outputDir, `r2-signin-${only}.json`), result);
console.log(JSON.stringify({ errors: result.errors.map((e) => e.split('\n')[0]), checks: result.checks.length, failed: result.checks.filter((c) => !c.ok) }, null, 1));
process.exit(result.errors.length || result.checks.some((c) => !c.ok) ? 1 : 0);
