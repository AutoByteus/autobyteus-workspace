import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { AgentOrgExecutionContext } from '~/services/agentOrgExecution/agentOrgExecutionContext';
import { taskBearingView } from '~/services/agentOrgExecution/__tests__/taskBearingOrgFixture';
import { createAgentContext } from '~/services/agentOrgExecution/agentOrgMemberContextFactory';
import { handleTokenUsageUpdated } from '~/services/agentStreaming/handlers/tokenUsageHandler';
import { toAgentPresentationProjectionMessage } from '~/services/agentStreaming/teamStreamDtoAdapters';
import { buildTestTeamContext, testAgentNode } from '~/test-support/currentTeamTestFixtures';
import { noUsageAnswer, runSummaryAnswer, usageEvent } from '~/test-support/usageFigures';
import { parseAgentTeamAddress } from '~/types/agent/AgentTeamAddress';
import { getApolloClient } from '~/utils/apolloClient';
import { useTokenUsageMeterStore } from '../../tokenUsageMeterStore';

// A shown member's own stream (autobyteus-688 C-6) is not this spec's subject: the call is recorded.
const memberStreams = vi.hoisted(() => ({ show: vi.fn((_subject: unknown, _context: unknown, options?: { commit?: () => void }) => { options?.commit?.(); return Promise.resolve() }), release: vi.fn() }))
vi.mock('~/services/agentStreaming/memberAgentStreams', () => ({ MemberOpenSupersededError: class extends Error {}, showMemberStream: memberStreams.show, releaseMemberStream: memberStreams.release }))
vi.mock('~/utils/apolloClient', () => ({ getApolloClient: vi.fn() }));

const query = vi.fn();
const agentRun = { kind: 'agent', runId: 'run-1' } as const;
const teamRun = { kind: 'agent_team', runId: 'team-1' } as const;
const answersAgent = (summary: ReturnType<typeof runSummaryAnswer>) => ({ data: { getAgentRunTokenUsageSummary: summary } });
const answersTeam = (total: ReturnType<typeof runSummaryAnswer>, agents: ReturnType<typeof runSummaryAnswer>[]) =>
  ({ data: { getTeamRunTokenUsage: { total, agents } } });

beforeEach(() => {
  setActivePinia(createPinia());
  query.mockReset();
  vi.mocked(getApolloClient).mockReturnValue({ query } as never);
});

describe("an agent's live usage", () => {
  const read = async (store: ReturnType<typeof useTokenUsageMeterStore>) => {
    query.mockResolvedValueOnce(answersAgent(noUsageAnswer('run-1')));
    await store.read(agentRun);
  };

  it('shows the usage of an event, and nothing for one the node could not save', async () => {
    const store = useTokenUsageMeterStore();
    await read(store);
    expect(store.agentUsageOf(agentRun, 'run-1')).toBeNull();
    expect(store.applyTokenUsageUpdated(usageEvent(null))).toBe(false);
    expect(store.agentUsageOf(agentRun, 'run-1')).toBeNull();
    expect(handleTokenUsageUpdated(usageEvent({ revision: 3 }))).toBe(true);
    expect(store.agentUsageOf(agentRun, 'run-1')).toMatchObject({
      revision: 3, inputTokens: 400_000, outputTokens: 7_000, billedCost: 0.51, latestPromptTokens: 20_000,
      runtimeModels: [{ runtimeKind: 'autobyteus', modelDisplayName: 'Claude Sonnet 5.5', calls: 18, cost: 0.51 }],
    });
  });

  it('takes a reading without a model call: the same calls with a higher revision', async () => {
    const store = useTokenUsageMeterStore();
    await read(store);
    store.applyTokenUsageUpdated(usageEvent({ revision: 41, latestPromptTokens: 92_942 }));
    expect(store.applyTokenUsageUpdated(usageEvent({ revision: 42, latestPromptTokens: 68_630 }, { reports_model_call: false }))).toBe(true);
    expect(store.agentUsageOf(agentRun, 'run-1')).toMatchObject({ revision: 42, latestPromptTokens: 68_630 });
  });

  it("refuses a summary that breaks the event's contract", () => {
    const store = useTokenUsageMeterStore();
    const event = usageEvent();
    expect(() => store.applyTokenUsageUpdated({ ...event, run_summary_after_event: { ...event.run_summary_after_event!, revision: -1 } })).toThrow();
  });
});

