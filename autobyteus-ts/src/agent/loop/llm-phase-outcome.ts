import type { CompleteResponse } from '../../llm/utils/response-types.js';
import type { ToolInvocation } from '../tool-invocation.js';

/** How one LLM call ended: written by `LlmPhase`, read by `AgentTurnRunner`, which decides what the turn does next. */
export type LlmPhaseOutcome =
  | { kind: 'compaction_blocked' }
  | { kind: 'final'; response: CompleteResponse; isError?: boolean }
  | { kind: 'tool_invocations'; response: CompleteResponse; toolInvocations: ToolInvocation[] }
  /** The response hit the output limit. Its text (if any) is kept; its tool calls were discarded. */
  | { kind: 'output_limited'; response: CompleteResponse; truncatedToolNames: string[]; outputTokenLimit: number | null }
  /**
   * The provider refused the request as too long (DS-005): the inputs stay with their media and a
   * hard-cap compaction is requested when one can be (`compactionRequested`); the runner sends
   * again once only after one was requested.
   */
  | { kind: 'size_refused'; promptTokens: number | null; limitTokens: number | null; compactionRequested: boolean }
  /**
   * The provider refused the request because kept reasoning no longer matches the history before it (REQ-003): the phase
   * removed all of it (persisted) and kept the inputs with their media, so the runner sends again in the same turn. It
   * is only returned after some reasoning was removed, so each resend has less to be refused for and needs no counter.
   */
  | { kind: 'reasoning_refused' };
