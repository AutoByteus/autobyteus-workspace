import { defineStore } from 'pinia';
import { useWorkspaceStore } from '~/stores/workspace';
import { AgentStatus } from '~/types/agent/AgentStatus';
import type {
  AgentOrgRunHistoryItem,
  RunHistoryFamilyErrors,
  RunHistoryWorkspaceGroup,
  RunResumeConfigPayload,
  TeamMemberInspectionAttempt,
  TeamRunResumeConfigPayload,
  WorkspaceHistoryWorkspaceNode,
} from '~/stores/runHistoryTypes';
import {
  findAgentNameByRunId as findAgentNameFromHistory,
  formatRunHistoryRelativeTime,
} from '~/stores/runHistoryReadModel';
import type { WorkspaceSelectionIntent, WorkspaceSelectionOutcome } from './agentSelectionStore';
import { openTeamMemberRunFromHistory, selectTreeRunFromHistory } from '~/stores/runHistorySelectionActions';
import {
  type RunTreeRow,
  type RunTreeWorkspaceNode,
} from '~/utils/runTreeProjection';
import {
  ensureRunHistoryWorkspaceByRootPath,
  fetchRunHistoryTree,
  refreshAgentOrgHistoryForStore,
  refreshAgentOrgHistoryItemForStore,
  openHistoricalRun,
  resolveRunHistoryWorkspaceMetadataByRootPath,
  type RunHistorySelectionMode,
} from '~/stores/runHistoryLoadActions';
import {
  archiveAgentOrgRunInHistoryStore, archiveAgentOrgRunsInHistoryStore, archiveAgentRunGroupInHistoryStore,
  archiveRunInHistoryStore, archiveRunsInHistoryStore, archiveTeamRunInHistoryStore, archiveTeamRunsInHistoryStore, type RunArchiveTargets,
  deleteAgentOrgRunFromHistoryStore, deleteRunFromHistoryStore, deleteTeamRunFromHistoryStore,
} from '~/stores/runHistoryMutationActions';
import { fetchWorkspaceHistoryForStore, pruneWorkspaceHistoryForStore } from '~/stores/runHistoryWorkspaceHistoryActions';
import {
  runHistoryMemberIndexKey,
  type RunHistoryAgentNavigationAncestry,
  type RunHistoryNavigationProjectionState,
  type RunHistoryTeamNavigationAncestry,
} from './runHistoryNavigationProjection';
import type { RunNavigationEffect } from '~/services/agentStreaming/agentStreamMutationEffects';
import type { RunNavigationTarget } from './runHistoryNavigationPatches';
import type { RunStatusRunRef } from '@autobyteus/collaboration-stream-contracts';
import {
  applyRunActivityForStore,
  applyRunNavigationEffectForStore,
  refreshRunNavigationTopologyForStore,
} from './runHistoryNavigationStoreActions';
import {
  inspectTeamMemberForStore,
  teamMemberInspectionIdentity,
} from './runHistoryTeamMemberInspectionActions';
import type { TeamMemberInspectionResult } from '~/services/runOpen/teamMemberInspectionCoordinator';
import { getApolloClient } from '~/utils/apolloClient';
import { GetAgentRunResumeConfig, GetTeamRunResumeConfig } from '~/graphql/queries/runHistoryQueries';
import { teamRunExecutionTreeDtoSchema } from '@autobyteus/team-stream-contracts';
import { useRunTreeStore } from '~/stores/runTreeStore';
import { teamRowsAboveAgent } from '~/utils/runTree/runTreeAgents';

