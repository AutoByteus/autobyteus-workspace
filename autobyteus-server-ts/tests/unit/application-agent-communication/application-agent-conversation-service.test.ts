import { describe, expect, it, vi } from "vitest";
import { ApplicationAgentTargetError } from "@autobyteus/application-sdk-contracts";
import { ApplicationAgentConversationMapper } from "../../../src/application-agent-communication/services/application-agent-conversation-mapper.js";
import { ApplicationAgentConversationModelNames } from "../../../src/application-agent-communication/services/application-agent-conversation-model-names.js";
import { ApplicationAgentConversationService } from "../../../src/application-agent-communication/services/application-agent-conversation-service.js";
import { APPLICATION_AGENT_EVENT_TEXT_LIMIT } from "../../../src/application-communication-limits.js";
import type { HistoricalReplayEvent } from "../../../src/run-history/projection/historical-replay-event-types.js";
import {
  HISTORY_WINDOW_ROWS,
  HistoryCursorExpiredError,
  readHistoryByTurns,
  type HistoryRead,
} from "../../../src/run-history/projection/history-window.js";
import { buildReplayTurnGroupId } from "../../../src/run-history/projection/historical-replay-event-identity.js";

/** Real replay turn groups (`buildReplayTurnGroupId`), as the history projection stores them. */
const T1 = buildReplayTurnGroupId("t1", "e1");
const T2 = buildReplayTurnGroupId("turn-2", "f1");
const T3 = buildReplayTurnGroupId("t3", "e7");

const message = (eventId: string, turnGroupId: string, role: string, content: string | null, extra: object = {}) =>
  ({ eventId, turnGroupId, kind: "message", role, content, media: null, ts: 1797066001, ...extra }) as HistoricalReplayEvent;
const tool = (eventId: string, turnGroupId: string, status: string, extra: object = {}) => ({
  eventId, turnGroupId, kind: "tool", invocationId: `call-${eventId}`, toolName: "search_tavily",
  toolArgs: { query: "agency scheduling" }, toolResult: null, toolError: null, content: null, media: null, ts: null,
  activityType: "tool_call", status, logs: [], detailLevel: "full", ...extra,
}) as HistoricalReplayEvent;

const history: HistoricalReplayEvent[] = [
  { eventId: "si", kind: "system_instruction", activityId: "a", content: "You are…", ts: 1 } as HistoricalReplayEvent,
  message("e1", T1, "user", "The user's request: cal.com"),
  message("e1b", T1, "user", "From the coordinator", { senderId: "agent-2" }),
  { eventId: "r1", turnGroupId: T1, kind: "reasoning", content: "thinking", media: null, ts: null } as HistoricalReplayEvent,
  tool("e2", T1, "success"),
  tool("e3", T1, "error", { toolError: "NOT_RUNNING" }),
  tool("e4", T1, "denied", { toolError: "Denied." }),
  tool("e5", T1, "executing"),
  message("e6", T1, "assistant", "Found 8 leads"),
  message("e6b", T1, "assistant", ""),
  { eventId: "f1", turnGroupId: T2, kind: "turn_failure", turnId: "turn-2", code: "X", message: "Codex isn't signed in.",
    errorKind: null, runtimeKind: "codex", llmModelIdentifier: "m", ts: 1797066060 } as HistoricalReplayEvent,
  tool("e7", T3, "executing"),
];

