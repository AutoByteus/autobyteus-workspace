import { extractProviderErrorEvidence } from './provider-error.js';

/** A provider refused a request as too long for the model's context: its numbers, when it gave them. */
export type ContextLengthRefusal = Readonly<{
  /** The request's size as the provider counted it. */
  promptTokens: number | null;
  /** The model's limit as the provider stated it. */
  limitTokens: number | null;
}>;

const NUMBER = '([\\d,]+)';
const toNumber = (text: string | undefined): number | null => {
  if (!text) return null;
  const value = Number(text.replaceAll(',', ''));
  return Number.isSafeInteger(value) && value > 0 ? value : null;
};

type Pattern = { match: RegExp; prompt?: number; limit?: number };

/** Each provider's "too long" wording, with the capture group of each number it carries. */
const REFUSAL_PATTERNS: readonly Pattern[] = [
  // Anthropic: "prompt is too long: 1002286 tokens > 1000000 maximum".
  { match: new RegExp(`prompt is too long:\\s*${NUMBER}\\s*tokens\\s*>\\s*${NUMBER}`, 'i'), prompt: 1, limit: 2 },
  // Gemini: "The input token count (1200000) exceeds the maximum number of tokens allowed (1048576)".
  { match: new RegExp(`input token count\\s*\\(${NUMBER}\\)\\s*exceeds the maximum number of tokens allowed\\s*\\(${NUMBER}\\)`, 'i'), prompt: 1, limit: 2 },
  // OpenAI chat family: "maximum context length is M tokens. However, your messages resulted in N tokens"
  // or "... you requested T tokens (N in the messages, C in the completion)".
  { match: new RegExp(`maximum context length is\\s*${NUMBER}\\s*tokens[\\s\\S]*?resulted in\\s*${NUMBER}\\s*tokens`, 'i'), limit: 1, prompt: 2 },
  { match: new RegExp(`maximum context length is\\s*${NUMBER}\\s*tokens[\\s\\S]*?\\(${NUMBER} in the messages`, 'i'), limit: 1, prompt: 2 },
  { match: new RegExp(`maximum context length is\\s*${NUMBER}\\s*tokens`, 'i'), limit: 1 },
  // OpenAI Responses: "Your input exceeds the context window of this model" (code context_length_exceeded).
  { match: /input exceeds the context window|context_length_exceeded/i },
];

const REFUSAL_CODES = new Set(['context_length_exceeded', 'llm_context_window_exceeded']);

const record = (value: unknown): Record<string, unknown> | null =>
  value !== null && typeof value === 'object' ? value as Record<string, unknown> : null;

/** Every message the error carries: its own, the provider's nested error and its cause's. */
const textsOf = (error: unknown): string[] => {
  const root = record(error);
  const nested = [root?.error, record(record(root?.response)?.data)?.error, root?.cause].map(record);
  const evidence = extractProviderErrorEvidence(error);
  const texts = [evidence.message, evidence.details, ...nested.map((value) => value?.message)];
  return texts.filter((text): text is string => typeof text === 'string' && text.length > 0);
};

/**
 * Whether `error` is a provider's refusal of a request as too long for the model's context
 * (REQ-003), with the numbers it states. A finish reason `context_window_exceeded` reaches here as
 * an error with code `LLM_CONTEXT_WINDOW_EXCEEDED`. Any other error: `null`.
 */
export const classifyContextLengthRefusal = (error: unknown): ContextLengthRefusal | null => {
  const code = extractProviderErrorEvidence(error).providerCode?.toLowerCase() ?? null;
  for (const text of textsOf(error)) {
    for (const pattern of REFUSAL_PATTERNS) {
      const found = pattern.match.exec(text);
      if (!found) continue;
      return {
        promptTokens: pattern.prompt ? toNumber(found[pattern.prompt]) : null,
        limitTokens: pattern.limit ? toNumber(found[pattern.limit]) : null,
      };
    }
  }
  return code !== null && REFUSAL_CODES.has(code) ? { promptTokens: null, limitTokens: null } : null;
};