export const useRunHistoryStore = defineStore('runHistory', {
  state: () => ({
    workspaceGroups: [] as RunHistoryWorkspaceGroup[],
    agentOrgHistory: [] as AgentOrgRunHistoryItem[],
    historyFamilyErrors: { workspace: null, agentOrg: null } as RunHistoryFamilyErrors,
    agentOrgRequestGeneration: 0,
    agentOrgSnapshotRevision: 0,
    agentOrgRequestSequenceById: {} as Record<string, number>,
    agentOrgHistoryItemErrors: {} as Record<string, string>,
    workspaceRequestGeneration: 0,
    historyWindow: 6 as number | null, // agent runs read per agent and folder; null: every run. The one owner of the cap (DS-002).
    workspaceHistoryLoadingById: {} as Record<string, boolean>,
    workspaceHistoryErrorById: {} as Record<string, string | null>,
    agentAvatarByDefinitionId: {} as Record<string, string>,
    resumeConfigByRunId: {} as Record<string, RunResumeConfigPayload>,
    teamResumeConfigByTeamRunId: {} as Record<string, TeamRunResumeConfigPayload>,
    selectedRunId: null as string | null,
    selectedTeamRunId: null as string | null,
    selectedTeamMemberAddress: null as string | null,
    teamMemberInspectionByIdentity: {} as Record<string, TeamMemberInspectionAttempt | undefined>,
    navigationProjection: null as RunHistoryNavigationProjectionState | null,
    agentBuilderNavigationProjection: null as RunHistoryNavigationProjectionState | null,
    navigationTopologyRevision: 0,
    navigationPatchRevision: 0,
    loading: false,
    openingRun: false,
    error: null as string | null,
  }),

  getters: {
    agentOrgHistoryError: (state): string | null => state.historyFamilyErrors.agentOrg
      || Object.values(state.agentOrgHistoryItemErrors)[0] || null,
    getResumeConfig: (state) => (runId: string): RunResumeConfigPayload | null => {
      return state.resumeConfigByRunId[runId] || null;
    },

    getModelConfigEditability: (state) => (runId: string) =>
      state.resumeConfigByRunId[runId]?.modelConfigEditability ?? null,

    /** The listed standalone Agent runs, active or stopped (the history poll's status read, autobyteus-426 D-09, -435). */
    listedAgentRunIds: (state): string[] => state.workspaceGroups.flatMap((group) =>
      group.agentDefinitions.flatMap((agent) => agent.runs.map((run) => run.runId))),

    isRunActive: (state) => (runId: string): boolean => {
      return Boolean(state.resumeConfigByRunId[runId]?.isActive);
    },

    isWorkspaceLockedForRun: (state) => (runId: string): boolean => {
      return Boolean(state.resumeConfigByRunId[runId]);
    },

    isRuntimeLockedForRun: (state) => (runId: string): boolean => {
      return Boolean(state.resumeConfigByRunId[runId]);
    },
  },

  actions: {
    async loadWorkspaceCatalogForNavigation(): Promise<void> {
      const workspaceStore = useWorkspaceStore();
      if (workspaceStore.workspacesFetched) return;
      await workspaceStore.fetchAllWorkspaces();
      if (!workspaceStore.workspacesFetched) return;
      this.refreshRunNavigationTopology('workspace-catalog-load');
    },

    /**
     * The one read window (workspace-tree-vs-chooser DS-002): agent runs read per agent and folder, `null` for every run.
     * The run section sets it from its view (Runs, Projects: `null`; Workspaces: 6); the phone reads every run (`null`). Every read uses it.
     */
    setHistoryWindow(limitPerAgent: number | null): void { this.historyWindow = limitPerAgent; },

    async fetchTree(options: { quiet?: boolean } = {}): Promise<void> {
      await fetchRunHistoryTree(this, options);
    },

    async refreshAgentOrgHistory(): Promise<void> {
      await refreshAgentOrgHistoryForStore(this);
    },

    async refreshAgentOrgHistoryItem(orgRunId: string): Promise<void> {
      await refreshAgentOrgHistoryItemForStore(this, orgRunId);
    },

    async openRun(runId: string, options: { selectionMode?: RunHistorySelectionMode; selectionIntent?: WorkspaceSelectionIntent } = {}): Promise<WorkspaceSelectionOutcome> {
      const result = await openHistoricalRun(this, runId, options);
      if (result.disposition === 'committed') this.refreshRunNavigationTopology('standalone-open');
      return result;
    },

    markRunAsActive(runId: string): void {
      const resumeConfig = this.resumeConfigByRunId[runId];
      if (resumeConfig) {
        this.resumeConfigByRunId[runId] = {
          ...resumeConfig,
          isActive: true,
          modelConfigEditability: {
            ...resumeConfig.modelConfigEditability,
            editable: false,
            reason: 'RUN_ACTIVE',
          },
        };
      }

      this.workspaceGroups = this.workspaceGroups.map((workspace) => ({
        ...workspace,
        agentDefinitions: workspace.agentDefinitions.map((agent) => ({
          ...agent,
          runs: agent.runs.map((run) =>
            run.runId === runId
              ? {
                  ...run,
                  isActive: true,
                  status: AgentStatus.Running,
                }
              : run,
          ),
        })),
      }));
      this.refreshRunNavigationTopology('run-active');
    },

    markRunAsInactive(runId: string): void {
      const resumeConfig = this.resumeConfigByRunId[runId];
      if (resumeConfig) {
        this.resumeConfigByRunId[runId] = {
          ...resumeConfig,
          isActive: false,
          modelConfigEditability: {
            ...resumeConfig.modelConfigEditability,
            editable: false,
            reason: 'REFRESH_REQUIRED',
          },
        };
      }

      this.workspaceGroups = this.workspaceGroups.map((workspace) => ({
        ...workspace,
        agentDefinitions: workspace.agentDefinitions.map((agent) => ({
          ...agent,
          runs: agent.runs.map((run) =>
            run.runId === runId
              ? {
                  ...run,
                  isActive: false,
                  status: AgentStatus.Offline,
                }
              : run,
          ),
        })),
      }));
      this.refreshRunNavigationTopology('run-inactive');
    },

    reconcileActiveRunIds(activeRunIds: Iterable<string>): void {
      const activeSet = new Set(
        Array.from(activeRunIds).map((runId) => runId.trim()).filter(Boolean),
      );

      const nextResumeConfigs: Record<string, RunResumeConfigPayload> = {};
      for (const [runId, resumeConfig] of Object.entries(this.resumeConfigByRunId)) {
        nextResumeConfigs[runId] = {
          ...resumeConfig,
          isActive: activeSet.has(runId),
          modelConfigEditability: activeSet.has(runId)
            ? { ...resumeConfig.modelConfigEditability, editable: false, reason: 'RUN_ACTIVE' }
            : resumeConfig.modelConfigEditability,
        };
      }
      this.resumeConfigByRunId = nextResumeConfigs;

      this.workspaceGroups = this.workspaceGroups.map((workspace) => ({
        ...workspace,
        agentDefinitions: workspace.agentDefinitions.map((agent) => ({
          ...agent,
          runs: agent.runs.map((run) => {
            const isActive = activeSet.has(run.runId);
            return {
              ...run,
              isActive,
              status: isActive ? AgentStatus.Running : AgentStatus.Offline,
            };
          }),
        })),
      }));
      this.refreshRunNavigationTopology('run-reconcile');
    },

    applyAgentOrgActivity(orgRunId: string, isActive: boolean): void {
      const row = this.agentOrgHistory.find(run => run.rootRunId === orgRunId);
      if (!row || row.isActive === isActive) return;
      this.agentOrgRequestGeneration += 1;
      this.agentOrgRequestSequenceById[orgRunId] = (this.agentOrgRequestSequenceById[orgRunId] ?? 0) + 1;
      this.agentOrgHistory = this.agentOrgHistory.map(run => run === row ? { ...run, isActive } : run);
      this.refreshRunNavigationTopology('agent-org-activity');
    },

    markTeamAsActive(teamRunId: string): void {
      this.workspaceGroups = this.workspaceGroups.map((workspace) => ({
        ...workspace,
        teamDefinitions: workspace.teamDefinitions.map((teamDefinition) => ({
          ...teamDefinition,
          runs: teamDefinition.runs.map((team) =>
            team.teamRunId !== teamRunId
              ? team
              : {
                  ...team,
                  isActive: true,
                }),
        })),
      }));

      const existing = this.teamResumeConfigByTeamRunId[teamRunId];
      if (existing) {
        this.teamResumeConfigByTeamRunId[teamRunId] = {
          ...existing,
          isActive: true,
          modelConfigEditability: { ...existing.modelConfigEditability, editable: false, reason: 'RUN_ACTIVE' },
        };
      }
      this.refreshRunNavigationTopology('team-active');
    },

    markTeamAsInactive(teamRunId: string): void {
      this.workspaceGroups = this.workspaceGroups.map((workspace) => ({
        ...workspace,
        teamDefinitions: workspace.teamDefinitions.map((teamDefinition) => ({
          ...teamDefinition,
          runs: teamDefinition.runs.map((team) =>
            team.teamRunId !== teamRunId
              ? team
              : {
                  ...team,
                  isActive: false,
                  members: team.members.map((member) => ({
                    ...member,
                    status: AgentStatus.Offline,
                  })),
                }),
        })),
      }));

      const existing = this.teamResumeConfigByTeamRunId[teamRunId];
      if (existing) {
        this.teamResumeConfigByTeamRunId[teamRunId] = {
          ...existing,
          isActive: false,
          modelConfigEditability: { ...existing.modelConfigEditability, editable: false, reason: 'REFRESH_REQUIRED' },
        };
      }
      this.refreshRunNavigationTopology('team-inactive');
    },

    reconcileActiveTeamRunIds(activeTeamRunIds: Iterable<string>): void {
      const activeSet = new Set(
        Array.from(activeTeamRunIds).map((teamRunId) => teamRunId.trim()).filter(Boolean),
      );

      const nextTeamResumeConfigs: Record<string, TeamRunResumeConfigPayload> = {};
      for (const [teamRunId, resumeConfig] of Object.entries(this.teamResumeConfigByTeamRunId)) {
        nextTeamResumeConfigs[teamRunId] = {
          ...resumeConfig,
          isActive: activeSet.has(teamRunId),
          modelConfigEditability: activeSet.has(teamRunId)
            ? { ...resumeConfig.modelConfigEditability, editable: false, reason: 'RUN_ACTIVE' }
            : resumeConfig.modelConfigEditability,
        };
      }
      this.teamResumeConfigByTeamRunId = nextTeamResumeConfigs;

      this.workspaceGroups = this.workspaceGroups.map((workspace) => ({
        ...workspace,
        teamDefinitions: workspace.teamDefinitions.map((teamDefinition) => ({
          ...teamDefinition,
          runs: teamDefinition.runs.map((team) => {
            const isActive = activeSet.has(team.teamRunId);
            return {
              ...team,
              isActive,
              members: team.members.map((member) => ({
                ...member,
                status: isActive ? member.status : AgentStatus.Offline,
              })),
            };
          }),
        })),
      }));
      this.refreshRunNavigationTopology('team-reconcile');
    },

    async refreshAgentResumeConfig(runId: string): Promise<RunResumeConfigPayload> {
      const response = await getApolloClient().query<{ getAgentRunResumeConfig: RunResumeConfigPayload }>({
        query: GetAgentRunResumeConfig,
        variables: { runId },
        fetchPolicy: 'network-only',
      });
      if (response.errors?.length) throw new Error(response.errors.map((error: { message: string }) => error.message).join(', '));
      const payload = response.data?.getAgentRunResumeConfig;
      if (!payload) throw new Error(`Run resume config payload missing for '${runId}'.`);
      this.resumeConfigByRunId[runId] = payload;
      return payload;
    },

    async refreshTeamResumeConfig(teamRunId: string): Promise<TeamRunResumeConfigPayload> {
      const response = await getApolloClient().query<{ getTeamRunResumeConfig: {
        teamRunId: string;
        isActive: boolean;
        executionTree: unknown;
        modelConfigEditability: TeamRunResumeConfigPayload['modelConfigEditability'];
        application?: TeamRunResumeConfigPayload['application'];
      } }>({
        query: GetTeamRunResumeConfig,
        variables: { teamRunId },
        fetchPolicy: 'network-only',
      });
      if (response.errors?.length) throw new Error(response.errors.map((error: { message: string }) => error.message).join(', '));
      const raw = response.data?.getTeamRunResumeConfig;
      if (!raw) throw new Error(`Team resume config payload missing for '${teamRunId}'.`);
      const payload: TeamRunResumeConfigPayload = {
        teamRunId: raw.teamRunId,
        isActive: raw.isActive,
        executionTree: teamRunExecutionTreeDtoSchema.parse(raw.executionTree),
        modelConfigEditability: raw.modelConfigEditability,
        application: raw.application ?? null,
      };
      if (payload.teamRunId !== teamRunId || payload.executionTree.root_team.team_run_id !== teamRunId) {
        throw new Error(`Team execution tree root identity mismatch for '${teamRunId}'.`);
      }
      this.teamResumeConfigByTeamRunId[teamRunId] = payload;
      return payload;
    },

    async deleteRun(runId: string): Promise<boolean> {
      const changed = await deleteRunFromHistoryStore(this, runId);
      if (changed) this.refreshRunNavigationTopology('run-delete');
      return changed;
    },

    async archiveRun(runId: string): Promise<boolean> {
      const changed = await archiveRunInHistoryStore(this, runId);
      if (changed) this.refreshRunNavigationTopology('run-archive');
      return changed;
    },

    async deleteTeamRun(teamRunId: string): Promise<boolean> {
      const changed = await deleteTeamRunFromHistoryStore(this, teamRunId);
      if (changed) this.refreshRunNavigationTopology('team-delete');
      return changed;
    },

    async archiveTeamRun(teamRunId: string): Promise<boolean> {
      const changed = await archiveTeamRunInHistoryStore(this, teamRunId);
      if (changed) this.refreshRunNavigationTopology('team-archive');
      return changed;
    },

    async deleteAgentOrgRun(orgRunId: string): Promise<boolean> {
      const changed = await deleteAgentOrgRunFromHistoryStore(this, orgRunId);
      if (changed) this.refreshRunNavigationTopology('agent-org-delete');
      return changed;
    },

    async archiveAgentOrgRun(orgRunId: string): Promise<boolean> {
      const changed = await archiveAgentOrgRunInHistoryStore(this, orgRunId);
      if (changed) this.refreshRunNavigationTopology('agent-org-archive');
      return changed;
    },

    archiveAgentRunGroup(workspaceRootPath: string, agentDefinitionId: string) {
      return archiveAgentRunGroupInHistoryStore(this, workspaceRootPath, agentDefinitionId);
    },
    archiveTeamRuns(teamRunIds: string[]) { return archiveTeamRunsInHistoryStore(this, teamRunIds); },
    archiveAgentOrgRuns(orgRunIds: string[]) { return archiveAgentOrgRunsInHistoryStore(this, orgRunIds); },
    archiveRuns(targets: RunArchiveTargets) { return archiveRunsInHistoryStore(this, targets); },

    async refreshTreeQuietly(): Promise<void> {
      try {
        await this.fetchTree({ quiet: true });
      } catch {
        // No-op for best-effort refreshes.
      }
    },

    async fetchWorkspaceHistory(workspaceId: string, options: { quiet?: boolean } = {}): Promise<void> {
      await fetchWorkspaceHistoryForStore(this, workspaceId, options);
      this.refreshRunNavigationTopology('workspace-history-fetch');
    },

    pruneWorkspace(workspaceId: string, workspaceRootPath: string | null | undefined): void {
      pruneWorkspaceHistoryForStore(this, workspaceId, workspaceRootPath);
      this.refreshRunNavigationTopology('workspace-prune');
    },

    getTreeNodes(): WorkspaceHistoryWorkspaceNode[] {
      if (!this.navigationProjection) this.refreshRunNavigationTopology('lazy-tree-read');
      return this.navigationProjection?.workspaceNodes ?? [];
    },

    getTeamNodes(workspaceRootPath?: string): import('~/stores/runHistoryTypes').TeamTreeNode[] {
      if (!this.navigationProjection) this.refreshRunNavigationTopology('lazy-team-read');
      if (!workspaceRootPath) return this.navigationProjection?.teamNodes ?? [];
      return this.navigationProjection?.teamNodesByWorkspaceRoot[workspaceRootPath] ?? [];
    },

    /** The Team rows of the Agent Builder (autobyteus-927). */
    getAgentBuilderTeamNodes(): import('~/stores/runHistoryTypes').TeamTreeNode[] {
      if (!this.agentBuilderNavigationProjection) this.refreshRunNavigationTopology('lazy-builder-team-read');
      return this.agentBuilderNavigationProjection?.teamNodes ?? [];
    },

    getAgentNavigationAncestry(runId: string): RunHistoryAgentNavigationAncestry | null {
      if (!this.navigationProjection) this.refreshRunNavigationTopology('lazy-agent-ancestry-read');
      return this.navigationProjection?.runAncestryById[runId] ?? null;
    },

    getTeamNavigationAncestry(teamRunId: string): RunHistoryTeamNavigationAncestry | null {
      if (!this.navigationProjection) this.refreshRunNavigationTopology('lazy-team-ancestry-read');
      return this.navigationProjection?.teamAncestryById[teamRunId] ?? null;
    },

    getAgentOrgNavigationAncestry(rootRunId: string) {
      if (!this.navigationProjection) this.refreshRunNavigationTopology('lazy-agent-org-ancestry-read');
      return this.navigationProjection?.agentOrgAncestryById[rootRunId] ?? null;
    },

    getTeamMemberNavigationAncestorRowKeys(
      teamRunId: string,
      agentRunId: string,
    ): string[] {
      // A run the Team delegated is a row of its tree (SR-084): the team rows above it unfold (CR-461-108).
      const delegated = teamRowsAboveAgent(useRunTreeStore().rowsOf({ kind: 'agent_team', runId: teamRunId }), agentRunId, `team:${teamRunId}`);
      if (delegated.length) return delegated;
      if (!this.navigationProjection) this.refreshRunNavigationTopology('lazy-member-ancestry-read');
      const identity = runHistoryMemberIndexKey(teamRunId, agentRunId);
      // The Team stands in one of the two projections: Workspaces and Runs, or the Agent Builder.
      const keys = this.navigationProjection?.memberAncestorExecutionKeysByIdentity[identity]
        ?? this.agentBuilderNavigationProjection?.memberAncestorExecutionKeysByIdentity[identity]
        ?? [];
      return [...keys];
    },

    refreshRunNavigationTopology(reason: string): void {
      refreshRunNavigationTopologyForStore(this, reason);
    },

    applyRunNavigationEffect(target: RunNavigationTarget, effect: RunNavigationEffect): boolean {
      return applyRunNavigationEffectForStore(this, target, effect);
    },

    /** A listed run's last activity, as its node told it on `/ws/run-status` (autobyteus-688 C-8). */
    applyRunActivity(run: RunStatusRunRef, lastActivityAt: string): boolean {
      return applyRunActivityForStore(this, run, lastActivityAt);
    },

    getTeamMemberInspectionAttempt(
      teamRunId: string,
      agentRunId: string,
    ): TeamMemberInspectionAttempt | null {
      return this.teamMemberInspectionByIdentity[
        teamMemberInspectionIdentity(teamRunId, agentRunId)
      ] ?? null;
    },

    async inspectTeamMember(
      teamRunId: string,
      agentRunId: string,
      options: { selectionMode?: RunHistorySelectionMode; selectionIntent?: WorkspaceSelectionIntent } = {},
    ): Promise<TeamMemberInspectionResult> {
      return inspectTeamMemberForStore(this, teamRunId, agentRunId, options);
    },

    async openTeamMemberRun(
      teamRunId: string,
      agentRunId: string,
      options: { selectionMode?: RunHistorySelectionMode; selectionIntent?: WorkspaceSelectionIntent } = {},
    ): Promise<WorkspaceSelectionOutcome> {
      const result = await openTeamMemberRunFromHistory(this, teamRunId, agentRunId, options);
      if (result.disposition === 'committed') this.refreshRunNavigationTopology('team-open');
      return result;
    },

    async selectTreeRun(
      row: RunTreeRow | import('~/stores/runHistoryTypes').TeamMemberFocusTarget,
      options: { selectionIntent?: WorkspaceSelectionIntent; selectionMode?: RunHistorySelectionMode } = {},
    ): Promise<WorkspaceSelectionOutcome> {
      return selectTreeRunFromHistory(this, row, options);
    },

    formatRelativeTime(isoTime: string): string {
      return formatRunHistoryRelativeTime(isoTime);
    },

    async ensureWorkspaceByRootPath(rootPath: string): Promise<string | null> {
      return await ensureRunHistoryWorkspaceByRootPath(rootPath);
    },

    async resolveWorkspaceMetadataByRootPath(rootPath: string) {
      return await resolveRunHistoryWorkspaceMetadataByRootPath(rootPath);
    },

    findAgentNameByRunId(runId: string): string | null {
      return findAgentNameFromHistory(this.workspaceGroups, runId);
    },
  },
});
