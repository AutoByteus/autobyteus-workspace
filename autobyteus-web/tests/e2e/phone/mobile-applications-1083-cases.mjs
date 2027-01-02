// MSP-1083-1 autobyteus-1083 AC-001, AC-009, AC-014, AC-015 (UC-004, UC-008, UC-010): the link to an app in a
// conversation, on the phone's production bundle. An agent's answer links the app; the phone, which never opened
// Applications, taps it and the app opens. The maker's next version cannot be used: the phone names the app and says why,
// without the node's detail; after the repair Try again opens it. Removed, the link turns to text. No App Builder on the
// phone. Its own node apps1083 (scripted AGY CLI; the app is the phone probe's fixture application).
// Run: `pnpm -C autobyteus-web test:e2e:mobile-shell --cases=MSP-1083-1` after the server, frontend SDK and mobile builds.
import { randomUUID } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { ownerSocketUrl } from '../fixtures/probe-node-access.mjs';
import { importPhoneProbeApplications } from './mobile-applications-781-cases.mjs';

const PHONE_HOST = '192.168.77.33';
const MODEL = 'gemini-3.8-flash-low';
const APP = { localId: 'phone-linked', name: 'Phone Linked', fields: [{ key: 'greeting', label: 'Greeting', kind: 'text', default: 'hello', maxLength: 40 }] };
const sel = id => `[data-testid="${id}"]`;

