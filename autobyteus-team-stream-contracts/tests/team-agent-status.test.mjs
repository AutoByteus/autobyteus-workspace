import { test } from "node:test";
import assert from "node:assert/strict";
import { teamAgentStatusDtoSchema } from "../dist/index.js";

test("autobyteus-448: a team member's status carries the required running background task count", () => {
  const status = { agent_run_id: "helper", member_address: "/squad/helper", status: "idle", background_tasks_running: 1, last_turn_failed: false,
    trigger: null, tool_name: null, error_message: null, error_details: null, recoverableBlock: null };
  assert.equal(teamAgentStatusDtoSchema.parse(status).background_tasks_running, 1);
  const { background_tasks_running: _count, ...withoutCount } = status;
  assert.throws(() => teamAgentStatusDtoSchema.parse(withoutCount));
  assert.throws(() => teamAgentStatusDtoSchema.parse({ ...status, background_tasks_running: -1 }));
});

// autobyteus-83: the user's Continue on a member's failed turn, and its answer to the client that sent it.
test("autobyteus-83: CONTINUE_TURN names the member, the turn and an optional model; its result carries one of seven outcomes", async () => {
  const { parseTeamStreamClientMessage, parseTeamStreamServerMessage } = await import("../dist/index.js");
  const plain = { type: "CONTINUE_TURN", payload: { agent_run_id: "helper", turn_id: "turn-1", switch_to: null } };
  assert.deepEqual(parseTeamStreamClientMessage(plain), plain);
  const switching = { type: "CONTINUE_TURN", payload: { agent_run_id: "helper", turn_id: "turn-1", switch_to: { runtime_kind: "claude_agent_sdk", llm_model_identifier: "sonnet-5" } } };
  assert.deepEqual(parseTeamStreamClientMessage(switching), switching);
  assert.throws(() => parseTeamStreamClientMessage({ type: "CONTINUE_TURN", payload: { agent_run_id: "helper", switch_to: null } }));
  assert.throws(() => parseTeamStreamClientMessage({ type: "CONTINUE_TURN", payload: { agent_run_id: "helper", turn_id: "turn-1", switch_to: { runtime_kind: "x" } } }));
  assert.throws(() => parseTeamStreamClientMessage({ type: "CONTINUE_TURN", payload: { ...plain.payload, extra: 1 } }));
  for (const outcome of ["accepted", "already_continued", "not_continuable", "already_switched", "switch_refused", "not_accepted", "switched_not_continued"]) {
    const result = { type: "CONTINUE_TURN_RESULT", payload: { agent_run_id: "helper", turn_id: "turn-1", outcome, reason: outcome === "switch_refused" ? "gpt-x can't run now" : null } };
    assert.deepEqual(parseTeamStreamServerMessage(result), result);
  }
  assert.throws(() => parseTeamStreamServerMessage({ type: "CONTINUE_TURN_RESULT", payload: { agent_run_id: "helper", turn_id: "turn-1", outcome: "done", reason: null } }));
});
