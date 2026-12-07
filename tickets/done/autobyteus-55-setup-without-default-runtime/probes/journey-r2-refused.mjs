// Round 2, API-21 (and API-12's slow read): a sign-in the node cannot start, from real causes, on a real node.
//   a) a Codex update started in Settings → Agent Runtimes is still running; b) the node is stopped;
//   c) the node has just restarted and its first version read is slow: the user presses twice.
// `codex` is a wrapper in front of the real CLI (this node only): it reports an old version so Settings offers Update,
// holds `codex update` open until released (the host's codex is never updated), and can delay `--version`.
import fs from 'node:fs/promises';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createWorld, writeResult, test, assert, waitFor, sleep, portFree, ROOT, SCRATCH } from './harness.mjs';

const outputDir = path.resolve(process.argv[2]);
const BRIEF = `${ROOT}/applications/brief-studio/dist/importable-package`;
const result = { startedAt: new Date().toISOString(), checks: [], observed: {}, errors: [] };
const check = (name, ok, detail) => result.checks.push({ name, ok: Boolean(ok), ...(detail === undefined ? {} : { detail }) });
const NOT_STARTED = { en: "Couldn't start signing in to Codex App Server. Try again in a moment.", 'zh-CN': '无法开始登录 Codex App Server，请稍后再试。' };
const LEAD = 'Or sign in to Codex App Server: open a terminal on this computer, run this command, then press Check again:';

const bin = await fs.mkdtemp(path.join(SCRATCH, 'world-r2wrap-'));
const realCodex = execFileSync('bash', ['-lc', 'command -v codex']).toString().trim();
const mode = path.join(bin, 'mode');
const release = path.join(bin, 'release-update');
await fs.writeFile(mode, 'old');
await fs.writeFile(path.join(bin, 'codex'), [
  '#!/bin/sh',
  `mode=$(cat ${mode})`,
  'case "$1" in',
  '  --version) [ "$mode" = old ] && { echo "codex-cli 0.100.0"; exit 0; }; [ "$mode" = slow ] && sleep 4 ;;',
  `  update) while [ ! -f ${release} ]; do sleep 0.3; done; echo "held by the probe"; exit 0 ;;`,
  'esac',
  `exec ${realCodex} "$@"`,
  '',
].join('\n'), { mode: 0o755 });

