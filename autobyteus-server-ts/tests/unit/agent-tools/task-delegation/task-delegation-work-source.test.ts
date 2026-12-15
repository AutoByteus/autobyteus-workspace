import { describe, expect, it } from 'vitest';
import { parseDelegateTaskInput } from '../../../../src/agent-tools/task-delegation/task-delegation-tool-input-parsers.js';

describe('one strict delegation work source at the shared native/MCP parser', () => {
  it('accepts Task ID alone and preserves the no-ID described mode', () => {
    expect(parseDelegateTaskInput({ recipient_address: '/writer', task_id: ' task-A ' })).toEqual({ subject: 'new_copy', input: { recipient_address: '/writer', task_id: 'task-A' } });
    expect(parseDelegateTaskInput({ recipient_address: '/writer', description: ' described work ' })).toEqual({ subject: 'new_copy', input: { recipient_address: '/writer', description: 'described work', reference_files: [] } });
    expect(parseDelegateTaskInput({ recipient_address: '/writer', description: 'work', reference_files: ['/absolute/saved.txt'] })).toEqual({ subject: 'new_copy', input: { recipient_address: '/writer', description: 'work', reference_files: ['/absolute/saved.txt'] } });
  });
  it.each([null, '', '  ', undefined, 0])('presence selects linked mode even for invalid task_id=%j; never falls back to description', task_id => {
    expect(() => parseDelegateTaskInput({ recipient_address: '/writer', task_id, description: 'not a fallback' })).toThrow('Invalid delegate_task input');
  });
  it.each([{ description: '' }, { description: 'override' }, { reference_files: [] }, { reference_files: ['/override'] }, { project_id: 'P' }, { unknown: true }])('rejects additional linked-mode payload fields (%j)', extra => {
    expect(() => parseDelegateTaskInput({ recipient_address: '/writer', task_id: 'A', ...extra })).toThrow('Invalid delegate_task input');
  });
  it.each([{}, { description: '' }, { description: null }, { description: 'work', project_id: 'P' }])('rejects missing/invalid described work and unsupported fields (%j)', payload => {
    expect(() => parseDelegateTaskInput({ recipient_address: '/writer', ...payload })).toThrow('Invalid delegate_task input');
  });
});

describe('existing-copy mode: a copy\'s own ID with task_id (REQ-002)', () => {
  it('names a Team copy by its team run ID and an Agent copy by its agent run ID', () => {
    expect(parseDelegateTaskInput({ target_team_run_id: ' team-9 ', task_id: ' task-B ' }))
      .toEqual({ subject: 'existing_delegated_run', input: { delegatedRun: { teamRunId: 'team-9' }, taskId: 'task-B' } });
    expect(parseDelegateTaskInput({ target_agent_run_id: 'agent-1', task_id: 'task-B' }))
      .toEqual({ subject: 'existing_delegated_run', input: { delegatedRun: { agentRunId: 'agent-1' }, taskId: 'task-B' } });
  });
  it('requires exactly one copy ID', () => {
    expect(() => parseDelegateTaskInput({ target_team_run_id: 't', target_agent_run_id: 'a', task_id: 'B' }))
      .toThrow('supply exactly one of target_team_run_id (a task agent team) or target_agent_run_id (a task agent)');
  });
  it.each([{}, { task_id: '' }, { task_id: '  ' }, { task_id: null }])('requires a saved Task (%j): description-only work goes to a new copy', extra => {
    expect(() => parseDelegateTaskInput({ target_team_run_id: 't', ...extra })).toThrow('Invalid delegate_task input');
  });
  it.each([{ recipient_address: '/team' }, { description: 'work' }, { reference_files: [] }, { project_id: 'P' }])('takes nothing else with the copy ID (%j)', extra => {
    expect(() => parseDelegateTaskInput({ target_agent_run_id: 'a', task_id: 'B', ...extra }))
      .toThrow('with target_team_run_id or target_agent_run_id, supply only that run id, task_id and, for a task agent on another node, node');
  });
  it.each([{ target_team_run_id: '' }, { target_agent_run_id: ' ' }])('rejects a blank copy ID (%j)', id => {
    expect(() => parseDelegateTaskInput({ ...id, task_id: 'B' })).toThrow('Invalid delegate_task input');
  });
});

