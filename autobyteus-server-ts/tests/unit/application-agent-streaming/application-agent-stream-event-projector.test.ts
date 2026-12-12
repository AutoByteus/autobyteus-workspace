import { describe, expect, it } from "vitest";
import { AgentRunEventType, type AgentRunEvent } from "../../../src/agent-execution/domain/agent-run-event.js";
import {
  ApplicationAgentStreamEventProjector,
  ApplicationAgentStreamProjectionError,
} from "../../../src/application-agent-streaming/services/application-agent-stream-event-projector.js";
import { APPLICATION_AGENT_EVENT_TEXT_LIMIT } from "../../../src/application-communication-limits.js";
import { AgentRunEventMessageMapper } from "../../../src/services/agent-streaming/agent-run-event-message-mapper.js";
import { normalizeCodexAgentToolsToolNameForEvent } from "../../../src/agent-execution/backends/codex/agent-tools-mcp/codex-agent-tools-mcp-materializer.js";

const projector = new ApplicationAgentStreamEventProjector();
const event = (eventType: AgentRunEventType, payload: Record<string, unknown> = {}): AgentRunEvent => ({
  eventType,
  payload,
  runId: "physical-run-secret",
  statusHint: null, occurredAt: 1795452909697,
});

describe("ApplicationAgentStreamEventProjector", () => {
  it.each([
    ["AutoByteus", { id: "segment-1", segment_type: "text", delta: "Hello " }],
    ["Codex", { id: "message-1", segment_type: "text", delta: "\nnext", provider_item_id: "secret" }],
    ["Claude", { id: "content-1", segment_type: "text", delta: " world", provider_block: "secret" }],
  ])("projects real-shaped %s canonical text with exact bytes", (_provider, payload) => {
    expect(projector.project(event(AgentRunEventType.SEGMENT_CONTENT, payload))).toEqual({
      type: "TEXT_DELTA",
      delta: payload.delta,
    });
  });

  it.each([" ", "\n", " \n\t"])("preserves whitespace-only delta %j", (delta) => {
    expect(projector.project(event(AgentRunEventType.SEGMENT_CONTENT, {
      segment_type: "text",
      delta,
    }))).toEqual({ type: "TEXT_DELTA", delta });
  });

  it("drops empty and non-text content without consuming another semantic shape", () => {
    expect(projector.project(event(AgentRunEventType.SEGMENT_CONTENT, {
      segment_type: "text",
      delta: "",
    }))).toBeNull();
    expect(projector.project(event(AgentRunEventType.SEGMENT_CONTENT, {
      segment_type: "reasoning",
      delta: "hidden reasoning",
    }))).toBeNull();
    expect(projector.project(event(AgentRunEventType.SEGMENT_CONTENT, {
      type: "text",
      delta: "provider alias",
    }))).toBeNull();
  });

  it("fails invalid or oversized canonical text for consumer isolation", () => {
    expect(() => projector.project(event(AgentRunEventType.SEGMENT_CONTENT, {
      segment_type: "text",
      delta: 42,
    }))).toThrow(ApplicationAgentStreamProjectionError);
    expect(() => projector.project(event(AgentRunEventType.SEGMENT_CONTENT, {
      segment_type: "text",
      delta: "x".repeat(APPLICATION_AGENT_EVENT_TEXT_LIMIT + 1),
    }))).toThrow(ApplicationAgentStreamProjectionError);
  });

  it.each([
    [AgentRunEventType.TURN_STARTED, { type: "TURN_STARTED" }],
    [AgentRunEventType.TURN_COMPLETED, { type: "TURN_COMPLETED" }],
    [AgentRunEventType.TURN_INTERRUPTED, { type: "TURN_INTERRUPTED" }],
  ])("projects %s to its exact closed event", (eventType, expected) => {
    const actual = projector.project(event(eventType, {
      turnId: "provider-turn-secret",
      reason: "provider-reason-secret",
      code: "LLM_PROVIDER_ERROR",
      message: "provider balance is unavailable",
      provider_status: 402,
      provider_code: "balance_required",
      provider_request_id: "request-secret",
      details: "safe provider details",
      error: { message: "provider-error-secret", stack: "stack-secret" },
    }));
    expect(actual).toEqual(expected);
    expect(JSON.stringify(actual)).not.toContain("secret");
  });

  const turnFailed = (payload: Record<string, unknown> = {}): AgentRunEvent => event(AgentRunEventType.TURN_FAILED, {
    turn_id: "turn-1",
    code: "RATE_LIMITED",
    message: "Provider request limit reached.",
    error_kind: null,
    runtime_kind: "autobyteus",
    llm_model_identifier: "model-secret",
    ...payload,
  });

  it("projects a failed turn to the message-only ERROR, the turn's end (contract A, \"Turn ends\")", () => {
    const actual = projector.project(turnFailed());

    expect(actual).toEqual({ type: "ERROR", message: "Provider request limit reached." });
    expect(JSON.stringify(actual)).not.toContain("secret");
    expect(projector.project(turnFailed({ message: " " }))).toEqual({ type: "ERROR", message: "RATE_LIMITED" });
    expect(() => projector.project(turnFailed({ turn_id: "" }))).toThrow(ApplicationAgentStreamProjectionError);
  });

  it("does not project raw runtime errors: a failed turn reaches the app once, by its TURN_FAILED", () => {
    for (const payload of [
      { error_scope: "turn", error_effect: "terminal", turn_id: "turn-1", code: "RATE_LIMITED", message: "limit" },
      { error_scope: "turn", error_effect: "diagnostic", turn_id: "turn-1", code: "TOOL", message: "note" },
      { code: "RUNTIME", message: "runtime-global" },
    ]) {
      expect(projector.project(event(AgentRunEventType.ERROR, payload))).toBeNull();
    }
    expect(projector.projectTeam({
      eventType: "ERROR",
      statusHint: "ERROR", occurredAt: 1795452909697,
      details: { code: "AUTH_FAILED", message: "rejected", errorScope: "turn", errorEffect: "terminal", turnId: "turn-2" },
    })).toBeNull();
  });

  it("projects a team member's failed turn as the same message-only application variant", () => {
    const actual = projector.projectTeam({
      eventType: "TURN_FAILED",
      statusHint: null, occurredAt: 1795452909697,
      details: {
        turnId: "turn-2",
        code: "AUTH_FAILED",
        message: "The provider rejected the request.",
        errorKind: null,
        runtimeKind: "codex_app_server",
        llmModelIdentifier: "model-secret",
      },
    });

    expect(actual).toEqual({ type: "ERROR", message: "The provider rejected the request." });
    expect(JSON.stringify(actual)).not.toContain("secret");
  });

  it("drops every non-v1 canonical agent event", () => {
    const projectedTypes = new Set<AgentRunEventType>([
      AgentRunEventType.TURN_STARTED,
      AgentRunEventType.SEGMENT_CONTENT,
      AgentRunEventType.TURN_COMPLETED,
      AgentRunEventType.TURN_INTERRUPTED,
      AgentRunEventType.TURN_FAILED,
      AgentRunEventType.TOOL_EXECUTION_STARTED,
      AgentRunEventType.TOOL_EXECUTION_SUCCEEDED,
      AgentRunEventType.TOOL_EXECUTION_FAILED,
      AgentRunEventType.TOOL_EXECUTION_INTERRUPTED,
      AgentRunEventType.TOOL_DENIED,
    ]);
    for (const eventType of Object.values(AgentRunEventType)) {
      if (projectedTypes.has(eventType)) continue;
      expect(projector.project(event(eventType, { providerSecret: "must-not-escape" }))).toBeNull();
    }
  });

  it("keeps native text bytes and completion meaning unchanged while projecting the minimal application shape", () => {
    const nativeMapper = new AgentRunEventMessageMapper();
    const text = event(AgentRunEventType.SEGMENT_CONTENT, {
      id: "segment-1",
      segment_type: "text",
      delta: " exact \n",
    });
    const completed = event(AgentRunEventType.TURN_COMPLETED, { turnId: "turn-1" });

    expect(nativeMapper.map(text)).toMatchObject({
      type: "SEGMENT_CONTENT",
      payload: { segment_type: "text", delta: " exact \n" },
    });
    expect(projector.project(text)).toEqual({ type: "TEXT_DELTA", delta: " exact \n" });
    expect(nativeMapper.map(completed)).toMatchObject({ type: "TURN_COMPLETED" });
    expect(projector.project(completed)).toEqual({ type: "TURN_COMPLETED" });
  });

  describe("tool calls (autobyteus-789 contract A)", () => {
    const call = { invocation_id: "call-1", tool_name: "submit_leads", arguments: { leads: [{ url: "https://x" }] } };

    it("projects a native run's started call with its declared name and arguments", () => {
      expect(projector.project(event(AgentRunEventType.TOOL_EXECUTION_STARTED, { ...call, provider_secret: "secret" })))
        .toEqual({ type: "TOOL_STARTED", invocationId: "call-1", toolName: "submit_leads", arguments: call.arguments });
    });

    it("projects a Codex call under the name the app declared (the converter's normalized MCP name)", () => {
      const toolName = normalizeCodexAgentToolsToolNameForEvent("mcp__autobyteus_agent_tools__submit_leads");
      expect(toolName).toBe("submit_leads");
      expect(projector.project(event(AgentRunEventType.TOOL_EXECUTION_STARTED, { ...call, tool_name: toolName })))
        .toMatchObject({ type: "TOOL_STARTED", toolName: "submit_leads" });
    });

    it.each([
      [AgentRunEventType.TOOL_EXECUTION_SUCCEEDED, { result: { ok: true } }, "SUCCEEDED", null],
      [AgentRunEventType.TOOL_EXECUTION_FAILED, { error: "NOT_RUNNING: the search is not running." }, "FAILED",
        "NOT_RUNNING: the search is not running."],
      [AgentRunEventType.TOOL_EXECUTION_INTERRUPTED, { reason: "interrupted" }, "INTERRUPTED", null],
      [AgentRunEventType.TOOL_DENIED, { reason: "Denied by the user." }, "DENIED", "Denied by the user."],
      [AgentRunEventType.TOOL_DENIED, { reason: "r", error: "Tool not allowed." }, "DENIED", "Tool not allowed."],
    ])("projects %s as TOOL_FINISHED with its outcome and error", (eventType, extra, outcome, error) => {
      expect(projector.project(event(eventType, { ...call, ...extra }))).toEqual({
        type: "TOOL_FINISHED", invocationId: "call-1", toolName: "submit_leads", outcome, error,
      });
    });

    it("projects a team member's tool events from their details", () => {
      const details = { invocationId: "call-2", toolName: "rank_leads", turnId: "t1", arguments: { order: ["a"] } };
      expect(projector.projectTeam({ eventType: "TOOL_EXECUTION_STARTED", statusHint: null, occurredAt: 1, details } as never))
        .toEqual({ type: "TOOL_STARTED", invocationId: "call-2", toolName: "rank_leads", arguments: { order: ["a"] } });
      expect(projector.projectTeam({
        eventType: "TOOL_EXECUTION_FAILED", statusHint: null, occurredAt: 1, details: { ...details, error: "bad order" },
      } as never)).toEqual({ type: "TOOL_FINISHED", invocationId: "call-2", toolName: "rank_leads", outcome: "FAILED", error: "bad order" });
    });

    it("sends null arguments when their JSON is larger than the event text limit, and cuts a large error to it", () => {
      const large = { text: "x".repeat(APPLICATION_AGENT_EVENT_TEXT_LIMIT) };
      expect(projector.project(event(AgentRunEventType.TOOL_EXECUTION_STARTED, { ...call, arguments: large })))
        .toMatchObject({ type: "TOOL_STARTED", arguments: null });
      const finished = projector.project(event(AgentRunEventType.TOOL_EXECUTION_FAILED, {
        ...call, error: "é".repeat(APPLICATION_AGENT_EVENT_TEXT_LIMIT),
      }));
      expect(finished).toMatchObject({ type: "TOOL_FINISHED", outcome: "FAILED" });
      const error = (finished as { error: string }).error;
      expect(Buffer.byteLength(error, "utf8")).toBeLessThanOrEqual(APPLICATION_AGENT_EVENT_TEXT_LIMIT);
      expect(error.endsWith("é")).toBe(true);
    });

    it("drops a call it cannot pair or name, and non-object arguments are null", () => {
      expect(projector.project(event(AgentRunEventType.TOOL_EXECUTION_STARTED, { tool_name: "x" }))).toBeNull();
      expect(projector.project(event(AgentRunEventType.TOOL_EXECUTION_SUCCEEDED, { invocation_id: "c" }))).toBeNull();
      expect(projector.project(event(AgentRunEventType.TOOL_EXECUTION_STARTED, { ...call, arguments: ["a"] })))
        .toMatchObject({ arguments: null });
    });
  });
});
