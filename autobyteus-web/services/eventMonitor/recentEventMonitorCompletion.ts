import type { AIResponseSegment, ToolInvocationStatus } from '~/types/segments';

/** A segment the event monitor shows as a tool call (its Activity has the call's outcome). */
export const isEventMonitorToolSegment = (
  segment: AIResponseSegment,
): segment is Extract<AIResponseSegment, { status: ToolInvocationStatus }> =>
  segment.type === 'tool_call'
  || segment.type === 'write_file'
  || segment.type === 'terminal_command'
  || segment.type === 'edit_file';
