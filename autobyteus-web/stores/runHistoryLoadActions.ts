import { useAgentOrgContextsStore } from '~/stores/agentOrgContextsStore';
import { watch } from 'vue';
import { useAgentSelectionStore, type WorkspaceSelectionIntent, type WorkspaceSelectionOutcome } from '~/stores/agentSelectionStore';
import type { ApolloClient, NormalizedCacheObject } from '@apollo/client/core';
import { getApolloClient } from '~/utils/apolloClient';
import { useWindowNodeContextStore } from '~/stores/windowNodeContextStore';
import { useWorkspaceStore } from '~/stores/workspace';
import { useAgentContextsStore } from '~/stores/agentContextsStore';
import { useAgentRunStore } from '~/stores/agentRunStore';
import { useAgentTeamContextsStore } from '~/stores/agentTeamContextsStore';
import { useDelegatedRunsStore } from '~/stores/delegatedRunsStore';
import { useAgentTeamRunStore } from '~/stores/agentTeamRunStore';
import { useRunHistoryRetiredRunsStore } from '~/stores/runHistoryRetiredRuns';
import { useBuilderRunsStore } from '~/stores/builderRunsStore';
import {
  ListWorkspaceRunHistory,
} from '~/graphql/queries/runHistoryQueries';
import { GetAgentOrgRootHistory, ListCollaborationRootHistory } from '~/graphql/queries/collaborationRootHistoryQueries';
import type {
  AgentOrgRunHistoryItem,
  ListWorkspaceRunHistoryQueryData,
  RunHistoryFamilyErrors,
  RunHistoryWorkspaceGroup,
  RunResumeConfigPayload,
  TeamRunResumeConfigPayload,
} from '~/stores/runHistoryTypes';
import {
  buildNextAgentAvatarIndex,
  flattenWorkspaceTeamRuns,
  parseAgentOrgHistoryItems,
  parseAgentOrgHistoryItem,
} from '~/stores/runHistoryStoreSupport';
import {
  findAgentNameByRunId,
  normalizeRootPath,
} from '~/stores/runHistoryReadModel';
import {
  openAgentRun,
} from '~/services/runOpen/agentRunOpenCoordinator';
import { openTeamRun } from '~/services/runOpen/teamRunOpenCoordinator';
import { TeamMountedElsewhereError } from '~/services/runOpen/teamMountedElsewhereError';
import { hydrateLiveRunContext } from '~/services/runHydration/runContextHydrationService';
import { AgentStatus } from '~/types/agent/AgentStatus';
import type { WorkspaceMetadata } from '~/types/workspace/WorkspaceMetadata';
import {
  applyOfflineOrTerminalCleanup,
} from '~/services/runStatus/agentRuntimeStatusState';

export type RunHistorySelectionMode = 'desktop' | 'mobile';

interface RunHistoryOpenOptions {
  selectionIntent?: WorkspaceSelectionIntent;
  selectionMode?: RunHistorySelectionMode;
}

export interface RunHistoryFetchStoreLike {
  loading: boolean;
  error: string | null;
  workspaceGroups: RunHistoryWorkspaceGroup[];
  agentAvatarByDefinitionId: Record<string, string>;
  resumeConfigByRunId: Record<string, RunResumeConfigPayload>;
  teamResumeConfigByTeamRunId: Record<string, TeamRunResumeConfigPayload>;
  selectedRunId: string | null;
  selectedTeamRunId: string | null;
  selectedTeamMemberAddress: string | null;
  openingRun: boolean;
  agentOrgHistory: AgentOrgRunHistoryItem[];
  historyFamilyErrors: RunHistoryFamilyErrors;
  agentOrgRequestGeneration: number;
  agentOrgSnapshotRevision: number;
  agentOrgRequestSequenceById: Record<string, number>;
  agentOrgHistoryItemErrors: Record<string, string>;