describe("ApplicationAgentConversationMapper (autobyteus-789 contract B)", () => {
  const mapper = new ApplicationAgentConversationMapper();

  it("maps a person's messages, replies, tool calls and turn failures, oldest first, and leaves out the rest", () => {
    const entries = mapper.toEntries({ replay: history, earlier: null }, { working: true, newest: true });
    expect(entries.map((entry) => [entry.kind, entry.entryId])).toEqual([
      ["USER_MESSAGE", "e1"], ["TOOL_CALL", "e2"], ["TOOL_CALL", "e3"], ["TOOL_CALL", "e4"], ["TOOL_CALL", "e5"],
      ["AGENT_TEXT", "e6"], ["TURN_FAILURE", "f1"], ["TOOL_CALL", "e7"],
    ]);
    expect(entries[0]).toEqual({ kind: "USER_MESSAGE", entryId: "e1", turnId: T1, at: "2026-12-12T09:00:01.000Z",
      text: "The user's request: cal.com" });
    expect(entries[1]).toEqual({ kind: "TOOL_CALL", entryId: "e2", turnId: T1, at: null, invocationId: "call-e2",
      toolName: "search_tavily", arguments: { query: "agency scheduling" }, outcome: "SUCCEEDED", error: null });
    expect(entries.slice(2, 5).map((entry) => entry.kind === "TOOL_CALL" && [entry.outcome, entry.error])).toEqual([
      ["FAILED", "NOT_RUNNING"], ["DENIED", "Denied."], ["INTERRUPTED", null],
    ]);
    expect(entries[6]).toMatchObject({ kind: "TURN_FAILURE", message: "Codex isn't signed in.", turnId: T2 });
    expect(entries[7]).toMatchObject({ kind: "TOOL_CALL", outcome: "RUNNING" });
  });

  it("shows an unfinished call as RUNNING only in the current turn of a working run's newest page", () => {
    const read: HistoryRead = { replay: history, earlier: null };
    const last = (working: boolean, newest: boolean) => mapper.toEntries(read, { working, newest }).at(-1);
    expect(last(false, true)).toMatchObject({ outcome: "INTERRUPTED" });
    expect(last(true, false)).toMatchObject({ outcome: "INTERRUPTED" });
  });

  it("uses the event size rule for arguments", () => {
    const large = tool("big", T1, "success", { toolArgs: { text: "x".repeat(APPLICATION_AGENT_EVENT_TEXT_LIMIT) } });
    expect(mapper.toEntries({ replay: [large], earlier: null }, { working: false, newest: true })[0])
      .toMatchObject({ arguments: null });
  });

  it("wraps the history cursor with the page's first turn, and reads it back", () => {
    expect(mapper.toCursor({ replay: history, earlier: null })).toBeNull();
    const cursor = mapper.toCursor({ replay: history, earlier: "history-cursor" })!;
    expect(cursor).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(mapper.fromCursor(cursor)).toEqual({ before: "history-cursor", beforeTurnId: "t1" });
    expect(() => mapper.fromCursor("not-a-cursor")).toThrow(HistoryCursorExpiredError);
  });

  it("gives no earlier page when the page's first rows have no turn", () => {
    const ungrouped = message("u1", buildReplayTurnGroupId(null, "u1"), "user", "hello");
    expect(mapper.toCursor({ replay: [ungrouped, ...history.slice(1)], earlier: "history-cursor" })).toBeNull();
  });

  it("reads the newest page and then the page before it through the history window (CRR-003 CR-003)", () => {
    const turns = Array.from({ length: 3 }, (_, turn) => Array.from({ length: HISTORY_WINDOW_ROWS }, (_unused, row) =>
      message(`m${turn}-${row}`, buildReplayTurnGroupId(`turn-${turn}`, `m${turn}-${row}`), "user", `turn ${turn} row ${row}`)));
    const replay = turns.flat();
    const subject = { agentRunId: "run-1", root: null };
    const generation = { device: "1", inode: "2", manifestGeneration: "3" };

    const newest = readHistoryByTurns({ replay, subject, generation });
    expect(newest.replay[0]?.eventId).toBe("m2-0");
    const cursor = mapper.toCursor(newest)!;
    expect(mapper.fromCursor(cursor).beforeTurnId).toBe("turn-2");

    const earlier = readHistoryByTurns({ replay, subject, generation, page: mapper.fromCursor(cursor) });
    expect(earlier.replay.map((event) => event.eventId)).toEqual(turns[1]!.map((event) => event.eventId));
    const first = readHistoryByTurns({ replay, subject, generation, page: mapper.fromCursor(mapper.toCursor(earlier)!) });
    expect(first.replay[0]?.eventId).toBe("m0-0");
    expect(mapper.toCursor(first)).toBeNull();
  });
});

