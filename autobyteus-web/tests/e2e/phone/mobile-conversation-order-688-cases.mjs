// autobyteus-688 A-1 (REQ-A1, DEC-007, DEC-010): the founder's shape on the phone bundle, and (Part B step 4) earlier history on
// the phone and the desktop. Cases of `pnpm -C autobyteus-web test:e2e:mobile-shell`, run by `mobile-shell-probe.mjs`
// (`--cases=MSP-688-1,MSP-688-2` runs only them).
//
//   MSP-688-1  A Team member's reading turn (the scripted runtime's `AGENT_TOOL_STEPS`: four tool calls with their cards),
//              then later turns of the same kind that push it out of the member's stored window, and a plain summary,
//              while the phone has the Team open the whole time (its Activity list holds every call). The phone then
//              opens the member while its Team runs (a member load with live tool authority): the member's last row is
//              its summary text, never a tool card of the earlier reading turn. The eleven-read turn and the runtime
//              switch of the founder's run are proven at the integration layer (`pnpm test:conversation-order`,
//              H-handover); the scripted runtime has neither (DEC-007, DEC-010). Then (Part B step 4, C-4, DEC-006) the
//              phone scrolls up: the reading turn is read back into the one conversation in its place, and the arrow
//              returns the view to its window.
import { randomUUID } from 'node:crypto';
import { storedWindow } from '../helpers/history-entries.mjs';
import { attachToBrowserContext } from '../fixtures/probe-node-access.mjs';
import { waitForDevServerReady } from '../fixtures/dev-server-ready.mjs';

/**
 * Later turns of four calls each. The stored window counts 100 events after each call's lifecycle is joined (a call and
 * its result are one event), so a turn is about six (its message, four calls, its text): 18 push the reading turn out.
 */
const LATER_TURNS = 18;