// UC-007 / AC-014: a member's event reaches the page on its own stream and on the Team's, in any order.
describe('one member event on two streams', () => {
  const memberFrame = (revision: number, latestPromptTokens: number) => usageEvent({ runId: 'member-1', revision, latestPromptTokens });
  const own = (store: ReturnType<typeof useTokenUsageMeterStore>, frame: ReturnType<typeof memberFrame>) => store.applyTokenUsageUpdated(frame);
  const viaTeam = (store: ReturnType<typeof useTokenUsageMeterStore>, frame: ReturnType<typeof memberFrame>, sequence: number) => {
    const team = buildTestTeamContext({ teamRunId: 'team-1', rootChildren: [testAgentNode('/lead', { agentRunId: 'member-1' })], coordinatorAddress: '/lead' });
    let changed = false;
    for (let at = 1; at <= sequence; at += 1) {
      const { effects } = team.view.applyMessage({ type: 'TOKEN_USAGE_UPDATED', payload: { ...frame, change_sequence: at, agent_run_id: frame.run_id } });
      expect(effects.map((effect) => effect.kind)).toEqual(['record_token_usage']);
      if (at === sequence && effects[0]?.kind === 'record_token_usage') changed = store.applyTokenUsageUpdated(effects[0].update);
    }
    return changed;
  };

  it.each([
    ['the member first', ['own', 'team']], ['the Team first', ['team', 'own']],
    ['the member first, each repeated', ['own', 'own', 'team', 'team']], ['the Team first, each repeated', ['team', 'team', 'own', 'own']],
  ] as const)('%s: both cards show the new prompt, and the call counts once', async (_order, deliveries) => {
    const store = useTokenUsageMeterStore();
    const member = (revision: number, prompt: number) => runSummaryAnswer({ runId: 'member-1', revision, latestPromptTokens: prompt });
    query.mockResolvedValueOnce(answersTeam(runSummaryAnswer({ runId: 'team-1', revision: 1 }), [member(1, 10_000)]));
    await store.read(teamRun);

    const changed = deliveries.map((stream) => (stream === 'own' ? own(store, memberFrame(2, 30_000)) : viaTeam(store, memberFrame(2, 30_000), 2)));
    expect(changed.filter(Boolean)).toHaveLength(1);
    expect(store.agentUsageOf(teamRun, 'member-1')).toMatchObject({ revision: 2, latestPromptTokens: 30_000, inputTokens: 400_000 });
    // The Team's total is the node's sum: the frames add nothing to it.
    expect(store.totalOf(teamRun)).toMatchObject({ runId: 'team-1', revision: 1, inputTokens: 400_000 });

    // An older event that arrives late changes nothing.
    expect(own(store, memberFrame(1, 10_000))).toBe(false);
    expect(store.agentUsageOf(teamRun, 'member-1')).toMatchObject({ revision: 2, latestPromptTokens: 30_000 });
  });

  it("shows only the prompt of the member's own event when the node's sum has what it delegated", async () => {
    const store = useTokenUsageMeterStore();
    const member = (inputTokens: number, prompt: number, revision: number) =>
      runSummaryAnswer({ runId: 'member-1', delegatedRunCount: 1, grossInputTokens: inputTokens, latestPromptTokens: prompt, revision });
    query.mockResolvedValueOnce(answersTeam(runSummaryAnswer({ runId: 'team-1', revision: 9 }), [member(900_000, 10_000, 9)]));
    await store.read(teamRun);
    store.applyTokenUsageUpdated(memberFrame(4, 30_000));
    expect(store.agentUsageOf(teamRun, 'member-1')).toMatchObject({ inputTokens: 900_000, delegatedRunCount: 1, latestPromptTokens: 30_000 });
    // The next answer was asked after the event: it is the newer of the two.
    query.mockResolvedValueOnce(answersTeam(runSummaryAnswer({ runId: 'team-1', revision: 12 }), [member(950_000, 31_000, 12)]));
    await store.read(teamRun);
    expect(store.agentUsageOf(teamRun, 'member-1')).toMatchObject({ inputTokens: 950_000, latestPromptTokens: 31_000 });
  });
});