describe("ApplicationAgentConversationService", () => {
  const agentBinding = (status: string) => ({
    bindingId: "b1", status, runtime: { subject: "AGENT_RUN", agentRunId: "run-1", definitionId: "d", members: [] },
  });
  const teamBinding = {
    bindingId: "b2", status: "ATTACHED",
    runtime: { subject: "TEAM_RUN", teamRunId: "team-1", definitionId: "d",
      members: [{ memberAddress: "/lead", displayName: "Lead", agentRunId: "member-1" }] },
  };
  const setup = (binding: object | null, working = false) => {
    const host = {
      getRunBinding: vi.fn(async () => binding),
      isBindingWorking: vi.fn(() => working),
      reopenRunBinding: vi.fn(async () => ({ status: "ATTACHED" })),
      interruptRun: vi.fn(async () => undefined),
    };
    const historyPort = {
      agentRunHistory: vi.fn(async () => ({ replay: history, earlier: "older" })),
      teamMemberHistory: vi.fn(async () => ({ replay: history.slice(0, 2), earlier: null })),
    };
    const service = new ApplicationAgentConversationService({
      host: host as never, history: historyPort, mapper: new ApplicationAgentConversationMapper(),
      // The version-1 read asks none of the switching facts.
      runs: {} as never, modelNames: {} as never, resetsAtOf: async () => null,
    });
    return { host, historyPort, service };
  };

  it("reads the newest page of the app's ended agent conversation", async () => {
    const { service, historyPort, host } = setup(agentBinding("TERMINATED"), true);
    const page = await service.read("app", { bindingId: "b1", memberAddress: null });
    expect(historyPort.agentRunHistory).toHaveBeenCalledWith("run-1", null);
    expect(host.isBindingWorking).not.toHaveBeenCalled();
    expect(page).toMatchObject({ address: { bindingId: "b1", memberAddress: null }, working: false, ended: true });
    expect(page.entries).toHaveLength(8);
    expect(page.earlier).not.toBeNull();
  });

  it("reads a FAILED binding's conversation as not ended: it takes a message (autobyteus-98)", async () => {
    const { service } = setup(agentBinding("FAILED"), true);
    await expect(service.read("app", { bindingId: "b1", memberAddress: null })).resolves.toMatchObject({ working: true, ended: false });
  });

  it("reads the page before a cursor, and a live binding's working fact", async () => {
    const { service, historyPort } = setup(agentBinding("ATTACHED"), true);
    const first = await service.read("app", { bindingId: "b1", memberAddress: null });
    expect(first).toMatchObject({ working: true, ended: false });
    await service.read("app", { bindingId: "b1", memberAddress: null }, { before: first.earlier });
    expect(historyPort.agentRunHistory).toHaveBeenLastCalledWith("run-1", { before: "older", beforeTurnId: "t1" });
  });

  it("reads one member of a team conversation and refuses a team address without a known member", async () => {
    const { service, historyPort } = setup(teamBinding);
    await service.read("app", { bindingId: "b2", memberAddress: "/lead" });
    expect(historyPort.teamMemberHistory).toHaveBeenCalledWith("team-1", "member-1", null);
    await expect(service.read("app", { bindingId: "b2", memberAddress: null }))
      .rejects.toMatchObject({ code: "INVALID_TARGET" });
    await expect(service.read("app", { bindingId: "b2", memberAddress: "/other" }))
      .rejects.toMatchObject({ code: "INVALID_TARGET" });
  });

  it("refuses a binding the app does not have, an orphaned one, and a member on an agent conversation", async () => {
    await expect(setup(null).service.read("app", { bindingId: "x", memberAddress: null }))
      .rejects.toBeInstanceOf(ApplicationAgentTargetError);
    await expect(setup(agentBinding("ORPHANED")).service.read("app", { bindingId: "b1", memberAddress: null }))
      .rejects.toMatchObject({ code: "TARGET_NOT_AVAILABLE" });
    await expect(setup(agentBinding("ATTACHED")).service.read("app", { bindingId: "b1", memberAddress: "/lead" }))
      .rejects.toMatchObject({ code: "INVALID_TARGET" });
  });

  it("forwards the page's reopen and interrupt to the host", async () => {
    const { service, host } = setup(agentBinding("TERMINATED"));
    await expect(service.reopen("app", { bindingId: "b1", memberAddress: null })).resolves.toEqual({ status: "ATTACHED" });
    expect(host.reopenRunBinding).toHaveBeenCalledWith("app", "b1");
    await service.interrupt("app", { bindingId: "b1", memberAddress: null });
    expect(host.interruptRun).toHaveBeenCalledWith("app", { bindingId: "b1", memberAddress: null });
  });
});

