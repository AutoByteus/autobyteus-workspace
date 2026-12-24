import { flushPromises } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { effectScope, nextTick, reactive, type EffectScope } from 'vue';
import { createPinia, setActivePinia } from 'pinia';
import { useTokenUsageWorkspaceScope } from '../../useTokenUsageWorkspaceScope';
import { useRunStatusStore } from '~/stores/runStatusStore';
import { useTokenUsageMeterStore } from '~/stores/tokenUsageMeterStore';
import { runSummaryAnswer, usageEvent } from '~/test-support/usageFigures';
import { AgentStatus } from '~/types/agent/AgentStatus';
import type { ActiveAgentWorkspaceTarget } from '~/types/workspace/activeAgentWorkspaceTarget';
import { getApolloClient } from '~/utils/apolloClient';

const holder = reactive<{ target: ActiveAgentWorkspaceTarget | null; isGroupRunOpen: boolean }>({ target: null, isGroupRunOpen: false });
/** The agents of the open Org. A run delegated in it is not one of them. */
const orgAgents = vi.hoisted(() => ({ ids: [] as string[] }));
vi.mock('~/stores/activeContextStore', () => ({ useActiveContextStore: () => ({
  get activeWorkspaceTarget() { return holder.target; }, get isGroupRunOpen() { return holder.isGroupRunOpen; },
}) }));
vi.mock('~/stores/agentOrgContextsStore', () => ({ useAgentOrgContextsStore: () => ({
  contextFor: () => ({ listAgentContextEntries: () => orgAgents.ids.map((agentRunId) => ({
    agentRunId, memberAddress: `/review-team/${agentRunId}`, context: { config: { agentDefinitionName: '' } } })) }),
}) }));
vi.mock('~/utils/apolloClient', () => ({ getApolloClient: vi.fn() }));

const context = (runId: string, status = AgentStatus.Running) =>
  ({ state: { runId, currentStatus: status }, config: { agentDefinitionName: runId, llmModelIdentifier: 'config-alias' } });
const target = (kind: ActiveAgentWorkspaceTarget['kind'], runId: string, status = AgentStatus.Running) => ({
  kind, context: context(runId, status), root: { orgRunId: 'org' }, viewRun: { runId: 'host' }, address: '/member',
  team: { rootRunId: 'team', listMembers: () => ['lead', 'reviewer'].map((agentRunId) => ({ agentRunId, context: context(agentRunId), address: `/${agentRunId}` })) },
}) as unknown as ActiveAgentWorkspaceTarget;

const query = vi.fn();
const asked = () => query.mock.calls.map(([options]) => options.variables);
let scope: EffectScope;
let hold: ReturnType<typeof vi.fn>;
const open = () => scope.run(() => useTokenUsageWorkspaceScope())!;
const usageOf = (runId: string, revision = 1, extra = {}) => runSummaryAnswer({ runId, revision, ...extra });

beforeEach(() => {
  setActivePinia(createPinia());
  Object.assign(holder, { target: null, isGroupRunOpen: false });
  orgAgents.ids = ['director', 'researcher'];
  hold = vi.fn(() => () => undefined);
  useRunStatusStore().hold = hold as never;
  scope = effectScope();
  query.mockReset().mockImplementation(async ({ variables }) => ({ data: variables.runId ? { getAgentRunTokenUsageSummary: usageOf(variables.runId) }
    : variables.teamRunId ? { getTeamRunTokenUsage: { total: usageOf('team', 2), agents: [usageOf('lead')] } }
      : { getAgentOrgRunTokenUsage: { total: usageOf('org', 2), agents: [usageOf('director'), usageOf('researcher')] } } }));
  vi.mocked(getApolloClient).mockReturnValue({ query } as never);
});
afterEach(() => { scope.stop(); });

