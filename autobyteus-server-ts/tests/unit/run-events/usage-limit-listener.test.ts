import { usageLimitAction } from "../../../src/model-routing/model-routing-settings.js";
import { inputRowEvents } from "../../../src/agent-execution/input/agent-run-input-rows.js";
import { describe, expect, it, vi } from "vitest";
import { SYSTEM_TASK_NOTIFICATION_SUPPRESSION_METADATA_KEY } from "autobyteus-ts/agent/message/system-task-notification-metadata.js";
import { readPresentAsNotice } from "autobyteus-ts/agent/message/present-as-notice-metadata.js";
import { readPlatformInputPreface } from "autobyteus-ts/agent/message/platform-input-preface-metadata.js";
import { SenderType } from "autobyteus-ts/agent/sender-type.js";
import { USAGE_LIMIT_NOTICE_SENDER_ID } from "../../../src/agent-execution/domain/system-task-notification-senders.js";
import { CONTINUE_TEXT } from "../../../src/agent-execution/domain/continue-notice-text.js";
import {
  noFallbackText,
  UsageLimitListener,
  type SwitchAction,
  type SwitchActionOutcome,
  type SwitchChoice,
} from "../../../src/run-events/listeners/usage-limit-listener.js";
import type { RunEvent } from "../../../src/run-events/run-event-types.js";

const EVENT: RunEvent<"usage_limit_reached"> = {
  at: "2026-11-25T06:43:00.000Z", kind: "usage_limit_reached", agentRunId: "run-1",
  data: { runtimeKind: "codex_app_server", llmModelIdentifier: "gpt-sol", blockedModels: ["gpt-sol"], resetAt: "2026-11-27T09:00:00.000Z" },
};
const SUBJECT = { runKind: "root_held" as const, workspaceRootPath: "/work", agentDefinitionId: "operator", agentName: "operator", agentDescription: null };
const ROUTED: SwitchChoice = { kind: "chosen", launch: { runtimeKind: "claude_agent_sdk", llmModelIdentifier: "opus", llmConfig: { effort: "high" } }, chosenBy: "model_router",
  reason: "Claude worked well.", routerFailure: null };

type Claim = { kind: "claimed"; turnId: string } | { kind: "already_continued" } | { kind: "not_continuable" };
const listenerOf = (input: Partial<{ enabled: boolean; autoApprove: boolean; application: boolean; choice: SwitchChoice; outcomes: SwitchActionOutcome[]; idle: boolean; subject: typeof SUBJECT | null;
  choose: () => Promise<SwitchChoice>; claim: Claim }> = {}) => {
  // The run's open failed turn's one claim (autobyteus-83 DEC-016); by default the listener gets it.
  const claimOpen = vi.fn(async () => input.claim ?? { kind: "claimed" as const, turnId: "turn-7" });
  const markContinued = vi.fn(async () => undefined);
  const release = vi.fn();
  const outcomes = [...(input.outcomes ?? [{ kind: "switched" }])];
  const switchAgentRuntime = vi.fn(async (_id: string, _action: SwitchAction) => outcomes.shift() ?? { kind: "switched" as const });
  const choose = vi.fn(input.choose ?? (async () => input.choice ?? ROUTED));
  const record = vi.fn(async () => undefined);
  const showNotice = vi.fn(async () => undefined);
  const nextIdle = vi.fn(async () => input.idle ?? true);
  const propose = vi.fn(async () => undefined);
  const listener = new UsageLimitListener({
    actionFor: kind => usageLimitAction({ enabled: input.enabled ?? true, autoApprove: input.autoApprove ?? true }, kind === "application_owned"),
    proposals: { propose },
    describeRun: async () => input.application ? { ...SUBJECT, runKind: "application_owned" } : input.subject === undefined ? SUBJECT : input.subject,
    chooser: { choose },
    switcher: { switchAgentRuntime },
    claims: { claimOpen, markContinued, release },
    nextIdle,
    exhaustion: { exhaustedNow: () => [
      { runtimeKind: "codex_app_server", llmModelIdentifier: "gpt-sol", until: "2026-11-27T09:00:00.000Z", resetKnown: true },
      { runtimeKind: "antigravity_cli", llmModelIdentifier: "gemini", until: "2026-11-25T07:43:00.000Z", resetKnown: false },
    ] },
    showNotice,
    records: { record },
    now: () => new Date("2026-11-25T06:43:05.000Z"),
  });
  return { listener, propose, switchAgentRuntime, choose, record, showNotice, nextIdle, claimOpen, markContinued, release };
};

