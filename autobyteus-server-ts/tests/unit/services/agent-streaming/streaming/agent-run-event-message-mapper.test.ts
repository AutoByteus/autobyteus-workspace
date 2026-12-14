import { describe, expect, it } from "vitest";
import { AgentRunEventMessageMapper } from "../../../../../src/services/agent-streaming/agent-run-event-message-mapper.js";
import { AgentRunEventType } from "../../../../../src/agent-execution/domain/agent-run-event.js";
import { ServerMessageType } from "../../../../../src/services/agent-streaming/models.js";

describe("AgentRunEventMessageMapper", () => {
  it("maps the canonical system instruction event without altering its raw identity or content", () => {
    const mapper = new AgentRunEventMessageMapper();
    const content = "  exact system prompt\n\nwith spacing  ";

    const message = mapper.map({
      eventType: AgentRunEventType.SYSTEM_INSTRUCTIONS_SUPPLIED,
      runId: "run-1",
      payload: { trace_id: "raw-system-id", content, ts: 12.5 },
      statusHint: null, occurredAt: 1795452909697,
    });

    expect(message).toEqual({
      type: ServerMessageType.SYSTEM_INSTRUCTIONS_SUPPLIED,
      payload: { trace_id: "raw-system-id", content, ts: 12.5 },
    });
  });

  it("maps compaction status events to the compaction websocket message type", () => {
    const mapper = new AgentRunEventMessageMapper();

    const message = mapper.map({
      eventType: AgentRunEventType.COMPACTION_STATUS,
      runId: "run-1",
      payload: {
        phase: "started",
        turnId: " turn-1 ",
        compaction_operation_id: "operation-1",
        requested_turn_id: "turn-0",
        execution_turn_id: "turn-1",
        selected_block_count: 3,
        compacted_block_count: 2,
        compaction_model_identifier: "compaction-model",
      },
      statusHint: null, occurredAt: 1795452909697,
    });

    expect(message.type).toBe(ServerMessageType.COMPACTION_STATUS);
    expect(message.payload).toEqual({
      phase: "started",
      turnId: " turn-1 ",
      turn_id: "turn-1",
      compaction_operation_id: "operation-1",
      requested_turn_id: "turn-0",
      execution_turn_id: "turn-1",
      selected_block_count: 3,
      compacted_block_count: 2,
      compaction_model_identifier: "compaction-model",
      // The run's time of the event (autobyteus-628 D-3).
      occurred_at: "2026-11-23T16:55:09.697Z",
    });
  });

  it("preserves provider compaction boundary payload fields on standalone websocket messages", () => {
    const mapper = new AgentRunEventMessageMapper();

    const message = mapper.map({
      eventType: AgentRunEventType.COMPACTION_STATUS,
      runId: "run-1",
      payload: {
        kind: "provider_compaction_boundary",
        status: "compacted",
        turnId: " turn-provider ",
        runtime_kind: "codex_app_server",
        provider: "codex",
        source_surface: "codex.context_compaction_completed",
        boundary_key: "codex:thread-1:context-item-1",
        provider_thread_id: "thread-1",
        provider_event_id: "context-item-1",
        rotation_eligible: true,
        semantic_compaction: false,
      },
      statusHint: null, occurredAt: 1795452909697,
    });

    expect(message.type).toBe(ServerMessageType.COMPACTION_STATUS);
    expect(message.payload).toEqual(expect.objectContaining({
      kind: "provider_compaction_boundary",
      status: "compacted",
      turnId: " turn-provider ",
      turn_id: "turn-provider",
      runtime_kind: "codex_app_server",
      provider: "codex",
      source_surface: "codex.context_compaction_completed",
      boundary_key: "codex:thread-1:context-item-1",
      provider_thread_id: "thread-1",
      provider_event_id: "context-item-1",
      rotation_eligible: true,
      semantic_compaction: false,
    }));
  });

  it("maps an input's rows in their turn: the person's row timed, the agent's row without what the runtime read (autobyteus-688 C-3)", () => {
    const mapper = new AgentRunEventMessageMapper();
    const user = mapper.map({ eventType: AgentRunEventType.USER_MESSAGE, runId: "run-1", statusHint: null, occurredAt: 1795452909697,
      payload: { turn_id: "turn-1", message_id: "m-1", dedupe_key: "d-1", content: "Hello", context_file_paths: [], image_urls: [], sender_peer_node: null } });
    expect(user.type).toBe(ServerMessageType.USER_MESSAGE);
    expect(user.payload).toEqual({ turn_id: "turn-1", message_id: "m-1", dedupe_key: "d-1", content: "Hello", context_file_paths: [],
      image_urls: [], sender_peer_node: null, occurred_at: "2026-11-23T16:55:09.697Z" });

    const agent = mapper.map({ eventType: AgentRunEventType.INTER_AGENT_MESSAGE, runId: "run-1", statusHint: null, occurredAt: 1795452909697,
      payload: { turn_id: "turn-2", message_id: "m-2", sender_agent_id: "sender-run", content: "Review this.", recorded_content: "<envelope>Review this.</envelope>" } });
    expect(agent.type).toBe(ServerMessageType.INTER_AGENT_MESSAGE);
    expect(agent.payload).toMatchObject({ turn_id: "turn-2", message_id: "m-2", content: "Review this." });
    expect(agent.payload).not.toHaveProperty("recorded_content");
  });

  it.each([
    [
      AgentRunEventType.SEGMENT_START,
      ServerMessageType.SEGMENT_START,
      { segment_type: "text", metadata: { source: "llm" } },
      { segment_type: "text", metadata: { source: "llm" } },
    ],
    [
      AgentRunEventType.SEGMENT_CONTENT,
      ServerMessageType.SEGMENT_CONTENT,
      { segment_type: "text", delta: "hello" },
      { segment_type: "text", delta: "hello" },
    ],
    [
      AgentRunEventType.SEGMENT_END,
      ServerMessageType.SEGMENT_END,
      { interrupted: true, reason: "user_interrupt", metadata: { tool_name: "search_web" } },
      {
        metadata: { tool_name: "search_web" },
        interrupted: true,
        reason: "user_interrupt",
        failed: false,
        error: null,
      },
    ],
  ])("projects current exact %s segment payloads", (eventType, messageType, inputPayload, outputPayload) => {
    const mapper = new AgentRunEventMessageMapper();

    const message = mapper.map({
      eventType,
      runId: "run-1",
      payload: {
        id: "seg-1",
        turn_id: "turn-segment-1",
        ...inputPayload,
      },
      statusHint: null, occurredAt: 1795452909697,
    });

    expect(message.type).toBe(messageType);
    expect(message.payload).toEqual({
      id: "seg-1",
      turn_id: "turn-segment-1",
      ...outputPayload,
      // The run's time of the event, on the messages that create a row (autobyteus-628 D-3); not on SEGMENT_END.
      ...(messageType === ServerMessageType.SEGMENT_END ? {} : { occurred_at: "2026-11-23T16:55:09.697Z" }),
    });
    expect(message.payload).not.toHaveProperty("turnId");
  });
});