const notice = (eventId: string, turnGroupId: string, senderId: string, content: string) =>
  ({ eventId, turnGroupId, kind: "system_task_notification", senderId, content, messageId: null, ts: 1797066070 }) as HistoricalReplayEvent;
const failure = (eventId: string, turnGroupId: string, turnId: string, errorKind: "usage_limit" | null) => ({
  eventId, turnGroupId, kind: "turn_failure", turnId, code: "X", message: "You've hit your usage limit.", errorKind,
  runtimeKind: "codex_app_server", llmModelIdentifier: "gpt-a", ts: 1797066060,
}) as HistoricalReplayEvent;

describe("ApplicationAgentConversationService version-2 read (autobyteus-844 contract A)", () => {
  const CONTINUE = "Continue the task where it was left off.";
  const switched: HistoricalReplayEvent[] = [
    message("u1", T1, "user", "Find 5 leads"),
    failure("f1", T1, "t1", null),
    notice("n1", T2, "system.runtime_handover", "Model changed from gpt-a to gpt-b."),
    notice("n2", T2, "system.failed_turn_continue", CONTINUE),
    notice("n3", T2, "system.usage_limit", CONTINUE),
    notice("n4", T2, "system.usage_limit", "Usage limits reached: Codex for about an hour. No other runtime can run now."),
    notice("n5", T2, "system.task_delegation", "New task"),
    failure("f2", T2, "turn-2", "usage_limit"),
  ];

  const setup = (options: Readonly<{ openTurnId?: string | null; earlier?: string | null; facts?: object | null }> = {}) => {
    const host = {
      getRunBinding: vi.fn(async () => ({
        bindingId: "b1", status: "ATTACHED", runtime: { subject: "AGENT_RUN", agentRunId: "run-1", definitionId: "d", members: [] },
      })),
      isBindingWorking: vi.fn(() => false),
    };
    const runs = {
      factsOf: vi.fn(async () => (options.facts === undefined
        ? { runtimeKind: "codex_app_server", llmModelIdentifier: "gpt-a", llmConfig: { reasoning_effort: "low" } }
        : options.facts) as never),
      continuableTurnOf: vi.fn(async () => (options.openTurnId === undefined ? "turn-2" : options.openTurnId)),
    };
    const modelNames = { of: vi.fn(async () => "GPT A") };
    const resetsAtOf = vi.fn(async () => "2026-12-19T11:26:00.000Z");
    const service = new ApplicationAgentConversationService({
      host: host as never,
      history: { agentRunHistory: async () => ({ replay: switched, earlier: options.earlier ?? null }), teamMemberHistory: async () => ({ replay: [], earlier: null }) },
      mapper: new ApplicationAgentConversationMapper(), runs, modelNames, resetsAtOf,
    });
    return { service, runs, resetsAtOf, modelNames };
  };
  const address = { bindingId: "b1", memberAddress: null };

  it("adds the conversation's model, each failure's facts and the two platform notices", async () => {
    const { service, resetsAtOf, runs } = setup();
    const page = await service.readWithSwitching("app", address);
    expect(page).toMatchObject({ version: 2, working: false, ended: false });
    expect(page.model).toEqual({ runtimeKind: "codex_app_server", llmModelIdentifier: "gpt-a", llmConfig: { reasoning_effort: "low" },
      runtimeName: "Codex App Server", modelName: "GPT A" });
    expect(page.entries.map((entry) => entry.kind === "NOTICE" ? [entry.entryId, entry.notice, entry.text] : [entry.entryId, entry.kind])).toEqual([
      ["u1", "USER_MESSAGE"], ["f1", "TURN_FAILURE"],
      ["n1", "MODEL_CHANGED", "Model changed from gpt-a to gpt-b."], ["n2", "CONTINUED", ""], ["n3", "CONTINUED", ""],
      ["f2", "TURN_FAILURE"],
    ]);
    const failures = page.entries.flatMap((entry) => entry.kind === "TURN_FAILURE" ? [entry.failure] : []);
    expect(failures).toEqual([
      { runtimeKind: "codex_app_server", llmModelIdentifier: "gpt-a", runtimeName: "Codex App Server", usageLimit: false, resetsAt: null, continuable: false },
      { runtimeKind: "codex_app_server", llmModelIdentifier: "gpt-a", runtimeName: "Codex App Server", usageLimit: true, resetsAt: "2026-12-19T11:26:00.000Z", continuable: true },
    ]);
    expect(resetsAtOf).toHaveBeenCalledExactlyOnceWith("codex_app_server", "gpt-a");
    expect(runs.continuableTurnOf).toHaveBeenCalledWith({ agentRunId: "run-1" });
  });

  it("reads no reset time when no usage-limit failure is open, and none for an earlier page", async () => {
    const closed = setup({ openTurnId: null });
    const page = await closed.service.readWithSwitching("app", address);
    expect(page.entries.some((entry) => entry.kind === "TURN_FAILURE" && entry.failure.continuable)).toBe(false);
    expect(closed.resetsAtOf).not.toHaveBeenCalled();

    const other = setup({ openTurnId: "t1" });
    await other.service.readWithSwitching("app", address);
    expect(other.resetsAtOf).not.toHaveBeenCalled();

    const paged = setup({ earlier: "older" });
    const first = await paged.service.readWithSwitching("app", address);
    paged.resetsAtOf.mockClear();
    await paged.service.readWithSwitching("app", address, { before: first.earlier });
    expect(paged.resetsAtOf).not.toHaveBeenCalled();
  });

  it("answers no model for a run without a record, and leaves version 1 as it was", async () => {
    const gone = setup({ facts: null, openTurnId: null });
    await expect(gone.service.readWithSwitching("app", address)).resolves.toMatchObject({ version: 2, model: null });
    const { service, runs } = setup();
    const page = await service.read("app", address);
    expect(Object.keys(page).sort()).toEqual(["address", "earlier", "ended", "entries", "working"]);
    expect(page.entries.map((entry) => entry.kind)).toEqual(["USER_MESSAGE", "TURN_FAILURE", "TURN_FAILURE"]);
    expect(Object.keys(page.entries[2]!).sort()).toEqual(["at", "entryId", "kind", "message", "turnId"]);
    expect(runs.factsOf).not.toHaveBeenCalled();
  });
});