describe('reading usage from the node', () => {
  it("reads a Team's and an Org's total with their agents in one question", async () => {
    const store = useTokenUsageMeterStore();
    const total = runSummaryAnswer({ runId: 'org-1', revision: 7, grossInputTokens: 700_000 });
    query.mockResolvedValueOnce({ data: { getAgentOrgRunTokenUsage: { total, agents: [runSummaryAnswer({ runId: 'a', revision: 3 }), noUsageAnswer('b')] } } });
    const org = { kind: 'agent_org', runId: 'org-1' } as const;
    await store.read(org);
    expect(query).toHaveBeenCalledTimes(1);
    expect(query).toHaveBeenCalledWith(expect.objectContaining({ variables: { orgRunId: 'org-1' }, fetchPolicy: 'network-only' }));
    expect(store.totalOf(org)).toMatchObject({ inputTokens: 700_000 });
    expect(store.agentUsageOf(org, 'a')).toMatchObject({ revision: 3 });
    expect(store.agentUsageOf(org, 'b')).toBeNull();
  });

  it('asks once at a time, and once more for whatever was asked meanwhile', async () => {
    const store = useTokenUsageMeterStore();
    let answer!: (value: unknown) => void;
    query.mockImplementationOnce(() => new Promise((resolve) => { answer = resolve; }));
    query.mockResolvedValueOnce(answersAgent(runSummaryAnswer({ revision: 5 })));
    const first = store.read(agentRun);
    expect(store.pendingStateOf(agentRun)).toBe('reading');
    void store.read(agentRun); void store.read(agentRun);
    expect(query).toHaveBeenCalledTimes(1);
    answer(answersAgent(runSummaryAnswer({ revision: 4 })));
    await first;
    expect(query).toHaveBeenCalledTimes(2);
    expect(store.agentUsageOf(agentRun, 'run-1')).toMatchObject({ revision: 5 });
    expect(store.pendingStateOf(agentRun)).toBeNull();
  });

  it('keeps a newer live event over an older answer that was still on its way', async () => {
    const store = useTokenUsageMeterStore();
    let answer!: (value: unknown) => void;
    query.mockImplementationOnce(() => new Promise((resolve) => { answer = resolve; }));
    const reading = store.read(agentRun);
    store.applyTokenUsageUpdated(usageEvent({ revision: 5, outputTokens: 9_000 }));
    answer(answersAgent(runSummaryAnswer({ revision: 4 })));
    await reading;
    expect(store.agentUsageOf(agentRun, 'run-1')).toMatchObject({ revision: 5, outputTokens: 9_000 });
  });

  it('says that the first read failed, and keeps the old figures when a later one fails', async () => {
    const warned = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const store = useTokenUsageMeterStore();
    query.mockRejectedValueOnce(new Error('offline'));
    await store.read(agentRun);
    expect(store.pendingStateOf(agentRun)).toBe('failed');
    query.mockResolvedValueOnce(answersAgent(runSummaryAnswer({ revision: 2 })));
    await store.read(agentRun);
    query.mockRejectedValueOnce(new Error('offline'));
    await store.read(agentRun);
    expect(store.pendingStateOf(agentRun)).toBeNull();
    expect(store.agentUsageOf(agentRun, 'run-1')).toMatchObject({ revision: 2 });
    expect(warned).toHaveBeenCalledTimes(2);
    warned.mockRestore();
  });
});

describe('the note after a compaction (D-13)', () => {
  it("stays until the same run's next live model call; readings and answers do not end it", async () => {
    const store = useTokenUsageMeterStore();
    store.markCompactionCompleted('run-1');
    // The Claude turn-end remainder after a manual /compact is an event without a model call.
    store.applyTokenUsageUpdated(usageEvent({ revision: 13 }, { reports_model_call: false }));
    query.mockResolvedValueOnce(answersAgent(runSummaryAnswer({ revision: 14 })));
    await store.read(agentRun);
    store.applyTokenUsageUpdated(usageEvent({ runId: 'child-run', revision: 1 }));
    expect(store.isAwaitingPostCompactionReading('run-1')).toBe(true);
    expect(store.isAwaitingPostCompactionReading('child-run')).toBe(false);
    // Its next call ends it, also when the answer already had that call.
    store.applyTokenUsageUpdated(usageEvent({ revision: 14 }));
    store.applyTokenUsageUpdated(usageEvent({ revision: 14 }));
    expect(store.isAwaitingPostCompactionReading('run-1')).toBe(false);
  });
});

