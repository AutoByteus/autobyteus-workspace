// The phone's run screen on its production bundle (autobyteus-738): its text fields at 16 px (D-1, REQ-005) and the run
// header's "Not reachable" when the stream that shows the run cannot reach its node (D-2, REQ-007, DEC-005). Cases of
// `pnpm -C autobyteus-web test:e2e:mobile-shell`, run by `mobile-shell-probe.mjs` after its other modules
// (`--cases=MSP-738-1,MSP-738-2,MSP-738-3` runs only these).
//
// Stack (owned by these cases, removed at their end, inside the probe's temp root):
// - reach738, one more node from this worktree's `autobyteus-server-ts/dist/app.js`, on the scripted AGY CLI in case
//   `interrupt_resend` (a message is answered `REPLY:<message>`), with an agent run, a Team run (lead, mate) and an Org run
//   (planner). Its own node: the cases stop and restart it without touching the probe's alpha and beta.
// - The phone's network path: a TCP proxy in front of reach738 (`pass`, or `refuse`: every open connection destroyed and new
//   ones closed at once, as a Wi-Fi/LTE switch does). The phones are a headless Chrome of their own that maps 192.168.77.21 to
//   127.0.0.1, so the bundle is loaded from `http://192.168.77.21:<proxy port>/mobile` with that Host and Origin, and paired
//   through Phone Access. 390×844.
// - Each phone records every change of its run header's status line and dot in the page (a MutationObserver with the page's
//   `Date.now()`, the same clock as the probe's), so a "Not reachable" that shows for one frame is seen too.
//
// Cases:
//   MSP-738-1 AC-006, QR-003  On the run screens of an agent run, a Team member and an Org member: the composer's text and its
//                  mention mirror (a teammate chosen with "@" on the Team member) are 16 px with the same line height, every
//                  visible text field of the screen is at least
//                  16 px, and the `/mobile` root sets `--composer-font-size: 1rem`; the pairing screen's paste field is 16 px;
//                  the viewport keeps pinch zoom (no `maximum-scale`, no `user-scalable=no`).
//   MSP-738-2 AC-008, AC-009, AC-010  The three phones idle on their runs; the node's process stops (SIGTERM): within 10 s each
//                  header shows "Not reachable" with the error dot, without any action, and the screen keeps the conversation
//                  (no unreachable notice in the body). The node starts again: each header shows the run's status again
//                  without any action, and a message the agent phone sends is answered on its screen.
//   MSP-738-3 QR-001, BEH-005 preserved  A path blip of 300 ms (it resets the phones' connections and each stream reconnects
//                  at its first attempt, both counted) and the page hidden 35 s then visible (the page's re-synchronisation):
//                  no header shows "Not reachable" at any moment.
import { createWriteStream } from 'node:fs';
import fs from 'node:fs/promises';
import net from 'node:net';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { createRequire } from 'node:module';
import { ownerSocketUrl } from '../fixtures/probe-node-access.mjs';

const require = createRequire(import.meta.url);
const NodeWebSocket = require('ws');
const PHONE_HOST = '192.168.77.21';
const MODEL = 'gemini-3.8-flash-low';
const NOT_REACHABLE = 'Not reachable';

/**
 * @param probe the probe's helpers: `runCase`, `serverAt`, `freePort`, `chromium`, `executablePath`, `outputDir`, `evidence`,
 *   `selected`, `sleep`, `waitFor`, `assert`, `redact`.
 */