  workspaceRequestGeneration: number;
  workspaceReadPending?: boolean;
  historyWindow: number | null;
  refreshRunNavigationTopology(reason: string): void;
  findAgentNameByRunId(runId: string): string | null;
  ensureWorkspaceByRootPath(rootPath: string): Promise<string | null>;
  resolveWorkspaceMetadataByRootPath(rootPath: string): Promise<WorkspaceMetadata | null>;
}

const readAgentOrgHistory = async (
  client: ApolloClient<NormalizedCacheObject>,
): Promise<AgentOrgRunHistoryItem[]> => {
  const result = await client.query<{ listCollaborationRootHistory: unknown }>({
    query: ListCollaborationRootHistory,
    fetchPolicy: 'network-only',
    context: { queryDeduplication: false },
  });
  if (result.errors?.length) {
    throw new Error(result.errors.map((error) => error.message).join(', '));
  }
  return parseAgentOrgHistoryItems(result.data?.listCollaborationRootHistory ?? []);
};

export const fetchRunHistoryTree = async (
  store: RunHistoryFetchStoreLike,
  options: { quiet?: boolean } = {},
): Promise<void> => {
  const quiet = options.quiet === true;
  // Every read, first or quiet, uses the store's one read window (`null`: every run).
  const limitPerAgent = store.historyWindow;
  const requests = store.agentOrgRequestSequenceById;
  const agentOrgGeneration = ++store.agentOrgRequestGeneration;
  // An older workspace snapshot must not be applied (or reconciled) after a newer one.
  const workspaceGeneration = ++store.workspaceRequestGeneration;
  store.workspaceReadPending = true;
  if (!quiet) {
    store.loading = true;
    store.error = null;
  }

  try {
    const windowNodeContextStore = useWindowNodeContextStore();
    const isReady = await windowNodeContextStore.waitForBoundBackendReady();
    if (!isReady) {
      throw new Error(windowNodeContextStore.lastReadyError || 'Bound backend is not ready');
    }

    const client = getApolloClient();
    const workspaceBranch = (async () => {
      try {
        const result = await client.query<ListWorkspaceRunHistoryQueryData>({
          query: ListWorkspaceRunHistory,
          variables: { limitPerAgent },
          fetchPolicy: 'network-only',
        });
        if (result.errors?.length) {
          throw new Error(result.errors.map((error: { message: string }) => error.message).join(', '));
        }
        if (workspaceGeneration !== store.workspaceRequestGeneration || requests !== store.agentOrgRequestSequenceById) return;
        store.workspaceGroups = result.data?.listWorkspaceRunHistory || [];
        useRunHistoryRetiredRunsStore().reconcileHistoryRead(store.workspaceGroups, limitPerAgent);
        useBuilderRunsStore().noteListed(store.workspaceGroups);
        store.historyFamilyErrors = { ...store.historyFamilyErrors, workspace: null };
        store.error = null;
        store.refreshRunNavigationTopology('workspace-history-ready');
        const nextAvatars = await buildNextAgentAvatarIndex(
          store.agentAvatarByDefinitionId,
          { loadDefinitionsIfNeeded: true },
        );
        if (workspaceGeneration !== store.workspaceRequestGeneration || requests !== store.agentOrgRequestSequenceById) return;
        const priorAvatars = store.agentAvatarByDefinitionId;
        if (Object.keys(priorAvatars).length !== Object.keys(nextAvatars).length
          || Object.keys(nextAvatars).some(id => nextAvatars[id] !== priorAvatars[id])) {
          store.agentAvatarByDefinitionId = nextAvatars;
          store.refreshRunNavigationTopology('workspace-history-enriched');
        }
        await reconcileDiscoveredActiveRuns(store);
      } catch (error) {
        if (workspaceGeneration !== store.workspaceRequestGeneration || requests !== store.agentOrgRequestSequenceById) return;
        const detail = error instanceof Error ? error.message : String(error);
        store.historyFamilyErrors = { ...store.historyFamilyErrors, workspace: detail };
        if (!quiet) store.error = detail;
      }
    })();

    const agentOrgBranch = (async () => {
      try {
        const rows = await readAgentOrgHistory(client);
        if (agentOrgGeneration !== store.agentOrgRequestGeneration || requests !== store.agentOrgRequestSequenceById) return;
        store.agentOrgHistory = rows;
        store.agentOrgSnapshotRevision += 1;
        store.agentOrgHistoryItemErrors = {};
        store.historyFamilyErrors = { ...store.historyFamilyErrors, agentOrg: null };
        store.refreshRunNavigationTopology('agent-org-history-ready');
        useAgentOrgContextsStore().reconcileRetainedHistory(rows.map((row) => row.rootRunId));
      } catch (error) {
        if (agentOrgGeneration !== store.agentOrgRequestGeneration || requests !== store.agentOrgRequestSequenceById) return;
        const detail = error instanceof Error ? error.message : String(error);
        store.historyFamilyErrors = { ...store.historyFamilyErrors, agentOrg: detail };
      }
    })();

    // Completion still includes enrichment/reconnection; visible families do not wait for it.
    await Promise.all([workspaceBranch, agentOrgBranch]);
  } catch (error: any) {
    const detail = error?.message || 'Failed to load run history.';
    if (requests !== store.agentOrgRequestSequenceById) return;
    store.historyFamilyErrors = {
      workspace: workspaceGeneration === store.workspaceRequestGeneration ? detail : store.historyFamilyErrors.workspace,
      agentOrg: agentOrgGeneration === store.agentOrgRequestGeneration
        ? detail
        : store.historyFamilyErrors.agentOrg,
    };
    if (!quiet && workspaceGeneration === store.workspaceRequestGeneration) {
      store.error = detail;
    }
  } finally {
    if (workspaceGeneration === store.workspaceRequestGeneration) store.workspaceReadPending = false;
    if (!quiet && workspaceGeneration === store.workspaceRequestGeneration && requests === store.agentOrgRequestSequenceById) {
      store.loading = false;
    }
  }
};

