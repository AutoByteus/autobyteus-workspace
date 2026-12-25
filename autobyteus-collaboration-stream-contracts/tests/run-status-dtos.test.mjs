import { test } from "node:test";
import assert from "node:assert/strict";
import { parseRunStatusClientMessage, parseRunStatusServerMessage, serializeRunStatusMessage } from "../dist/index.js";

test("run-status: a client subscribes and unsubscribes by run (kind and ID)", () => {
  const message = { type: "SUBSCRIBE", payload: { runs: [{ kind: "agent", runId: "a" }, { kind: "agent_team", runId: "t" }] } };
  assert.deepEqual(parseRunStatusClientMessage(serializeRunStatusMessage(message)), message);
  assert.throws(() => parseRunStatusClientMessage(JSON.stringify({ type: "SUBSCRIBE", payload: { runs: [{ kind: "agent", runId: "" }] } })));
  assert.throws(() => parseRunStatusClientMessage(JSON.stringify({ type: "SUBSCRIBE", payload: { ids: ["a"] } })));
});

test("run-status: the server's snapshot, change and tree notice", () => {
  const snapshot = { type: "RUN_STATUS_SNAPSHOT", payload: { runs: [{ kind: "agent_team", runId: "t", answer: "ok", node: null, status: "idle", backgroundTasksRunning: 1, lastTurnFailed: false, lastActivityAt: null, agents: [{ agentRunId: "m", status: "idle", backgroundTasksRunning: 1, lastTurnFailed: false }] }] } };
  assert.deepEqual(parseRunStatusServerMessage(snapshot), snapshot);
  const changed = { type: "RUN_STATUS_CHANGED", payload: { kind: "agent", runId: "a", agentRunId: "a", status: "running", backgroundTasksRunning: 0, lastTurnFailed: false } };
  assert.deepEqual(parseRunStatusServerMessage(changed), changed);
  assert.deepEqual(parseRunStatusServerMessage({ type: "RUN_TREE_CHANGED", payload: { kind: "agent_org", runId: "o" } }).type, "RUN_TREE_CHANGED");
  const usageChanged = { type: "RUN_USAGE_CHANGED", payload: { kind: "agent_team", runId: "t" } };
  assert.deepEqual(parseRunStatusServerMessage(usageChanged), usageChanged);
  assert.throws(() => parseRunStatusServerMessage({ ...usageChanged, payload: { ...usageChanged.payload, total_tokens: 1 } }));
  assert.throws(() => parseRunStatusServerMessage({ type: "RUN_STATUS_CHANGED", payload: { kind: "agent", runId: "a", agentRunId: "a", status: "busy", backgroundTasksRunning: 0, lastTurnFailed: false } }));
  // autobyteus-448: an agent's status and a run's state carry its running background task count (an integer, never absent).
  assert.throws(() => parseRunStatusServerMessage({ type: "RUN_STATUS_CHANGED", payload: { kind: "agent", runId: "a", agentRunId: "a", status: "idle" } }));
  assert.throws(() => parseRunStatusServerMessage({ type: "RUN_STATUS_CHANGED", payload: { kind: "agent", runId: "a", agentRunId: "a", status: "idle", backgroundTasksRunning: 1.5, lastTurnFailed: false } }));
});

test("run-status (SR-086 G-A2 … G-A4): a run's own state: its status, not_found, or unreachable with its node", () => {
  const unknown = { type: "RUN_STATUS_SNAPSHOT", payload: { runs: [{ kind: "agent", runId: "gone", answer: "not_found", node: null, status: null, backgroundTasksRunning: 0, lastTurnFailed: false, lastActivityAt: null, agents: [] }] } };
  assert.deepEqual(parseRunStatusServerMessage(unknown), unknown);
  const unreachable = { type: "RUN_STATE_CHANGED", payload: { kind: "agent_team", runId: "studio", answer: "unreachable", node: "beta-node", status: null, backgroundTasksRunning: 0, lastTurnFailed: false, lastActivityAt: null } };
  assert.deepEqual(parseRunStatusServerMessage(unreachable), unreachable);
  const running = { type: "RUN_STATE_CHANGED", payload: { kind: "agent_org", runId: "o", answer: "ok", node: null, status: "running", backgroundTasksRunning: 3, lastTurnFailed: false, lastActivityAt: "2026-12-01T10:15:00.000Z" } };
  assert.deepEqual(parseRunStatusServerMessage(running), running);
  assert.throws(() => parseRunStatusServerMessage({ type: "RUN_STATE_CHANGED", payload: { kind: "agent", runId: "a", answer: "maybe", node: null, status: null, backgroundTasksRunning: 0, lastTurnFailed: false, lastActivityAt: null } }));
  // autobyteus-688 C-8: its last activity is a time or null, never absent.
  assert.throws(() => parseRunStatusServerMessage({ type: "RUN_STATE_CHANGED", payload: { ...running.payload, lastActivityAt: undefined } }));
  assert.throws(() => parseRunStatusServerMessage({ type: "RUN_STATE_CHANGED", payload: { ...running.payload, lastActivityAt: "yesterday" } }));
});

