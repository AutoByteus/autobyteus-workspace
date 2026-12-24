import assert from 'node:assert/strict';
import test from 'node:test';
import { parseTeamStreamServerMessage } from '../dist/index.js';

const tokenPayload = (overrides = {}) => ({
  change_sequence: 2, agent_run_id: 'member-run-1', run_id: 'member-run-1', reports_model_call: true,
  output_throughput: { method: 'end_to_end', output_tokens: 300, duration_ms: 4000, model: 'gpt-5.6-sol' },
  run_summary_after_event: null, ...overrides,
});

test("a member's token usage is the shared event with the Team's sequence and the member's run (autobyteus-687 C-5)", () => {
  const parsed = parseTeamStreamServerMessage({ type: 'TOKEN_USAGE_UPDATED', payload: tokenPayload() });
  assert.deepEqual(parsed.payload, tokenPayload());
  for (const field of ['change_sequence', 'agent_run_id', 'run_id', 'reports_model_call']) {
    assert.throws(() => parseTeamStreamServerMessage({ type: 'TOKEN_USAGE_UPDATED', payload: tokenPayload({ [field]: undefined }) }), field);
  }
  assert.throws(() => parseTeamStreamServerMessage({ type: 'TOKEN_USAGE_UPDATED', payload: tokenPayload({ standard_input_tokens: 40 }) }));
});

test('a Team stream carries no member conversation: a background task is its own stream\'s (autobyteus-688 C-6)', () => {
  const payload = {
    task_id: 'task-1', kind: 'subagent', description: 'Review the diff', command: null, status: 'completed', summary: 'Done',
    end_reason: null, exit_code: null, started_at: '2026-09-29T16:48:20.000Z', change_sequence: 3, agent_run_id: 'member-run-1',
  };
  assert.throws(() => parseTeamStreamServerMessage({ type: 'BACKGROUND_TASK_UPDATED', payload }));
  assert.throws(() => parseTeamStreamServerMessage({ type: 'SEGMENT_CONTENT_BATCH', payload: { change_sequence: 1, change_sequence_through: 2, items: [] } }));
  assert.throws(() => parseTeamStreamServerMessage({ type: 'TODO_LIST_UPDATE', payload: { todos: [], change_sequence: 1, agent_run_id: 'member-run-1' } }));
});