const world = await createWorld('r2refused', outputDir, { env: { CODEX_APP_SERVER_COMMAND: path.join(bin, 'codex') } });
const opened = async () => (await fs.readFile(world.browserRecord, 'utf8').catch(() => '')).split('\n').filter(Boolean);
const ownLoginProcesses = async () => {
  const found = [];
  for (const entry of await fs.readdir('/proc')) {
    if (!/^\d+$/.test(entry)) continue;
    const argv = (await fs.readFile(`/proc/${entry}/cmdline`, 'utf8').catch(() => '')).split('\0').filter(Boolean);
    if (!argv.includes('login') || !argv.some((a) => /(^|\/)codex(\.js)?$/.test(a))) continue;
    if ((await fs.readFile(`/proc/${entry}/environ`, 'utf8').catch(() => '')).includes(`CODEX_HOME=${world.codexHome}`)) found.push(Number(entry));
  }
  return found;
};
const codexRow = async () => {
  const row = await world.runtimeRow('codex_app_server');
  return { installed: row.installed, installedVersion: row.installedVersion, operation: row.operation, checkedAt: row.checkedAt };
};
const fix = async (page) => {
  const button = page.locator(test('application-sign-in-button'));
  const area = page.locator(test('application-runtime-sign-in-fix'));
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
const watchTraffic = (page, log) => {
  const pending = new Map();
  page.on('request', (request) => {
    const name = /"operationName":"(\w*(?:SignIn|CheckAgentRuntimes)\w*)"/.exec(request.postData() ?? '')?.[1];
    if (!name) return;
    const entry = { operation: name, errorCodes: 'no answer' };
    log.push(entry); pending.set(request, entry);
  });
  page.on('response', async (response) => {
    const entry = pending.get(response.request());
    if (!entry) return;
    const body = await response.json().catch(() => null);
    entry.errorCodes = body?.errors?.map((e) => e.extensions?.code ?? e.message) ?? null;
  });
};
const cancel = async (page) => {
  await page.locator(test('application-sign-in-cancel')).click();
  await page.locator(test('application-sign-in-button')).waitFor({ timeout: 30000 });
  await waitFor('the login is gone', async () => (await ownLoginProcesses()).length === 0 && await portFree(1455), 20000);
};

try {
  assert(await portFree(1455), 'port 1455 (the Codex login callback) is free');
  await world.startBackend();
  await world.importPackage(BRIEF);
  const id = (await world.applications()).find((app) => app.localApplicationId === 'brief-studio').id;
  await world.startFrontend();

  // a) Settings → Agent Runtimes → Update, then the application page while it runs.
  const settings = await world.openStudio();
  await settings.goto(`${world.frontendUrl}/settings?section=agent-runtimes`, { waitUntil: 'domcontentloaded', timeout: 180000 });
  const update = settings.locator('[data-testid="runtime-codex_app_server-update"], [data-testid="runtime-codex-update"]').first();
  await update.waitFor({ timeout: 90000 });
  await update.click();
  await waitFor('the node updates Codex', async () => (await codexRow()).operation?.state === 'RUNNING', 30000);
  result.observed.updating = await codexRow();

  const page = await world.openStudio();
  const traffic = [];
  watchTraffic(page, traffic);
  await world.openApplication(page, id);
  await page.locator(test('application-sign-in-button')).waitFor({ timeout: 90000 });
  await page.locator(test('application-sign-in-button')).click();
  await page.locator(test('application-sign-in-problem')).waitFor({ timeout: 30000 });
  await sleep(5000); // the rows are read again: the lines stay
  const busy = await fix(page);
  result.observed.busy = { page: busy, node: await codexRow(), traffic: [...traffic], ownCodexLoginProcesses: (await ownLoginProcesses()).length };
  check('API-21 busy: the node refuses with AGENT_RUNTIME_BUSY and starts no login', traffic.length === 1 && traffic[0].errorCodes?.[0] === 'AGENT_RUNTIME_BUSY' && result.observed.busy.ownCodexLoginProcesses === 0, result.observed.busy.traffic);
  check('API-21 busy: the page says it could not start, shows the command, and keeps the button', busy.problem[0] === NOT_STARTED.en && busy.command[0] === 'codex login' && busy.text.includes(LEAD) && busy.button === 1 && busy.buttonDisabled === false, busy);
  await page.locator(test('application-sign-in-copy')).click();
  result.observed.busy.clipboard = await page.evaluate(() => navigator.clipboard.readText());
  check('API-21 busy: Copy copies the command', result.observed.busy.clipboard === 'codex login', result.observed.busy.clipboard);
  await shot(page, 'API-21-r2-busy-en');
  const zh = await world.openStudio({ locale: 'zh-CN' });
  await world.openApplication(zh, id);
  await zh.locator(test('application-sign-in-button')).waitFor({ timeout: 90000 });
  await zh.locator(test('application-sign-in-button')).click();
  await zh.locator(test('application-sign-in-problem')).waitFor({ timeout: 30000 });
  result.observed.busyZh = await fix(zh);
  check('API-21 busy zh-CN: its text and the command', result.observed.busyZh.problem[0] === NOT_STARTED['zh-CN'] && result.observed.busyZh.command[0] === 'codex login', result.observed.busyZh);
  await shot(zh, 'API-21-r2-busy-zh');
  await zh.context().close();

  // the update ends; the next press starts the sign-in and drops the message
  await fs.writeFile(release, '');
  await waitFor('the update has ended', async () => (await codexRow()).operation?.state !== 'RUNNING', 30000);
  await fs.writeFile(mode, 'real');
  const before = (await opened()).length;
  await page.locator(test('application-sign-in-button')).click();
  await page.locator(test('application-sign-in-waiting')).waitFor({ timeout: 30000 });
  await waitFor('the CLI opened its sign-in page', async () => (await opened()).length > before, 30000);
  check('API-21 busy: after the update the next press starts the sign-in', (await fix(page)).problem.length === 0);
  await cancel(page);
  check('API-21 busy: and Cancel leaves no old message behind', (await fix(page)).problem.length === 0 && (await fix(page)).command.length === 0, await fix(page));

  // b) the node is stopped when the user presses
  await world.stopBackend();
  const sent = traffic.length;
  await page.locator(test('application-sign-in-button')).click();
  await page.locator(test('application-sign-in-problem')).waitFor({ timeout: 60000 });
  await sleep(3000);
  result.observed.nodeStopped = { page: await fix(page), requestsSent: traffic.slice(sent) };
  check('API-21 node stopped: the same message and the command, button usable', result.observed.nodeStopped.page.problem[0] === NOT_STARTED.en && result.observed.nodeStopped.page.command[0] === 'codex login' && result.observed.nodeStopped.page.buttonDisabled === false, result.observed.nodeStopped);
  await shot(page, 'API-21-r2-node-stopped-en');

  // c) the node is back (nothing checked) and slow to read the version: a double press
  await fs.writeFile(mode, 'slow');
  await world.startBackend();
  const unchecked = await codexRow();
  const start = traffic.length;
  const opensBefore = (await opened()).length;
  const button = page.locator(test('application-sign-in-button'));
  await button.click();
  await sleep(400);
  const during = await fix(page);
  await button.click({ force: true }); // the second press of a double click
  await sleep(1000);
  const secondPress = await fix(page);
  await page.screenshot({ path: path.join(outputDir, 'API-12-r2-starting.png') });
  await page.locator(test('application-sign-in-waiting')).waitFor({ timeout: 40000 });
  await sleep(3000);
  const mutations = traffic.slice(start).filter((t) => t.operation === 'StartAgentRuntimeSignIn');
  result.observed.slowRead = { nodeBefore: unchecked, during, secondPress, after: await fix(page), mutations, browserPagesOpened: (await opened()).length - opensBefore, ownCodexLoginProcesses: (await ownLoginProcesses()).length };
  check('API-12 slow read: the button waits while starting, with no message', during.buttonDisabled === true && during.problem.length === 0 && secondPress.buttonDisabled === true && secondPress.problem.length === 0, [during, secondPress]);
  check('API-12 slow read: one request, one login, then "waiting"', mutations.length === 1 && result.observed.slowRead.after.waiting === 1 && result.observed.slowRead.after.problem.length === 0 && result.observed.slowRead.browserPagesOpened === 1, result.observed.slowRead);
  await cancel(page);
  result.observed.pageErrors = page.pageErrors;
  check('no page error', page.pageErrors.length === 0, page.pageErrors);
} catch (error) {
  result.errors.push(error.stack ?? String(error));
} finally {
  await fs.writeFile(release, '').catch(() => {});
  for (const pid of await ownLoginProcesses()) { try { process.kill(pid, 'SIGTERM'); } catch {} }
  await world.close();
  await fs.rm(bin, { recursive: true, force: true });
}
result.finishedAt = new Date().toISOString();
await writeResult(path.join(outputDir, 'r2-refused.json'), result);
console.log(JSON.stringify({ errors: result.errors.map((e) => e.split('\n').slice(0, 3).join(' | ')), checks: result.checks.length, failed: result.checks.filter((c) => !c.ok) }, null, 1));
process.exit(result.errors.length || result.checks.some((c) => !c.ok) ? 1 : 0);