export const refreshAgentOrgHistoryForStore = async (
  store: RunHistoryFetchStoreLike,
): Promise<void> => {
  const requests = store.agentOrgRequestSequenceById;
  const generation = ++store.agentOrgRequestGeneration;
  try {
    const windowNodeContextStore = useWindowNodeContextStore();
    const isReady = await windowNodeContextStore.waitForBoundBackendReady();
    if (!isReady) throw new Error(windowNodeContextStore.lastReadyError || 'Bound backend is not ready');
    const rows = await readAgentOrgHistory(getApolloClient());
    if (generation !== store.agentOrgRequestGeneration || requests !== store.agentOrgRequestSequenceById) return;
    store.agentOrgHistory = rows;
    store.agentOrgSnapshotRevision += 1;
    store.agentOrgHistoryItemErrors = {};
    store.refreshRunNavigationTopology('agent-org-history-refresh');
    useAgentOrgContextsStore().reconcileRetainedHistory(rows.map((row) => row.rootRunId));
    store.historyFamilyErrors = { ...store.historyFamilyErrors, agentOrg: null };
  } catch (error) {
    if (generation !== store.agentOrgRequestGeneration || requests !== store.agentOrgRequestSequenceById) return;
    const detail = error instanceof Error ? error.message : String(error);
    store.historyFamilyErrors = { ...store.historyFamilyErrors, agentOrg: detail };
  }
};

