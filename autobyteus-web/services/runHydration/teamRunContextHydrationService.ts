import { useApplicationRunOwnersStore } from '~/stores/applicationRunOwnersStore';
import {
  teamRunExecutionTreeDtoSchema,
  type TeamRunExecutionTreeDto,
} from '@autobyteus/team-stream-contracts';
import { getApolloClient } from '~/utils/apolloClient';
import {
  GetTeamRunExecutionCheckpoint,
  GetTeamRunResumeConfig,
} from '~/graphql/queries/runHistoryQueries';
import type { AgentTeamContext } from '~/types/agent/AgentTeamContext';
import type { AgentTeamAddress } from '~/types/agent/AgentTeamAddress';
import type { WorkspaceMetadata } from '~/types/workspace/WorkspaceMetadata';
import type {
  GetTeamRunExecutionCheckpointQueryData,
  TeamRunExecutionCheckpointPayload,
  TeamRunResumeConfigPayload,
  RunModelConfigEditability,
  RunOwnerApplication,
} from '~/stores/runHistoryTypes';
import { createWorkspaceMetadata } from '~/utils/workspaceMetadata';
import { createTeamExecutionViewState } from '~/services/teamExecution/teamExecutionViewState';
import type { RootContextRebuild } from '~/services/collaborationMessages/collaborationParticipantMessages';
import {
  createTeamAgentContext,
  createTeamConfigurationView,
} from '~/services/teamExecution/teamExecutionContextFactory';
import {
  collectConfiguredAgents,
  collectAgentExecutionLocations,
  findConfiguredAgentByAddress,
} from '~/services/teamExecution/teamExecutionTreeSelectors';

export interface LoadTeamRunContextHydrationInput {
  teamRunId: string;
  agentRunId?: string | null;
  memberAddress?: AgentTeamAddress | null;
  resolveWorkspaceMetadataByRootPath: (rootPath: string) => Promise<WorkspaceMetadata | null>;
  ensureWorkspaceByRootPath?: (rootPath: string) => Promise<string | null>;
}

/**
 * A Team's view built from its read: its tree, its members' contexts (empty: a shown member is folded from its own
 * stream, autobyteus-688 C-6) and its focus.
 */
export interface TeamRunHydrationCandidate {
  teamRunId: string;
  focusedAgentRunId: string;
  resumeConfig: TeamRunResumeConfigPayload;
  hydratedContext: AgentTeamContext;
  /** The running Team's live sequence and the base this read is consistent with; null for a stopped Team (SR-006). */
  rebuild: RootContextRebuild;
}

export interface TeamRunRecoveryHydrationCandidate extends TeamRunHydrationCandidate {
  expectedBaseChangeSequence: number;
}

interface ResumeGraphqlData {
  getTeamRunResumeConfig: {
    teamRunId: string;
    displayName?: string | null;
    isActive: boolean;
    executionTree: unknown;
    modelConfigEditability: RunModelConfigEditability;
    liveSequenceId: string | null;
    baseChangeSequence: number;
    lastMessageChangeSequence: number | null;
    application?: RunOwnerApplication | null;
  } | null;
}

const graphqlErrors = (errors: readonly { message: string }[] | undefined): string | null =>
  errors?.length ? errors.map((error) => error.message).join(', ') : null;

const fetchCheckpoint = async (teamRunId: string): Promise<TeamRunExecutionCheckpointPayload> => {
  const response = await getApolloClient().query<GetTeamRunExecutionCheckpointQueryData>({
    query: GetTeamRunExecutionCheckpoint,
    variables: { teamRunId },
    fetchPolicy: 'network-only',
  });
  const errors = graphqlErrors(response.errors);
  if (errors) throw new Error(errors);
  const checkpoint = response.data?.getTeamRunExecutionCheckpoint;
  if (!checkpoint) throw new Error(`Team execution checkpoint missing for '${teamRunId}'.`);
  if (checkpoint.rootTeamRunId !== teamRunId) {
    throw new Error(`Team execution checkpoint root '${checkpoint.rootTeamRunId}' does not match '${teamRunId}'.`);
  }
  return checkpoint;
};

