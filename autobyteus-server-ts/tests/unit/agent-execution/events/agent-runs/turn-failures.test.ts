import { createCollaborationMemberExecutionIdentity, createTeamRootExecutionIdentity } from "../../../../../src/agent-collaboration/execution/domain/root-execution-identity.js";
import { AgentRunPresentationAdapter } from "../../../../../src/agent-collaboration/execution/events/collaboration-agent-presentation-adapter.js";
import { projectAgentPresentationMessage } from "../../../../../src/agent-collaboration/execution/events/agent-presentation-message-projector.js";
import { toTeamAgentEvent } from "../../../../../src/agent-team-execution/services/team-agent-event-adapter.js";
import { keyProblemText, type KeyProblem } from "autobyteus-ts/secrets/key-problem.js";
import { describe, expect, it, vi } from "vitest";
import { AgentRunConfig } from "../../../../../src/agent-execution/domain/agent-run-config.js";
import { AgentRunContext } from "../../../../../src/agent-execution/domain/agent-run-context.js";
import { AgentRunEventType, stampForDelivery, type AgentRunEvent } from "../../../../../src/agent-execution/domain/agent-run-event.js";
import type { AgentRuntimeLifecycleSnapshot } from "../../../../../src/agent-execution/domain/agent-runtime-lifecycle-snapshot.js";
import { readTurnFailedPayload } from "../../../../../src/agent-execution/domain/turn-failure-payload.js";
import { AgentRunEventPipeline } from "../../../../../src/agent-execution/events/agent-run-event-pipeline.js";
import { AgentTurnLifecycleState } from "../../../../../src/agent-execution/events/processors/lifecycle-status/agent-turn-lifecycle-state.js";
import { LifecycleStatusEventTransformer } from "../../../../../src/agent-execution/events/processors/lifecycle-status/lifecycle-status-event-transformer.js";
import { RuntimeKind } from "../../../../../src/runtime-management/runtime-kind-enum.js";

// autobyteus-83 DS-002: the turn lifecycle decides once per turn that it failed, from the events of every runtime's
// failure shape, and emits one TURN_FAILED before the event that triggered it.

const createHarness = (lifecycleState = new AgentTurnLifecycleState(), keyProblemOf: () => KeyProblem | null = () => null) => {
  const runContext = new AgentRunContext({
    runId: "run-1",
    config: new AgentRunConfig({
      agentDefinitionId: "agent-1",
      llmModelIdentifier: "gpt-5.5",
      autoExecuteTools: false,
      workspaceId: null,
      memoryDir: null,
      runtimeKind: RuntimeKind.CODEX_APP_SERVER,
    }),
    runtimeContext: null,
  });
  const pipeline = new AgentRunEventPipeline([], [], [new LifecycleStatusEventTransformer(keyProblemOf)]);
  const event = (eventType: AgentRunEventType, payload: Record<string, unknown>): AgentRunEvent =>
    ({ eventType, runId: "run-1", payload, statusHint: null });
  const idle = { availability: "active", phase: "idle", currentTurn: { kind: "NONE" } } as const;
  const process = (events: AgentRunEvent[], snapshot: AgentRuntimeLifecycleSnapshot = idle) => pipeline.process({
    runContext: runContext as never,
    events,
    lifecycleState,
    runtimeLifecycleSnapshot: snapshot,
  });
  return { event, lifecycleState, process };
};

const started = (turnId: string) => ({ turn_id: turnId, origin: "input" });
const terminalError = (turnId: string, code: string, message: string, extra: Record<string, unknown> = {}) =>
  ({ code, message, turn_id: turnId, error_scope: "turn", error_effect: "terminal", ...extra });
const diagnosticError = (turnId: string, code: string, message: string) =>
  ({ code, message, turn_id: turnId, error_scope: "turn", error_effect: "diagnostic" });

const types = (events: AgentRunEvent[]) => events.map((item) => item.eventType);
const failuresOf = (events: AgentRunEvent[]) => events
  .filter((item) => item.eventType === AgentRunEventType.TURN_FAILED)
  .map((item) => readTurnFailedPayload(item)!);
const lastStatus = (events: AgentRunEvent[]) => [...events].reverse()
  .find((item) => item.eventType === AgentRunEventType.AGENT_STATUS)?.payload.status;