export const refreshAgentOrgHistoryItemForStore = async (
  store: RunHistoryFetchStoreLike,
  orgRunId: string,
): Promise<void> => {
  const id = orgRunId.trim();
  if (!id) throw new Error('orgRunId is required.');
  const requests = store.agentOrgRequestSequenceById;
  const sequence = requests[id] = (requests[id] ?? 0) + 1;
  const snapshotRevision = store.agentOrgSnapshotRevision;
  ++store.agentOrgRequestGeneration;
  const current = () => requests === store.agentOrgRequestSequenceById
    && requests[id] === sequence && snapshotRevision === store.agentOrgSnapshotRevision;
  try {
    const backend = useWindowNodeContextStore();
    if (!await backend.waitForBoundBackendReady()) throw new Error(backend.lastReadyError || 'Bound backend is not ready');
    if (!current()) return;
    const result = await getApolloClient().query<{ getAgentOrgRootHistory: unknown }>({
      query: GetAgentOrgRootHistory, variables: { orgRunId: id },
      fetchPolicy: 'network-only', context: { queryDeduplication: false },
    });
    if (result.errors?.length) throw new Error(result.errors.map(error => error.message).join(', '));
    const value = result.data?.getAgentOrgRootHistory;
    const row = value === null ? null : parseAgentOrgHistoryItem(value, id);
    if (!current()) return;
    ++store.agentOrgRequestGeneration; // A full read started during this request cannot erase its accepted result.
    const otherRows = store.agentOrgHistory.filter(item => item.rootRunId !== id);
    store.agentOrgHistory = row
      ? [...otherRows, row].sort((a, b) => b.createdAt.localeCompare(a.createdAt)) : otherRows;
    const errors = { ...store.agentOrgHistoryItemErrors }; delete errors[id]; store.agentOrgHistoryItemErrors = errors;
    store.refreshRunNavigationTopology('agent-org-history-item-ready');
    if (row) useAgentOrgContextsStore().reconcileRetainedHistory([id]);
  } catch (cause) {
    if (!current()) return;
    store.agentOrgHistoryItemErrors = { ...store.agentOrgHistoryItemErrors,
      [id]: cause instanceof Error ? cause.message : String(cause) };
  }
};

/**
 * Brings the open runs and Teams in line with a list read. The list holds only a part of the runs, so it decides only
 * about the rows it holds: an open run or Team that is missing from it keeps its status and its stream, which tells its
 * state (autobyteus-69). A held row that is active is connected; one that is not reads Offline, unless a rule below
 * leaves it to its stream.
 */