describe("UsageLimitListener (DS-003)", () => {
  it.each([{ application: false, autoApprove: false }, { application: true, autoApprove: true }, { application: true, autoApprove: false }])(
    "only proposes for %j without taking a claim", async (options) => {
      const f = listenerOf(options);
      await f.listener.handle(EVENT);
      expect(f.propose).toHaveBeenCalledExactlyOnceWith(EVENT, { ...SUBJECT, runKind: options.application ? "application_owned" : "root_held" });
      expect(f.claimOpen).not.toHaveBeenCalled();
      expect(f.switchAgentRuntime).not.toHaveBeenCalled();
      expect(f.record).not.toHaveBeenCalled();
    });

  it("switches with the cause and a continue message presented as a notice (R-10), then records C-2", async () => {
    const f = listenerOf();
    await f.listener.handle(EVENT);
    expect(f.choose).toHaveBeenCalledWith({ agentDefinitionId: "operator", agentName: "operator", agentDescription: null, workspaceRootPath: "/work", why: EVENT.data }, EVENT.at);
    const action = f.switchAgentRuntime.mock.calls[0]![1];
    expect(action.from).toEqual({ runtimeKind: "codex_app_server", llmModelIdentifier: "gpt-sol" });
    expect(action.launch).toEqual({ runtimeKind: "claude_agent_sdk", llmModelIdentifier: "opus", llmConfig: { effort: "high" } });
    expect(action.cause).toEqual({ kind: "usage_limit", resetAt: "2026-11-27T09:00:00.000Z", chosenBy: "model_router", reason: "Claude worked well." });
    expect(action.notice.content).toBe(CONTINUE_TEXT);
    expect(CONTINUE_TEXT).toBe("Continue the task where it was left off.");
    expect(action.notice.senderType).toBe(SenderType.SYSTEM);
    expect(action.notice.metadata).toMatchObject({ sender_id: USAGE_LIMIT_NOTICE_SENDER_ID, message_id: expect.any(String),
      [SYSTEM_TASK_NOTIFICATION_SUPPRESSION_METADATA_KEY]: true });
    const details = { ...action.cause, kind: "runtime_switch", from: action.from, to: action.launch };
    expect(readPresentAsNotice(action.notice.metadata)).toEqual({ senderId: USAGE_LIMIT_NOTICE_SENDER_ID, details });
    // An ordinary input, not a platform notice: the hand-over preface can combine into it on the same turn.
    expect(readPlatformInputPreface(action.notice.metadata)).toBeNull();
    expect(f.showNotice).not.toHaveBeenCalled();
    // The post adds nothing: the run shows the notice in the turn it enters, with the input's id (autobyteus-688 C-3).
    expect(action.postOptions).toEqual({});
    expect(inputRowEvents("run-1", { message: action.notice, turnId: "turn-9", preface: null }).map((event) => event.payload)).toEqual([
      { sender_id: USAGE_LIMIT_NOTICE_SENDER_ID, content: CONTINUE_TEXT, message_id: action.notice.metadata.message_id, turn_id: "turn-9", details }]);
    expect(f.record).toHaveBeenCalledWith({ at: "2026-11-25T06:43:05.000Z", agentRunId: "run-1", agentDefinitionId: "operator",
      from: { runtimeKind: "codex_app_server", llmModelIdentifier: "gpt-sol" }, to: { runtimeKind: "claude_agent_sdk", llmModelIdentifier: "opus", llmConfig: { effort: "high" } },
      chosenBy: "model_router", reason: "Claude worked well.", routerFailure: null, outcome: "switched" });
  });

  describe("one claim per failed turn (autobyteus-83 DEC-016)", () => {
    it("keeps the claim when its switch took: the failure is continued", async () => {
      const f = listenerOf();
      await f.listener.handle(EVENT);
      expect(f.claimOpen).toHaveBeenCalledWith("run-1");
      expect(f.markContinued).toHaveBeenCalledExactlyOnceWith("run-1", "turn-7");
      expect(f.release).not.toHaveBeenCalled();
    });

    it("gives the claim back on every end that is not a switch, so the user's Continue still works", async () => {
      for (const input of [
        { choice: { kind: "no_fallback", routerFailure: null } as SwitchChoice },
        { outcomes: [{ kind: "failed", reason: "no model" }] as SwitchActionOutcome[] },
        { outcomes: [{ kind: "switched_not_posted", reason: "the continue message was not taken" }] as SwitchActionOutcome[] },
        { outcomes: [{ kind: "already_switched" }] as SwitchActionOutcome[] },
        { outcomes: [{ kind: "not_quiet" }, { kind: "not_quiet" }] as SwitchActionOutcome[] },
      ]) {
        const f = listenerOf(input);
        await f.listener.handle(EVENT);
        expect(f.markContinued).not.toHaveBeenCalled();
        expect(f.release).toHaveBeenCalledExactlyOnceWith("run-1", "turn-7");
      }
    });

    it("gives the claim back when choosing throws", async () => {
      const f = listenerOf({ choose: async () => { throw new Error("router unavailable"); } });
      await expect(f.listener.handle(EVENT)).rejects.toThrow("router unavailable");
      expect(f.release).toHaveBeenCalledExactlyOnceWith("run-1", "turn-7");
      expect(f.markContinued).not.toHaveBeenCalled();
    });

    it("a failure the user already continued is left alone: nothing is chosen, switched or recorded", async () => {
      const f = listenerOf({ claim: { kind: "already_continued" } });
      await f.listener.handle(EVENT);
      expect(f.choose).not.toHaveBeenCalled();
      expect(f.switchAgentRuntime).not.toHaveBeenCalled();
      expect(f.record).not.toHaveBeenCalled();
      expect(f.markContinued).not.toHaveBeenCalled();
    });

    it("with no open failed turn recorded for the run, the switch goes on as it always did and touches no claim", async () => {
      const f = listenerOf({ claim: { kind: "not_continuable" } });
      await f.listener.handle(EVENT);
      expect(f.switchAgentRuntime).toHaveBeenCalledOnce();
      expect(f.record).toHaveBeenCalledWith(expect.objectContaining({ outcome: "switched" }));
      expect(f.markContinued).not.toHaveBeenCalled();
      expect(f.release).not.toHaveBeenCalled();
    });

    it("Model Routing off: the failure is not claimed", async () => {
      const f = listenerOf({ enabled: false });
      await f.listener.handle(EVENT);
      expect(f.claimOpen).not.toHaveBeenCalled();
    });
  });

  it("a history choice stores no reason in the cause, but records it in C-2", async () => {
    const f = listenerOf({ choice: { kind: "chosen", launch: { runtimeKind: "claude_agent_sdk", llmModelIdentifier: "sonnet", llmConfig: {} }, chosenBy: "agent_history",
      reason: "most used by this agent in the last 30 days", routerFailure: "Model Routing is off" } });
    await f.listener.handle(EVENT);
    expect(f.switchAgentRuntime.mock.calls[0]![1].cause).toEqual({ kind: "usage_limit", resetAt: "2026-11-27T09:00:00.000Z", chosenBy: "agent_history", reason: null });
    expect(readPresentAsNotice(f.switchAgentRuntime.mock.calls[0]![1].notice.metadata)?.details).toMatchObject({
      kind: "runtime_switch", chosenBy: "agent_history", reason: null, to: { llmConfig: {} },
    });
    expect(f.record).toHaveBeenCalledWith(expect.objectContaining({ chosenBy: "agent_history", reason: "most used by this agent in the last 30 days",
      routerFailure: "Model Routing is off", outcome: "switched" }));
  });

  it("no fallback: one Error notice naming each exhausted runtime, and C-2 no_fallback; nothing is switched", async () => {
    const f = listenerOf({ choice: { kind: "no_fallback", routerFailure: null } });
    await f.listener.handle(EVENT);
    expect(f.switchAgentRuntime).not.toHaveBeenCalled();
    expect(f.showNotice).toHaveBeenCalledOnce();
    expect(f.showNotice).toHaveBeenCalledWith("run-1",
      { text: "Usage limits reached: Codex App Server until Nov 27, 09:00 UTC; Antigravity CLI for about an hour. No other runtime can run now. "
        + "Choose one in the run's Settings to continue." });
    expect(f.record).toHaveBeenCalledWith(expect.objectContaining({ to: null, chosenBy: null, reason: null, outcome: "no_fallback" }));
    expect(noFallbackText([])).toBe("A usage limit was reached. No other runtime can run now. Choose one in the run's Settings to continue.");
    // R-18: a runtime with one known and one unknown reset shows the known one.
    expect(noFallbackText([
      { runtimeKind: "codex_app_server", llmModelIdentifier: "a", until: "2026-11-25T07:43:00.000Z", resetKnown: false },
      { runtimeKind: "codex_app_server", llmModelIdentifier: "b", until: "2026-11-27T09:00:00.000Z", resetKnown: true },
    ])).toMatch(/^Usage limits reached: Codex App Server until Nov 27, 09:00 UTC\. /);
  });

  it("not quiet: asked once more after the next idle status; a second refusal or no idle is switch_failed", async () => {
    const retried = listenerOf({ outcomes: [{ kind: "not_quiet" }, { kind: "switched" }] });
    await retried.listener.handle(EVENT);
    expect(retried.switchAgentRuntime).toHaveBeenCalledTimes(2);
    expect(retried.record).toHaveBeenCalledWith(expect.objectContaining({ outcome: "switched" }));
    const twice = listenerOf({ outcomes: [{ kind: "not_quiet" }, { kind: "not_quiet" }] });
    await twice.listener.handle(EVENT);
    expect(twice.record).toHaveBeenCalledWith(expect.objectContaining({ outcome: "switch_failed" }));
    const neverIdle = listenerOf({ outcomes: [{ kind: "not_quiet" }], idle: false });
    await neverIdle.listener.handle(EVENT);
    expect(neverIdle.switchAgentRuntime).toHaveBeenCalledOnce();
    expect(neverIdle.record).toHaveBeenCalledWith(expect.objectContaining({ outcome: "switch_failed" }));
    const failed = listenerOf({ outcomes: [{ kind: "failed", reason: "the agent cannot be stopped quietly" }] });
    await failed.listener.handle(EVENT);
    expect(failed.record).toHaveBeenCalledWith(expect.objectContaining({ outcome: "switch_failed" }));
  });

  it("setting off, or a run no longer live: nothing is chosen or recorded", async () => {
    for (const f of [listenerOf({ enabled: false }), listenerOf({ subject: null })]) {
      await f.listener.handle(EVENT);
      expect(f.choose).not.toHaveBeenCalled();
      expect(f.record).not.toHaveBeenCalled();
    }
  });

  it("R-12: the root finds the run already switched (its own state): nothing is recorded, no notice; asked again, again the root decides", async () => {
    const f = listenerOf({ outcomes: [{ kind: "already_switched" }, { kind: "already_switched" }] });
    await f.listener.handle(EVENT);
    await f.listener.handle({ ...EVENT, at: "2026-11-25T06:43:01.000Z" });
    expect(f.switchAgentRuntime).toHaveBeenCalledTimes(2);
    expect(f.record).not.toHaveBeenCalled();
    expect(f.showNotice).not.toHaveBeenCalled();
  });
});