describe("a failed turn (autobyteus-83)", () => {
  it("Codex: three terminal errors of one turn make one failure, before the first error, and the run reads error", async () => {
    const { event, process, lifecycleState } = createHarness();
    await process([event(AgentRunEventType.TURN_STARTED, started("turn-1"))]);

    const first = await process([event(AgentRunEventType.ERROR, terminalError("turn-1", "RUNTIME_ERROR",
      "You've hit your usage limit. Try again later.", { error_kind: "usage_limit" }))]);
    expect(types(first)).toEqual([AgentRunEventType.TURN_FAILED, AgentRunEventType.ERROR, AgentRunEventType.AGENT_STATUS]);
    expect(failuresOf(first)).toEqual([{
      turn_id: "turn-1", code: "RUNTIME_ERROR", message: "You've hit your usage limit. Try again later.",
      error_kind: "usage_limit", runtime_kind: RuntimeKind.CODEX_APP_SERVER, llm_model_identifier: "gpt-5.5",
    }]);
    expect(lastStatus(first)).toBe("error");

    const second = await process([event(AgentRunEventType.ERROR, terminalError("turn-1", "CODEX_THREAD_STATUS_FAILED", "Codex thread status changed to error."))]);
    const third = await process([event(AgentRunEventType.ERROR, terminalError("turn-1", "CODEX_TURN_FAILED",
      "You've hit your usage limit. Try again later.", { error_kind: "usage_limit" }))]);
    expect(failuresOf(second)).toEqual([]);
    expect(failuresOf(third)).toEqual([]);
    expect(lifecycleState.status).toBe("error");
    expect(lifecycleState.openTurnFailureId).toBe("turn-1");
  });

  // The runtime's snapshot runs ahead of its queued events: Codex's already reads `error` when its first error event is
  // processed, and the snapshot retires the turn before the error is seen (found on the built server, PRB-001).
  const erroredSnapshot = { availability: "active", phase: "error", currentTurn: { kind: "NONE" } } as const;
  const runningSnapshot = (turnId: string) => ({ availability: "active", phase: "running", currentTurn: { kind: "IDENTIFIED", turnId } }) as const;

  it("a turn-terminal error is a failure even when the runtime's snapshot already retired the turn", async () => {
    const { event, process, lifecycleState } = createHarness();
    await process([event(AgentRunEventType.TURN_STARTED, started("turn-1"))], runningSnapshot("turn-1"));
    const first = await process([event(AgentRunEventType.ERROR, terminalError("turn-1", "RUNTIME_ERROR", "limit", { error_kind: "usage_limit" }))], erroredSnapshot);
    expect(types(first)).toEqual([AgentRunEventType.TURN_FAILED, AgentRunEventType.ERROR, AgentRunEventType.AGENT_STATUS]);
    expect(failuresOf(first)).toEqual([expect.objectContaining({ turn_id: "turn-1", code: "RUNTIME_ERROR", error_kind: "usage_limit" })]);
    expect(lifecycleState.openTurnFailureId).toBe("turn-1");
    expect(lifecycleState.status).toBe("error");
    // The rest of the failure's errors add nothing, snapshot or not.
    expect(failuresOf(await process([event(AgentRunEventType.ERROR, terminalError("turn-1", "CODEX_THREAD_STATUS_FAILED", "failed"))], erroredSnapshot))).toEqual([]);
  });

  it("a runtime-global error fails the turn the runtime's snapshot just retired", async () => {
    const { event, process, lifecycleState } = createHarness();
    await process([event(AgentRunEventType.TURN_STARTED, started("turn-g"))], runningSnapshot("turn-g"));
    const lost = await process([event(AgentRunEventType.ERROR, { code: "ACP_SESSION_LOST", message: "session lost", error_scope: "runtime", error_effect: "terminal" })], erroredSnapshot);
    expect(failuresOf(lost)).toEqual([expect.objectContaining({ turn_id: "turn-g", code: "ACP_SESSION_LOST" })]);
    expect(lifecycleState.openTurnFailureId).toBe("turn-g");

    // A new turn is a new context: a later runtime-global error with no turn active fails nothing.
    await process([event(AgentRunEventType.TURN_STARTED, started("turn-h"))], runningSnapshot("turn-h"));
    await process([event(AgentRunEventType.TURN_COMPLETED, { turn_id: "turn-h", reason: "completed" })]);
    const later = await process([event(AgentRunEventType.ERROR, { code: "ACP_SESSION_LOST", message: "again", error_scope: "runtime", error_effect: "terminal" })]);
    expect(failuresOf(later)).toEqual([]);
  });

  it("an error after the stream said the turn completed is not a failure, whatever the snapshot says", async () => {
    const { event, process } = createHarness();
    await process([event(AgentRunEventType.TURN_STARTED, started("turn-1"))], runningSnapshot("turn-1"));
    await process([event(AgentRunEventType.TURN_COMPLETED, { turn_id: "turn-1", reason: "completed" })]);
    expect(failuresOf(await process([event(AgentRunEventType.ERROR, terminalError("turn-1", "LATE", "late"))], erroredSnapshot))).toEqual([]);
  });

  it("Claude: a later usage-limit classification of the failed turn is the same failure again, with the kind", async () => {
    const { event, process, lifecycleState } = createHarness();
    await process([event(AgentRunEventType.TURN_STARTED, started("turn-c"))]);
    const failed = await process([event(AgentRunEventType.ERROR, terminalError("turn-c", "CLAUDE_TURN_FAILED", "Claude AI usage limit reached"))]);
    expect(failuresOf(failed).map((item) => [item.turn_id, item.error_kind])).toEqual([["turn-c", null]]);

    const classified = await process([event(AgentRunEventType.ERROR_CLASSIFIED, { turn_id: "turn-c", error_kind: "usage_limit" })]);
    expect(failuresOf(classified)).toEqual([expect.objectContaining({ turn_id: "turn-c", code: "CLAUDE_TURN_FAILED", error_kind: "usage_limit" })]);
    expect(types(classified)[0]).toBe(AgentRunEventType.TURN_FAILED);
    expect(lifecycleState.status).toBe("error");

    // Nothing more to classify: a second classification, or one of a turn that did not fail, adds nothing.
    expect(failuresOf(await process([event(AgentRunEventType.ERROR_CLASSIFIED, { turn_id: "turn-c", error_kind: "usage_limit" })]))).toEqual([]);
    expect(failuresOf(await process([event(AgentRunEventType.ERROR_CLASSIFIED, { turn_id: "other", error_kind: "usage_limit" })]))).toEqual([]);
  });

  it("a terminal error that itself carries the kind classifies a failure that did not have it", async () => {
    const { event, process } = createHarness();
    await process([event(AgentRunEventType.TURN_STARTED, started("turn-k"))]);
    await process([event(AgentRunEventType.ERROR, terminalError("turn-k", "FIRST", "first"))]);
    const later = await process([event(AgentRunEventType.ERROR, terminalError("turn-k", "SECOND", "second", { error_kind: "usage_limit" }))]);
    expect(failuresOf(later)).toEqual([expect.objectContaining({ turn_id: "turn-k", code: "FIRST", message: "first", error_kind: "usage_limit" })]);
  });

  it("a late classification after a newer turn started updates the failure and does not reopen it", async () => {
    const { event, process, lifecycleState } = createHarness();
    await process([event(AgentRunEventType.TURN_STARTED, started("turn-1"))]);
    await process([event(AgentRunEventType.ERROR, terminalError("turn-1", "FAILED", "failed"))]);
    await process([event(AgentRunEventType.TURN_STARTED, started("turn-2"))]);
    expect(lifecycleState.openTurnFailureId).toBeNull();

    const classified = await process([event(AgentRunEventType.ERROR_CLASSIFIED, { turn_id: "turn-1", error_kind: "usage_limit" })]);
    expect(failuresOf(classified).map((item) => item.turn_id)).toEqual(["turn-1"]);
    expect(lifecycleState.openTurnFailureId).toBeNull();
    expect(lifecycleState.status).toBe("running");
  });

  it("native: a diagnostic error then the error answer make one failure with the diagnostic's text; the run reads error after the turn ends", async () => {
    const { event, process, lifecycleState } = createHarness();
    await process([event(AgentRunEventType.TURN_STARTED, started("turn-n"))]);
    const diagnostic = await process([event(AgentRunEventType.ERROR, diagnosticError("turn-n", "LLM_REQUEST_FAILED", "Provider said: key invalid."))]);
    expect(failuresOf(diagnostic)).toEqual([]);

    const answer = await process([event(AgentRunEventType.ASSISTANT_COMPLETE, { content: "Error: Provider said: key invalid.", is_error: true })]);
    expect(failuresOf(answer)).toEqual([expect.objectContaining({
      turn_id: "turn-n", code: "LLM_REQUEST_FAILED", message: "Provider said: key invalid.", error_kind: null,
    })]);
    expect(types(answer)[0]).toBe(AgentRunEventType.TURN_FAILED);
    // The turn is still running until its own end.
    expect(lifecycleState.status).toBe("running");

    const completed = await process([event(AgentRunEventType.TURN_COMPLETED, { turn_id: "turn-n", reason: "completed" })]);
    expect(lastStatus(completed)).toBe("error");
    expect(lifecycleState.status).toBe("error");

    // A new turn closes the failure.
    const next = await process([event(AgentRunEventType.TURN_STARTED, started("turn-n2"))]);
    expect(lifecycleState.openTurnFailureId).toBeNull();
    expect(lastStatus(next)).toBe("running");
    await process([event(AgentRunEventType.TURN_COMPLETED, { turn_id: "turn-n2", reason: "completed" })]);
    expect(lifecycleState.status).toBe("idle");
  });

  it("native: an error answer with no diagnostic takes the answer's own text", async () => {
    const { event, process } = createHarness();
    await process([event(AgentRunEventType.TURN_STARTED, started("turn-n"))]);
    const answer = await process([event(AgentRunEventType.ASSISTANT_COMPLETE, { content: "The call could not be made.", is_error: true })]);
    expect(failuresOf(answer)).toEqual([expect.objectContaining({ turn_id: "turn-n", code: "ASSISTANT_ERROR", message: "The call could not be made." })]);
  });

  it("native: an error answer with no active identified turn makes no failure", async () => {
    const { event, process } = createHarness();
    const answer = await process([event(AgentRunEventType.ASSISTANT_COMPLETE, { content: "stray", is_error: true })]);
    expect(failuresOf(answer)).toEqual([]);
  });

  it("an answer that is not an error is not a failure, whatever the turn did before", async () => {
    const { event, process } = createHarness();
    await process([event(AgentRunEventType.TURN_STARTED, started("turn-ok"))]);
    await process([event(AgentRunEventType.ERROR, diagnosticError("turn-ok", "TOOL_RETRY", "a tool call was retried"))]);
    const answer = await process([event(AgentRunEventType.ASSISTANT_COMPLETE, { content: "Done.", is_error: false })]);
    expect(failuresOf(answer)).toEqual([]);
    const completed = await process([event(AgentRunEventType.TURN_COMPLETED, { turn_id: "turn-ok", reason: "completed" })]);
    expect(failuresOf(completed)).toEqual([]);
    expect(lastStatus(completed)).toBe("idle");
  });

  it("a runtime-global error while a turn is active fails that turn; with no active turn it fails none", async () => {
    const { event, process, lifecycleState } = createHarness();
    const idle = await process([event(AgentRunEventType.ERROR, { code: "ACP_SESSION_LOST", message: "session lost", error_scope: "runtime", error_effect: "terminal" })]);
    expect(failuresOf(idle)).toEqual([]);

    await process([event(AgentRunEventType.TURN_STARTED, started("turn-g"))]);
    const active = await process([event(AgentRunEventType.ERROR, { code: "ACP_SESSION_LOST", message: "session lost", error_scope: "runtime", error_effect: "terminal" })]);
    expect(failuresOf(active)).toEqual([expect.objectContaining({ turn_id: "turn-g", code: "ACP_SESSION_LOST", message: "session lost" })]);
    expect(lifecycleState.openTurnFailureId).toBe("turn-g");
  });

  it("a terminal error of a turn that already ended is not a failure; a stop, a tool error and a diagnostic error are not either", async () => {
    const { event, process, lifecycleState } = createHarness();
    await process([event(AgentRunEventType.TURN_STARTED, started("turn-1"))]);
    await process([event(AgentRunEventType.TURN_COMPLETED, { turn_id: "turn-1", reason: "completed" })]);
    expect(failuresOf(await process([event(AgentRunEventType.ERROR, terminalError("turn-1", "LATE", "late"))]))).toEqual([]);

    await process([event(AgentRunEventType.TURN_STARTED, started("turn-2"))]);
    await process([event(AgentRunEventType.TOOL_EXECUTION_FAILED, { turn_id: "turn-2", invocation_id: "i-1", tool_name: "run_bash", error: "exit 1" })]);
    await process([event(AgentRunEventType.ERROR, diagnosticError("turn-2", "DIAG", "diag"))]);
    await process([event(AgentRunEventType.TURN_INTERRUPTED, { turn_id: "turn-2", reason: "stopped" })]);
    expect(lifecycleState.openTurnFailureId).toBeNull();
    expect(lifecycleState.status).toBe("idle");
  });

  it("one failure per turn: a failure keeps its first error's text whatever follows", async () => {
    const { event, process } = createHarness();
    await process([event(AgentRunEventType.TURN_STARTED, started("turn-1"))]);
    const first = await process([event(AgentRunEventType.ERROR, terminalError("turn-1", "FIRST", "first message"))]);
    const again = await process([event(AgentRunEventType.ERROR, terminalError("turn-1", "SECOND", "second message"))]);
    expect(failuresOf(first)).toHaveLength(1);
    expect(failuresOf(again)).toEqual([]);
  });

  it("remembers the last 32 turns: an older turn's classification is no longer re-emitted", async () => {
    const { event, process } = createHarness();
    for (let n = 0; n < 34; n += 1) {
      await process([event(AgentRunEventType.TURN_STARTED, started(`t-${n}`))]);
      await process([event(AgentRunEventType.ERROR, terminalError(`t-${n}`, "FAILED", "failed"))]);
    }
    expect(failuresOf(await process([event(AgentRunEventType.ERROR_CLASSIFIED, { turn_id: "t-0", error_kind: "usage_limit" })]))).toEqual([]);
    expect(failuresOf(await process([event(AgentRunEventType.ERROR_CLASSIFIED, { turn_id: "t-33", error_kind: "usage_limit" })]))).toHaveLength(1);
  });

  it("a restored run with its failure open reads error until its next turn starts; a run that is not live stays offline", async () => {
    const state = new AgentTurnLifecycleState();
    state.restoreOpenTurnFailure("turn-r");
    const { event, process } = createHarness(state);
    expect(state.status).toBe("error");
    expect(state.openTurnFailureId).toBe("turn-r");

    const next = await process([event(AgentRunEventType.TURN_STARTED, started("turn-r2"))]);
    expect(lastStatus(next)).toBe("running");
    expect(state.openTurnFailureId).toBeNull();

    const gone = new AgentTurnLifecycleState();
    gone.restoreOpenTurnFailure("turn-r");
    gone.terminate();
    expect(gone.status).toBe("offline");
  });

  it("the TURN_FAILED payload reader refuses what is not a failure", () => {
    const base = { turn_id: "t", code: "C", message: "m", error_kind: null, runtime_kind: "codex_app_server", llm_model_identifier: "gpt-5.5" };
    const make = (payload: Record<string, unknown>) => ({ eventType: AgentRunEventType.TURN_FAILED, payload });
    expect(readTurnFailedPayload(make(base))).toEqual(base);
    expect(readTurnFailedPayload(make({ ...base, message: "" }))?.message).toBe("");
    expect(readTurnFailedPayload(make({ ...base, error_kind: "usage_limit" }))?.error_kind).toBe("usage_limit");
    for (const bad of [{ ...base, turn_id: " " }, { ...base, code: "" }, { ...base, message: 4 }, { ...base, error_kind: "other" },
      { ...base, runtime_kind: "" }, { ...base, llm_model_identifier: undefined }]) {
      expect(readTurnFailedPayload(make(bad))).toBeNull();
    }
    expect(readTurnFailedPayload({ eventType: AgentRunEventType.ERROR, payload: base })).toBeNull();
  });
});