export const reconcileDiscoveredActiveRuns = async (
  store: RunHistoryFetchStoreLike,
): Promise<void> => {
  const listedAgentRuns = flattenWorkspaceAgentRuns(store.workspaceGroups);
  const listedAgentRunIds = new Set(listedAgentRuns.map((run) => run.runId.trim()));
  const activeAgentRunById = new Map(listedAgentRuns
    .filter((run) => run.isActive || run.shouldConnectStream === true)
    .map((run) => [run.runId.trim(), run] as const)
    .filter(([runId]) => Boolean(runId)));
  const activeAgentRunIds = new Set(activeAgentRunById.keys());
  const listedTeamRuns = flattenWorkspaceTeamRuns(store.workspaceGroups);
  const listedTeamRunIds = new Set(listedTeamRuns.map((teamRun) => teamRun.teamRunId.trim()));
  const activeTeamRunById = new Map(listedTeamRuns
    .filter((teamRun) => teamRun.isActive)
    .map((teamRun) => [teamRun.teamRunId.trim(), teamRun] as const)
    .filter(([teamRunId]) => Boolean(teamRunId)));
  const activeTeamRunIds = new Set(activeTeamRunById.keys());
  const agentContextsStore = useAgentContextsStore();
  const agentRunStore = useAgentRunStore();
  const teamContextsStore = useAgentTeamContextsStore();
  const agentTeamRunStore = useAgentTeamRunStore();

  const delegatedRuns = useDelegatedRunsStore();
  for (const [runId, context] of agentContextsStore.runs.entries()) {
    if (!listedAgentRunIds.has(runId) || activeAgentRunIds.has(runId)) {
      continue;
    }
    // A delegated run opened from its delegator's view keeps its own stream (rule 2, SR-045), also when listed.
    if (delegatedRuns.ownsAgentRun(runId)) continue;
    // A send to this run awaits server activation; this snapshot may predate it (D-14).
    if (agentRunStore.isActivationPending(runId)) {
      continue;
    }

    if (agentRunStore.isAgentStreamReady(runId)) {
      agentRunStore.disconnectAgentStream(runId);
    }
    if (context.state.currentStatus !== AgentStatus.Error) {
      applyOfflineOrTerminalCleanup(context);
    } else {
      applyOfflineOrTerminalCleanup(context, AgentStatus.Error);
    }
  }

  for (const runId of activeAgentRunIds) {
    // Server-confirmed activation ends a pending send.
    agentRunStore.clearActivationPending(runId);
    const activeRun = activeAgentRunById.get(runId);
    const existingContext = agentContextsStore.getRun(runId);
    if (existingContext) {
      // Its stream's snapshot sets its status; until then it keeps the last one shown (autobyteus-541 D-C1).
      existingContext.config.isLocked = true;
      if (!agentRunStore.isAgentStreamReady(runId)) agentRunStore.connectToAgentStream(runId);
      continue;
    }

    try {
      await hydrateLiveRunContext({
        runId,
        fallbackAgentName: findAgentNameByRunId(store.workspaceGroups, runId),
        resolveWorkspaceMetadataByRootPath: (rootPath: string) =>
          store.resolveWorkspaceMetadataByRootPath(rootPath),
        ensureWorkspaceByRootPath: (rootPath: string) => store.ensureWorkspaceByRootPath(rootPath),
        currentStatus: activeRun?.status ?? AgentStatus.Running,
      });
      agentRunStore.connectToAgentStream(runId);
    } catch (error) {
      console.warn(`[runHistorySync] Failed to hydrate active run '${runId}'.`, error);
    }
  }

  for (const teamContext of teamContextsStore.allTeamRuns) {
    const rootTeamRunId = teamContext.view.getRootTeamRunId();
    if (!listedTeamRunIds.has(rootTeamRunId) || activeTeamRunIds.has(rootTeamRunId)) {
      continue;
    }

    // An open Team's view keeps its stream, which tells its state, active or stopped (autobyteus-461 SR-045).
    if (agentTeamRunStore.isTeamStreamReady(rootTeamRunId)) continue;
    teamContext.view.setRootTeamActive(false);
    teamContext.view.listAgentContextEntries().forEach(({ agentContext }) => {
      if (agentContext.state.currentStatus !== AgentStatus.Error) {
        applyOfflineOrTerminalCleanup(agentContext);
      } else {
        applyOfflineOrTerminalCleanup(agentContext, AgentStatus.Error);
      }
    });
  }

  for (const [teamRunId, activeTeamRun] of activeTeamRunById.entries()) {
    const existingTeamContext = teamContextsStore.getTeamContextById(teamRunId);
    if (existingTeamContext) {
      existingTeamContext.view.setRootTeamActive(true);
      // Its members keep their last status until the stream's snapshot (autobyteus-541 D-C1); a recovering stream is
      // its recovery owner's.
      if (agentTeamRunStore.isTeamStreamReopenRequired(teamRunId)) continue;
      existingTeamContext.view.listAgentContextEntries().forEach(({ agentContext }) => { agentContext.config.isLocked = true; });
      if (!agentTeamRunStore.isTeamStreamReady(teamRunId)) agentTeamRunStore.connectToTeamStream(teamRunId);
      continue;
    }

    try {
      await openTeamRun({
        teamRunId,
        agentRunId: activeTeamRun.members.find(
          (member) => member.memberAddress === activeTeamRun.coordinatorAddress,
        )?.agentRunId ?? null,
        resolveWorkspaceMetadataByRootPath: (rootPath: string) =>
          store.resolveWorkspaceMetadataByRootPath(rootPath),
        ensureWorkspaceByRootPath: (rootPath: string) => store.ensureWorkspaceByRootPath(rootPath),
        selectRun: false,
      });
    } catch (error) {
      // Another open mounted it meanwhile: that context owns it (autobyteus-685 C-1).
      if (error instanceof TeamMountedElsewhereError) continue;
      console.warn(`[runHistorySync] Failed to hydrate active team run '${teamRunId}'.`, error);
    }
  }
};

