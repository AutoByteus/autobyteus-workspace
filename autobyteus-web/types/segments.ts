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
}

export interface InterAgentMessageSegment {
  type: 'inter_agent_message';
  messageId?: string;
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
  | ErrorSegment;

export interface ParsedAIResponse {
  segments: AIResponseSegment[];
}