const resolveWorkspaces = async (input: {
  tree: TeamRunExecutionTreeDto;
  isActive: boolean;
  resolveWorkspaceMetadataByRootPath: LoadTeamRunContextHydrationInput['resolveWorkspaceMetadataByRootPath'];
  ensureWorkspaceByRootPath?: LoadTeamRunContextHydrationInput['ensureWorkspaceByRootPath'];
}): Promise<ReadonlyMap<AgentTeamAddress, WorkspaceMetadata>> => {
  const result = new Map<AgentTeamAddress, WorkspaceMetadata>();
  const placements = [
    { address: '/' as AgentTeamAddress, rootPath: input.tree.root_team.default_launch_configuration.workspace_root_path },
    ...collectConfiguredAgents(input.tree).map((agent) => ({
      address: agent.address,
      rootPath: agent.launch_configuration.workspace_root_path,
    })),
  ];
  const byRootPath = new Map<string, Promise<WorkspaceMetadata | null>>();
  const resolvePath = (rootPath: string): Promise<WorkspaceMetadata | null> => {
    const existingPromise = byRootPath.get(rootPath);
    if (existingPromise) return existingPromise;
    const promise = (async () => {
      const workspaceId = input.isActive ? await input.ensureWorkspaceByRootPath?.(rootPath) ?? null : null;
      const existing = await input.resolveWorkspaceMetadataByRootPath(rootPath);
      return existing ?? (workspaceId ? createWorkspaceMetadata({ workspaceId, workspaceRootPath: rootPath }) : null);
    })();
    byRootPath.set(rootPath, promise);
    return promise;
  };
  await Promise.all(placements.map(async ({ address, rootPath }) => {
    if (!rootPath) return;
    const metadata = await resolvePath(rootPath);
    if (metadata) result.set(address, metadata);
  }));
  for (const { rootPath } of placements) {
    if (rootPath && !byRootPath.has(rootPath)) throw new Error(`Workspace '${rootPath}' was not resolved.`);
  }
  return result;
};

const selectInitialAgentRunId = (input: {
  tree: TeamRunExecutionTreeDto;
  requestedAgentRunId?: string | null;
  requestedMemberAddress?: AgentTeamAddress | null;
}): string => {
  const agents = collectAgentExecutionLocations(input.tree);
  const requestedId = input.requestedAgentRunId?.trim() ?? '';
  if (requestedId) {
    if (agents.some((agent) => agent.agentRunId === requestedId)) return requestedId;
    throw new Error(`Requested AgentRun '${requestedId}' is not part of this Team execution.`);
  }
  if (input.requestedMemberAddress) {
    const configured = findConfiguredAgentByAddress(input.tree, input.requestedMemberAddress);
    if (configured) return configured.agent_run_id;
  }
  const coordinator = findConfiguredAgentByAddress(input.tree, input.tree.root_team.coordinator_address);
  if (!coordinator) throw new Error(`Team '${input.tree.root_team.team_run_id}' has no root coordinator Agent.`);
  return coordinator.agent_run_id;
};

const isSequence = (value: unknown): value is number => typeof value === 'number' && Number.isInteger(value) && value >= 0;

/** The running Team's live sequence, base and latest message as the read names them; a stopped Team names none (SR-006, SR-007). */
const liveRebuildOf = (teamRunId: string, raw: Readonly<{ liveSequenceId: unknown; baseChangeSequence: unknown;
  lastMessageChangeSequence: unknown }>): RootContextRebuild => {
  const { liveSequenceId, baseChangeSequence, lastMessageChangeSequence } = raw;
  if (isSequence(baseChangeSequence)) {
    if (liveSequenceId === null && lastMessageChangeSequence === null) {
      return Object.freeze({ liveSequenceId, baseChangeSequence, lastMessageChangeSequence });
    }
    if (typeof liveSequenceId === 'string' && liveSequenceId !== '' && isSequence(lastMessageChangeSequence)
      && lastMessageChangeSequence <= baseChangeSequence) {
      return Object.freeze({ liveSequenceId, baseChangeSequence, lastMessageChangeSequence });
    }
  }
  throw new Error(`Team resume config for '${teamRunId}' has no valid live sequence.`);
};

/**
 * Builds a Team run's context from its view. No member's conversation is read here: the shown member is folded from its
 * own stream when it is shown (autobyteus-688 C-6), and the Team tab loads its messages when it is shown.
 */