describe("C11: the owner's failed turn and every ERROR while the problem is current", () => {
  it.each([null, { name: "Studio", address: "https://studio.example" }])("native 401, vault %j", async (vault) => {
    const problem: KeyProblem = {
      keyring: "provider.anthropic.api-key", problem: "KEY_REJECTED_BY_PROVIDER", label: "Work", vault,
    };
    const { event, process } = createHarness(undefined, () => problem);
    await process([event(AgentRunEventType.TURN_STARTED, started("turn"))]);
    const raw = "Error in Anthropic streaming: Error: 401 invalid x-api-key";
    const diagnostic = await process([event(AgentRunEventType.ERROR, diagnosticError("turn", "LLM_ERROR", raw))]);
    const answer = await process([event(AgentRunEventType.ASSISTANT_COMPLETE, { is_error: true, content: raw })]);
    const expected = { key_problem: problem, message: keyProblemText(problem), code: "LLM_ERROR" };
    expect(failuresOf(diagnostic)).toEqual([]);
    expect(JSON.stringify([...diagnostic, ...answer])).not.toContain(raw);
    expect(failuresOf(answer)).toEqual([expect.objectContaining(expected)]);
    expect(diagnostic.find((e) => e.eventType === AgentRunEventType.ERROR)?.payload).toMatchObject(expected);
  });

  it("keeps the provider text only in the node log, with provider secrets redacted", async () => {
    const { event, process } = createHarness(undefined, () => ({
      keyring: "provider.openai.api-key", problem: "KEY_REJECTED_BY_PROVIDER", label: "Work", vault: null,
    }));
    const log = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    try {
      const raw = "invalid credentials, Authorization: Bearer synthetic-marker";
      const events = await process([event(AgentRunEventType.ERROR, terminalError("turn", "ERROR", raw, { details: raw }))]);
      expect(log).toHaveBeenCalledWith(expect.any(String), "turn", "invalid credentials, Authorization: Bearer <redacted>");
      expect(JSON.stringify(events)).not.toContain("invalid credentials");
    } finally {
      log.mockRestore();
    }
  });

  it("uses the current problem on terminal and unscoped errors, and stops when the problem clears", async () => {
    let current: KeyProblem | null = {
      keyring: "provider.openai.api-key", problem: "NO_KEY_IN_USE", label: null, vault: null,
    };
    const { event, process } = createHarness(undefined, () => current);
    const expected = { key_problem: current, message: keyProblemText(current) };
    const failed = await process([event(AgentRunEventType.ERROR, terminalError("turn", "RUNTIME_ERROR", "missing"))]);
    expect(failuresOf(failed)[0]).toMatchObject(expected);
    expect(failed[1]?.payload).toMatchObject(expected);
    const other = event(AgentRunEventType.ERROR, { code: "OTHER", message: "other" });
    expect((await process([other]))[0]?.payload).toMatchObject(expected);
    current = null;
    expect((await process([other]))[0]?.payload).toEqual({ code: "OTHER", message: "other" });
  });
});