describe("ApplicationAgentConversationModelNames", () => {
  it("answers the catalog's name, reading it once", async () => {
    const catalog = { resolveExactCurrentLlmModel: vi.fn(async () => ({ display_name: "GPT A" }) as never) };
    const names = new ApplicationAgentConversationModelNames(catalog);
    await expect(names.of("codex_app_server", "gpt-a")).resolves.toBe("GPT A");
    await expect(names.of("codex_app_server", "gpt-a")).resolves.toBe("GPT A");
    expect(catalog.resolveExactCurrentLlmModel).toHaveBeenCalledTimes(1);
  });

  it("answers the identifier when the model is not listed, the list fails, or it is too slow", async () => {
    const catalog = { resolveExactCurrentLlmModel: vi.fn(async () => null) };
    await expect(new ApplicationAgentConversationModelNames(catalog).of("autobyteus", "qwen3")).resolves.toBe("qwen3");
    catalog.resolveExactCurrentLlmModel.mockRejectedValueOnce(new Error("Codex isn't signed in."));
    await expect(new ApplicationAgentConversationModelNames(catalog).of("codex_app_server", "gpt-a")).resolves.toBe("gpt-a");
    const slow = { resolveExactCurrentLlmModel: vi.fn(() => new Promise<never>(() => undefined)) };
    await expect(new ApplicationAgentConversationModelNames(slow, 5).of("codex_app_server", "gpt-a")).resolves.toBe("gpt-a");
  });
});
