import "reflect-metadata";
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { requireLiveCapability } from "../../../../../test-support/test-vault/live-server-vault.js";
import { historyEntriesOfFrames } from "../../../helpers/history-entries.js";
import { segment } from "../../helpers/collaboration-root-harness.js";
import { openAgentStream, startDelegatedCopy, type DelegatedCopy, type LiveStatus } from "../../helpers/delegated-copy-live-gate.js";
import { delegatedRunsTree } from "../../helpers/run-tree-delegated.js";
import {
  CAPABILITY, DELEGATOR, GRACE_MS, GRACE_TOLERANCE_MS, RUNTIME_IDS, SHUTDOWN_WINDOW_MAX_MS, inboundMessage, quietStreakStart,
  skipReason, startMixedDelegationServer, suiteEnabled, toolOutcome, workerInstructions, writeReceipt, type MixedDelegationServer,
} from "../../helpers/mixed-delegation-live.js";

// Tool approval and Team copies in the delegated-copy lifecycle, live (autobyteus-702; the original task-delegation-resource-
// lifecycle AC-006, AC-009, AC-010 under the Collaboration Model CM-5, CM-7). A standalone Claude delegator delegates to a
// catalog worker (`../../helpers/delegated-copy-live-gate.ts`).
// - UC-002 (per runtime): the delegator runs with manual tool approval, so its copy does too (its launch base, ASM-001); the
//   copy's send_message_to waits for approval past the grace period and the copy is not shut down; after approval the message
//   reaches the delegator.
// - UC-003 (Claude): a catalog Team copy (coordinator and a member, each with its own default launch) idles out as a whole one
//   grace period after it is quiet; the delegator's message to its coordinator's run ID wakes it; its coordinator delegated a
//   grandchild, and after the Team copy idled out again, the grandchild's message to the coordinator wakes it (CM-5: one Task).
// Gates as in `../../helpers/mixed-delegation-live.ts`: RUN_CLAUDE_E2E=1 (UC-002 claude, UC-003), RUN_CODEX_E2E=1 with CODEX_HOME a
// throwaway folder linking the login's auth.json (UC-002 codex), RUN_DEEPSEEK_E2E=1 (UC-002 autobyteus); always the Claude CLI and the
// test vault (the delegator, api-key mode, throwaway CLAUDE_CONFIG_DIR). About 3 minutes per UC-002 runtime and 6 for UC-003.
// Optional MIXED_DELEGATION_E2E_EVIDENCE_DIR (a JSON receipt per case). Run (one heavy run at a time,
// TESTING.md; started at a 1-minute load of 40 or less: autobyteus-701 DEC-005's bound for these suites, not TESTING.md's
// general 20):
//   env -i PATH="$PATH" HOME="$HOME" USER="$USER" LOGNAME="$LOGNAME" TMPDIR="$TMPDIR" \
//     AUTOBYTEUS_TEST_VAULT="$HOME/.autobyteus-test/vault" RUN_CLAUDE_E2E=1 [RUN_CODEX_E2E=1 CODEX_HOME=<throwaway>] [RUN_DEEPSEEK_E2E=1] \
//     pnpm -C autobyteus-server-ts exec vitest run tests/e2e/runtime/collaboration/mixed-task-delegation-approval-and-team.e2e.test.ts --no-watch
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const exactCall = (tool: string, args: Record<string, unknown>) =>
  `Call ${tool} exactly once now with these exact JSON arguments: ${JSON.stringify(args)}. Do not call any other tool.`;
const trace = (statuses: readonly LiveStatus[], from: number) => statuses.map((entry) => `${entry.status}@${entry.receivedAt - from}`);
/** Held past the grace period by this much before the approval (AC-005). */
const HOLD_BEYOND_GRACE_MS = 15_000;