export const runMobileApplications1083Cases = async (probe) => {
  const { runCase, serverAt, freePort, chromium, executablePath, outputDir, selected, sleep, waitFor, assert } = probe;
  if (selected && !selected.has('MSP-1083-1')) return;

  await runCase('MSP-1083-1', async () => {
    const node = await serverAt('apps1083', await freePort());
    let browser = null;
    try {
      // ---- the app and a conversation that links it --------------------------------------------------------------------
      const packagesRoot = path.join(path.dirname(node.dataDir), 'packages');
      const { app } = await importPhoneProbeApplications({ gql: node.gql, packagesRoot, linkUrl: 'http://links.example.test/unused', specs: [APP] });
      assert(app[APP.localId], 'apps1083: the app is imported', app);
      const packageId = (await node.gql('query{listApplications{id packageId}}')).listApplications.find(entry => entry.id === app[APP.localId]).packageId;
      const manifestFile = path.join(packagesRoot, APP.localId, 'applications', APP.localId, 'application.json');
      const healthy = await fs.readFile(manifestFile, 'utf8');
      const reload = () => node.gql('mutation($id:String!){reloadApplicationPackage(packageId:$id){packageId}}', { id: packageId });

      const definition = (await node.gql('mutation($i:CreateAgentDefinitionInput!){createAgentDefinition(input:$i){id}}',
        { i: { name: 'App Linker', role: 'assistant', description: 'app link probe', instructions: 'Answer.', toolNames: [] } })).createAgentDefinition.id;
      const workspace = path.join(path.dirname(node.dataDir), 'workspace');
      await fs.mkdir(workspace, { recursive: true });
      const created = (await node.gql('mutation($i:CreateAgentRunInput!){createAgentRun(input:$i){success message runId}}',
        { i: { agentDefinitionId: definition, workspaceRootPath: workspace, autoExecuteTools: true, runtimeKind: 'antigravity_cli', llmModelIdentifier: MODEL, llmConfig: null } })).createAgentRun;
      assert(created.success, 'apps1083: the run is created', created.message);
      const replyFile = path.join(path.dirname(node.dataDir), 'reply.md');
      await fs.writeFile(replyFile, `[Open ${APP.name}](/applications/${APP.localId})`);
      const socket = new WebSocket(ownerSocketUrl(`${node.baseUrl.replace(/^http/, 'ws')}/ws/agent/${created.runId}`));
      await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
      await sleep(400);
      socket.send(JSON.stringify({ type: 'SEND_MESSAGE', payload: { message_id: randomUUID(), dedupe_key: `agent_run_input:probe:${randomUUID()}`, agent_run_id: created.runId, content: `REPLY_FILE:${replyFile}` } }));
      await sleep(800);
      socket.close();

      // ---- the phone ----------------------------------------------------------------------------------------------------
      const phoneOrigin = `http://${PHONE_HOST}:${node.port}`;
      const settings = await node.rest('PUT', '/remote-access/settings', { phoneAccessEnabled: true });
      assert(settings.status === 200, 'apps1083 Phone Access on', settings);
      const pairing = await node.rest('POST', '/remote-access/pairing-sessions', { connectionWay: 'local_network', serverBaseUrl: phoneOrigin, serverName: 'Link Test Node', trustedPrivateHttpAcknowledged: true });
      assert(pairing.status === 201 && pairing.body.mobileUrl, 'apps1083 pairing session', pairing.status);
      browser = await chromium.launch({ headless: true, executablePath, args: ['--no-sandbox', '--disable-dev-shm-usage', `--host-resolver-rules=MAP ${PHONE_HOST} 127.0.0.1`] });
      const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'en-US' });
      page.setDefaultTimeout(30_000);
      const pageErrors = [];
      page.on('pageerror', error => pageErrors.push(error.message));
      const shot = name => page.screenshot({ path: path.join(outputDir, `${name}.png`) }).catch(() => undefined);
      await page.goto(pairing.body.mobileUrl, { waitUntil: 'domcontentloaded', timeout: 120_000 });
      await page.locator(sel('mobile-pair-button')).tap({ timeout: 60_000 });
      await page.locator(sel('mobile-run-tree')).waitFor({ timeout: 60_000 });

      // AC-001: the phone's menu has no App Builder.
      await page.locator(sel('mobile-menu-button')).tap();
      const menu = (await page.locator(sel('mobile-menu')).innerText()).replace(/\s+/g, ' ');
      assert(/Applications/.test(menu) && !/App Builder/.test(menu), 'no App Builder in the phone menu', menu);

      const link = page.locator('a[data-application-link]').first();
      const openRun = async () => {
        await page.goto(`${phoneOrigin}/mobile`, { waitUntil: 'domcontentloaded' });
        await page.locator(`${sel(`mobile-run-row-agent:${created.runId}`)} ${sel('mobile-run-open')}`).tap({ timeout: 60_000 });
        await link.waitFor({ timeout: 60_000 });
      };
      const screen = page.locator(sel('mobile-application-screen'));
      const title = page.frameLocator('iframe').first().locator('#title');
      const screenText = async () => (await screen.innerText()).replace(/\s+/g, ' ').trim();

      // AC-009: the link opens the app.
      await openRun();
      await link.tap();
      await title.waitFor({ timeout: 60_000 });
      const opened = await page.locator(sel('mobile-application-bar')).innerText();
      assert(opened.includes(APP.name), 'the application bar names the app', opened);
      await shot('MSP-1083-1-opened');

      // AC-015: a version that cannot be used is named with its reason, without the node's detail.
      await openRun();
      const manifest = JSON.parse(healthy);
      manifest.executionResourceSlots[0].defaultExecutionResourceRef.localId = 'missing-team';
      await fs.writeFile(manifestFile, JSON.stringify(manifest, null, 2));
      await reload();
      await link.tap();
      await screen.getByText(`Couldn’t open ${APP.name}`).waitFor();
      const refused = await screenText();
      assert(refused.includes('Its files are damaged.') && !/missing-team|probeTeam|bundle/.test(refused), 'the reason, without the node\'s detail', refused);
      assert(await page.locator('iframe').count() === 0, 'no page of a refused app');
      await shot('MSP-1083-1-refused');

      // Repaired: Try again reads anew and opens it.
      await fs.writeFile(manifestFile, healthy);
      await reload();
      await screen.getByRole('button', { name: 'Try again' }).tap();
      await title.waitFor({ timeout: 60_000 });

      // AC-014: removed while the conversation is open, the link turns to text.
      await openRun();
      const removedAt = Date.now();
      await node.gql('mutation($id:String!){removeApplicationPackage(packageId:$id){packageId}}', { id: packageId });
      await waitFor('the link turns to text', async () => (await link.getAttribute('href')) === null, 5_000);
      const textAfterMs = Date.now() - removedAt;
      await shot('MSP-1083-1-removed');
      assert(pageErrors.length === 0, 'no page error on the phone', pageErrors);
      return { menu, refused, textAfterMs };
    } finally {
      await browser?.close().catch(() => undefined);
      await node.stop();
    }
  });
};