test("run-status (SR-090): a client asks the nodes of held peer runs again, by run ID", () => {
  const retry = { type: "RETRY_PEERS", payload: { runIds: ["peer-team", "peer-agent"] } };
  assert.deepEqual(parseRunStatusClientMessage(serializeRunStatusMessage(retry)), retry);
  assert.throws(() => parseRunStatusClientMessage(JSON.stringify({ type: "RETRY_PEERS", payload: { runIds: [""] } })));
  assert.throws(() => parseRunStatusClientMessage(JSON.stringify({ type: "RETRY_PEERS", payload: { runs: [{ kind: "agent", runId: "a" }] } })));
});

test("run-status (autobyteus-83): an agent's and a run's open failure travel beside the status, a required boolean; status is unchanged", () => {
  const snapshot = { type: "RUN_STATUS_SNAPSHOT", payload: { runs: [{ kind: "agent_team", runId: "t", answer: "ok", node: null, status: "offline", backgroundTasksRunning: 0, lastTurnFailed: true,
    lastActivityAt: null, agents: [{ agentRunId: "m", status: "offline", backgroundTasksRunning: 0, lastTurnFailed: true }] }] } };
  const parsed = parseRunStatusServerMessage(snapshot);
  assert.deepEqual(parsed, snapshot);
  assert.equal(parsed.payload.runs[0].status, "offline");
  const { lastTurnFailed: _agentFlag, ...agentWithout } = snapshot.payload.runs[0].agents[0];
  assert.throws(() => parseRunStatusServerMessage({ type: "RUN_STATUS_SNAPSHOT", payload: { runs: [{ ...snapshot.payload.runs[0], agents: [agentWithout] }] } }));
  const { lastTurnFailed: _runFlag, ...runWithout } = snapshot.payload.runs[0];
  assert.throws(() => parseRunStatusServerMessage({ type: "RUN_STATUS_SNAPSHOT", payload: { runs: [runWithout] } }));
  const changed = { type: "RUN_STATUS_CHANGED", payload: { kind: "agent", runId: "a", agentRunId: "a", status: "offline", backgroundTasksRunning: 0, lastTurnFailed: true } };
  assert.deepEqual(parseRunStatusServerMessage(changed), changed);
  assert.throws(() => parseRunStatusServerMessage({ type: "RUN_STATUS_CHANGED", payload: { ...changed.payload, lastTurnFailed: "yes" } }));
});

// autobyteus-83: the Org stream's Continue (it names the root, the agent and the command, as every Org agent command does).
test("autobyteus-83: the Org stream's CONTINUE_TURN and its result", async () => {
  const { CollaborationStreamClientMessageSchema, CollaborationStreamServerMessageSchema } = await import("../dist/index.js");
  const command = { type: "CONTINUE_TURN", payload: { root_subject_kind: "agent_org", root_run_id: "org-1", target_agent_run_id: "agent-1", command_id: "c-1", turn_id: "turn-1", switch_to: null } };
  assert.deepEqual(CollaborationStreamClientMessageSchema.parse(command), command);
  assert.throws(() => CollaborationStreamClientMessageSchema.parse({ type: "CONTINUE_TURN", payload: { ...command.payload, turn_id: "" } }));
  assert.throws(() => CollaborationStreamClientMessageSchema.parse({ type: "CONTINUE_TURN", payload: { ...command.payload, switch_to: { runtime_kind: "x", llm_model_identifier: "" } } }));
  const result = { type: "CONTINUE_TURN_RESULT", payload: { root_subject_kind: "agent_org", root_run_id: "org-1", command_id: "c-1", target_agent_run_id: "agent-1", turn_id: "turn-1", outcome: "already_continued", reason: null } };
  assert.deepEqual(CollaborationStreamServerMessageSchema.parse(result), result);
  assert.throws(() => CollaborationStreamServerMessageSchema.parse({ type: "CONTINUE_TURN_RESULT", payload: { ...result.payload, outcome: "maybe" } }));
});
