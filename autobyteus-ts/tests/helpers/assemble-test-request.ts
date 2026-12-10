import type { LLMUserMessage } from '../../src/llm/user-message.js';
import type { LLMRequestAssembler, LlmRequestAssemblyIdentity, RequestPackage } from '../../src/agent/llm-request-assembler.js';

/**
 * A request as `LlmPhase` assembles it at a request boundary when no compaction is due:
 * `prepareForRequest`, then `assembleRequest`.
 */
export const assembleTestRequest = (
  assembler: LLMRequestAssembler,
  message: LLMUserMessage | null,
  identity: LlmRequestAssemblyIdentity,
  systemPrompt: string | null | undefined,
  tools: ReadonlyArray<Record<string, unknown>>,
): Promise<RequestPackage> => {
  assembler.prepareForRequest(tools, systemPrompt);
  return assembler.assembleRequest(message, identity, tools);
};
