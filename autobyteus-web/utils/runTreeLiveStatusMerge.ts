import { AgentStatus } from '~/types/agent/AgentStatus';
import type { Conversation, UserMessage } from '~/types/conversation';
import { normalizeAgentRuntimeStatus } from '~/services/runHydration/runtimeStatusNormalization';
import type { RunTreeWorkspaceNode, RunTreeRow } from '~/utils/runTreeProjection';
import { resolveRunTitleSummary } from '~/utils/runTreeSummary';

type RunKnownStatus = 'ACTIVE' | 'IDLE' | 'ERROR';

interface LiveStatusOverlay {
  currentStatus: AgentStatus;
  isActive: boolean;
  lastKnownStatus: RunKnownStatus;
}

interface LiveRunContext {
  state: {
    currentStatus: AgentStatus;
    lastTurnFailed: boolean;
    conversation: Conversation;
    pendingMessages: readonly UserMessage[];
  };
}

const toRunStatusOverlay = (
  status: AgentStatus,
  existingIsActive: boolean,
): LiveStatusOverlay => {
  if (status === AgentStatus.Error) {
    return { currentStatus: AgentStatus.Error, isActive: existingIsActive, lastKnownStatus: 'ERROR' };
  }

  if (status === AgentStatus.Offline) {
    return { currentStatus: AgentStatus.Offline, isActive: false, lastKnownStatus: 'IDLE' };
  }

  return { currentStatus: status, isActive: true, lastKnownStatus: 'ACTIVE' };
};

/** A stored run row with its live context's status, last activity and (when it has no title yet) first message. */
export const mergeHistoryRowWithContext = (
  row: RunTreeRow,
  context: LiveRunContext,
): RunTreeRow => {
  const overlay = toRunStatusOverlay(
    normalizeAgentRuntimeStatus(context.state.currentStatus),
    row.isActive,
  );
  const lastActivityAt = context.state.conversation.updatedAt || row.lastActivityAt;
  // The stored title wins; the live first user message only fills a row that has none yet. For a
  // peer-started run the first user message is the work packet, never the title.
  const liveSummary = row.summary.trim() ? null : resolveRunTitleSummary(context.state);

  return {
    ...row,
    ...overlay,
    // The open failure travels with the status the context holds (autobyteus-83).
    lastTurnFailed: context.state.lastTurnFailed === true,
    ...(liveSummary ? { summary: liveSummary } : {}),
    lastActivityAt,
  };
};

export const mergeRunTreeWithLiveContexts = (
  nodes: RunTreeWorkspaceNode[],
  contexts: Map<string, LiveRunContext>,
): RunTreeWorkspaceNode[] => {
  if (contexts.size === 0) {
    return nodes;
  }

  return nodes.map((workspaceNode) => ({
    ...workspaceNode,
    agents: workspaceNode.agents.map((agentNode) => ({
      ...agentNode,
      runs: agentNode.runs.map((row) => {
        if (row.source !== 'history') {
          return row;
        }

        const context = contexts.get(row.runId);
        if (!context) {
          return row;
        }

        return mergeHistoryRowWithContext(row, context);
      }),
    })),
  }));
};