export const runRunReachability738Cases = async (probe) => {
  const { runCase, serverAt, freePort, chromium, executablePath, outputDir, evidence, sleep, waitFor, assert, redact } = probe;
  const ids = ['MSP-738-1', 'MSP-738-2', 'MSP-738-3'];
  if (probe.selected && !ids.some(id => probe.selected.has(id))) return;
  const t0 = Date.now();
  const log = [];
  const note = (event, details = {}) => { log.push({ t: Date.now() - t0, event, ...details }); };
  evidence.runReachability738 = { log };

  const node = await serverAt('reach738', await freePort(), { AGY_FAKE_CASE: 'interrupt_resend' });
  const proxyPort = await freePort();
  const phoneOrigin = `http://${PHONE_HOST}:${proxyPort}`;
  let mode = 'pass';
  const live = new Set();
  const proxy = net.createServer((client) => {
    if (mode === 'refuse') { client.destroy(); return; }
    const upstream = net.connect(node.port, '127.0.0.1');
    const pair = { client, upstream };
    live.add(pair);
    client.on('data', (chunk) => { if (mode !== 'refuse') upstream.write(chunk); });
    upstream.on('data', (chunk) => { if (mode !== 'refuse') client.write(chunk); });
    const end = () => { live.delete(pair); client.destroy(); upstream.destroy(); };
    for (const socket of [client, upstream]) { socket.on('close', end); socket.on('error', end); }
  });
  await new Promise(resolve => proxy.listen(proxyPort, '127.0.0.1', resolve));
  const refuse = () => { mode = 'refuse'; const destroyed = live.size; for (const pair of [...live]) { pair.client.destroy(); pair.upstream.destroy(); } note('path refused', { destroyed }); return destroyed; };
  const pass = () => { mode = 'pass'; note('path passes'); };
  /** Browser lines expected while the case makes the node unreachable on purpose (and briefly after, while reads fail over). */
  let outageUntil = 0;
  const outage = (on) => { outageUntil = on ? Number.POSITIVE_INFINITY : Date.now() + 5_000; };

  let browser = null;
  const phones = [];
  const headerLog = phone => phone.page.evaluate(() => window.__header738 ?? []);
  try {
    // ---- data on reach738 ---------------------------------------------------------------------------------------------
    const agy = { runtimeKind: 'antigravity_cli', llmModelIdentifier: MODEL, llmConfig: null };
    const def = async name => (await node.gql('mutation($i:CreateAgentDefinitionInput!){createAgentDefinition(input:$i){id}}',
      { i: { name, role: 'assistant', description: `${name} (phone reachability probe)`, instructions: 'Follow the request.', toolNames: [], defaultLaunchConfig: agy } })).createAgentDefinition.id;
    const leadDef = await def('Reach Lead');
    const mateDef = await def('Reach Mate');
    const agentDef = await def('Reach Agent');
    const plannerDef = await def('Reach Planner');
    const workspace = path.join(node.dataDir, '..', 'workspace');
    await fs.mkdir(workspace, { recursive: true });
    await node.gql('mutation($input:CreateWorkspaceInput!){createWorkspace(input:$input){workspaceId}}', { input: { rootPath: workspace } }).catch(() => undefined);
    const runConfig = { workspaceRootPath: workspace, autoExecuteTools: true, ...agy };
    const teamDef = (await node.gql('mutation($i:CreateAgentTeamDefinitionInput!){createAgentTeamDefinition(input:$i){id}}', { i: { name: 'Reach Team',
      description: 'phone reachability probe', instructions: 'Work together.', coordinatorMemberName: 'lead',
      nodes: [{ memberName: 'lead', ref: leadDef, refScope: 'SHARED' }, { memberName: 'mate', ref: mateDef, refScope: 'SHARED' }] } })).createAgentTeamDefinition.id;
    const team = (await node.gql('mutation($i:CreateAgentTeamRunInput!){createAgentTeamRun(input:$i){success message teamRunId}}', { i: { teamDefinitionId: teamDef,
      teamConfigs: [{ teamAddress: '/', ...runConfig }], memberConfigs: [{ memberAddress: '/lead', agentDefinitionId: leadDef, ...runConfig },
        { memberAddress: '/mate', agentDefinitionId: mateDef, ...runConfig }] } })).createAgentTeamRun;
    assert(team.success, team.message);
    const teamTree = JSON.stringify((await node.gql('query($id:String!){getTeamRunResumeConfig(teamRunId:$id){executionTree}}', { id: team.teamRunId })).getTeamRunResumeConfig.executionTree);
    const leadRun = /"address":"\/lead"[^}]*"agent_run_id":"([^"]+)"/.exec(teamTree)?.[1];
    const agentRunResult = (await node.gql('mutation($i:CreateAgentRunInput!){createAgentRun(input:$i){success message runId}}', { i: { agentDefinitionId: agentDef, ...runConfig } })).createAgentRun;
    assert(agentRunResult.success, agentRunResult.message);
    const agentRun = agentRunResult.runId;
    const orgDef = (await node.gql('mutation($i:CreateAgentOrgDefinitionInput!){createAgentOrgDefinition(input:$i){id}}', { i: { name: 'Reach Org', description: 'phone reachability probe',
      instructions: 'Deliver.', handoffs: [], members: [{ memberName: 'planner', ref: plannerDef, refType: 'AGENT', refScope: 'SHARED' }] } })).createAgentOrgDefinition.id;
    const org = (await node.gql('mutation($i:CreateAgentOrgRunInput!){createAgentOrgRun(input:$i){success message agentOrgRunId}}',
      { i: { agentOrgDefinitionId: orgDef, rootConfiguration: runConfig, agentOverrides: [], teamOverrides: [] } })).createAgentOrgRun;
    assert(org.success, org.message);
    const orgRun = org.agentOrgRunId;
    const orgPlanner = (await node.gql('query($id:String!){getAgentOrgRunConfig(orgRunId:$id){executionTree}}', { id: orgRun }))
      .getAgentOrgRunConfig.executionTree.rootOrg.members.find(member => member.address === '/planner')?.agentRunId;
    assert(leadRun && agentRun && orgPlanner, 'the reach738 runs', { leadRun, agentRun, orgPlanner });
    evidence.runReachability738.runs = { teamRun: team.teamRunId, leadRun, agentRun, orgRun, orgPlanner };

    // Each run answers once, so each has a conversation to keep on screen (the owner's other window sends it).
    const wsBase = node.baseUrl.replace(/^http/, 'ws');
    const ownerSend = async (route, payload) => {
      const socket = new NodeWebSocket(ownerSocketUrl(`${wsBase}/ws/${route}`));
      let connected = false;
      socket.on('message', (data) => { if (/"type":"CONNECTED"/.test(String(data))) connected = true; });
      await new Promise((resolve, reject) => { socket.once('open', resolve); socket.once('error', reject); });
      await waitFor(`${route} CONNECTED`, () => connected, 30_000);
      socket.send(JSON.stringify({ type: 'SEND_MESSAGE', payload }));
      await sleep(500);
      socket.close();
    };
    await ownerSend(`agent-team/${team.teamRunId}`, { message_id: randomUUID(), dedupe_key: `team_member_input:probe:${randomUUID()}`, context_file_paths: [], image_urls: [], agent_run_id: leadRun, content: 'Start team.' });
    await ownerSend(`agent/${agentRun}`, { message_id: randomUUID(), dedupe_key: `agent_run_input:probe:${randomUUID()}`, context_file_paths: [], image_urls: [], agent_run_id: agentRun, content: 'Start agent.' });
    await ownerSend(`agent-org/${orgRun}`, { root_subject_kind: 'agent_org', root_run_id: orgRun, target_agent_run_id: orgPlanner, command_id: randomUUID(), message_id: randomUUID(),
      dedupe_key: randomUUID(), content: 'Start org.', context_file_paths: [], image_urls: [] });

    // ---- the phones ---------------------------------------------------------------------------------------------------
    browser = await chromium.launch({ headless: true, executablePath, args: ['--no-sandbox', '--disable-dev-shm-usage', `--host-resolver-rules=MAP ${PHONE_HOST} 127.0.0.1`] });
    const settings = await node.rest('PUT', '/remote-access/settings', { phoneAccessEnabled: true });
    assert(settings.status === 200, 'reach738 Phone Access on', settings);
    const pairing = await node.rest('POST', '/remote-access/pairing-sessions', { connectionWay: 'local_network', serverBaseUrl: phoneOrigin, serverName: 'Reach Test Node', trustedPrivateHttpAcknowledged: true });
    assert(pairing.status === 201 && pairing.body.mobileUrl, 'reach738 pairing session', pairing.status);
    let paired = null;
    let currentCase = 'reach738-setup';
    const openContext = async (label) => {
      const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, locale: 'en-US', timezoneId: 'UTC',
        ...(paired ? { storageState: paired } : {}) });
      const page = await context.newPage();
      // The browser's own request for `/favicon.ico` at the origin root carries no credential, so the node refuses it
      // with 401 (node access model NA-1; the Android WebView asks for none). Known only when its source is exactly that path.
      const browserError = (text, sourceUrl = '') => {
        const line = redact(`${label} console: ${text}`);
        let cause = Date.now() <= outageUntil ? 'the case stopped the node or refused the phone\'s path on purpose' : null;
        if (!cause && /: Failed to load resource: the server responded with a status of 401 \(Unauthorized\)$/.test(line)
          && sourceUrl.startsWith(phoneOrigin) && new URL(sourceUrl).pathname === '/favicon.ico') cause = 'the browser\'s favicon request at the origin root (401 /favicon.ico, no credential)';
        evidence.browserErrors.push({ case: currentCase, line, known: Boolean(cause), ...(cause ? { cause } : {}) });
      };
      page.on('console', message => { if (message.type() === 'error') browserError(message.text(), message.location()?.url ?? ''); });
      page.on('pageerror', error => browserError(`pageerror ${error.message}`));
      page.on('requestfailed', request => evidence.failedRequests.push({ case: currentCase, label, url: redact(request.url()), error: request.failure()?.errorText ?? null }));
      // Every WebSocket the page opens (its streams): MSP-738-3 proves its blip made each phone reconnect.
      const phone = { label, context, page, socketOpens: 0 };
      page.on('websocket', () => { phone.socketOpens += 1; });
      return phone;
    };
    const conversation = phone => phone.page.evaluate(() => document.querySelector('[data-testid="mobile-run-conversation"]')?.innerText ?? '');
    const openRun = async (phone, key) => {
      await phone.page.locator('[data-testid="mobile-run-tree"]').waitFor({ timeout: 60_000 });
      await waitFor(`row ${key}`, async () => (await phone.page.locator(`[data-testid="mobile-run-row-${key}"] [data-testid="mobile-run-open"]`).count()) > 0, 30_000);
      await phone.page.locator(`[data-testid="mobile-run-row-${key}"] [data-testid="mobile-run-open"]`).click();
      await waitFor(`the run screen of ${key}`, async () => (await phone.page.evaluate(() => document.querySelector('[data-testid="mobile-run-screen"]')?.getAttribute('data-state'))) === 'open', 30_000);
    };
    /** Starts the header recorder: every change of the status line or the dot's class, with the page's clock. */
    const recordHeader = phone => phone.page.evaluate(() => {
      const read = () => {
        // The run list stays mounted under the run screen and its rows use `mobile-run-title` too: anchor on the header's subtitle.
        const subtitle = document.querySelector('[data-testid="mobile-run-subtitle"]');
        const title = subtitle?.closest('[data-testid="mobile-run-title"]');
        return { subtitle: subtitle?.textContent?.trim() ?? null, dot: title?.querySelector('span')?.className ?? null,
          conversation: Boolean(document.querySelector('[data-testid="mobile-run-conversation"]')), unreachableBody: Boolean(document.querySelector('[data-testid="mobile-run-unreachable"]')) };
      };
      const entries = [];
      let last = '';
      const sample = () => { const now = read(); const key = JSON.stringify(now); if (key !== last) { last = key; entries.push({ at: Date.now(), ...now }); } };
      sample();
      new MutationObserver(sample).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['class'] });
      window.__header738 = entries;
    });
    const header =async phone => (await headerLog(phone)).at(-1) ?? null;
    const shot = (phone, name) => phone.page.screenshot({ path: path.join(outputDir, `${name}.png`) }).catch(() => undefined);
    const keys = { agent: `agent:${agentRun}`, team: `team:${team.teamRunId}`, org: `org:${orgRun}` };
    const warmups = { agent: 'REPLY:Start agent.', team: 'REPLY:Start team.', org: 'REPLY:Start org.' };

    // The pairing screen first (MSP-738-1 measures its paste field), then the phones on their runs.
    const pairingPhone = await openContext('phone-pairing');
    await pairingPhone.page.goto(`${phoneOrigin}/mobile/`, { waitUntil: 'domcontentloaded', timeout: 120_000 });
    await pairingPhone.page.locator('[data-testid="mobile-pairing-text"]').waitFor({ state: 'attached', timeout: 60_000 });
    const pairingField = await pairingPhone.page.evaluate(() => {
      const field = document.querySelector('[data-testid="mobile-pairing-text"]');
      field?.closest('details')?.setAttribute('open', '');
      return { fontSize: getComputedStyle(field).fontSize, viewport: document.querySelector('meta[name="viewport"]')?.getAttribute('content') ?? null };
    });
    await shot(pairingPhone, 'MSP-738-1-pairing-paste-field');
    await pairingPhone.context.close();
    for (const kind of ['agent', 'team', 'org']) {
      const phone = await openContext(`phone-${kind}`);
      if (!paired) {
        await phone.page.goto(pairing.body.mobileUrl, { waitUntil: 'domcontentloaded', timeout: 120_000 });
        await phone.page.locator('[data-testid="mobile-pair-button"]').click({ timeout: 60_000 });
        await phone.page.locator('[data-testid="mobile-run-tree"]').waitFor({ timeout: 60_000 });
        paired = await phone.context.storageState();
      } else {
        await phone.page.goto(`${phoneOrigin}/mobile`, { waitUntil: 'domcontentloaded', timeout: 120_000 });
      }
      await openRun(phone, keys[kind]);
      await waitFor(`${phone.label}: the warm-up reply`, async () => (await conversation(phone)).includes(warmups[kind]), 60_000);
      phone.kind = kind;
      phones.push(phone);
      await recordHeader(phone);
    }
    note('phones open', keys);

    await runCase('MSP-738-1', async () => {
      currentCase = 'MSP-738-1';
      const screens = {};
      // The mention mirror exists only once a mention is chosen: on the Team member's screen, type "@ma" and tap the teammate.
      const teamPhone = phones.find(phone => phone.kind === 'team');
      const teamComposer = teamPhone.page.locator('[data-testid="mobile-run-screen"] textarea.composer-text');
      await teamComposer.click();
      await teamComposer.pressSequentially('ask @ma');
      const option = teamPhone.page.locator('[data-test="run-mention-menu"] [data-test^="run-mention-option-"]', { hasText: 'mate' }).first();
      await option.waitFor({ timeout: 15_000 });
      await option.click();
      await waitFor('the chosen mention highlighted', async () => (await teamPhone.page.locator('.mention-highlight').count()) === 1, 15_000);
      for (const phone of phones) {
        screens[phone.kind] = await phone.page.evaluate(() => {
          const visible = el => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden'; };
          const composer = document.querySelector('[data-testid="mobile-run-screen"] textarea.composer-text');
          const mirror = document.querySelector('[data-testid="mobile-run-screen"] .mention-mirror');
          const fields = [...document.querySelectorAll('input:not([type="hidden"]):not([type="checkbox"]):not([type="radio"]):not([type="file"]), textarea, [contenteditable="true"]')].filter(visible)
            .map(el => ({ field: el.getAttribute('data-testid') || el.getAttribute('aria-label') || el.className || el.tagName, fontSize: parseFloat(getComputedStyle(el).fontSize) }));
          const shell = document.querySelector('[data-testid="mobile-remote-access-shell"]');
          return { composer: composer ? { fontSize: getComputedStyle(composer).fontSize, lineHeight: getComputedStyle(composer).lineHeight } : null,
            mirror: mirror ? { fontSize: getComputedStyle(mirror).fontSize, lineHeight: getComputedStyle(mirror).lineHeight } : null,
            fields, rootProperty: shell ? getComputedStyle(shell).getPropertyValue('--composer-font-size').trim() : null,
            viewport: document.querySelector('meta[name="viewport"]')?.getAttribute('content') ?? null };
        });
        await shot(phone, `MSP-738-1-${phone.kind}-run-screen`);
      }
      await teamComposer.fill('');
      const facts = { pairingField, screens };
      const pinchZoomKept = content => Boolean(content) && !/maximum-scale/i.test(content) && !/user-scalable\s*=\s*(no|0)/i.test(content);
      const failures = [
        [pairingField.fontSize === '16px', 'the pairing paste field is 16 px'],
        [pinchZoomKept(pairingField.viewport), 'the pairing screen keeps pinch zoom (viewport)'],
        ...Object.entries(screens).flatMap(([kind, screen]) => [
          [screen.composer?.fontSize === '16px', `${kind}: the composer text is 16 px`],
          [(kind !== 'team' || screen.mirror) && (!screen.mirror || screen.mirror.fontSize === screen.composer?.fontSize && screen.mirror.lineHeight === screen.composer?.lineHeight), `${kind}: the mention mirror (a chosen @mate on the Team member) has the composer's metrics`],
          [screen.fields.length > 0 && screen.fields.every(field => field.fontSize >= 16), `${kind}: every visible text field is at least 16 px`],
          [screen.rootProperty === '1rem', `${kind}: the /mobile root sets --composer-font-size: 1rem`],
          [pinchZoomKept(screen.viewport), `${kind}: the run screen keeps pinch zoom (viewport)`],
        ]),
      ].filter(([ok]) => !ok).map(([, label]) => label);
      assert(failures.length === 0, failures.join('; '), facts);
      return facts;
    });

    await runCase('MSP-738-2', async () => {
      currentCase = 'MSP-738-2';
      const facts = { phones: {} };
      // Idle on the open runs; then the node's process stops (SIGTERM), without any action on the phones.
      await sleep(3_000);
      for (const phone of phones) { const now = await header(phone); facts.phones[phone.kind] = { before: now }; }
      outage(true);
      const stoppedAt = Date.now();
      note('node stopping');
      const stopping = node.stop();
      // Within 10 s of the stop each header says "Not reachable" (AC-010), measured on the page's own record.
      await Promise.all(phones.map(phone => waitFor(`${phone.label}: Not reachable`, async () => (await header(phone))?.subtitle === NOT_REACHABLE, 20_000).catch(() => undefined)));
      await stopping;
      note('node stopped', { exitCode: node.child?.exitCode ?? null, signal: node.child?.signalCode ?? null });
      for (const phone of phones) {
        const entries = await headerLog(phone);
        const first = entries.find(entry => entry.at >= stoppedAt && entry.subtitle === NOT_REACHABLE);
        facts.phones[phone.kind].notReachable = first ? { afterMs: first.at - stoppedAt, dot: first.dot, conversation: first.conversation, unreachableBody: first.unreachableBody } : null;
        await shot(phone, `MSP-738-2-${phone.kind}-not-reachable`);
      }
      // Still down after 15 s more: it stays "Not reachable" (no flicker back to a status while nothing answers).
      await sleep(15_000);
      for (const phone of phones) {
        const entries = await headerLog(phone);
        const firstAt = facts.phones[phone.kind].notReachable ? stoppedAt + facts.phones[phone.kind].notReachable.afterMs : Infinity;
        facts.phones[phone.kind].whileDown = entries.filter(entry => entry.at > firstAt).map(entry => entry.subtitle);
      }
      // The node back: each header shows the run's status again, without any action (AC-009).
      const startedAt = Date.now();
      note('node starting');
      await node.start();
      outage(false);
      note('node started');
      await Promise.all(phones.map(phone => waitFor(`${phone.label}: status again`, async () => { const now = await header(phone); return Boolean(now?.subtitle) && now.subtitle !== NOT_REACHABLE; }, 120_000).catch(() => undefined)));
      for (const phone of phones) {
        const entries = await headerLog(phone);
        const back = entries.find(entry => entry.at >= startedAt && entry.subtitle && entry.subtitle !== NOT_REACHABLE);
        facts.phones[phone.kind].back = back ? { afterStartMs: back.at - startedAt, subtitle: back.subtitle, dot: back.dot } : null;
        facts.phones[phone.kind].conversationKept = (await conversation(phone)).includes(warmups[phone.kind]);
        await shot(phone, `MSP-738-2-${phone.kind}-back`);
      }
      // The agent phone talks to its run again: its message is answered on its screen.
      const agentPhone = phones.find(phone => phone.kind === 'agent');
      const marker = `BACK-738-${Date.now() % 100000}`;
      await agentPhone.page.locator('[data-testid="mobile-run-screen"] textarea.composer-text').fill(marker);
      await agentPhone.page.locator('[data-testid="mobile-run-screen"] button[aria-label="Send message"]').click();
      facts.answeredAfterBack = await waitFor(`${marker} answered`, async () => (await conversation(agentPhone)).includes(`REPLY:${marker}`), 60_000).then(() => true).catch(() => false);
      await shot(agentPhone, 'MSP-738-2-agent-answered-after-back');
      const failures = phones.flatMap(({ kind }) => {
        const phone = facts.phones[kind];
        return [
          [phone.before?.subtitle && phone.before.subtitle !== NOT_REACHABLE, `${kind}: a status before the stop`],
          [phone.notReachable && phone.notReachable.afterMs <= 10_000, `${kind}: "Not reachable" within 10 s of the stop (AC-010)`],
          [phone.notReachable && /red/.test(phone.notReachable.dot ?? ''), `${kind}: the error dot with it (AC-008)`],
          [phone.notReachable?.conversation && !phone.notReachable?.unreachableBody, `${kind}: the body keeps the conversation`],
          [phone.whileDown.every(subtitle => subtitle === NOT_REACHABLE), `${kind}: it stays "Not reachable" while the node is down`],
          [phone.back, `${kind}: the run's status again after the node is back (AC-009)`],
          [phone.conversationKept, `${kind}: the conversation is still shown`],
        ];
      }).concat([[facts.answeredAfterBack, 'the agent phone\'s message after the node is back is answered']]).filter(([ok]) => !ok).map(([, label]) => label);
      assert(failures.length === 0, failures.join('; '), facts);
      return facts;
    });

    await runCase('MSP-738-3', async () => {
      currentCase = 'MSP-738-3';
      const facts = { blip: {}, hidden: {} };
      // A path blip: every connection reset, new ones refused for 300 ms; the first reconnect attempt (after 1 s) passes.
      const blipAt = Date.now();
      const opensBefore = Object.fromEntries(phones.map(phone => [phone.kind, phone.socketOpens]));
      outage(true);
      facts.blip.connectionsDestroyed = refuse();
      await sleep(300);
      pass();
      outage(false);
      await sleep(12_000);
      for (const phone of phones) {
        const entries = (await headerLog(phone)).filter(entry => entry.at >= blipAt);
        facts.blip[phone.kind] = { subtitles: [...new Set(entries.map(entry => entry.subtitle))], last: entries.at(-1)?.subtitle ?? (await header(phone))?.subtitle,
          socketsReopened: phone.socketOpens - opensBefore[phone.kind] };
      }
      // The page hidden 35 s, then visible: the page re-synchronises its streams on purpose.
      const hiddenAt = Date.now();
      const setVisibility = (phone, state) => phone.page.evaluate((value) => {
        Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => value });
        Object.defineProperty(document, 'hidden', { configurable: true, get: () => value === 'hidden' });
        document.dispatchEvent(new Event('visibilitychange'));
      }, state);
      for (const phone of phones) await setVisibility(phone, 'hidden');
      await sleep(35_000);
      for (const phone of phones) await setVisibility(phone, 'visible');
      await sleep(15_000);
      for (const phone of phones) {
        const entries = (await headerLog(phone)).filter(entry => entry.at >= hiddenAt);
        facts.hidden[phone.kind] = { subtitles: [...new Set(entries.map(entry => entry.subtitle))], last: (await header(phone))?.subtitle, conversation: (await conversation(phone)).includes(warmups[phone.kind]) };
        await shot(phone, `MSP-738-3-${phone.kind}-after-resync`);
      }
      const failures = [[facts.blip.connectionsDestroyed > 0, 'the blip reset the phones\' open connections']].concat(phones.flatMap(({ kind }) => [
        [facts.blip[kind].socketsReopened > 0, `${kind}: its stream reconnected after the blip (the blip reached it)`],
        [!facts.blip[kind].subtitles.includes(NOT_REACHABLE), `${kind}: no "Not reachable" at a blip that reconnects at its first attempt (QR-001)`],
        [!facts.hidden[kind].subtitles.includes(NOT_REACHABLE), `${kind}: no "Not reachable" at the re-synchronisation after 35 s hidden (BEH-005)`],
        [facts.hidden[kind].last && facts.hidden[kind].last !== NOT_REACHABLE && facts.hidden[kind].conversation, `${kind}: the run's status and conversation after both`],
      ])).filter(([ok]) => !ok).map(([, label]) => label);
      assert(failures.length === 0, failures.join('; '), facts);
      return facts;
    });
  } finally {
    for (const phone of phones) evidence.runReachability738[`header-${phone.kind}`] = await headerLog(phone).catch(() => null);
    if (browser) await browser.close().catch(() => undefined);
    proxy.close();
    for (const pair of live) { pair.client.destroy(); pair.upstream.destroy(); }
    await node.stop();
    evidence.runReachability738.cleanup = { browserClosed: true, proxyClosed: true, nodeStopped: node.child?.exitCode !== null || node.child?.signalCode !== null };
    createWriteStream(path.join(outputDir, 'run-reachability-738-log.json')).end(`${JSON.stringify(log, null, 2)}\n`);
  }
};