it("keeps the failed process's reset selector when the failure is classified", async () => {
  const { event, process } = createHarness();
  const identity = { account_identity_id: "c1729415-5537-4e9e-9882-673ad02dace9" };
  await process([event(AgentRunEventType.TURN_STARTED, started("turn-1"))]);
  const first = await process([event(AgentRunEventType.ERROR, terminalError("turn-1", "RUNTIME_ERROR", "Limit", { ...identity, account_id: "folder" }))]);
  expect(failuresOf(first)[0]).toMatchObject(identity);
  expect(failuresOf(first)[0]).not.toHaveProperty("account_id");
  const failure = first.find(e => e.eventType === AgentRunEventType.TURN_FAILED)!;
  const execution = createCollaborationMemberExecutionIdentity({
    root: createTeamRootExecutionIdentity("team"), memberAddress: "/worker", agentRunId: failure.runId,
  });
  const member = new AgentRunPresentationAdapter(() => execution).adapt(stampForDelivery(failure));
  if (member.kind !== "publish") throw new Error("Member failure not published");
  const team = toTeamAgentEvent(member.event, execution);
  expect(team).toMatchObject({ eventType: "TURN_FAILED", details: { accountIdentityId: identity.account_identity_id } });
  expect(projectAgentPresentationMessage(member.event).payload).toMatchObject(identity);
  const second = await process([event(AgentRunEventType.ERROR_CLASSIFIED, { turn_id: "turn-1", error_kind: "usage_limit" })]);
  expect(failuresOf(second)[0]).toMatchObject({ ...identity, error_kind: "usage_limit" });
});
