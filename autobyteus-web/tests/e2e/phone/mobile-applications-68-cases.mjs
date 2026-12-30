// Opening an application on the phone asks no agent runtime (autobyteus-68). Cases of
// `pnpm -C autobyteus-web test:e2e:mobile-shell`, run by `mobile-shell-probe.mjs` (`--cases=MSP-68-1,MSP-68-2` runs only these).
//
// Stack (owned by these cases, inside the probe's temp root): apps68, one more node from this worktree's server `dist` whose
// `codex` is a link these cases point at a program that never answers, then at the scripted Codex
// (`autobyteus-server-ts/tests/fixtures/agent-runtimes-fake-cli.mjs`) signed out; three applications built as
// `mobile-applications-781-cases.mjs` builds them (two on Codex, one with a saved choice the node can't read); headless
// Chrome at 390×844, paired through Phone Access.
//
// Cases:
//   MSP-68-1 AC-001 (UC-001)  `codex` never answers. A tap on the stopped application opens its page, its backend answers
//                  there, and `codex` was never started.
//   MSP-68-2 AC-011, AC-004 (UC-003)  Codex signed out. Its application's row has no "Not set up" (the row of the
//                  application with the unreadable saved choice, in the same list, has it), a tap opens it, and no Codex
//                  app server was started.
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { importPhoneProbeApplications, makeSavedTeamChoiceUnreadable } from './mobile-applications-781-cases.mjs';

const webDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const FAKE_CLI = path.join(path.dirname(webDir), 'autobyteus-server-ts/tests/fixtures/agent-runtimes-fake-cli.mjs');
const PHONE_HOST = '192.168.77.31';
const CODEX = { runtimeKind: 'codex_app_server', model: 'gpt-5.6-luna' };
const APPLICATIONS = [
  { localId: 'phone-silent-68', name: 'Phone Silent', ...CODEX },
  { localId: 'phone-signed-out-68', name: 'Phone Signed Out', ...CODEX },
  { localId: 'phone-broken-68', name: 'Phone Broken' },
];
const sel = id => `[data-testid="${id}"]`;

