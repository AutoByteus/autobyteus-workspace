import { describe, expect, it } from "vitest";
import {
  normalizeRawTraceRecords,
  toMemoryTraceEvent,
} from "../../../src/agent-memory/services/raw-trace-record-normalizer.js";

const base = {
  id: "rt-1", trace_type: "tool_call", turn_id: "turn-1", seq: 1, ts: 1,
  source_event: "test", tool_call_id: "call-1", tool_name: "tool", tool_args: {},
};

describe("raw trace record normalizer outcome presence", () => {
  it("only keeps an object on a system notification, never on a user trace", () => {
    const notice = { ...base, trace_type: "system_task_notification", sender_id: "system.usage_limit" };
    const details = { kind: "sample", nested: { value: true } };
    expect(toMemoryTraceEvent({ ...notice, details })).toMatchObject({ details });
    for (const invalid of [undefined, null, [], "bad", 1]) {
      expect(toMemoryTraceEvent({ ...notice, details: invalid })).not.toHaveProperty("details");
    }
    expect(toMemoryTraceEvent({ ...base, trace_type: "user", details })).not.toHaveProperty("details");
  });

  it("isolates malformed run rows and preserves strict run/turn scope", () => {
    const events = normalizeRawTraceRecords([
      { ...base, content: "turn", ts: 2 },
      {
        id: "system-1", ts: 1, trace_type: "system_instruction", content: "  exact\ntext  ",
        source_event: "SYSTEM_INSTRUCTIONS_SUPPLIED",
      },
      {
        id: "bad-system", ts: 3, trace_type: "system_instruction", content: "bad",
        source_event: "SYSTEM_INSTRUCTIONS_SUPPLIED", extra: true,
      },
    ]);

    expect(events).toEqual([
      {
        scope: "run", id: "system-1", traceType: "system_instruction",
        sourceEvent: "SYSTEM_INSTRUCTIONS_SUPPLIED", content: "  exact\ntext  ",
        turnId: null, seq: null, ts: 1,
      },
      expect.objectContaining({ scope: "turn", id: "rt-1", turnId: "turn-1", seq: 1, ts: 2 }),
    ]);
  });

  it("normalizes only the production RawTraceMedia keys", () => {
    const event = toMemoryTraceEvent({
      ...base,
      media: {
        images: ["images/proof.png", ""],
        image: ["singular-is-not-the-contract.png"],
        audio: ["audio/proof.mp3"],
        video: ["video/proof.mp4"],
      },
    });
    expect(event.media).toEqual({
      images: ["images/proof.png"],
      audio: ["audio/proof.mp3"],
      video: ["video/proof.mp4"],
    });
  });

  it("preserves physical order for every tie group containing a run-scoped row", () => {
    const events = normalizeRawTraceRecords([
      { ...base, id: "turn-z", turn_id: "turn-z", content: "before", ts: 5 },
      {
        id: "system-1", ts: 5, trace_type: "system_instruction", content: "prompt",
        source_event: "SYSTEM_INSTRUCTIONS_SUPPLIED",
      },
      { ...base, id: "turn-a", turn_id: "turn-a", content: "after", ts: 5 },
    ]);

    expect(events.map((event) => event.id)).toEqual(["turn-z", "system-1", "turn-a"]);
  });

  it("preserves absent historical outcome properties", () => {
    const event = toMemoryTraceEvent(base);
    expect(Object.prototype.hasOwnProperty.call(event, "toolResult")).toBe(false);
    expect(Object.prototype.hasOwnProperty.call(event, "toolError")).toBe(false);
  });

  it("preserves explicit null outcome properties", () => {
    const event = toMemoryTraceEvent({ ...base, tool_result: null, tool_error: null });
    expect(event).toHaveProperty("toolResult", null);
    expect(event).toHaveProperty("toolError", null);
  });
});


it('retains normalized optional accepted keys only for user traces', () => {
  expect(toMemoryTraceEvent({ ...base, trace_type: 'user', message_id: ' A ', dedupe_key: ' token ', sender_id: 'exact sender' })).toMatchObject({
    messageId: 'A', dedupeKey: 'token', senderId: 'exact sender', id: 'rt-1', turnId: 'turn-1',
  });
  for (const trace_type of ['assistant', 'tool_call', 'reasoning']) {
    const event = toMemoryTraceEvent({ ...base, trace_type, message_id: 'A', dedupe_key: 'token' });
    expect(event).not.toHaveProperty('messageId'); expect(event).not.toHaveProperty('dedupeKey');
  }
  for (const value of [undefined, null, '', '  ', 1, {}]) {
    const event = toMemoryTraceEvent({ ...base, trace_type: 'user', message_id: value, dedupe_key: value });
    expect(event).not.toHaveProperty('messageId'); expect(event).not.toHaveProperty('dedupeKey');
  }
});

it('retains the failure fields only on a turn_failure trace (autobyteus-83 SR-009)', () => {
  const failure = { ...base, trace_type: 'turn_failure', content: 'limit', error_code: 'RUNTIME_ERROR', error_kind: 'usage_limit', runtime_kind: 'codex_app_server', llm_model_identifier: 'gpt-5.5' };
  expect(toMemoryTraceEvent(failure)).toMatchObject({
    traceType: 'turn_failure', content: 'limit', errorCode: 'RUNTIME_ERROR', errorKind: 'usage_limit', runtimeKind: 'codex_app_server', llmModelIdentifier: 'gpt-5.5',
  });
  // no kind: the failure has none (null), not a missing field
  expect(toMemoryTraceEvent({ ...failure, error_kind: null })).toMatchObject({ errorKind: null });
  // a trace of another type never carries them, whatever the line holds
  for (const trace_type of ['user', 'assistant', 'tool_call', 'system_task_notification']) {
    const event = toMemoryTraceEvent({ ...failure, trace_type });
    for (const field of ['errorCode', 'errorKind', 'runtimeKind', 'llmModelIdentifier']) expect(event).not.toHaveProperty(field);
  }
});
