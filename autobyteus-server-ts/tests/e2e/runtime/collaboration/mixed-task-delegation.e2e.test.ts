import "reflect-metadata";
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { requireLiveCapability } from "../../../../../test-support/test-vault/live-server-vault.js";
import { startDelegatedCopy, startStandaloneAgent, type DelegatedCopy, type LiveStatus } from "../../helpers/delegated-copy-live-gate.js";
import {
  CAPABILITY, DELEGATOR, GRACE_MS, GRACE_TOLERANCE_MS, RUNTIME_IDS, SHUTDOWN_WINDOW_MAX_MS, inboundMessage, quietStreakStart,
  skipReason, startMixedDelegationServer, suiteEnabled, toolOutcome, workerInstructions, writeReceipt,
  type MixedDelegationServer, type RuntimeId,
} from "../../helpers/mixed-delegation-live.js";

// The delegated-copy lifecycle per runtime, live (autobyteus-702; Collaboration Model CM-5, CM-7, CM-13; the original
// task-delegation-resource-lifecycle AC-001, 004, 007, 012 and AC-013/014 as CM-7 replaced them). A standalone Claude delegator
// delegates to a catalog worker whose default launch is the runtime under test (`../../helpers/delegated-copy-live-gate.ts`); the
// copy is read on its own stream and `/ws/run-status`, its replies on the delegator's own stream.
// - UC-001 (per runtime): the copy replies; once quiet it is shut down one grace period (60 s) later; an unrelated standalone
//   run's message by its run ID is refused "not running" (TARGET_AGENT_RUN_NOT_ACTIVE) and wakes nothing; the delegator's
//   message by run ID wakes it and it replies with the recall code of its first message.
// - UC-004 (per runtime): stopping the delegator changes nothing of the copy (CM-7); the copy idles out on its own; a message
//   restores the delegator, whose message by run ID wakes the copy with its conversation.
// Gates (each runtime on its own, `../../helpers/mixed-delegation-live.ts`): RUN_CLAUDE_E2E=1, RUN_CODEX_E2E=1 (with CODEX_HOME a
// throwaway folder linking the login's auth.json), RUN_DEEPSEEK_E2E=1; always the Claude CLI and the test vault (the delegator,
// api-key mode, throwaway CLAUDE_CONFIG_DIR). About 3 minutes and a few short turns per case and runtime.
// Optional MIXED_DELEGATION_E2E_EVIDENCE_DIR (a JSON receipt per case). Run (one heavy run at a time,
// TESTING.md; started at a 1-minute load of 40 or less: autobyteus-701 DEC-005's bound for these suites, not TESTING.md's
// general 20):
//   env -i PATH="$PATH" HOME="$HOME" USER="$USER" LOGNAME="$LOGNAME" TMPDIR="$TMPDIR" \
//     AUTOBYTEUS_TEST_VAULT="$HOME/.autobyteus-test/vault" RUN_CLAUDE_E2E=1 [RUN_CODEX_E2E=1 CODEX_HOME=<throwaway>] [RUN_DEEPSEEK_E2E=1] \
//     pnpm -C autobyteus-server-ts exec vitest run tests/e2e/runtime/collaboration/mixed-task-delegation.e2e.test.ts --no-watch
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const RECALL_FOLLOW_UP = (delegatorRunId: string) => "Follow-up from your delegator: call send_message_to exactly once with "
  + `target_agent_run_id "${delegatorRunId}" and content made of the word RECALLED, one space, and the secret recall code from your `
  + "original delegated task. Then reply with the single word DONE.";
const exactCall = (tool: string, args: Record<string, unknown>) =>
  `Call ${tool} exactly once now with these exact JSON arguments: ${JSON.stringify(args)}. Do not call any other tool.`;