const hydrateCurrentTeamRunContext = async (
  input: LoadTeamRunContextHydrationInput,
): Promise<TeamRunHydrationCandidate> => {
  const client = getApolloClient();
  const response = await client.query<ResumeGraphqlData>({
    query: GetTeamRunResumeConfig,
    variables: { teamRunId: input.teamRunId },
    fetchPolicy: 'network-only',
  });
  const errors = graphqlErrors(response.errors);
  if (errors) throw new Error(errors);
  const raw = response.data?.getTeamRunResumeConfig;
  if (!raw) throw new Error(`Team resume config payload missing for '${input.teamRunId}'.`);
  useApplicationRunOwnersStore().record(input.teamRunId, raw.application);
  const tree = teamRunExecutionTreeDtoSchema.parse(raw.executionTree);
  const rebuild = liveRebuildOf(input.teamRunId, raw);
  if (raw.teamRunId !== input.teamRunId || tree.root_team.team_run_id !== input.teamRunId) {
    throw new Error(`Team execution tree root identity mismatch for '${input.teamRunId}'.`);
  }
  if (raw.isActive && !input.ensureWorkspaceByRootPath) {
    throw new Error(`Active Team '${input.teamRunId}' requires workspace activation.`);
  }
  const workspaces = await resolveWorkspaces({
    tree,
    isActive: raw.isActive,
    resolveWorkspaceMetadataByRootPath: input.resolveWorkspaceMetadataByRootPath,
    ensureWorkspaceByRootPath: input.ensureWorkspaceByRootPath,
  });
  const locations = collectAgentExecutionLocations(tree);
  const initialFocusedAgentRunId = selectInitialAgentRunId({
    tree,
    requestedAgentRunId: input.agentRunId,
    requestedMemberAddress: input.memberAddress,
  });
  const contexts = locations.map((agent) => {
    const context = createTeamAgentContext({
      tree,
      agentRunId: agent.agentRunId,
      address: agent.memberAddress,
      workspaceMetadata: workspaces.get(agent.memberAddress) ?? null,
    });
    if (!context) throw new Error(`No exact Agent context could be built for '${agent.agentRunId}'.`);
    return Object.freeze({ agentRunId: agent.agentRunId, memberAddress: agent.memberAddress, agentContext: context });
  });
  const view = createTeamExecutionViewState({
    rootTeamRunId: input.teamRunId,
    rootActive: raw.isActive,
    executionTree: tree,
    configuration: createTeamConfigurationView({ tree, workspaceMetadataByAddress: workspaces }),
    initialFocusedAgentRunId,
    agentContexts: contexts,
    createAgentContext: (agentRunId, address, currentTree) => createTeamAgentContext({
      tree: currentTree,
      agentRunId,
      address,
      workspaceMetadata: workspaces.get(address) ?? null,
    }),
    displayName: raw.displayName ?? null,
  });
  const focus = view.focusAgentForInspection(initialFocusedAgentRunId);
  if (focus.disposition === 'rejected') throw new Error(focus.message);
  return {
    teamRunId: input.teamRunId,
    focusedAgentRunId: view.getFocusedAgentRunId(),
    resumeConfig: {
      teamRunId: input.teamRunId,
      isActive: raw.isActive,
      executionTree: tree,
      modelConfigEditability: raw.modelConfigEditability,
      application: raw.application ?? null,
    },
    hydratedContext: Object.freeze({ view }),
    rebuild,
  };
};

export const hydrateLiveTeamRunContext = async (
  input: LoadTeamRunContextHydrationInput,
): Promise<TeamRunHydrationCandidate> => hydrateCurrentTeamRunContext(input);

export const hydrateTeamRunContextForStreamRecovery = async (
  input: LoadTeamRunContextHydrationInput,
): Promise<TeamRunRecoveryHydrationCandidate> => {
  const before = await fetchCheckpoint(input.teamRunId);
  if (before.hasOpenExecutionWork) {
    throw new Error('TEAM_STREAM_RECOVERY_WAIT: This Team is still working. Wait for it to finish, then select this Team member again.');
  }
  // The Team's view between two checkpoints: its tree and statuses are consistent with the base its stream continues.
  const candidate = await hydrateCurrentTeamRunContext(input);
  const after = await fetchCheckpoint(input.teamRunId);
  if (after.hasOpenExecutionWork || after.changeSequence !== before.changeSequence) {
    throw new Error('TEAM_STREAM_RECOVERY_CHECKPOINT_CHANGED: Team activity changed while the conversation was being reloaded. Select this Team member again.');
  }
  return { ...candidate, expectedBaseChangeSequence: before.changeSequence };
};