describe('`node`: a new copy on a registered peer node (DEC-111)', () => {
  it('carries a trimmed node with described work or a saved Task (autobyteus-587 DEC-009: both go to the peer, with their files)', () => {
    expect(parseDelegateTaskInput({ recipient_address: '/publisher', description: 'Publish it', node: ' docker ' }))
      .toEqual({ subject: 'new_copy', input: { recipient_address: '/publisher', description: 'Publish it', reference_files: [], node: 'docker' } });
    expect(parseDelegateTaskInput({ recipient_address: '/publisher', task_id: 'A', node: 'docker' }))
      .toEqual({ subject: 'new_copy', input: { recipient_address: '/publisher', task_id: 'A', node: 'docker' } });
  });
  it('keeps the local input unchanged without node, and rejects a blank node', () => {
    expect(parseDelegateTaskInput({ recipient_address: '/writer', description: 'w' })).not.toHaveProperty('input.node');
    expect(() => parseDelegateTaskInput({ recipient_address: '/publisher', description: 'w', node: ' ' })).toThrow('Invalid delegate_task input');
    expect(() => parseDelegateTaskInput({ target_agent_run_id: 'a', task_id: 'B', node: ' ' })).toThrow('Invalid delegate_task input');
  });
  it('autobyteus-587 SR-011: carries node with an existing copy (a task agent on another node), for an Agent and a Team; without it, none', () => {
    expect(parseDelegateTaskInput({ target_agent_run_id: 'a', task_id: 'B', node: ' docker ' }))
      .toEqual({ subject: 'existing_delegated_run', input: { delegatedRun: { agentRunId: 'a' }, taskId: 'B', node: 'docker' } });
    expect(parseDelegateTaskInput({ target_team_run_id: 't', task_id: 'B', node: 'docker' }))
      .toEqual({ subject: 'existing_delegated_run', input: { delegatedRun: { teamRunId: 't' }, taskId: 'B', node: 'docker' } });
    expect(parseDelegateTaskInput({ target_agent_run_id: 'a', task_id: 'B' })).not.toHaveProperty('input.node');
  });
});

describe("runtime_model is strict and separate from the work source", () => {
  const whole = { runtime: "codex_app_server", model: "review" };
  const member = { name: "dev", ...whole, settings: { reasoning_effort: "high" } };
  it.each([{}, { runtime: "a" }, { model: "b" }, { ...whole, swaps: [] }, { settings: {} },
    { members: [{ name: "dev", runtime: "a" }] }, { members: [ { ...member, wrong: true } ] }, { ...whole, settings: [] },
    { ...whole, settings: JSON.parse('{"__proto__":true}') }])(
    "refuses %j", runtime_model => {
      expect(parseDelegateTaskInput({ recipient_address: "/team", description: "work", runtime_model }))
        .toMatchObject({ subject: "refused", message: expect.stringContaining("Nothing was started") });
    });
  it("names the member and field to fix even before a well-shaped choice reaches matching", () => {
    expect(parseDelegateTaskInput({ recipient_address: "/team", task_id: "T",
      runtime_model: { members: [{ name: "dev", runtime: "codex_app_server" }] } }))
      .toMatchObject({ subject: "refused", message: expect.stringContaining("members[dev].model") });
  });
  it("carries a choice for a peer (autobyteus-771 DEC-017), and refuses one with an existing run before delegation", () => {
    expect(parseDelegateTaskInput({ recipient_address: "/agent", node: "peer", description: "work", runtime_model: whole }))
      .toEqual({ subject: "new_copy", input: { recipient_address: "/agent", description: "work", reference_files: [], node: "peer" }, runtimeChoice: { whole, members: [] } });
    expect(parseDelegateTaskInput({ target_agent_run_id: "agent", task_id: "T", runtime_model: whole })).toMatchObject({ subject: "refused", message: expect.stringContaining("new delegated run") });
  });
  it("preserves both levels for saved Tasks", () => {
    expect(parseDelegateTaskInput({ recipient_address: "/team", task_id: "T", runtime_model: { ...whole, members: [member] } }))
      .toEqual({ subject: "new_copy", input: { recipient_address: "/team", task_id: "T" },
        runtimeChoice: { whole, members: [{ name: "dev", request: { ...whole, settings: member.settings } }] } });
  });
});