(suiteEnabled ? describe : describe.skip)("Live delegated-copy lifecycle per runtime: reply, idle shutdown, refused unrelated wake, wake by the delegator, delegator stop", () => {
  let server: MixedDelegationServer;
  beforeAll(async () => { server = await startMixedDelegationServer("mixed-delegation-live"); }, 240_000);
  afterAll(async () => { await server?.close(); }, 240_000);

  /** A copy on `runtime` that holds a recall code and reports `token` to its delegator; the copy's first reply. */
  const startCopy = async (runtime: RuntimeId, recall: string, token: string): Promise<{ live: DelegatedCopy; replyAt: number }> => {
    const live = server.track(await startDelegatedCopy({ url: server.url, graphql: server.graphql, workspaceRootPath: await server.workspace(),
      delegator: DELEGATOR, worker: { ...await server.launchOf(runtime), instructions: workerInstructions(runtime), toolNames: ["send_message_to"] },
      delegation: { description: (delegatorRunId) => `Your secret recall code is ${recall}. Remember it for later messages and do not `
        + `send it now. Now call send_message_to exactly once with these exact JSON arguments: ${JSON.stringify({
          target_agent_run_id: delegatorRunId, content: token })}. Then reply with the single word DONE.` } }));
    const reply = await live.until(() => inboundMessage(live.delegatorFrames, live.copyRunId, token),
      "the copy's reply on the delegator's own stream", 300_000);
    return { live, replyAt: reply.receivedAt };
  };

  /** The copy's idle shutdown after `after`: its offline status and how long after its quiet streak began it came. */
  const idleShutdown = async (live: DelegatedCopy, after: number, label: string) => {
    const offline = await live.until(() => live.copyStatuses().find((entry) => entry.receivedAt > after && entry.status === "offline"),
      `${label}: the copy's idle shutdown`, GRACE_MS + 150_000);
    const statuses = live.copyStatuses().filter((entry) => entry.receivedAt > after);
    const quietAt = quietStreakStart(statuses, offline);
    return { offline, quietAt, quietToOfflineMs: quietAt === null ? null : offline.receivedAt - quietAt, statuses };
  };
  const trace = (statuses: readonly LiveStatus[], from: number) => statuses.map((entry) => `${entry.status}@${entry.receivedAt - from}`);

  /** The delegator, asked by the test, messages the copy by run ID; the copy's reply carries its recall code. */
  const wakeByDelegator = async (live: DelegatedCopy, recall: string, label: string) => {
    const from = Date.now();
    live.sendToDelegator(exactCall("send_message_to", { target_agent_run_id: live.copyRunId, content: RECALL_FOLLOW_UP(live.delegatorRunId) }));
    const sent = await live.until(() => toolOutcome(live.delegatorFrames, "send_message_to", from), `${label}: the delegator's send_message_to`);
    const recalled = await live.until(() => inboundMessage(live.delegatorFrames, live.copyRunId, recall, from),
      `${label}: the woken copy's reply with its recall code`, 300_000);
    return { sent, recalled, wokeAfterMs: recalled.receivedAt - from };
  };

  for (const runtime of RUNTIME_IDS) {
    const skip = skipReason(runtime);
    it.skipIf(skip !== null)(`UC-001 ${runtime}${skip ? ` (skipped: ${skip})` : ""}: reply, idle shutdown after the grace period, unrelated message refused, wake by the delegator with the conversation`, async (context) => {
      await requireLiveCapability(context, "provider.anthropic.api-key");
      if (CAPABILITY[runtime]) await requireLiveCapability(context, CAPABILITY[runtime]!);
      const unique = randomUUID().slice(0, 8);
      const recall = `RECALL_${runtime.toUpperCase()}_${unique}`;
      // AC-001 (the copy is in the delegator's run tree on this runtime: the helper checks it) and AC-002's reply.
      const { live, replyAt } = await startCopy(runtime, recall, `ACK_${runtime.toUpperCase()}_${unique}`);
      // The unrelated sender: a standalone run no Task relates to the copy, started while the grace period runs.
      const sender = await startStandaloneAgent({ url: server.url, graphql: server.graphql, workspaceRootPath: await server.workspace(),
        name: `unrelated-sender-${unique}`, launch: DELEGATOR, instructions: "When the user asks you to call a tool with exact JSON "
          + "arguments, call exactly that tool exactly once with exactly those arguments, then reply with the single word DONE.",
        toolNames: ["send_message_to"] });
      try {
        // AC-002: quiet, then shut down not before the grace period and within its window.
        const shutdown = await idleShutdown(live, replyAt, runtime);
        // AC-003: the unrelated run's message by the copy's run ID is refused "not running", and wakes nothing.
        const probeAt = Date.now();
        sender.send(exactCall("send_message_to", { target_agent_run_id: live.copyRunId, content: `Unrelated probe ${unique}` }));
        const refusal = await live.until(() => toolOutcome(sender.frames, "send_message_to", probeAt),
          "the unrelated sender's send_message_to result");
        await wait(5_000);
        const wokenByUnrelated = live.copyStatuses().filter((entry) => entry.receivedAt >= probeAt && entry.status !== "offline");
        // AC-004: the delegator's message by run ID wakes the copy, which replies with its recall code.
        const woken = await wakeByDelegator(live, recall, runtime);
        const receipt = { runtime, model: (await server.launchOf(runtime)).model, delegatorRunId: live.delegatorRunId, copyRunId: live.copyRunId,
          copyRuntimeKind: live.copyRuntimeKind, quietToOfflineMs: shutdown.quietToOfflineMs, statusesAfterReply: trace(shutdown.statuses, replyAt),
          unrelatedOutcome: { type: refusal.type, payload: JSON.stringify(refusal.payload).slice(0, 600) },
          wokenByUnrelated: trace(wokenByUnrelated, probeAt), delegatorSend: JSON.stringify(woken.sent.payload).slice(0, 400),
          wokeAfterMs: woken.wokeAfterMs, recalledContent: String(woken.recalled.payload.content).slice(0, 200) };
        await writeReceipt(`uc-001-${runtime}-${live.copyRunId}`, receipt);

        expect(live.copyRuntimeKind).toBe((await server.launchOf(runtime)).runtimeKind);
        expect(shutdown.quietToOfflineMs, JSON.stringify(receipt)).not.toBeNull();
        expect(shutdown.quietToOfflineMs!, JSON.stringify(receipt)).toBeGreaterThanOrEqual(GRACE_MS - GRACE_TOLERANCE_MS);
        expect(shutdown.quietToOfflineMs!, JSON.stringify(receipt)).toBeLessThanOrEqual(SHUTDOWN_WINDOW_MAX_MS);
        expect(JSON.stringify(refusal.payload), JSON.stringify(receipt)).toContain("TARGET_AGENT_RUN_NOT_ACTIVE");
        expect(wokenByUnrelated, JSON.stringify(receipt)).toEqual([]);
        expect(JSON.stringify(woken.sent.payload)).not.toContain("TARGET_AGENT_RUN_NOT_ACTIVE");
        expect(String(woken.recalled.payload.content)).toContain(`RECALLED ${recall}`);
      } finally {
        await sender.close();
      }
    }, 900_000);
  }

  for (const runtime of RUNTIME_IDS) {
    const skip = skipReason(runtime);
    it.skipIf(skip !== null)(`UC-004 ${runtime}${skip ? ` (skipped: ${skip})` : ""}: stopping the delegator stops nothing it delegated to; the restored delegator wakes the idle-shut-down copy`, async (context) => {
      await requireLiveCapability(context, "provider.anthropic.api-key");
      if (CAPABILITY[runtime]) await requireLiveCapability(context, CAPABILITY[runtime]!);
      const unique = randomUUID().slice(0, 8);
      const recall = `RECALL_STOP_${runtime.toUpperCase()}_${unique}`;
      const { live, replyAt } = await startCopy(runtime, recall, `READY_${runtime.toUpperCase()}_${unique}`);
      const idle = await live.until(() => live.copyStatuses().find((entry) => entry.receivedAt >= replyAt && entry.status === "idle"),
        "the copy quiet after its reply");
      // AC-008: stop the delegator (its own Stop) while the copy is idle, inside the copy's grace period.
      const stoppedAt = Date.now();
      const stop = await server.graphql<{ terminateAgentRun: { success: boolean } }>(
        "mutation($id:String!){terminateAgentRun(agentRunId:$id){success}}", { id: live.delegatorRunId });
      await wait(10_000);
      const changedByStop = live.copyStatuses().filter((entry) => entry.receivedAt >= stoppedAt && entry.receivedAt < stoppedAt + 10_000);
      // The copy idles out on its own: one grace period after its quiet streak began, not when its delegator stopped.
      const shutdown = await idleShutdown(live, replyAt, `${runtime} after the delegator's stop`);
      // A message restores the delegator; its message by run ID wakes the copy with its conversation (CM-5: the assigner of its Task).
      const woken = await wakeByDelegator(live, recall, `${runtime} after the delegator's restore`);
      const receipt = { runtime, delegatorRunId: live.delegatorRunId, copyRunId: live.copyRunId, copyRuntimeKind: live.copyRuntimeKind,
        stopSucceeded: stop.terminateAgentRun.success, idleToStopMs: stoppedAt - idle.receivedAt, changedByStop: trace(changedByStop, stoppedAt),
        stopToOfflineMs: shutdown.offline.receivedAt - stoppedAt, quietToOfflineMs: shutdown.quietToOfflineMs,
        statusesAfterReply: trace(shutdown.statuses, replyAt), wokeAfterMs: woken.wokeAfterMs,
        recalledContent: String(woken.recalled.payload.content).slice(0, 200) };
      await writeReceipt(`uc-004-${runtime}-${live.copyRunId}`, receipt);

      expect(stop.terminateAgentRun.success).toBe(true);
      expect(changedByStop, JSON.stringify(receipt)).toEqual([]);
      expect(shutdown.quietToOfflineMs, JSON.stringify(receipt)).not.toBeNull();
      expect(shutdown.quietToOfflineMs!, JSON.stringify(receipt)).toBeGreaterThanOrEqual(GRACE_MS - GRACE_TOLERANCE_MS);
      expect(String(woken.recalled.payload.content)).toContain(`RECALLED ${recall}`);
    }, 900_000);
  }
});
