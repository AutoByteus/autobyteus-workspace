import test from "node:test";
import assert from "node:assert/strict";
import { RootExecutionEventDtoSchema } from "../dist/index.js";

const envelope = (event, extra = {}) => ({ root_subject_kind: "agent_org", root_run_id: "org-run-1", change_sequence: 21, event, ...extra });
const frame = (message) => ({ kind: "agent_presentation", member_address: "/writer", agent_run_id: "agent-a", message });
const status = { type: "AGENT_STATUS", payload: { status: "running", background_tasks_running: 0, last_turn_failed: false, trigger: null, tool_name: null, error_message: null, error_details: null, recoverableBlock: null } };

test("an Org's view shows an agent's status (autobyteus-688 C-6)", () => {
  assert.deepEqual(RootExecutionEventDtoSchema.parse(envelope(frame(status))).event.message, status);
});

test("an Org's view carries no agent conversation and no content batch (autobyteus-688 C-6)", () => {
  const content = { type: "SEGMENT_CONTENT", payload: { segment_id: "s", turn_id: "t", segment_type: "text", delta: "x", occurred_at: "2026-12-01T10:00:00.000Z" } };
  assert.throws(() => RootExecutionEventDtoSchema.parse(envelope(frame(content))));
  assert.throws(() => RootExecutionEventDtoSchema.parse(envelope({ kind: "agent_presentation_batch", items: [] }, { change_sequence_through: 22 })));
  assert.throws(() => RootExecutionEventDtoSchema.parse(envelope(frame(status), { change_sequence_through: 22 })));
});
