import { describe, expect, it } from "vitest";
import { ContextFileType } from "autobyteus-ts/agent/message/context-file-type.js";
import { toMemoryTraceEvent } from "../../../../src/agent-memory/services/raw-trace-record-normalizer.js";
import { buildHistoricalReplayEvents } from "../../../../src/run-history/projection/transformers/raw-trace-to-historical-replay-events.js";
import { historyFrames } from "../../../../src/services/agent-streaming/history-frames.js";
import { buildLegacyTraceFingerprint, resolveTraceReplayIdentity } from "../../../../src/run-history/projection/historical-replay-event-identity.js";

const uri = "/rest/agent-org-runs/org/agent-runs/repeat/context-files/ctx_file__notes.txt";
const row = { id: "same-row", trace_type: "user", turn_id: "turn", seq: 1, ts: 20, content: "",
  source_event: "input", file_attachments: [{ uri, file_type: "text", file_name: "accepted.txt" }] };
/** The stored row read back as every view reads it: its history frame (autobyteus-688 C-2, DEC-014). */
const rowFrame = (raw: Record<string, unknown>) => historyFrames("run-1", buildHistoricalReplayEvents([toMemoryTraceEvent(raw)]))
  .map((frame) => frame.toJSON() as { type: string; payload: Record<string, any> })
  .find((frame) => frame.type === "USER_MESSAGE" || frame.type === "INTER_AGENT_MESSAGE")!;

describe("user file attachment raw/replay/read equivalence", () => {
  it("reads a file-only empty-text row back with its exact files and no media or filename inference", () => {
    expect(rowFrame(row)).toEqual({ type: "USER_MESSAGE", payload: expect.objectContaining({ content: "", image_urls: [],
      context_file_paths: [{ uri, file_type: "text", file_name: "accepted.txt" }] }) });
  });

  it.each([undefined, null, []])("preserves media-only/empty rows %j without invented file associations or changed legacy fingerprints", value => {
    const old = toMemoryTraceEvent({ ...row, file_attachments: undefined, id: null, media: { images: [uri] } });
    const optional = toMemoryTraceEvent({ ...row, file_attachments: value, id: null, media: { images: [uri] } });
    expect(buildLegacyTraceFingerprint(optional)).toBe(buildLegacyTraceFingerprint(old));
    expect(optional).not.toHaveProperty("fileAttachments");
    // Its image is its one file, of image type, unnamed.
    expect(rowFrame({ ...row, file_attachments: value, media: { images: [uri] } }).payload.context_file_paths)
      .toEqual([{ uri, file_type: "image", file_name: null }]);
  });

  it("includes exact file URI/type/name in conditional no-ID identity while retaining raw IDs", () => {
    const base = toMemoryTraceEvent(row);
    for (const change of [{ uri: uri.replace("repeat", "configured") }, { file_type: "pdf" }, { file_name: "different" }]) {
      const raw = { ...row, file_attachments: [{ ...row.file_attachments[0], ...change }] };
      const other = toMemoryTraceEvent(raw);
      expect(buildLegacyTraceFingerprint(other)).not.toBe(buildLegacyTraceFingerprint(base));
      expect(resolveTraceReplayIdentity(other, () => 0)).toEqual(resolveTraceReplayIdentity(base, () => 0));
    }
  });

  it("reads an agent-to-agent delivery back as the agent's message; an old trace without a sender stays a user message (RD-004)", () => {
    const delivery = { ...row, id: "delivery", content: "You received a message", file_attachments: undefined, sender_id: "run-researcher" };
    expect(rowFrame(delivery)).toEqual({ type: "INTER_AGENT_MESSAGE", payload: expect.objectContaining({
      sender_agent_id: "run-researcher", content: "You received a message" }) });
    expect(rowFrame({ ...delivery, sender_id: undefined })).toEqual({ type: "USER_MESSAGE", payload: expect.objectContaining({
      content: "You received a message" }) });
  });

  it.each(["assistant", "reasoning", "tool_result", "system_instruction"])("diagnoses invalid %s raw facts through the normal reader", traceType => {
    expect(() => toMemoryTraceEvent({ ...row, trace_type: traceType })).toThrow("Only user");
  });

  it.each([{}, [{ uri, file_type: "image", file_name: null }], [{ uri, file_type: "text", file_name: 1 }]])(
    "diagnoses malformed present facts %j", file_attachments => {
      expect(() => toMemoryTraceEvent({ ...row, file_attachments })).toThrow();
    });
});

it('carries accepted keys through agent-origin replay without relabeling or aliasing raw identity', () => {
  const raw = { ...row, message_id: ' A ', dedupe_key: ' token ', sender_id: 'exact-sender' };
  const trace = toMemoryTraceEvent(raw);
  const events = buildHistoricalReplayEvents([trace]);
  expect(events[0]).toMatchObject({ messageId: 'A', dedupeKey: 'token', senderId: 'exact-sender' });
  expect(resolveTraceReplayIdentity(trace, () => 0)).toEqual(resolveTraceReplayIdentity(toMemoryTraceEvent(row), () => 0));
  expect(rowFrame(raw)).toEqual({ type: 'INTER_AGENT_MESSAGE', payload: expect.objectContaining({ message_id: 'A', sender_agent_id: 'exact-sender' }) });
});
