/**
 * Stored `source_event` of the records memory writes because a turn was interrupted: the operation-boundary
 * note and the interrupted results of the turn's open tool calls. It equals the runtime event's class name
 * (`AgentTurnInterruptedEvent`) but is stored data, so it stays a literal here: renaming the class must not
 * change stored records. Read by `getOperationBoundaryNoteContent` and the server's `isInterruptedToolResult`.
 */
export const AGENT_TURN_INTERRUPTED_SOURCE_EVENT = 'AgentTurnInterruptedEvent';