export const runMobileApplications68Cases = async (probe) => {
  const { runCase, serverAt, freePort, chromium, executablePath, outputDir, sleep, waitFor, assert } = probe;
  const ids = ['MSP-68-1', 'MSP-68-2'];
  if (probe.selected && !ids.some(id => probe.selected.has(id))) return;

  // `codex` is a link the cases repoint; the first target never answers and records each start (with its process id).
  const stub = await fs.mkdtemp(path.join(outputDir, 'apps68-codex-'));
  const state = path.join(stub, 'state');
  await fs.mkdir(state);
  const codex = path.join(stub, 'codex');
  const silent = path.join(stub, 'silent');
  const silentStarts = path.join(stub, 'silent-starts.log');
  await fs.writeFile(silent, `#!/bin/sh\necho "$$ $*" >> '${silentStarts}'\nexec sleep 600\n`, { mode: 0o755 });
  await fs.symlink(silent, codex);
  const read = file => fs.readFile(file, 'utf8').then(text => text.split('\n').filter(Boolean), () => []);

  let node = null;
  let browser = null;
  try {
    node = await serverAt('apps68', await freePort(), { CODEX_APP_SERVER_COMMAND: codex, FAKE_RUNTIME_STATE_DIR: state });
    const phoneOrigin = `http://${PHONE_HOST}:${node.port}`;
    const { app } = await importPhoneProbeApplications({ gql: node.gql, packagesRoot: path.join(path.dirname(node.dataDir), 'packages'),
      linkUrl: `http://${PHONE_HOST}:${node.port}/unused`, specs: APPLICATIONS });
    assert(APPLICATIONS.every(spec => app[spec.localId]), 'apps68: the three applications imported', app);
    await makeSavedTeamChoiceUnreadable({ node, applicationId: app['phone-broken-68'], localId: 'phone-broken-68' });

    browser = await chromium.launch({ headless: true, executablePath,
      args: ['--no-sandbox', '--disable-dev-shm-usage', `--host-resolver-rules=MAP ${PHONE_HOST} 127.0.0.1`] });
    assert((await node.rest('PUT', '/remote-access/settings', { phoneAccessEnabled: true })).status === 200, 'apps68 Phone Access on');
    const pairing = await node.rest('POST', '/remote-access/pairing-sessions', { connectionWay: 'local_network',
      serverBaseUrl: phoneOrigin, serverName: 'Apps 68 Node', trustedPrivateHttpAcknowledged: true });
    assert(pairing.status === 201 && pairing.body.mobileUrl, 'apps68 pairing session', pairing.status);
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'en-US' });
    const page = await context.newPage();
    page.setDefaultTimeout(30_000);
    await page.goto(pairing.body.mobileUrl, { waitUntil: 'domcontentloaded', timeout: 120_000 });
    await page.locator(sel('mobile-pair-button')).click({ timeout: 60_000 });
    await page.locator(sel('mobile-run-list')).waitFor({ timeout: 60_000 });

    const shot = name => page.screenshot({ path: path.join(outputDir, `${name}.png`) }).catch(() => undefined);
    const openList = async () => {
      await page.locator(sel('mobile-menu-button')).click();
      await page.locator(sel('mobile-menu-applications')).click();
      await page.locator(sel('mobile-applications-list')).waitFor({ timeout: 30_000 });
    };
    const notSetUp = id => page.locator(sel(`mobile-application-not-set-up-${id}`)).count();
    const screenState = () => page.evaluate(() => document.querySelector('[data-testid="mobile-application-screen"]')?.getAttribute('data-state') ?? null);
    /** Taps the application's row and waits for where the screen settles; then its page answers from its backend. */
    const tapAndRead = async (id, name) => {
      const tapped = Date.now();
      await page.locator(sel(`mobile-application-row-${id}`)).click();
      await waitFor(`${name}: the screen settles`, async () => ['open', 'start_failed', 'open_failed', 'not_set_up'].includes(await screenState()), 90_000);
      const settled = await screenState();
      if (settled !== 'open') await shot(`MSP-68-not-open-${name.replaceAll(' ', '-')}`);
      assert(settled === 'open', `${name} opens`, { settled, shown: await page.locator(sel('mobile-application-screen')).textContent() });
      let frame = null;
      await waitFor(`${name}: its page`, async () => {
        frame = page.frames().find(f => f.url().includes(`/application-pages/${encodeURIComponent(id)}/`) && f.url().includes('/assets/')) ?? null;
        return Boolean(frame) && (await frame.evaluate(() => document.body?.dataset.ready === '1').catch(() => false));
      }, 60_000);
      const openedAfterMs = Date.now() - tapped;
      await frame.locator('#ping').click();
      await waitFor(`${name}: the page reads from its backend`, () => frame.evaluate(() => window.__phoneProbe.ping?.echo === 'from the phone'), 30_000);
      return { openedAfterMs };
    };

    await runCase('MSP-68-1', async () => {
      const id = app['phone-silent-68'];
      await openList();
      const facts = await tapAndRead(id, 'Phone Silent');
      await shot('MSP-68-1-page-open-silent-codex');
      const starts = await read(silentStarts);
      assert(starts.length === 0, 'AC-001 opening starts no codex', { starts, ...facts });
      await page.locator(sel('mobile-application-back')).click();
      return { ...facts, codexStarts: starts.length };
    });

    await runCase('MSP-68-2', async () => {
      await fs.rm(codex);
      await fs.symlink(FAKE_CLI, codex);
      await fs.writeFile(path.join(state, 'codex-account'), 'signedOut');
      const id = app['phone-signed-out-68'];
      // A fresh load of the phone app at its own address, so the list reads every application again and this case starts
      // on the runs screen whatever screen MSP-68-1 left.
      await page.goto(page.url().split('?')[0], { waitUntil: 'domcontentloaded' });
      await page.locator(`${sel('mobile-run-list')}:visible`).waitFor({ timeout: 60_000 });
      await openList();
      await waitFor('the unreadable saved choice is marked', async () => (await notSetUp(app['phone-broken-68'])) === 1, 30_000);
      await sleep(3_000);
      await shot('MSP-68-2-list-signed-out');
      const marks = { signedOut: await notSetUp(id), broken: await notSetUp(app['phone-broken-68']) };
      assert(marks.signedOut === 0, 'AC-011 a signed-out runtime is not "Not set up"', marks);
      const facts = await tapAndRead(id, 'Phone Signed Out');
      await shot('MSP-68-2-page-open-signed-out');
      const appServers = (await read(path.join(state, 'cli-calls.log'))).filter(line => line.includes(' codex app-server'));
      assert(appServers.length === 0, 'listing and opening start no Codex app server', appServers);
      return { ...facts, marks };
    });
  } finally {
    await browser?.close().catch(() => undefined);
    await node?.stop();
    // A build that asks the runtime leaves the silent program running: end what it started.
    for (const line of await read(silentStarts)) {
      const pid = Number(line.split(' ')[0]);
      const command = await fs.readFile(`/proc/${pid}/cmdline`, 'utf8').catch(() => '');
      if (command.startsWith('sleep\u0000600')) process.kill(pid, 'SIGKILL');
    }
  }
};