describe('newest live TPS per exact AgentRun', () => {
  const tps = (output_tokens: number, model: string | null = 'reported-model') => ({ method: 'generation' as const, output_tokens, duration_ms: 10_000, model });

  it('keeps the last call with a TPS, whether its usage was saved or not', () => {
    const store = useTokenUsageMeterStore();
    expect(store.getRunTps('run-1')).toBeNull();
    store.applyTokenUsageUpdated(usageEvent({ revision: 1 }, { output_throughput: tps(2_400) }));
    store.applyTokenUsageUpdated(usageEvent({ revision: 2 })); // a tiny tool call carries no TPS
    expect(store.getRunTps('run-1')).toEqual({ method: 'generation', outputTokens: 2_400, durationMs: 10_000, model: 'reported-model' });
    store.applyTokenUsageUpdated(usageEvent(null, { output_throughput: tps(800, null) }));
    expect(store.getRunTps('run-1')).toMatchObject({ outputTokens: 800, model: null });
    expect(store.getRunTps('other')).toBeNull();
  });

  it('records a delegated run through the common presentation projection', () => {
    const store = useTokenUsageMeterStore();
    const payload = usageEvent({ runId: 'child' }, { output_throughput: tps(500) });
    const projection = toAgentPresentationProjectionMessage({ type: 'TOKEN_USAGE_UPDATED', payload }, 'child');
    if (projection.type !== 'TOKEN_USAGE_UPDATED') throw new Error('Expected usage projection');
    handleTokenUsageUpdated(projection.payload);
    expect(store.getRunTps('child')).toMatchObject({ outputTokens: 500 });
    expect(store.getRunTps('run-1')).toBeNull();
  });
});

// TPS-ATTRIBUTION / AC-005: enter actual exact-identity context owners, not just projection helpers.
describe('TPS through real Org and collaboration context admission', () => {
  const launch = { runtimeKind: 'codex_app_server' as const, llmModelIdentifier: 'configured-alias',
    llmConfig: null, autoExecuteTools: false, workspaceRootPath: null };
  const entries = (statuses: readonly { agent_run_id: string; member_address: string }[]) => statuses.map(row => ({
    agentRunId: row.agent_run_id, memberAddress: parseAgentTeamAddress(row.member_address),
    context: createAgentContext({ agentRunId: row.agent_run_id, address: parseAgentTeamAddress(row.member_address),
      agentDefinitionId: 'test-definition', launch }, '2026-10-13T10:00:00Z', null),
  }));
  const event = (runId: string, address: string, revision: number, output: number) => {
    const payload = usageEvent({ runId, revision },
      { output_throughput: { method: 'end_to_end', output_tokens: output, duration_ms: 10_000, model: `reported-${runId}` } });
    return { kind: 'agent_presentation' as const, agent_run_id: runId, member_address: address,
      message: { type: 'TOKEN_USAGE_UPDATED' as const, payload } };
  };
  it('keeps the Org\'s own target kinds distinct, by run ID', () => {
    const view = taskBearingView();
    // The Org's view holds its own agents; a run it delegated reports through its own run (autobyteus-461 rule 2).
    const org = new AgentOrgExecutionContext({ orgRunId: 'org-run', view, entries: entries(view.agent_statuses) });
    const subjects = [
      ['agent-director', '/director', 'agent_org_direct_agent'],
      ['agent-worker-configured', '/worker', 'agent_org_direct_agent'],
      ['agent-lead-configured', '/team/lead', 'agent_org_team_member'],
    ];
    let sequence = view.base_change_sequence;
    for (const revision of [1, 2]) for (const [index, [id, address]] of subjects.entries()) {
      expect(org.applyEvent(++sequence, event(id!, address!, revision, (index + 1) * 100 * revision))).toBe('applied');
    }
    const meter = useTokenUsageMeterStore();
    for (const [index, [id, , kind]] of subjects.entries()) {
      org.select({ kind: 'agent_execution', agentRunId: id! });
      const selected = org.selectedTarget()!;
      expect(selected.kind).toBe(kind);
      expect(meter.getRunTps(selected.context.state.runId)).toEqual({ method: 'end_to_end',
        outputTokens: (index + 1) * 200, durationMs: 10_000, model: `reported-${id}` });
    }
    expect(meter.getRunTps('org-run')).toBeNull();
    expect(() => org.applyEvent(++sequence, event('agent-lead-configured', '/director', 3, 9999))).toThrow(/identity/);
    expect(meter.getRunTps('agent-lead-configured')).toMatchObject({ outputTokens: 600 });
  });
});