(suiteEnabled ? describe : describe.skip)("Live delegated copies: a copy waiting for approval is not shut down; a Team copy idles out as a whole and wakes", () => {
  let server: MixedDelegationServer;
  beforeAll(async () => { server = await startMixedDelegationServer("mixed-delegation-approval-team-live"); }, 240_000);
  afterAll(async () => { await server?.close(); }, 240_000);

  for (const runtime of RUNTIME_IDS) {
    const skip = skipReason(runtime);
    it.skipIf(skip !== null)(`UC-002 ${runtime}${skip ? ` (skipped: ${skip})` : ""}: a copy whose tool call waits for approval past the grace period is not shut down, then completes`, async (context) => {
      await requireLiveCapability(context, "provider.anthropic.api-key");
      if (CAPABILITY[runtime]) await requireLiveCapability(context, CAPABILITY[runtime]!);
      const unique = randomUUID().slice(0, 8);
      const done = `APPROVED_DONE_${unique}`;
      // The gated call: Codex and AutoByteus ask for approval of their Agent Tools (send_message_to; AutoByteus first of its tool
      // search). Claude allows a run's enabled Agent Tools without asking (`agent_tools_enabled`, claude-session-query-options.ts),
      // so its copy first writes a file with its own file tool, which asks.
      const gatedStep = runtime === "claude" ? `Create the file approval-${unique}.txt with exactly this content: GATE_${unique}, using `
        + "your own file-writing tool with a relative path (a real tool call, not plain text). Then " : "";
      const live: DelegatedCopy = server.track(await startDelegatedCopy({ url: server.url, graphql: server.graphql, workspaceRootPath: await server.workspace(),
        delegator: { ...DELEGATOR, autoExecuteTools: false },
        worker: { ...await server.launchOf(runtime), toolNames: ["send_message_to"], instructions: workerInstructions(runtime) },
        delegation: { description: (delegatorRunId) => `${gatedStep}Call send_message_to exactly once with these exact JSON arguments: ${JSON.stringify({
          target_agent_run_id: delegatorRunId, content: done })}. Perform the real tool call and do not answer with plain text. `
          + "Then reply with the single word DONE." } }));
      // ASM-001: the copy's manual approval comes from its launch base. A tool call that completes unasked disproves it (Codex
      // reports a call's start before its approval request, so only a completion counts).
      const first = await live.until(() => live.copyFrames.find((frame) => frame.type === "TOOL_APPROVAL_REQUESTED"
        || frame.type === "TOOL_EXECUTION_SUCCEEDED" || frame.type === "TOOL_EXECUTION_FAILED"),
      "the copy's tool call (an approval request)", 300_000);
      if (first.type !== "TOOL_APPROVAL_REQUESTED") {
        const steps = live.copyFrames.filter((frame) => /^TOOL_/.test(frame.type))
          .map((frame) => `${frame.type}:${String(frame.payload.tool_name)}:${JSON.stringify(frame.payload.arguments ?? null).slice(0, 120)}`);
        throw new Error(`ASM-001 does not hold on ${runtime}: the copy's ${String(first.payload.tool_name)} completed without approval; `
          + `its launch ${JSON.stringify(live.copyRecord.launch)}; its tool steps ${JSON.stringify(steps)}`);
      }
      const invocationId = String(first.payload.invocation_id);
      // AC-005: hold the approval past the grace period; the copy is not shut down while it waits.
      const holdUntil = first.receivedAt + GRACE_MS + HOLD_BEYOND_GRACE_MS;
      await live.until(() => Date.now() >= holdUntil ? true : undefined, "the end of the held approval", GRACE_MS + HOLD_BEYOND_GRACE_MS + 10_000);
      const heldMs = Date.now() - first.receivedAt;
      const offlineWhileWaiting = live.copyStatuses().filter((entry) => entry.receivedAt >= first.receivedAt && entry.status === "offline");
      const statusesWhileWaiting = live.copyStatuses().filter((entry) => entry.receivedAt >= first.receivedAt);
      // After approval (and of the calls that follow it) the copy completes and replies.
      const approvedAt = Date.now();
      live.approveLaterCopyTools();
      live.approveCopyTool(invocationId);
      const reply = await live.until(() => inboundMessage(live.delegatorFrames, live.copyRunId, done, approvedAt),
        "the copy's reply after the approval", 300_000);
      const receipt = { runtime, delegatorRunId: live.delegatorRunId, copyRunId: live.copyRunId, copyRuntimeKind: live.copyRuntimeKind,
        copyLaunchAutoExecuteTools: live.copyRecord.launch?.autoExecuteTools ?? null, approvalTool: String(first.payload.tool_name),
        approvalArguments: JSON.stringify(first.payload.arguments ?? null).slice(0, 200), heldMs,
        statusesWhileWaiting: trace(statusesWhileWaiting, first.receivedAt), replyAfterApprovalMs: reply.receivedAt - approvedAt };
      await writeReceipt(`uc-002-${runtime}-${live.copyRunId}`, receipt);

      expect(heldMs).toBeGreaterThanOrEqual(GRACE_MS + HOLD_BEYOND_GRACE_MS);
      expect(offlineWhileWaiting, JSON.stringify(receipt)).toEqual([]);
      expect(String(reply.payload.content)).toContain(done);
    }, 900_000);
  }

  const skipTeam = skipReason("claude");
  it.skipIf(skipTeam !== null)(`UC-003 claude${skipTeam ? ` (skipped: ${skipTeam})` : ""}: a Team copy idles out as a whole, wakes through its coordinator; a grandchild wakes its idle-shut-down delegator`, async (context) => {
    await requireLiveCapability(context, "provider.anthropic.api-key");
    const unique = randomUUID().slice(0, 8);
    const claude = await server.launchOf("claude");
    const recall = `RECALL_TEAM_${unique}`;
    const ack = `ACK_TEAM_${unique}`;
    const grandchildToken = `GRANDCHILD_WOKE_${unique}`;
    // The grandchild: a catalog agent the Team copy's coordinator delegates to, with its own default launch (ASM-002).
    const grandchildName = `grandchild-${unique}`;
    const grandchildDefinitionId = (await server.graphql<{ createAgentDefinition: { id: string } }>(
      "mutation($input: CreateAgentDefinitionInput!) { createAgentDefinition(input: $input) { id } }",
      { input: { name: grandchildName, role: "assistant", description: "Live delegated-copy gate grandchild", category: "runtime-e2e",
        instructions: workerInstructions("claude"), toolNames: ["send_message_to"],
        defaultLaunchConfig: { runtimeKind: claude.runtimeKind, llmModelIdentifier: claude.model, llmConfig: null } } })).createAgentDefinition.id;
    const startedAt = Date.now();
    const live: DelegatedCopy = server.track(await startDelegatedCopy({ url: server.url, graphql: server.graphql, workspaceRootPath: await server.workspace(),
      delegator: DELEGATOR,
      worker: { ...claude, instructions: "Members follow their own instructions exactly.", team: { coordinator: "lead", members: {
        lead: { ...claude, instructions: workerInstructions("claude"), toolNames: ["delegate_task", "send_message_to"] },
        mate: { ...claude, instructions: workerInstructions("claude"), toolNames: ["send_message_to"] },
      } } },
      delegation: { description: (delegatorRunId) => `Your secret recall code is ${recall}. Remember it for later messages and do not `
        + `send it now. Step 0: call send_message_to exactly once with these exact JSON arguments: ${JSON.stringify({
          recipient_address: "/mate", content: "Reply with the single word OK. Do not call any tool." })}. Step 1: call delegate_task exactly once with these exact JSON arguments: ${JSON.stringify({
          recipient_address: `/${segment(grandchildName)}`,
          description: "Stand by. Do not call any tool until a later message tells you to. Reply with the single word WAITING." })}. `
        + `Step 2: call send_message_to exactly once with these exact JSON arguments: ${JSON.stringify({ target_agent_run_id: delegatorRunId, content: ack })}. `
        + "Then reply with the single word DONE." } }));
    const coordinator = live.copyRunId;
    let grandchildStream: Awaited<ReturnType<typeof openAgentStream>> | null = null;
    let grandchildRunId: string | null = null;
    try {
      const reply = await live.until(() => inboundMessage(live.delegatorFrames, coordinator, ack), "the Team copy's coordinator reply", 300_000);
      // ASM-002: the grandchild is a copy of its own, delegated by the coordinator, on its own default launch.
      const grandchild = await live.until(async () => (await delegatedRunsTree(server.graphql as never, "agent", live.delegatorRunId))
        .taskExecutions[0]?.taskExecutions?.[0], "the grandchild under the Team copy in the run tree", 120_000);
      grandchildRunId = String(grandchild.agentRunId);
      if (grandchild.delegatorAgentRunId !== coordinator || grandchild.launch?.runtimeKind !== claude.runtimeKind) {
        throw new Error(`ASM-002 does not hold: the grandchild is ${JSON.stringify(grandchild)}`);
      }
      live.subscribeStatuses("agent", grandchildRunId);

      /**
       * The Team copy shut down as a whole after `since`: every member that was live since then (the coordinator, and the mate it
       * messaged) goes offline after its last busy status, within 5 s of the others, one grace period after the Team went quiet.
       */
      const teamShutdown = async (since: number, after: number, label: string) => {
        const offline = await live.until(() => live.statusesOf(coordinator).find((entry) => entry.receivedAt > after && entry.status === "offline"),
          `${label}: the Team copy's idle shutdown`, GRACE_MS + 150_000);
        await wait(5_000);
        const members = live.copyAgentRunIds.map((member) => {
          const statuses = live.statusesOf(member).filter((entry) => entry.receivedAt >= since);
          const wasLive = statuses.some((entry) => entry.status !== "offline");
          const busy = statuses.flatMap((entry, index) => entry.status === "running" || entry.status === "initializing" ? [index] : []);
          const own = statuses.slice((busy.length > 0 ? busy[busy.length - 1]! : -1) + 1).find((entry) => entry.status === "offline") ?? null;
          return { member, wasLive, offlineAt: own?.receivedAt ?? null, quietAt: own ? quietStreakStart(statuses, own) : null,
            latest: live.statusesOf(member).at(-1)?.status ?? null };
        });
        const offlineTimes = members.filter((entry) => entry.wasLive).map((entry) => entry.offlineAt ?? Number.NaN);
        const quietStarts = members.flatMap((entry) => entry.quietAt === null ? [] : [entry.quietAt]);
        const quietAt = quietStarts.length > 0 ? Math.max(...quietStarts) : null;
        return { offline, members, offlineSpreadMs: Math.max(...offlineTimes) - Math.min(...offlineTimes),
          quietToOfflineMs: quietAt === null ? null : offline.receivedAt - quietAt,
          statuses: trace(live.copyStatuses().filter((entry) => entry.receivedAt >= since), since) };
      };

      // AC-006: quiet for the grace period, the Team copy is shut down as a whole; the delegator's message to its
      // coordinator's run ID wakes it, and the coordinator replies with its recall code.
      const first = await teamShutdown(startedAt, reply.receivedAt, "first");
      const wakeFrom = Date.now();
      live.sendToDelegator(exactCall("send_message_to", { target_agent_run_id: coordinator, content: "Follow-up from your delegator: call "
        + `send_message_to exactly once with target_agent_run_id "${live.delegatorRunId}" and content made of the word RECALLED, one space, `
        + "and the secret recall code from your original delegated task. Then reply with the single word DONE." }));
      const recalled = await live.until(() => inboundMessage(live.delegatorFrames, coordinator, recall, wakeFrom),
        "the woken Team copy's coordinator replies with its recall code", 300_000);

      // AC-007: once the Team copy has idled out again, the grandchild (its own run, restored by the message on its stream if it
      // idled out too) messages its delegator, the coordinator, by run ID: the coordinator wakes and acts on it.
      const second = await teamShutdown(wakeFrom, recalled.receivedAt, "second");
      grandchildStream = await openAgentStream(server.url, grandchildRunId);
      const grandchildFrom = Date.now();
      grandchildStream.send(exactCall("send_message_to", { target_agent_run_id: coordinator, content: "Grandchild report: call "
        + `send_message_to exactly once with these exact JSON arguments: ${JSON.stringify({ target_agent_run_id: live.delegatorRunId, content: grandchildToken })}. `
        + "Then reply with the single word DONE." }));
      // The coordinator wakes and receives it: its own stored conversation holds the grandchild's message (only that message
      // carries the token). Its relay to the delegator, which the message asks for, is recorded, not required (model compliance).
      const coordinatorConversation = async () => JSON.stringify(historyEntriesOfFrames((await server.graphql<Record<string, any>>(
        `query($t:String!,$a:String!){getTeamMemberRunProjection: agentRunHistoryPage(agentRunId: $a, root: { kind: "agent_team", runId: $t }) { conversation: frames }}`,
        { t: live.copyTeamRunId, a: coordinator })).getTeamMemberRunProjection?.conversation ?? []));
      let lastRead = 0;
      const receivedAt = await live.until(async () => {
        if (Date.now() - lastRead < 1_000) return undefined;
        lastRead = Date.now();
        return (await coordinatorConversation()).includes(grandchildToken) ? Date.now() : undefined;
      }, "the grandchild's message in the woken coordinator's conversation", 300_000);
      const coordinatorWoke = live.statusesOf(coordinator).filter((entry) => entry.receivedAt >= grandchildFrom && entry.status !== "offline");
      const relayed = inboundMessage(live.delegatorFrames, coordinator, grandchildToken, grandchildFrom) ?? null;
      const grandchildSend = toolOutcome(grandchildStream.frames, "send_message_to", grandchildFrom);
      const receipt = { delegatorRunId: live.delegatorRunId, teamRunId: live.copyTeamRunId, coordinator, members: live.copyAgentRunIds,
        memberLaunches: (live.copyRecord.members ?? []).map((member: Record<string, any>) => member.launch?.runtimeKind ?? null),
        grandchildRunId, grandchildLaunch: grandchild.launch?.runtimeKind ?? null,
        first: { quietToOfflineMs: first.quietToOfflineMs, offlineSpreadMs: first.offlineSpreadMs, members: first.members, statuses: first.statuses },
        wokeAfterMs: recalled.receivedAt - wakeFrom, recalledContent: String(recalled.payload.content).slice(0, 200),
        second: { quietToOfflineMs: second.quietToOfflineMs, offlineSpreadMs: second.offlineSpreadMs, members: second.members, statuses: second.statuses },
        receivedAfterMs: receivedAt - grandchildFrom, relayedAfterMs: relayed ? relayed.receivedAt - grandchildFrom : null,
        grandchildSend: grandchildSend ? JSON.stringify(grandchildSend.payload).slice(0, 400) : null, coordinatorWoke: trace(coordinatorWoke, grandchildFrom),
        grandchildStatuses: trace(live.statusesOf(grandchildRunId), reply.receivedAt) };
      await writeReceipt(`uc-003-claude-${live.copyTeamRunId}`, receipt);

      // The first time both members were live (the coordinator messaged its mate); each shutdown took every live member down.
      expect(first.members.every((entry) => entry.wasLive), JSON.stringify(receipt)).toBe(true);
      for (const shutdown of [first, second]) {
        expect(shutdown.members.find((entry) => entry.member === coordinator)?.wasLive, JSON.stringify(receipt)).toBe(true);
        expect(shutdown.members.every((entry) => entry.latest === "offline"), JSON.stringify(receipt)).toBe(true);
        expect(shutdown.members.filter((entry) => entry.wasLive).every((entry) => entry.offlineAt !== null), JSON.stringify(receipt)).toBe(true);
        expect(shutdown.offlineSpreadMs, JSON.stringify(receipt)).toBeLessThanOrEqual(5_000);
        expect(shutdown.quietToOfflineMs, JSON.stringify(receipt)).not.toBeNull();
        expect(shutdown.quietToOfflineMs!, JSON.stringify(receipt)).toBeGreaterThanOrEqual(GRACE_MS - GRACE_TOLERANCE_MS);
        expect(shutdown.quietToOfflineMs!, JSON.stringify(receipt)).toBeLessThanOrEqual(SHUTDOWN_WINDOW_MAX_MS);
      }
      expect(String(recalled.payload.content)).toContain(`RECALLED ${recall}`);
      expect(coordinatorWoke.length, JSON.stringify(receipt)).toBeGreaterThan(0);
    } finally {
      grandchildStream?.close();
      if (grandchildRunId) await server.graphql("mutation($id:String!){terminateAgentRun(agentRunId:$id){success}}", { id: grandchildRunId }).catch(() => undefined);
      await server.graphql("mutation($id: String!) { deleteAgentDefinition(id: $id) { success } }", { id: grandchildDefinitionId }).catch(() => undefined);
    }
  }, 1_200_000);
});