export const openHistoricalRun = async (
  store: RunHistoryFetchStoreLike,
  runId: string,
  options: RunHistoryOpenOptions = {},
): Promise<WorkspaceSelectionOutcome> => {
  const intent = options.selectionIntent ?? useAgentSelectionStore().beginSelectionIntent();
  if (!intent.isCurrent()) return { disposition: 'superseded' };
  const stopWatching = watch(intent.isCurrent, (current) => { if (!current) store.openingRun = false; }, { flush: 'sync' });
  store.openingRun = true;
  store.error = null;

  try {
    const result = await openAgentRun({
      runId,
      selectionIntent: intent,
      fallbackAgentName: store.findAgentNameByRunId(runId),
      resolveWorkspaceMetadataByRootPath: (rootPath: string) =>
        store.resolveWorkspaceMetadataByRootPath(rootPath),
      selectionMode: options.selectionMode,
    });

    if (result.disposition === 'superseded' || !intent.isCurrent()) return { disposition: 'superseded' };
    store.resumeConfigByRunId[runId] = result.resumeConfig;
    store.selectedRunId = result.runId;
    store.selectedTeamRunId = null;
    store.selectedTeamMemberAddress = null;
    return { disposition: 'committed' };
  } catch (error: any) {
    if (!intent.isCurrent()) return { disposition: 'superseded' };
    store.error = error?.message || `Failed to open run '${runId}'.`;
    throw error;
  } finally {
    stopWatching();
    if (intent.isCurrent()) store.openingRun = false;
  }
};

export const resolveRunHistoryWorkspaceMetadataByRootPath = async (
  rootPath: string,
): Promise<WorkspaceMetadata | null> => {
  const workspaceStore = useWorkspaceStore();
  try {
    return await workspaceStore.resolveWorkspaceMetadataByRootPath(rootPath);
  } catch {
    return null;
  }
};

/**
 * The workspace ID for a root path: a workspace already listed, else the one the node registers for it.
 * Throws when the node refuses the path (`WORKSPACE_PATH_REFUSED`) or the request fails.
 */
export const findOrRegisterWorkspaceByRootPath = async (
  rootPath: string,
): Promise<string> => {
  const workspaceStore = useWorkspaceStore();
  const normalizedRootPath = normalizeRootPath(rootPath) || rootPath.trim();
  const findWorkspaceIdByRootPath = (): string | null => {
    const matchingWorkspace = workspaceStore.allWorkspaces.find((workspace) => {
      const normalizedWorkspaceRoot = normalizeRootPath(
        workspace.absolutePath
          || workspace.workspaceConfig?.root_path
          || workspace.workspaceConfig?.rootPath
          || null,
      );
      return normalizedWorkspaceRoot === normalizedRootPath;
    });
    return matchingWorkspace?.workspaceId || null;
  };

  const cachedWorkspaceId = findWorkspaceIdByRootPath();
  if (cachedWorkspaceId) {
    return cachedWorkspaceId;
  }

  if (!workspaceStore.workspacesFetched) {
    try {
      await workspaceStore.fetchAllWorkspaces();
    } catch {
      // Fallback to direct creation below.
    }
  }

  return findWorkspaceIdByRootPath() ?? await workspaceStore.createWorkspace({ root_path: normalizedRootPath });
};

/** History restore: the workspace for a recorded root path, or `null` when there is none to open. */
export const ensureRunHistoryWorkspaceByRootPath = async (
  rootPath: string,
): Promise<string | null> => {
  if (!rootPath.trim()) {
    return null;
  }
  try {
    return await findOrRegisterWorkspaceByRootPath(rootPath);
  } catch {
    return null;
  }
};
