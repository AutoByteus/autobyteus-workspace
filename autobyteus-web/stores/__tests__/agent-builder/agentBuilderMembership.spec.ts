import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { Kind, type DocumentNode, type FieldNode } from 'graphql';
import { GetWorkspaceRunHistory, ListWorkspaceRunHistory } from '~/graphql/queries/runHistoryQueries';
import { useBuilderRunListStore } from '~/stores/builderRunListStore';
import { useRunHistoryStore } from '~/stores/runHistoryStore';
import { useRunListStore } from '~/stores/runListStore';
import { useWorkspaceStore } from '~/stores/workspace';
import { FIXTURE_ROOT, historyAgentRun, historyGroup, historyTeamRun } from '~/test-support/agentBuilderHistoryFixtures';

const io = vi.hoisted(() => ({ query: vi.fn(), mutate: vi.fn() }));
const runtime = vi.hoisted(() => ({ phone: false }));
vi.mock('~/utils/apolloClient', () => ({ getApolloClient: () => io }));
vi.mock('~/stores/windowNodeContextStore', () => ({
  useWindowNodeContextStore: () => ({ waitForBoundBackendReady: async () => true, getBoundEndpoints: () => ({ agentWs: 'ws://fixture.invalid/ws/agent' }) }),
}));
vi.mock('~/stores/runHistoryStoreSupport', async (original) => ({
  ...await original<typeof import('~/stores/runHistoryStoreSupport')>(),
  buildNextAgentAvatarIndex: async (current: unknown) => current ?? {},
}));
vi.mock('~/utils/remoteAccess/mobileRuntime', async (original) => ({
  ...await original<typeof import('~/utils/remoteAccess/mobileRuntime')>(),
  isMobileRemoteAccessRuntime: () => runtime.phone,
}));

const group = () => historyGroup(
  [historyAgentRun('plain'), historyAgentRun('built', { builderPage: 'AGENT_BUILDER' as const })],
  [historyTeamRun('plain-team'), historyTeamRun('built-team', { builderPage: 'AGENT_BUILDER' as const })],
);

const answer = (workspaces: ReturnType<typeof group>[]) => io.query.mockImplementation(async (request: { query: unknown }) => {
  if (request.query === ListWorkspaceRunHistory) return { data: { listWorkspaceRunHistory: workspaces } };
  if (request.query === GetWorkspaceRunHistory) return { data: { workspaceRunHistory: group() } };
  return { data: { listCollaborationRootHistory: [] } };
});

/** A fresh app that knows the runs' folder: Workspaces shows no other. */
const freshApp = () => {
  setActivePinia(createPinia());
  runtime.phone = false;
  io.query.mockReset();
  useWorkspaceStore().workspaces['ws-1'] = {
    workspaceId: 'ws-1', name: 'Fixture', displayName: 'Fixture', kind: 'filesystem', config: {}, fileExplorer: null,
    nodeIdToNode: {}, workspaceRootPath: FIXTURE_ROOT, absolutePath: FIXTURE_ROOT,
  } as unknown as ReturnType<typeof useWorkspaceStore>['workspaces'][string];
};

/** What each place lists. */
const listed = () => {
  const history = useRunHistoryStore();
  return {
    runs: useRunListStore().entries.map((entry) => entry.runId).sort(),
    workspaceAgentRuns: history.getTreeNodes().flatMap((node) => node.agents.flatMap((agent) => agent.runs.map((run) => run.runId))),
    workspaceTeamRuns: history.getTeamNodes().map((team) => team.teamRunId),
    agentBuilder: useBuilderRunListStore('agentBuilder').entries.map((entry) => entry.runId).sort(),
  };
};

const ON_THE_PAGE_ONLY = {
  runs: ['plain', 'plain-team'],
  workspaceAgentRuns: ['plain'],
  workspaceTeamRuns: ['plain-team'],
  agentBuilder: ['built', 'built-team'],
};

describe('a run started in the Agent Builder is listed there and not in Workspaces or Runs (autobyteus-927)', () => {
  beforeEach(freshApp);

  it('after the full history read', async () => {
    answer([group()]);
    await useRunHistoryStore().fetchTree();
    expect(listed()).toEqual(ON_THE_PAGE_ONLY);
  });

  it('after the read of one folder, which he unfolds in Workspaces', async () => {
    answer([]);
    await useRunHistoryStore().fetchTree();
    await useRunHistoryStore().fetchWorkspaceHistory('ws-1');
    expect(listed()).toEqual(ON_THE_PAGE_ONLY);
  });

  it('on the phone, which has no such page, with every other run', async () => {
    runtime.phone = true;
    answer([group()]);
    await useRunHistoryStore().fetchTree();
    expect(listed()).toEqual({
      runs: ['built', 'built-team', 'plain', 'plain-team'],
      workspaceAgentRuns: expect.arrayContaining(['plain', 'built']),
      workspaceTeamRuns: expect.arrayContaining(['plain-team', 'built-team']),
      agentBuilder: [],
    });
  });

  it('because both history reads ask for the flag of agent runs and of team runs', () => {
    const fieldOf = (node: FieldNode, name: string) => node.selectionSet!.selections
      .find((selection): selection is FieldNode => selection.kind === Kind.FIELD && selection.name.value === name)!;
    const rootOf = (document: DocumentNode): FieldNode => {
      const operation = document.definitions[0]!;
      if (operation.kind !== Kind.OPERATION_DEFINITION) throw new Error('not an operation');
      return operation.selectionSet.selections[0] as FieldNode;
    };
    for (const document of [ListWorkspaceRunHistory, GetWorkspaceRunHistory]) {
      for (const definitions of ['agentDefinitions', 'teamDefinitions']) {
        const runs = fieldOf(fieldOf(rootOf(document), definitions), 'runs');
        expect(fieldOf(runs, 'builderPage')).toBeDefined();
      }
    }
  });
});

describe('a live change of a listed Agent Builder run (autobyteus-927)', () => {
  beforeEach(async () => {
    freshApp();
    answer([group()]);
    await useRunHistoryStore().fetchTree();
  });

  it('patches its row, without rebuilding the lists for a run that Workspaces does not have', () => {
    const history = useRunHistoryStore();
    const rebuilds = history.navigationTopologyRevision;
    history.applyRunNavigationEffect({ kind: 'standalone', runId: 'built', currentStatus: 'running' as never }, { kind: 'PRESENTATION' });
    expect(history.navigationTopologyRevision).toBe(rebuilds);
    history.applyRunNavigationEffect({ kind: 'team_run', teamRunId: 'built-team', isActive: true }, { kind: 'PRESENTATION' });
    expect(history.getBuilderTeamNodes('agentBuilder').map((team) => [team.teamRunId, team.isActive])).toEqual([['built-team', true]]);
  });

  it('applies the last activity its node told to its row', () => {
    const history = useRunHistoryStore();
    expect(history.applyRunActivity({ kind: 'agent_team', runId: 'built-team' }, '2026-12-05T00:00:00.000Z')).toBe(true);
    expect(history.getBuilderTeamNodes('agentBuilder')[0]!.lastActivityAt).toBe('2026-12-05T00:00:00.000Z');
  });
});
