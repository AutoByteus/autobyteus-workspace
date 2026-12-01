// autobyteus-688 A-1 (REQ-A1, DEC-007, DEC-010): the founder's shape on the phone bundle. A case of
// `pnpm -C autobyteus-web test:e2e:mobile-shell`, run by `mobile-shell-probe.mjs` (`--cases=MSP-688-1` runs only it).
//
//   MSP-688-1  A Team member's reading turn (the scripted runtime's `AGENT_TOOL_STEPS`: four tool calls with their cards),
//              then later turns of the same kind that push it out of the member's stored window, and a plain summary,
//              while the phone has the Team open the whole time (its Activity list holds every call). The phone then
//              opens the member while its Team runs (a member load with live tool authority): the member's last row is
//              its summary text, never a tool card of the earlier reading turn. The eleven-read turn and the runtime
//              switch of the founder's run are proven at the integration layer (`pnpm test:conversation-order`,
//              H-handover); the scripted runtime has neither (DEC-007, DEC-010).
import { randomUUID } from 'node:crypto';

/**
 * Later turns of four calls each. The stored window counts 100 events after each call's lifecycle is joined (a call and
 * its result are one event), so a turn is about six (its message, four calls, its text): 18 push the reading turn out.
 */
const LATER_TURNS = 18;

export const runConversationOrder688Cases = async (probe) => {
  const { runCase, page, stack, alpha, shot, waitFor, sleep, assert, selected, sendOver, toList, ensureUnfolded, openRow, rowsOf: listRows, childRow } = probe;
  if (selected && !selected.has('MSP-688-1')) return;

  await runCase('MSP-688-1', async () => {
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
    const leadEntries = async () => (await gql('query($id:String!,$a:String!){getTeamMemberRunProjection(teamRunId:$id,agentRunId:$a){conversation hasEarlierActiveTraceEvents}}',
      { id: teamRunId, a: lead })).getTeamMemberRunProjection;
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
      const details = { teamRunId, lead, storedHasEarlier: stored?.hasEarlierActiveTraceEvents ?? null, storedHoldsReading,
        rowCount: drawn.length, summaryRow: summary, tail: drawn.slice(Math.max(0, summary - 1)) };
      assert(stored?.hasEarlierActiveTraceEvents === true && !storedHoldsReading,
        'the stored window no longer holds the reading turn (the founder\'s shape)', details);
      assert(summary >= 0 && summary >= drawn.length - 2, 'the summary turn is the newest', details);
      assert(last?.speaker === 'agent' && last.toolCards === 0, 'the last row is the agent\'s text, not a tool card', details);
      assert(drawn.slice(summary + 1).every((row) => row.toolCards === 0), 'no tool card is drawn after the newest turn', details);
      return details;
    } finally {
      await gql('mutation($id:String!){terminateAgentTeamRun(teamRunId:$id){success message}}', { id: teamRunId }).catch(() => undefined);
    }
  });
};