describe('which usage the Token tab shows', () => {
  it.each([
    ['standalone_agent', 'solo', { runId: 'solo' }, { kind: 'agent', runId: 'solo' }],
    // A run delegated by a run is read by itself; its host's view tells of its calls.
    ['agent_run_task_agent', 'child', { runId: 'child' }, { kind: 'agent', runId: 'host' }],
    ['agent_run_task_team_member', 'child', { runId: 'child' }, { kind: 'agent', runId: 'host' }],
    ['agent_org_task_agent', 'child', { runId: 'child' }, { kind: 'agent_org', runId: 'org' }],
    ['agent_org_task_team_member', 'child', { runId: 'child' }, { kind: 'agent_org', runId: 'org' }],
  ] as const)('%s: that run with what it delegated, and no members', async (kind, runId, question, viewRun) => {
    holder.target = target(kind, runId);
    const view = open();
    expect(view.pending.value).toBe('reading');
    await flushPromises();
    expect(asked()).toEqual([question]);
    expect(hold).toHaveBeenCalledWith([viewRun]);
    expect(view.summary.value).toMatchObject({ runId });
    expect(view.pending.value).toBeNull();
    expect(view.groupKind.value).toBeNull();
    expect(view.memberRows.value).toEqual([]);
    expect(view.total.value).toBeNull();
  });

  it("a Team's member: that member, all members and the Team's total, of one answer", async () => {
    holder.target = target('standalone_team_member', 'lead');
    const view = open();
    await flushPromises();
    expect(asked()).toEqual([{ teamRunId: 'team' }]);
    expect(view.groupKind.value).toBe('team');
    expect(view.summary.value).toMatchObject({ runId: 'lead' });
    expect(view.memberRows.value).toMatchObject([
      { agentRunId: 'lead', memberAddress: '/lead', displayName: 'lead', isFocused: true, summary: { runId: 'lead' } },
      { agentRunId: 'reviewer', isFocused: false, summary: null },
    ]);
    expect(view.total.value).toMatchObject({ runId: 'team', revision: 2 });
    // Another member of the open Team: the same answer has it.
    holder.target = target('standalone_team_member', 'reviewer');
    await flushPromises();
    expect(view.summary.value).toBeNull();
    expect(view.memberRows.value.map((row) => row.isFocused)).toEqual([false, true]);
  });

  it.each(['agent_org_direct_agent', 'agent_org_team_member'] as const)('%s: the Org with all its agents', async (kind) => {
    holder.target = target(kind, 'researcher');
    const view = open();
    await flushPromises();
    expect(asked()).toEqual([{ orgRunId: 'org' }]);
    expect(view.groupKind.value).toBe('org');
    // An agent without a display name of its own has the name of its place.
    expect(view.memberRows.value.map((row) => [row.agentRunId, row.displayName, row.isFocused])).toEqual([
      ['director', 'director', false], ['researcher', 'researcher', true]]);
    expect(view.total.value).toMatchObject({ runId: 'org' });
  });

  it('says what is missing when no agent is shown', () => {
    const view = open();
    expect(view.missing.value).toBe('agent');
    holder.isGroupRunOpen = true;
    expect(view.missing.value).toBe('member');
    expect(view.summary.value).toBeNull();
    expect(query).not.toHaveBeenCalled();
  });
});

describe('when it is read again', () => {
  it('after a call anywhere under the open view, and after its stream replaced the view', async () => {
    holder.target = target('standalone_team_member', 'lead');
    open();
    await flushPromises();
    expect(query).toHaveBeenCalledTimes(1);
    const status = useRunStatusStore();
    status.apply({ type: 'RUN_USAGE_CHANGED', payload: { kind: 'agent_team', runId: 'team' } });
    await flushPromises();
    expect(query).toHaveBeenCalledTimes(2);
    status.apply({ type: 'RUN_USAGE_CHANGED', payload: { kind: 'agent_team', runId: 'another' } });
    status.apply({ type: 'RUN_TREE_CHANGED', payload: { kind: 'agent_team', runId: 'team' } });
    await flushPromises();
    expect(query).toHaveBeenCalledTimes(2);
    useTokenUsageMeterStore().viewReplaced('lead');
    await flushPromises();
    expect(query).toHaveBeenCalledTimes(3);
  });

  it('keeps the figures shown while it is read again, also when that read fails', async () => {
    const warned = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    holder.target = target('standalone_agent', 'solo');
    const view = open();
    await flushPromises();
    query.mockRejectedValueOnce(new Error('offline'));
    useRunStatusStore().apply({ type: 'RUN_USAGE_CHANGED', payload: { kind: 'agent', runId: 'solo' } });
    await nextTick();
    expect(view.summary.value).toMatchObject({ runId: 'solo', revision: 1 });
    await flushPromises();
    expect(view.pending.value).toBeNull();
    expect(view.summary.value).toMatchObject({ revision: 1 });
    warned.mockRestore();
  });
});

describe('the speed shown', () => {
  it('is the last reading of exactly the shown agent, whatever its status or configured model', async () => {
    const meter = useTokenUsageMeterStore();
    meter.applyTokenUsageUpdated(usageEvent({ runId: 'solo' }, { output_throughput: { method: 'generation', output_tokens: 200, duration_ms: 10_000, model: 'reported' } }));
    const view = open();
    expect(view.tps.value).toBeNull();
    holder.target = target('standalone_agent', 'solo');
    const reading = { method: 'generation', outputTokens: 200, durationMs: 10_000, model: 'reported' };
    expect(view.tps.value).toEqual(reading);
    holder.target.context.config.llmModelIdentifier = 'new-config-model';
    holder.target.context.state.currentStatus = AgentStatus.Offline;
    expect(view.tps.value).toEqual(reading);
    holder.target = target('standalone_agent', 'other');
    expect(view.tps.value).toBeNull();
    await flushPromises();
  });
});