export const runConversationOrder688Cases = async (probe) => {
  const { runCase, page, stack, alpha, browser, desktopRunsView, shot, waitFor, sleep, assert, selected, sendOver, toList, ensureUnfolded, openRow,
    rowsOf: listRows, childRow } = probe;
  const wants = (id) => !selected || selected.has(id);

  if (wants('MSP-688-1')) await runCase('MSP-688-1', async () => {
    const gql = (query, variables) => alpha.gql(query, variables);
    const created = (await gql('mutation($i:CreateAgentTeamRunInput!){createAgentTeamRun(input:$i){success message teamRunId}}', { i: {
      teamDefinitionId: stack.ids.delivery, teamConfigs: [{ teamAddress: '/', ...stack.runConfig }],
      memberConfigs: [{ memberAddress: '/lead', agentDefinitionId: stack.ids.checker, ...stack.runConfig },
        { memberAddress: '/mate', agentDefinitionId: stack.ids.writer, ...stack.runConfig }] } })).createAgentTeamRun;
    assert(created.success, created.message);
    const teamRunId = created.teamRunId;
    const teamKey = `team:${teamRunId}`;
    const members = (await gql('query($id:String!){getTeamRunResumeConfig(teamRunId:$id){executionTree}}', { id: teamRunId }))
      .getTeamRunResumeConfig.executionTree.root_team?.members ?? [];
    const lead = members.find((member) => member.address === '/lead')?.agent_run_id;
    assert(lead, 'the Team\'s /lead run', members);
    const teamWs = stack.wsUrl(`agent-team/${teamRunId}`);
    /** /lead's stored window, read as a view reads it (autobyteus-688 C-4): its entries and its cursor. */
    const leadEntries = async () => {
      const read = await storedWindow(gql, lead, { kind: 'agent_team', runId: teamRunId });
      return { conversation: read.entries, earlier: read.earlier };
    };
    /** A message to `/lead` from another client, through the Team stream; resolves once `/lead` answered it. */
    const say = async (marker, content) => {
      await sendOver(teamWs, { message_id: randomUUID(), dedupe_key: `team_member_input:probe:${randomUUID()}`,
        context_file_paths: [], image_urls: [], agent_run_id: lead, content });
      await waitFor(`/lead's answer to ${marker}`, async () => {
        const entries = (await leadEntries())?.conversation ?? [];
        const at = entries.findIndex((entry) => entry.kind === 'message' && entry.role === 'user' && entry.content?.includes(marker));
        return at >= 0 && entries.slice(at + 1).some((entry) => entry.kind === 'message' && entry.role === 'assistant');
      }, 120_000);
    };
    /** The phone's conversation rows, as drawn: who speaks, whether the row holds a tool card, its text. */
    const rows = () => page.evaluate(() => [...document.querySelectorAll('[data-testid="mobile-run-conversation"] .conv-row')].map((row) => ({
      speaker: row.getAttribute('data-speaker'),
      toolCards: row.querySelectorAll('[data-test="tool-context-summary"]').length,
      text: row.innerText.replace(/\s+/g, ' ').trim().slice(0, 160),
    })));
    const openMember = async (name) => {
      await toList(page);
      await waitFor(`the Team in the phone's list`, async () => (await page.locator(`[data-testid="mobile-run-row-${teamKey}"]`).count()) > 0, 60_000);
      await ensureUnfolded(page, teamKey);
      let key = null;
      await waitFor(`${name}'s row`, async () => Boolean(key = childRow(await listRows(page), teamKey, name, 1)?.key), 30_000);
      await openRow(page, key);
      await page.locator('[data-testid="mobile-run-conversation"]').waitFor({ timeout: 30_000 });
    };

    try {
      // The phone opens the Team on its other member, and stays open: the Team's stream carries /lead's frames all along.
      await openMember('mate');
      await sleep(1_500);
      const tag = randomUUID().slice(0, 6);
      await say(`START-${tag}`, `PLAIN START-${tag} plain start.`);
      // The reading turn: four tool calls with their cards.
      await say(`READ-${tag}`, `READ-${tag} AGENT_TOOL_STEPS`);
      // Later turns of the same kind push it out of /lead's stored window (100 events).
      for (let n = 1; n <= LATER_TURNS; n += 1) await say(`LATER-${n}-${tag}`, `LATER-${n}-${tag} AGENT_TOOL_STEPS`);
      await say(`SUMMARY-${tag}`, `PLAIN SUMMARY-${tag} wrap up.`);
      const stored = await leadEntries();
      const storedHoldsReading = (stored?.conversation ?? []).some((entry) => entry.content?.includes(`READ-${tag}`));
      // The member opened while its Team runs: its stored window is loaded and merged with what the phone holds live.
      await openMember('lead');
      await waitFor('the summary turn drawn', async () => (await rows()).some((row) => row.text.includes(`SUMMARY-${tag}`)), 30_000);
      await sleep(2_000);
      const drawn = await rows();
      await shot(page, 'MSP-688-1-member-opened');
      const summary = drawn.findIndex((row) => row.text.includes(`SUMMARY-${tag}`));
      const last = drawn.at(-1);
      const details = { teamRunId, lead, storedHasEarlier: Boolean(stored?.earlier), storedHoldsReading,
        rowCount: drawn.length, summaryRow: summary, tail: drawn.slice(Math.max(0, summary - 1)) };
      assert(Boolean(stored?.earlier) && !storedHoldsReading,
        'the stored window no longer holds the reading turn (the founder\'s shape)', details);
      assert(summary >= 0 && summary >= drawn.length - 2, 'the summary turn is the newest', details);
      assert(last?.speaker === 'agent' && last.toolCards === 0, 'the last row is the agent\'s text, not a tool card', details);
      assert(drawn.slice(summary + 1).every((row) => row.toolCards === 0), 'no tool card is drawn after the newest turn', details);

      // Part B step 4 (C-4, DEC-006): scrolling up reads the whole turns before the view's first shown turn into the one
      // conversation, in order; the arrow returns the view to its window.
      const feed = page.locator('[data-testid="mobile-run-conversation"] [data-testid="agent-conversation-feed"]');
      const box = await feed.boundingBox();
      const at = (all, marker) => all.findIndex((row) => row.text.includes(marker));
      let scrolled = drawn;
      for (let round = 0; round < 40 && at(scrolled, `READ-${tag}`) < 0; round += 1) {
        await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
        await page.mouse.wheel(0, -2_500);
        await sleep(400);
        scrolled = await rows();
      }
      await shot(page, 'MSP-688-1-earlier-page');
      const arrow = page.locator('[data-testid="event-monitor-jump-to-latest"]');
      const order = { start: at(scrolled, `START-${tag}`), reading: at(scrolled, `READ-${tag}`), later1: at(scrolled, `LATER-1-${tag}`),
        summary: at(scrolled, `SUMMARY-${tag}`) };
      details.earlier = { rowCount: scrolled.length, order, arrowShown: await arrow.isVisible().catch(() => false) };
      assert(order.reading >= 0 && order.reading < order.later1 && order.later1 < order.summary,
        'scrolling up shows the reading turn before the later turns, in the one conversation', details);
      assert(order.start < 0 || order.start < order.reading, 'the earlier turns keep their order', details);
      assert(details.earlier.arrowShown, 'the arrow shows while the view holds earlier pages away from its latest edge', details);
      await arrow.click();
      let back = [];
      await waitFor('the view back at its window', async () => at(back = await rows(), `READ-${tag}`) < 0, 15_000).catch(() => undefined);
      await sleep(800);
      back = await rows();
      await shot(page, 'MSP-688-1-back-to-latest');
      details.backToLatest = { rowCount: back.length, holdsReading: at(back, `READ-${tag}`) >= 0, last: back.at(-1) };
      assert(!details.backToLatest.holdsReading && at(back, `SUMMARY-${tag}`) >= back.length - 2,
        'the arrow drops the earlier pages and shows the window, the summary last', details);
      return details;
    } finally {
      await gql('mutation($id:String!){terminateAgentTeamRun(teamRunId:$id){success message}}', { id: teamRunId }).catch(() => undefined);
    }
  });
  // MSP-688-2 (Part B step 4, C-4, C-5, DEC-006), the desktop window: a standalone run longer than its window opens with its
  // newest whole turns; the wheel at the top reads the turns before its first shown turn into the one conversation, in order;
  // the arrow returns it to its window.
  if (wants('MSP-688-2')) await runCase('MSP-688-2', async () => {
    const gql = (query, variables) => alpha.gql(query, variables);
    const created = (await gql('mutation($i:CreateAgentRunInput!){createAgentRun(input:$i){success message runId}}',
      { i: { agentDefinitionId: stack.ids.checker, ...stack.runConfig } })).createAgentRun;
    assert(created.success, created.message);
    const run = created.runId;
    const tag = randomUUID().slice(0, 6);
    const say = async (marker, content) => {
      await stack.agentSay(run, content);
      await waitFor(`the run's answer to ${marker}`, async () => {
        const { entries } = await storedWindow(gql, run);
        const at = entries.findIndex((entry) => entry.role === 'user' && entry.content?.includes(marker));
        return at >= 0 && entries.slice(at + 1).some((entry) => entry.role === 'assistant');
      }, 120_000);
    };
    await say(`START-${tag}`, `PLAIN START-${tag} plain start.`);
    for (let n = 1; n <= LATER_TURNS; n += 1) await say(`LATER-${n}-${tag}`, `LATER-${n}-${tag} AGENT_TOOL_STEPS`);
    await say(`END-${tag}`, `PLAIN END-${tag} wrap up.`);
    const stored = await storedWindow(gql, run);
    const storedHoldsStart = stored.entries.some((entry) => entry.content?.includes(`START-${tag}`));

    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, locale: 'en-US', timezoneId: 'UTC' });
    await attachToBrowserContext(context);
    await context.addInitScript(() => localStorage.setItem('autobyteus.localization.preference-mode', 'en'));
    const desk = await context.newPage();
    const pageReads = [];
    desk.on('request', (request) => {
      if (request.method() === 'POST' && /agentRunHistoryPage/.test(request.postData() ?? '')) pageReads.push(request.postData()?.slice(0, 400));
    });
    try {
      await waitForDevServerReady(stack.frontendUrl, { timeoutMs: 120_000 });
      await desk.goto(stack.frontendUrl, { waitUntil: 'domcontentloaded', timeout: 240_000 });
      await desktopRunsView(desk);
      const showOlder = desk.locator('[data-test="run-list-show-older"]');
      if (await showOlder.count() && (await showOlder.innerText()).startsWith('Show older')) await showOlder.click();
      await desk.locator(`[data-test="run-list-row"][data-run-id="${run}"] [data-test="workspace-agent-run-row"]`).first().click({ timeout: 60_000 });
      const feed = desk.locator('[data-testid="agent-conversation-feed"]').first();
      await feed.waitFor({ timeout: 60_000 });
      const rows = () => feed.evaluate((el) => [...el.querySelectorAll('.conv-row')].map((row) => ({
        speaker: row.getAttribute('data-speaker'), text: row.innerText.replace(/\s+/g, ' ').trim().slice(0, 160) })));
      const at = (all, marker) => all.findIndex((row) => row.text.includes(marker));
      await waitFor('the end turn drawn', async () => at(await rows(), `END-${tag}`) >= 0, 60_000);
      await sleep(1_500);
      const opened = await rows();
      await shot(desk, 'MSP-688-2-desktop-window');

      let scrolled = opened;
      const box = await feed.boundingBox();
      for (let round = 0; round < 40 && at(scrolled, `START-${tag}`) < 0; round += 1) {
        await desk.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
        await desk.mouse.wheel(0, -2_500);
        await sleep(400);
        scrolled = await rows();
      }
      await shot(desk, 'MSP-688-2-desktop-earlier-page');
      const arrow = desk.locator('[data-testid="event-monitor-jump-to-latest"]').first();
      const order = { start: at(scrolled, `START-${tag}`), later1: at(scrolled, `LATER-1-${tag}`), end: at(scrolled, `END-${tag}`) };
      const details = { run, storedHasEarlier: Boolean(stored.earlier), storedHoldsStart, openedRows: opened.length,
        openedHoldsStart: at(opened, `START-${tag}`) >= 0, scrolledRows: scrolled.length, order, pageReads: pageReads.length,
        arrowShown: await arrow.isVisible().catch(() => false) };
      assert(details.storedHasEarlier && !storedHoldsStart && !details.openedHoldsStart, 'the run is longer than its window', details);
      assert(pageReads.length >= 1, 'scrolling up read an earlier page', details);
      assert(order.start >= 0 && order.start < order.later1 && order.later1 < order.end, 'the earlier turns come first, in order', details);
      assert(details.arrowShown, 'the arrow shows while the view holds earlier pages away from its latest edge', details);
      await arrow.click();
      let back = [];
      await waitFor('the view back at its window', async () => at(back = await rows(), `START-${tag}`) < 0, 15_000).catch(() => undefined);
      await sleep(800);
      back = await rows();
      await shot(desk, 'MSP-688-2-desktop-back-to-latest');
      details.backToLatest = { rows: back.length, holdsStart: at(back, `START-${tag}`) >= 0, endRow: at(back, `END-${tag}`) };
      assert(!details.backToLatest.holdsStart && details.backToLatest.rows === opened.length,
        'the arrow drops the earlier pages: the view shows its window again', details);
      return details;
    } finally {
      await context.close().catch(() => undefined);
      await gql('mutation($id:String!){terminateAgentRun(agentRunId:$id){success message}}', { id: run }).catch(() => undefined);
    }
  });
};
