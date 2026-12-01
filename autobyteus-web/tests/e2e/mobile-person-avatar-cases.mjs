// Who wrote each person message in a peer node's run, rendered: the person's picture (autobyteus-674) and the writer's
// name (autobyteus-685 D2). Cases of `pnpm -C autobyteus-web test:e2e:mobile-shell`, run by `mobile-shell-probe.mjs`
// (`--cases=MSP-124,MSP-685-2` runs only them), with the probe's own peer: alpha's Project Task Manager delegated to
// beta's Publisher (`stack.remoteAgentRun`). The phone's run screen renders the same `AgentEventMonitor` as the desktop,
// where the peer decision is made. Pictures are synthetic: a plain square of one colour, alpha amber, beta teal.
//
//   MSP-124 REQ-003, REQ-004, AC-003  alpha and beta each get their own person picture. On alpha's paired phone (390×844):
//                  - the Project Task Manager's own run (alpha) shows alpha's picture on its "You" rows (the control);
//                  - the phone sends a message into the peer run (beta's Publisher); since 685 D2 that run's rows alpha's
//                    owner wrote (beta marks them, as only alpha can post there) show "You" with alpha's picture;
//                  - beta's picture is never requested.
//                  Both pictures are cleared at the end.
//   MSP-685-2 685 REQ-D2, AC-D2  The same peer run, with beta's owner also writing into it on beta. Alpha's view, live and
//                  after a reload, on the phone (390×844) and the desktop (the Nuxt dev frontend, 1440×1000): every message
//                  alpha's owner wrote shows "You" with alpha's picture; every message beta's owner wrote shows "Owner of
//                  node beta-node" (alpha's name for beta) with the default icon; beta's picture is never requested.
//   MSP-685-3 685 REQ-D2, AC-D2 (API/E2E)  D2-2's two remaining steps, on alpha's phone (390×844):
//                  - a peer **Team member** run (beta's Studio Team, its coordinator /lead): the phone's message and beta's
//                    owner's, live and after a reload, as in MSP-685-2;
//                  - **queued** messages while beta's Publisher run is busy (beta's owner holds its turn, `HOLD_TURN`): alpha's
//                    owner's message, sent as a second alpha window sends it (alpha's `/ws/peer-run`), shows "Queued" with
//                    "You" and alpha's picture (its pending entry's `sender_peer_node`); beta's owner's queued message shows
//                    "Queued" with "Owner of node beta-node" and the icon (live). After a reload, still held, the rows are
//                    recorded, not asserted: alpha's `/ws/peer-run` snapshot carries no `input_state` (beta's own does), so
//                    alpha's window shows no queued rows until they are forwarded (autobyteus-685 API/E2E OBS-D2-1, a
//                    follow-up). Then the phone stops the turn (cleanup: a Stop of the scripted AGY run ends it, which cancels
//                    the queued messages, by agent_execution.md's termination rule). Beta's picture is never requested.
import zlib from 'node:zlib';
import { attachToBrowserContext, ownerHeaders } from './fixtures/probe-node-access.mjs';
import { waitForDevServerReady } from './fixtures/dev-server-ready.mjs';

/** A synthetic `size`×`size` PNG of one colour (never a person). */
const png = ([r, g, b], size = 48) => {
  const chunk = (type, data) => {
    const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
    const length = Buffer.alloc(4); length.writeUInt32BE(data.length);
    const crc = Buffer.alloc(4); crc.writeUInt32BE(zlib.crc32(body) >>> 0);
    return Buffer.concat([length, body, crc]);
  };
  const header = Buffer.alloc(13); header.writeUInt32BE(size, 0); header.writeUInt32BE(size, 4); header[8] = 8; header[9] = 2;
  const row = Buffer.alloc(1 + size * 3); for (let x = 0; x < size; x += 1) { row[1 + x * 3] = r; row[2 + x * 3] = g; row[3 + x * 3] = b; }
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', header),
    chunk('IDAT', zlib.deflateSync(Buffer.concat(Array.from({ length: size }, () => row)))), chunk('IEND', Buffer.alloc(0))]);
};

