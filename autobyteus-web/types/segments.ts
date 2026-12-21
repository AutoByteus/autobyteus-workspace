/**
 * Segment Types - Types for AI response segments.
 * 
 * These types define the different kinds of content segments that can appear
 * in an AI message (text, files, tool calls, etc.). They are used by both
 * the streaming service handlers and the UI components.
 */

export type ToolInvocationStatus =
  | 'parsing'
  | 'parsed'
  | 'awaiting-approval'
  | 'approved'
  | 'executing'
  | 'success'
  | 'error'
  | 'denied'
  | 'interrupted';

export interface ToolInvocationLifecycle {
  invocationId: string;
  toolName: string;
  arguments: Record<string, any>;
  status: ToolInvocationStatus;
  approvalTarget?: ToolApprovalTarget | null;
  logs: string[];
  result: any | null;
  error: string | null;
}

export interface ToolApprovalTarget {
  agentRunId: string;
}

export interface AIResponseTextSegment {
  type: 'text';
  content: string;
}

export interface WriteFileSegment extends ToolInvocationLifecycle {
  type: 'write_file';
  path: string;
  originalContent: string;
  language: string;
}

export interface ThinkSegment {
  type: 'think';
  content: string;
}

export interface ToolCallSegment extends ToolInvocationLifecycle {
  type: 'tool_call';
  rawContent?: string;
}

export interface TerminalCommandSegment extends ToolInvocationLifecycle {
  type: 'terminal_command';
  command: string;
  description: string;
}

export interface EditFileSegment extends ToolInvocationLifecycle {
  type: 'edit_file';
  path: string;
  originalContent: string; // The patch content
  language: string;
}

export interface SystemTaskNotificationSegment {
  type: 'system_task_notification';
  senderId: string;
  content: string;
  /** The notice's one id, the same on every copy (autobyteus-526); null for a notice that has none (older history). */
  messageId: string | null;
  /**
   * The turn the notice is a row of, from its frame; null for one of no turn. A notice is counted by its own turn, not
   * its block's (autobyteus-688 C-5: a notice of no turn is its own unit).
   */
  turnId?: string | null;
  /** Opaque display data for this notice, absent on older frames. */
  details?: Record<string, unknown>;
  /** The platform text the agent read in front of this notice (autobyteus-83 REQ-011); absent for none. */
  preface?: string;
}

export interface InterAgentMessageSegment {
  type: 'inter_agent_message';
  messageId?: string;
  /** The platform text the agent read in front of this message (autobyteus-83 REQ-011); absent for none. */
  preface?: string;
  senderAgentRunId: string;
  recipientRoleName: string;
  messageType: string;
  content: string;
}

export interface MediaSegment {
  type: 'media';
  mediaType: 'image' | 'audio' | 'video';
  urls: string[];
}

export interface ErrorSegment {
  type: 'error';
  code: string;
  message: string;
  details?: string | null;
  providerStatus?: number | string | null;
  providerCode?: string | null;
  providerRequestId?: string | null;
}

/** How a Continue was refused (autobyteus-83): the answers a card shows as one line and that change nothing. */
export type TurnFailureRefusalOutcome =
  | 'already_continued' | 'not_continuable' | 'already_switched' | 'switch_refused' | 'not_accepted' | 'switched_not_continued';

/**
 * A turn that ended with an error and without an answer (autobyteus-83): one card per failed turn, at the turn, with what to
 * do. `pending` is a Continue in flight; `refusal` the last answer that changed nothing; `continued` this failure's one
 * continue was taken, so its card has no buttons. The latest failed turn's card offers Continue and Switch model.
 */
export interface TurnKeyProblem {
  problem: 'NO_KEY_IN_USE' | 'VAULT_NOT_REACHABLE' | 'ACCESS_KEY_REFUSED' | 'SHARING_OFF' | 'KEY_REMOVED' | 'KEY_REJECTED_BY_PROVIDER';
  keyring: string;
  label: string | null;
  vault: { name: string; address: string } | null;
}

export interface TurnFailureSegment {
  accountLabel?: string;
  accountId?: string;
  keyProblem?: TurnKeyProblem;
  switchProposal?: import('~/types/modelRouting').SwitchProposalReading;
  type: 'turn_failure';
  turnId: string;
  code: string;
  message: string;
  /** `usage_limit` when the runtime says it is a usage limit; the card's title and guidance follow it. */
  errorKind: 'usage_limit' | null;
  /** The launch the turn failed on: the card's runtime name, and where it looks up the reset time. */
  runtimeKind: string;
  llmModelIdentifier: string;
  pending: 'continue' | 'switch' | null;
  refusal: { outcome: TurnFailureRefusalOutcome; reason: string | null } | null;
  continued: boolean;
}

export type AIResponseSegment = 
  | AIResponseTextSegment 
  | WriteFileSegment 
  | ThinkSegment
  | ToolCallSegment
  | ToolCallSegment
  | TerminalCommandSegment
  | EditFileSegment
  | SystemTaskNotificationSegment
  | InterAgentMessageSegment
  | MediaSegment
  | ErrorSegment
  | TurnFailureSegment;

export interface ParsedAIResponse {
  segments: AIResponseSegment[];
}
