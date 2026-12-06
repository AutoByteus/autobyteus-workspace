import { getApolloClient } from '~/utils/apolloClient';
import { useApplicationRunOwnersStore } from '~/stores/applicationRunOwnersStore';
import { useAgentDefinitionStore } from '~/stores/agentDefinitionStore';
import { useAgentContextsStore } from '~/stores/agentContextsStore';
import { GetAgentRunResumeConfig } from '~/graphql/queries/runHistoryQueries';
import { DEFAULT_AGENT_RUNTIME_KIND, type AgentRunConfig } from '~/types/agent/AgentRunConfig';
import type { RunResumeConfigPayload } from '~/stores/runHistoryTypes';
import { normalizeAgentRuntimeStatus } from './runtimeStatusNormalization';
import type { WorkspaceMetadata } from '~/types/workspace/WorkspaceMetadata';
import type { Conversation } from '~/types/conversation';
import { createWorkspaceMetadata } from '~/utils/workspaceMetadata';

interface GetAgentRunResumeConfigQueryData {
  getAgentRunResumeConfig: RunResumeConfigPayload;
}

export interface LoadRunContextHydrationInput {
  runId: string;
  fallbackAgentName: string | null;
  resolveWorkspaceMetadataByRootPath: (rootPath: string) => Promise<WorkspaceMetadata | null>;
  ensureWorkspaceByRootPath?: (rootPath: string) => Promise<string | null>;
}

/**
 * A run's config and resume facts, read to open it. Its conversation is not read here: the run's own stream's snapshot
 * gives it (autobyteus-688 C-1), for an active and a stopped run alike.
 */
export interface RunContextHydrationCandidate {
  runId: string;
  resumeConfig: RunResumeConfigPayload;
  config: AgentRunConfig;
}

/** A run's view before its stream's snapshot folds into it. */
export const emptyRunConversation = (runId: string, config: AgentRunConfig): Conversation => {
  const now = new Date().toISOString();
  return { id: runId, messages: [], createdAt: now, updatedAt: now, agentDefinitionId: config.agentDefinitionId,
    agentName: config.agentDefinitionName, llmModelIdentifier: config.llmModelIdentifier };
};

export const loadRunContextHydrationCandidate = async (
  input: LoadRunContextHydrationInput,
): Promise<RunContextHydrationCandidate> => {
  const resumeResponse = await getApolloClient().query<GetAgentRunResumeConfigQueryData>({
    query: GetAgentRunResumeConfig,
    variables: { runId: input.runId },
    fetchPolicy: 'network-only',
  });

  const resumeErrors = resumeResponse.errors || [];
  if (resumeErrors.length > 0) {
    throw new Error(resumeErrors.map((e: { message: string }) => e.message).join(', '));
  }

  const resumeConfig = resumeResponse.data?.getAgentRunResumeConfig;
  if (!resumeConfig) {
    throw new Error('Run resume config payload is missing.');
  }
  useApplicationRunOwnersStore().record(input.runId, resumeConfig.application);

  let workspaceMetadata = await input.resolveWorkspaceMetadataByRootPath(
    resumeConfig.metadataConfig.workspaceRootPath,
  );
  if (resumeConfig.isActive && input.ensureWorkspaceByRootPath) {
    const activatedWorkspaceId = await input.ensureWorkspaceByRootPath(
      resumeConfig.metadataConfig.workspaceRootPath,
    );
    if (activatedWorkspaceId && !workspaceMetadata) {
      workspaceMetadata = createWorkspaceMetadata({
        workspaceId: activatedWorkspaceId,
        workspaceRootPath: resumeConfig.metadataConfig.workspaceRootPath,
      });
    }
  }
  if (!workspaceMetadata) {
    throw new Error(`Workspace '${resumeConfig.metadataConfig.workspaceRootPath}' could not be resolved.`);
  }

  const agentDefinitionStore = useAgentDefinitionStore();
  if (agentDefinitionStore.agentDefinitions.length === 0) {
    await agentDefinitionStore.fetchAllAgentDefinitions();
  }

  const agentDefinition = agentDefinitionStore.getAgentDefinitionById(
    resumeConfig.metadataConfig.agentDefinitionId,
  );
  // A delegated run is named after its slot, as its row is (SR-091): the server's name; else its definition's.
  const resolvedAgentName =
    resumeConfig.displayName ||
    agentDefinition?.name ||
    input.fallbackAgentName ||
    'Agent';

  const config: AgentRunConfig = {
    agentDefinitionId: resumeConfig.metadataConfig.agentDefinitionId,
    agentDefinitionName: resolvedAgentName,
    agentAvatarUrl: agentDefinition?.avatarUrl || null,
    llmModelIdentifier: resumeConfig.metadataConfig.llmModelIdentifier,
    runtimeKind: resumeConfig.metadataConfig.runtimeKind ?? DEFAULT_AGENT_RUNTIME_KIND,
    workspaceId: workspaceMetadata.workspaceId,
    workspaceMetadata,
    autoExecuteTools: resumeConfig.metadataConfig.autoExecuteTools,
    llmConfig: resumeConfig.metadataConfig.llmConfig ?? null,
    isLocked: resumeConfig.isActive,
  };

  return { runId: input.runId, resumeConfig, config };
};

export const hydrateLiveRunContext = async (
  input: LoadRunContextHydrationInput & { currentStatus?: string | null },
): Promise<RunContextHydrationCandidate> => {
  const contexts = useAgentContextsStore();
  if (contexts.getRun(input.runId)) {
    throw new Error(`Agent run '${input.runId}' became available before background hydration.`);
  }
  const candidate = await loadRunContextHydrationCandidate(input);
  if (contexts.getRun(input.runId)) {
    throw new Error(`Agent run '${input.runId}' changed before background hydration commit.`);
  }
  // Its view comes from its stream's snapshot, which the caller connects next.
  contexts.upsertProjectionContext({
    runId: candidate.runId,
    config: candidate.config,
    conversation: emptyRunConversation(candidate.runId, candidate.config),
    status: normalizeAgentRuntimeStatus(input.currentStatus),
  });
  return candidate;
};