/** The person's avatars on the shown conversation's "You" rows (as the person-avatar probe reads them). */
const personAvatars = (page) => page.evaluate(() => [...document.querySelectorAll('[data-speaker="user"] [data-test="person-avatar"]')]
  .filter((node) => node.getBoundingClientRect().width > 0)
  .map((node) => { const img = node.querySelector('img');
    return { state: node.getAttribute('data-avatar-state'), label: node.getAttribute('aria-label'), src: img?.getAttribute('src') ?? null,
      drawn: Boolean(img && img.complete && img.naturalWidth > 0), icon: Boolean(node.querySelector('[data-test="person-avatar-icon"]')) }; }));

/** Every person row of the shown conversation: the writer's name, the avatar, and the row's text start. */
const personRows = (page) => page.evaluate(() => [...document.querySelectorAll('[data-speaker="user"]')]
  .filter((row) => row.getBoundingClientRect().height > 0)
  .map((row) => { const avatar = row.querySelector('[data-test="person-avatar"]'); const img = avatar?.querySelector('img');
    return { label: avatar?.getAttribute('aria-label') ?? null, state: avatar?.getAttribute('data-avatar-state') ?? null,
      drawn: Boolean(img && img.complete && img.naturalWidth > 0), src: img?.getAttribute('src') ?? null,
      icon: Boolean(avatar?.querySelector('[data-test="person-avatar-icon"]')), text: (row.textContent ?? '').replace(/\s+/g, ' ').trim().slice(0, 200) }; }));

/**
 * @param probe `runCase`, `page` (the paired phone), `stack`, `alpha`, `beta`, `toList`, `openRow`, `rowsOf`, `runScreen`,
 *   `composerSend`, `storedHas`, `sel`, `shot`, `waitFor`, `sleep`, `assert`, `selected`; for MSP-685-2 also `browser`,
 *   `desktopRunsView`, `sendOver` and `PEER` (alpha's name for beta); MSP-685-3 uses `sendOver` and `PEER`.
 */
