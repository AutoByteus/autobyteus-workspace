import type { CompactionRecoveryBlockDto } from "@autobyteus/agent-presentation-contracts";
import type { Conversation, Message, AIMessage, UserMessage } from '~/types/conversation';
import { generateBaseInvocationId } from '~/utils/toolUtils';
import { AgentStatus } from '~/types/agent/AgentStatus';

import type { CompactionStatusPhase } from '~/types/activity/compactionPhase';

export interface AgentCompactionStatus {
  phase: CompactionStatusPhase;
  message: string;
  activityId?: string | null;
  turnId?: string | null;
  compactionOperationId?: string | null;
  requestedTurnId?: string | null;
  executionTurnId?: string | null;
  selectedBlockCount?: number | null;
  compactedBlockCount?: number | null;
  rawTraceCount?: number | null;
  summaryCharCount?: number | null;
  summaryTokenCount?: number | null;
  summarizerProvider?: string | null;
  compactionInvocationId?: string | null;
  completionStatus?: string | null;
  completionReason?: string | null;
  // Historical read-only metadata; never produced by current direct compaction.
  semanticFactCount?: number | null;
  compactionAgentDefinitionId?: string | null;
  compactionAgentName?: string | null;
  compactionRuntimeKind?: string | null;
  compactionModelIdentifier?: string | null;
  compactionRunId?: string | null;
  compactionTaskId?: string | null;
  provider?: string | null;
  sourceSurface?: string | null;
  boundaryKey?: string | null;
  providerEventId?: string | null;
  providerSessionId?: string | null;
  errorMessage?: string | null;
  centerTimelineTimestamp?: Date | null;
}

export class AgentRunState {
  public runId: string;
  public currentStatus: AgentStatus = AgentStatus.Offline;
  /** Background tasks the agent has running, from its status (autobyteus-448); work beyond its turn. */
  public backgroundTasksRunning = 0;
  /**
   * The agent's latest turn failed and the failure is still open (autobyteus-83), beside `currentStatus`: it is read only
   * while `currentStatus` is Offline (a stopped run that failed reads Error, `displayedRunStatus`); liveness keeps reading
   * the raw status, where Offline always means "not live". A live agent repeats `currentStatus === Error`.
   */
  public lastTurnFailed = false;
  public conversation: Conversation;
  public agent_tool_invocation_counts = new Map<string, number>();
  public recoverableBlock: CompactionRecoveryBlockDto | null = null;
  public inputProjection: { runInstanceId: string; revision: number } | null = null;
  /**
   * The pending tray (autobyteus-688 C-3): the input not yet in a turn, shown after the rows and never among them. It
   * holds the run's queued, held and forwarded input from its input state, and this page's own sends until the input
   * state or their row shows them. An input's `USER_MESSAGE` row takes its entry out.
   */
  public pendingMessages: UserMessage[] = [];
  public compactionStatus: AgentCompactionStatus | null = null;
  public eventMonitorPresentationRevision = 0;
  /**
   * The view's earlier-history cursor (autobyteus-688 C-4, DEC-015): its snapshot's, bound to the run and the stored trace
   * it was read from, with no position (a page names the view's first shown turn); `null` when the view's window starts
   * at the run's beginning, or after the node called it expired.
   */
  public historyCursor: string | null = null;
  /** An earlier page reached the run's beginning: nothing more to read until the view returns to its window. */
  public historyBeginningShown = false;
  /** Earlier pages are loaded: the view keeps them and does not trim until it returns to its latest edge (C-5). */
  public earlierPagesLoaded = false;

  constructor(initialId: string, initialConversation: Conversation) {
    this.runId = initialId;
    this.conversation = initialConversation;
  }
  
  get lastMessage(): Message | undefined {
    if (!this.conversation.messages || this.conversation.messages.length === 0) {
      return undefined;
    }
    return this.conversation.messages[this.conversation.messages.length - 1];
  }

  get lastAIMessage(): AIMessage | undefined {
    const lastMsg = this.lastMessage;
    return (lastMsg?.type === 'ai') ? (lastMsg as AIMessage) : undefined;
  }

  public promoteTemporaryId(permanentId: string): void {
    this.runId = permanentId;
    this.conversation.id = permanentId;
  }

  public markEventMonitorPresentationChanged(): void {
    this.eventMonitorPresentationRevision += 1;
  }

  public resetEventMonitorPresentationRevision(): void {
    this.eventMonitorPresentationRevision = 0;
  }

  public generateUniqueInvocationId(toolName: string, args: Record<string, any>): string {
    const baseId = generateBaseInvocationId(toolName, args);
    const count = this.agent_tool_invocation_counts.get(baseId) ?? 0;
    const uniqueId = `${baseId}_${count}`;
    this.agent_tool_invocation_counts.set(baseId, count + 1);
    return uniqueId;
  }
}
