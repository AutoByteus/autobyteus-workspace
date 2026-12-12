import { describe, expect, it, vi } from "vitest";
import { ApplicationAgentTargetError } from "@autobyteus/application-sdk-contracts";
import { ApplicationAgentConversationMapper } from "../../../src/application-agent-communication/services/application-agent-conversation-mapper.js";
import { ApplicationAgentConversationService } from "../../../src/application-agent-communication/services/application-agent-conversation-service.js";
import { APPLICATION_AGENT_EVENT_TEXT_LIMIT } from "../../../src/application-communication-limits.js";
import type { HistoricalReplayEvent } from "../../../src/run-history/projection/historical-replay-event-types.js";
import { HistoryCursorExpiredError, type HistoryRead } from "../../../src/run-history/projection/history-window.js";

const message = (eventId: string, turnGroupId: string, role: string, content: string | null, extra: object = {}) =>
  ({ eventId, turnGroupId, kind: "message", role, content, media: null, ts: 1797066001, ...extra }) as HistoricalReplayEvent;
const tool = (eventId: string, turnGroupId: string, status: string, extra: object = {}) => ({
  eventId, turnGroupId, kind: "tool", invocationId: `call-${eventId}`, toolName: "search_tavily",
  toolArgs: { query: "agency scheduling" }, toolResult: null, toolError: null, content: null, media: null, ts: null,
  activityType: "tool_call", status, logs: [], detailLevel: "full", ...extra,
}) as HistoricalReplayEvent;

const history: HistoricalReplayEvent[] = [
  { eventId: "si", kind: "system_instruction", activityId: "a", content: "You are…", ts: 1 } as HistoricalReplayEvent,
  message("e1", "t1", "user", "The user's request: cal.com"),
  message("e1b", "t1", "user", "From the coordinator", { senderId: "agent-2" }),
  { eventId: "r1", turnGroupId: "t1", kind: "reasoning", content: "thinking", media: null, ts: null } as HistoricalReplayEvent,
  tool("e2", "t1", "success"),
  tool("e3", "t1", "error", { toolError: "NOT_RUNNING" }),
  tool("e4", "t1", "denied", { toolError: "Denied." }),
  tool("e5", "t1", "executing"),
  message("e6", "t1", "assistant", "Found 8 leads"),
  message("e6b", "t1", "assistant", ""),
  { eventId: "f1", turnGroupId: "t2", kind: "turn_failure", turnId: "turn-2", code: "X", message: "Codex isn't signed in.",
    errorKind: null, runtimeKind: "codex", llmModelIdentifier: "m", ts: 1797066060 } as HistoricalReplayEvent,
  tool("e7", "t3", "executing"),
];

describe("ApplicationAgentConversationMapper (autobyteus-789 contract B)", () => {
  const mapper = new ApplicationAgentConversationMapper();

  it("maps a person's messages, replies, tool calls and turn failures, oldest first, and leaves out the rest", () => {
    const entries = mapper.toEntries({ replay: history, earlier: null }, { working: true, newest: true });
    expect(entries.map((entry) => [entry.kind, entry.entryId])).toEqual([
      ["USER_MESSAGE", "e1"], ["TOOL_CALL", "e2"], ["TOOL_CALL", "e3"], ["TOOL_CALL", "e4"], ["TOOL_CALL", "e5"],
      ["AGENT_TEXT", "e6"], ["TURN_FAILURE", "f1"], ["TOOL_CALL", "e7"],
    ]);
    expect(entries[0]).toEqual({ kind: "USER_MESSAGE", entryId: "e1", turnId: "t1", at: "2026-12-12T09:00:01.000Z",
      text: "The user's request: cal.com" });
    expect(entries[1]).toEqual({ kind: "TOOL_CALL", entryId: "e2", turnId: "t1", at: null, invocationId: "call-e2",
      toolName: "search_tavily", arguments: { query: "agency scheduling" }, outcome: "SUCCEEDED", error: null });
    expect(entries.slice(2, 5).map((entry) => entry.kind === "TOOL_CALL" && [entry.outcome, entry.error])).toEqual([
      ["FAILED", "NOT_RUNNING"], ["DENIED", "Denied."], ["INTERRUPTED", null],
    ]);
    expect(entries[6]).toMatchObject({ kind: "TURN_FAILURE", message: "Codex isn't signed in.", turnId: "t2" });
    expect(entries[7]).toMatchObject({ kind: "TOOL_CALL", outcome: "RUNNING" });
  });

  it("shows an unfinished call as RUNNING only in the current turn of a working run's newest page", () => {
    const read: HistoryRead = { replay: history, earlier: null };
    const last = (working: boolean, newest: boolean) => mapper.toEntries(read, { working, newest }).at(-1);
    expect(last(false, true)).toMatchObject({ outcome: "INTERRUPTED" });
    expect(last(true, false)).toMatchObject({ outcome: "INTERRUPTED" });
  });

  it("uses the event size rule for arguments", () => {
    const large = tool("big", "t1", "success", { toolArgs: { text: "x".repeat(APPLICATION_AGENT_EVENT_TEXT_LIMIT) } });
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