export const runPersonAvatarPeerCases = async (probe) => {
  const { runCase, page, stack, alpha, beta, toList, openRow, rowsOf, runScreen, composerSend, storedHas, sel, shot, waitFor, sleep, assert, selected } = probe;
  if (selected && !selected.has('MSP-124') && !selected.has('MSP-685-2') && !selected.has('MSP-685-3')) return;
  const setPicture = async (node, rgb) => {
    const form = new FormData();
    form.append('file', new Blob([png(rgb)], { type: 'image/png' }), 'me.png');
    const response = await fetch(`${node.baseUrl}/rest/upload-file`, { method: 'POST', headers: ownerHeaders(), body: form });
    assert(response.status === 200, `upload on ${node.name}`, response.status);
    const { fileUrl } = await response.json();
    return (await node.gql('mutation($a:String){ setPersonAvatar(avatarUrl:$a){ avatarUrl } }', { a: fileUrl })).setPersonAvatar.avatarUrl;
  };
  await runCase('MSP-124', async () => {
    const requests = [];
    const onRequest = (request) => { const url = new URL(request.url()); if (url.pathname.startsWith('/rest/files/')) requests.push(url.pathname); };
    page.on('request', onRequest);
    try {
      const alphaPicture = await setPicture(alpha, [217, 119, 6]);
      const betaPicture = await setPicture(beta, [13, 148, 136]);
      assert(alphaPicture && betaPicture && alphaPicture !== betaPicture, 'each node keeps its own picture', { alphaPicture, betaPicture });
      // A fresh load reads alpha's profile (one read per page).
      await page.reload({ waitUntil: 'domcontentloaded' });
      await page.locator(sel('mobile-run-tree')).waitFor({ timeout: 60_000 });
      await toList(page);
      // The control: alpha's own run (the Project Task Manager, messaged by the person through the probe) shows alpha's picture.
      const ptmKey = `agent:${stack.ptm}`;
      await openRow(page, ptmKey);
      let own = [];
      await waitFor('alpha\'s own run shows the picture', async () => (own = await personAvatars(page)).length > 0 && own.every((a) => a.state === 'picture' && a.drawn), 30_000).catch(() => undefined);
      await shot(page, 'MSP-124-own-run-picture');
      await page.locator(sel('mobile-run-back')).first().click();
      // The peer run (beta's Publisher): the phone sends the person's message into it.
      let peer = null;
      await waitFor('the peer row', async () => Boolean(peer = (await rowsOf(page)).find((row) => row.key.endsWith(stack.remoteAgentRun))), 30_000);
      await openRow(page, peer.key);
      await waitFor('the peer conversation', async () => ((await runScreen(page)).conversation ?? '').includes('REMOTE-AGENT'), 30_000);
      const marker = 'Marker PERSON-AVATAR-PEER';
      await composerSend(page, `status? ${marker}`);
      let onBeta = false; // this probe's `waitFor` returns nothing: the predicate records what it saw
      await waitFor('the message on beta', async () => (onBeta = await storedHas(beta, { runId: stack.remoteAgentRun }, 'PERSON-AVATAR-PEER')), 30_000).catch(() => undefined);
      await page.locator('[data-speaker="user"]', { hasText: marker }).first().waitFor({ timeout: 30_000 });
      await sleep(2_000); // time for a picture to load, were one going to
      const peerRows = await personAvatars(page);
      await shot(page, 'MSP-124-peer-run-you');
      await page.locator(sel('mobile-run-back')).first().click().catch(() => undefined);
      const details = { alphaPicture, betaPicture, ownRun: own, peerRun: { key: peer.key, rows: peerRows, messageOnBeta: onBeta },
        pictureRequests: requests, betaPictureRequested: requests.includes(betaPicture) };
      assert(own.length > 0 && own.every((a) => a.state === 'picture' && a.drawn && (a.src ?? '').startsWith('blob:') && a.label === 'You'), 'the control: alpha\'s own run shows alpha\'s picture', details);
      assert(details.peerRun.messageOnBeta, 'the phone\'s message reached the peer run on beta', details);
      // 685 D2: every person row here is one alpha's owner wrote (beta marks it), so "You" with alpha's picture.
      assert(peerRows.length >= 1 && peerRows.every((a) => a.state === 'picture' && a.drawn && (a.src ?? '').startsWith('blob:') && a.label === 'You'), 'the peer run\'s rows alpha\'s owner wrote show "You" with alpha\'s picture (685 D2)', details);
      assert(!details.betaPictureRequested, 'beta\'s picture is never requested', details);
      return details;
    } finally {
      page.off('request', onRequest);
      for (const node of [alpha, beta]) await node.gql('mutation{ setPersonAvatar(avatarUrl:null){ avatarUrl } }').catch(() => undefined);
    }
  });

  await runCase('MSP-685-2', async () => {
    const { browser, desktopRunsView, sendOver, PEER } = probe;
    const run = stack.remoteAgentRun;
    const OWNER_OF_BETA = `Owner of node ${PEER}`;
    const requests = [];
    const onRequest = (request) => { const url = new URL(request.url()); if (url.pathname.startsWith('/rest/files/')) requests.push(url.pathname); };
    /** Beta's owner writes into the run on beta (its own `/ws/agent`), as beta's window would. */
    const betaOwnerSays = async (marker) => {
      await sendOver(`${beta.baseUrl.replace('http', 'ws')}/ws/agent/${run}`, { message_id: `d2-${marker}`, dedupe_key: `agent_run_input:probe:${marker}`,
        context_file_paths: [], image_urls: [], agent_run_id: run, content: `Beta owner note ${marker}` });
      await waitFor(`${marker} on beta`, () => storedHas(beta, { runId: run }, marker), 60_000);
    };
    /** Alpha's picture as drawn: the phone reads it into a `blob:` URL (its credential header); the desktop window by its address. */
    const isAlphaPicture = (src) => Boolean(src) && (src.startsWith('blob:') || new URL(src, 'http://x').pathname === alphaPicture);
    /** Each marker's row as shown: the rule says alpha's markers are "You" with the picture, beta's the owner with the icon. */
    const judge = (rows, markers) => markers.map(({ marker, by }) => {
      const row = rows.find((entry) => entry.text.includes(marker)) ?? null;
      const ok = by === 'alpha'
        ? Boolean(row && row.label === 'You' && row.state === 'picture' && row.drawn && isAlphaPicture(row.src))
        : Boolean(row && row.label === OWNER_OF_BETA && row.state === 'fallback' && row.icon && !row.src);
      return { marker, by, ok, row };
    });
    const rowsWith = async (target, markers, what) => {
      let rows = [];
      await waitFor(what, async () => { rows = await personRows(target); return judge(rows, markers).every((entry) => entry.ok); }, 45_000).catch(() => undefined);
      return { judged: judge(rows, markers), rows: rows.length };
    };
    let alphaPicture = null; let betaPicture = null;
    page.on('request', onRequest);
    const desk = await browser.newContext({ viewport: { width: 1440, height: 1000 }, locale: 'en-US', timezoneId: 'UTC' });
    try {
      alphaPicture = await setPicture(alpha, [217, 119, 6]);
      betaPicture = await setPicture(beta, [13, 148, 136]);
      await betaOwnerSays('D2-BETA-1');
      const markers = [{ marker: 'D2-BETA-1', by: 'beta' }];

      // The phone: a fresh load (alpha's profile), the peer run; live: the phone's message, then beta's owner's.
      await page.reload({ waitUntil: 'domcontentloaded' });
      await page.locator(sel('mobile-run-tree')).waitFor({ timeout: 60_000 });
      await toList(page);
      let peer = null;
      await waitFor('the peer row', async () => Boolean(peer = (await rowsOf(page)).find((row) => row.key.endsWith(run))), 30_000);
      await openRow(page, peer.key);
      await composerSend(page, 'status from the phone D2-ALPHA-PHONE');
      markers.push({ marker: 'D2-ALPHA-PHONE', by: 'alpha' });
      await waitFor('the phone\'s message on beta', () => storedHas(beta, { runId: run }, 'D2-ALPHA-PHONE'), 60_000);
      await betaOwnerSays('D2-BETA-2');
      markers.push({ marker: 'D2-BETA-2', by: 'beta' });
      const phoneLive = await rowsWith(page, markers, 'the phone, live');
      await shot(page, 'MSP-685-2-phone-live');
      await page.reload({ waitUntil: 'domcontentloaded' });
      await page.locator(sel('mobile-run-tree')).waitFor({ timeout: 60_000 }).catch(() => undefined);
      if ((await runScreen(page)).state !== 'open') { await toList(page); await openRow(page, peer.key); }
      const phoneReloaded = await rowsWith(page, markers, 'the phone, after a reload');
      await shot(page, 'MSP-685-2-phone-reloaded');
      await page.locator(sel('mobile-run-back')).first().click().catch(() => undefined);

      // The desktop: the peer run's row in the Runs tree; live: the desktop's message, then beta's owner's.
      await attachToBrowserContext(desk);
      const deskPage = await desk.newPage();
      deskPage.on('request', onRequest);
      const openOnDesk = async () => {
        await waitForDevServerReady(stack.frontendUrl, { timeoutMs: 120_000 });
        await deskPage.goto(stack.frontendUrl, { waitUntil: 'domcontentloaded', timeout: 240_000 });
        await desktopRunsView(deskPage);
        const row = deskPage.locator(`[data-test="run-list-scroll"] [data-agent-run-id="${run}"]`).first();
        for (let round = 0; round < 8 && !(await row.count()); round += 1) {
          const older = deskPage.locator('[data-test="run-list-show-older"]');
          if (await older.count() && (await older.innerText()).startsWith('Show older')) await older.click().catch(() => undefined);
          for (const handle of await deskPage.locator('[data-test="run-list-scroll"] [aria-expanded="false"]').all()) await handle.click({ timeout: 1_500 }).catch(() => undefined);
          await sleep(700);
        }
        await row.scrollIntoViewIfNeeded();
        await row.click();
        await deskPage.locator('[data-testid="agent-workspace-surface"] [data-testid="agent-conversation-feed"]').first().waitFor({ timeout: 60_000 });
      };
      await openOnDesk();
      const surface = deskPage.locator('[data-testid="agent-workspace-surface"]').first();
      const box = surface.locator('textarea').last();
      await waitFor('the desktop composer', () => box.isEnabled(), 30_000);
      await box.fill('status from the desktop D2-ALPHA-DESK');
      await surface.getByRole('button', { name: 'Send message' }).click();
      markers.push({ marker: 'D2-ALPHA-DESK', by: 'alpha' });
      await waitFor('the desktop\'s message on beta', () => storedHas(beta, { runId: run }, 'D2-ALPHA-DESK'), 60_000);
      await betaOwnerSays('D2-BETA-3');
      markers.push({ marker: 'D2-BETA-3', by: 'beta' });
      const deskLive = await rowsWith(deskPage, markers, 'the desktop, live');
      await shot(deskPage, 'MSP-685-2-desktop-live');
      await openOnDesk();
      const deskReloaded = await rowsWith(deskPage, markers, 'the desktop, after a reload');
      await shot(deskPage, 'MSP-685-2-desktop-reloaded');

      const details = { run, peerName: PEER, alphaPicture, betaPicture, phoneLive, phoneReloaded, deskLive, deskReloaded,
        pictureRequests: [...new Set(requests)], betaPictureRequested: requests.includes(betaPicture) };
      const failures = [
        [phoneLive.judged.every((entry) => entry.ok), 'the phone, live: alpha\'s owner "You" with the picture, beta\'s owner "Owner of node beta-node" with the icon'],
        [phoneReloaded.judged.every((entry) => entry.ok), 'the phone, after a reload: the same'],
        [deskLive.judged.every((entry) => entry.ok), 'the desktop, live: the same'],
        [deskReloaded.judged.every((entry) => entry.ok), 'the desktop, after a reload: the same'],
        [requests.includes(alphaPicture), 'alpha\'s picture is read'],
        [!details.betaPictureRequested, 'beta\'s picture is never requested'],
      ].filter(([ok]) => !ok).map(([, text]) => text);
      assert(failures.length === 0, failures.join('; '), details);
      return details;
    } finally {
      page.off('request', onRequest);
      await desk.close().catch(() => undefined);
      for (const node of [alpha, beta]) await node.gql('mutation{ setPersonAvatar(avatarUrl:null){ avatarUrl } }').catch(() => undefined);
    }
  });

  await runCase('MSP-685-3', async () => {
    const { sendOver, PEER } = probe;
    const OWNER_OF_BETA = `Owner of node ${PEER}`;
    const requests = [];
    const onRequest = (request) => { const url = new URL(request.url()); if (url.pathname.startsWith('/rest/files/')) requests.push(url.pathname); };
    let alphaPicture = null; let betaPicture = null;
    /** Each marker's row as shown on the phone (its picture is a `blob:` URL there); `queued` also wants the row's badge. */
    const judge = (rows, markers) => markers.map(({ marker, by, queued = false }) => {
      const row = rows.find((entry) => entry.text.includes(marker)) ?? null;
      const writer = by === 'alpha'
        ? Boolean(row && row.label === 'You' && row.state === 'picture' && row.drawn && (row.src ?? '').startsWith('blob:'))
        : Boolean(row && row.label === OWNER_OF_BETA && row.state === 'fallback' && row.icon && !row.src);
      return { marker, by, queued, ok: writer && (!queued || /Queued/.test(row?.text ?? '')), row };
    });
    const rowsWith = async (markers, what) => {
      let rows = [];
      await waitFor(what, async () => { rows = await personRows(page); return judge(rows, markers).every((entry) => entry.ok); }, 45_000).catch(() => undefined);
      return { judged: judge(rows, markers), rows: rows.length };
    };
    const reopen = async (key) => {
      await page.reload({ waitUntil: 'domcontentloaded' });
      await page.locator(sel('mobile-run-tree')).waitFor({ timeout: 60_000 }).catch(() => undefined);
      if ((await runScreen(page)).state !== 'open') { await toList(page); await openRow(page, key); }
    };
    const id = (marker) => `d2x-${marker}-${Date.now()}`;
    page.on('request', onRequest);
    try {
      alphaPicture = await setPicture(alpha, [217, 119, 6]);
      betaPicture = await setPicture(beta, [13, 148, 136]);
      await page.reload({ waitUntil: 'domcontentloaded' });
      await page.locator(sel('mobile-run-tree')).waitFor({ timeout: 60_000 });
      await toList(page);

      // (a) A peer Team member run: beta's Studio Team, opened at its coordinator.
      const teamRun = stack.remoteTeamRun;
      const studioTree = JSON.stringify((await beta.gql('query($id:String!){getTeamRunResumeConfig(teamRunId:$id){executionTree}}', { id: teamRun })).getTeamRunResumeConfig.executionTree);
      const lead = /"address":"\/lead"[^}]*"agent_run_id":"([^"]+)"/.exec(studioTree)?.[1] ?? /"agent_run_id":"([^"]+)"[^}]*"address":"\/lead"/.exec(studioTree)?.[1];
      assert(lead, 'the Studio Team\'s coordinator on beta', { studioTree: studioTree.slice(0, 600) });
      const betaOwnerToLead = async (marker) => {
        await sendOver(`${beta.baseUrl.replace('http', 'ws')}/ws/agent-team/${teamRun}`, { message_id: id(marker), dedupe_key: `team_member_input:probe:${id(marker)}`,
          context_file_paths: [], image_urls: [], agent_run_id: lead, content: `Beta owner note ${marker}` });
        await waitFor(`${marker} on beta`, () => storedHas(beta, { teamRunId: teamRun, agentRunId: lead }, marker), 60_000);
      };
      let teamRow = null;
      await waitFor('the peer Team row', async () => Boolean(teamRow = (await rowsOf(page)).find((row) => row.key.endsWith(teamRun))), 30_000);
      await openRow(page, teamRow.key);
      await composerSend(page, 'status from the phone D2T-ALPHA');
      await waitFor('the phone\'s message on beta\'s Team member', () => storedHas(beta, { teamRunId: teamRun, agentRunId: lead }, 'D2T-ALPHA'), 60_000);
      await betaOwnerToLead('D2T-BETA');
      const teamMarkers = [{ marker: 'D2T-ALPHA', by: 'alpha' }, { marker: 'D2T-BETA', by: 'beta' }];
      const teamLive = await rowsWith(teamMarkers, 'the peer Team member, live');
      await shot(page, 'MSP-685-3-team-member-live');
      await reopen(teamRow.key);
      const teamReloaded = await rowsWith(teamMarkers, 'the peer Team member, after a reload');
      await shot(page, 'MSP-685-3-team-member-reloaded');
      await page.locator(sel('mobile-run-back')).first().click().catch(() => undefined);

      // (b) Queued while beta's Publisher run is busy: beta's owner holds a turn; alpha's owner's message arrives as a second
      // alpha window sends it (alpha's own `/ws/peer-run` to beta's run), and beta's owner writes too.
      const run = stack.remoteAgentRun;
      const betaAgentSocket = `${beta.baseUrl.replace('http', 'ws')}/ws/agent/${run}`;
      const alphaPeerSocket = `${alpha.baseUrl.replace('http', 'ws')}/ws/peer-run/${beta.nodeId}/agent/${run}/${run}`;
      const say = (url, marker, content) => sendOver(url, { message_id: id(marker), dedupe_key: `agent_run_input:probe:${id(marker)}`,
        context_file_paths: [], image_urls: [], agent_run_id: run, content });
      let peerRow = null;
      await waitFor('the peer run row', async () => Boolean(peerRow = (await rowsOf(page)).find((row) => row.key.endsWith(run))), 30_000);
      await openRow(page, peerRow.key);
      const stop = page.locator(`${sel('mobile-run-conversation')} button[aria-label="Stop generation"]`);
      await say(betaAgentSocket, 'D2Q-HOLD', 'HOLD_TURN keep working. Marker D2Q-HOLD');
      let busy = false;
      await waitFor('beta\'s run busy on the phone', async () => (busy = (await stop.count()) > 0), 60_000).catch(() => undefined);
      await say(alphaPeerSocket, 'D2Q-ALPHA', 'queued from a second alpha window D2Q-ALPHA');
      await say(betaAgentSocket, 'D2Q-BETA', 'Beta owner queued note D2Q-BETA');
      const queuedMarkers = [{ marker: 'D2Q-HOLD', by: 'beta' }, { marker: 'D2Q-ALPHA', by: 'alpha', queued: true }, { marker: 'D2Q-BETA', by: 'beta', queued: true }];
      const queued = await rowsWith(queuedMarkers, 'the queued rows on the phone');
      await shot(page, 'MSP-685-3-queued');
      // After a reload, still held: recorded, not asserted (OBS-D2-1: alpha's peer-run snapshot has no `input_state`, so the
      // queued rows return only when forwarded). Each row that is shown must still have its writer.
      await reopen(peerRow.key);
      let reloadedRows = [];
      await waitFor('the peer run after a reload', async () => (reloadedRows = await personRows(page)).some((row) => row.text.includes('D2Q-HOLD')), 45_000).catch(() => undefined);
      const queuedReloaded = { judged: judge(reloadedRows, queuedMarkers.filter(({ marker }) => reloadedRows.some((row) => row.text.includes(marker)))), shownMarkers: queuedMarkers.map(({ marker }) => marker).filter((marker) => reloadedRows.some((row) => row.text.includes(marker))) };
      await shot(page, 'MSP-685-3-queued-reloaded');
      // Cleanup: the phone stops the held turn (this also cancels the queued messages of the scripted AGY run; not asserted).
      if (await stop.count()) await stop.first().click().catch(() => undefined);
      await waitFor('the turn stopped', async () => (await stop.count()) === 0, 60_000).catch(() => undefined);
      await page.locator(sel('mobile-run-back')).first().click().catch(() => undefined);

      const details = { teamRun, lead, run, peerName: PEER, alphaPicture, betaPicture, teamLive, teamReloaded, busy, queued, queuedReloaded,
        pictureRequests: [...new Set(requests)], betaPictureRequested: requests.includes(betaPicture) };
      const failures = [
        [teamLive.judged.every((entry) => entry.ok), 'the peer Team member, live: alpha\'s owner "You" with the picture, beta\'s owner "Owner of node beta-node" with the icon'],
        [teamReloaded.judged.every((entry) => entry.ok), 'the peer Team member, after a reload: the same'],
        [busy, 'the setup: beta\'s run is busy (held) on the phone'],
        [queued.judged.every((entry) => entry.ok), 'queued: alpha\'s owner\'s message "You" with the picture, beta\'s owner\'s "Owner of node beta-node", each marked Queued'],
        [queuedReloaded.judged.every((entry) => entry.ok), 'after a reload while still held: each shown row keeps its writer'],
        [!details.betaPictureRequested, 'beta\'s picture is never requested'],
      ].filter(([ok]) => !ok).map(([, text]) => text);
      assert(failures.length === 0, failures.join('; '), details);
      return details;
    } finally {
      page.off('request', onRequest);
      for (const node of [alpha, beta]) await node.gql('mutation{ setPersonAvatar(avatarUrl:null){ avatarUrl } }').catch(() => undefined);
    }
  });
};
