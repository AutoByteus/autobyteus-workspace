import { extractProviderErrorEvidence, providerErrorTexts } from './provider-error.js';

/** Status 400 means a wrong key only at the providers that say so in the text: Gemini and xAI. */
const REFUSED_KEY_TEXT = /API_KEY_INVALID|Incorrect API key provided/i;

/** The one rule for "the provider refused the key" (data contract C11), from an answer's status and error text. */
export const isRefusedApiKey = (status: number, text: string): boolean =>
  status === 401 || (status === 400 && REFUSED_KEY_TEXT.test(text));

const statusOf = (error: unknown): number | null => {
  const status = extractProviderErrorEvidence(error).providerStatus
    ?? (error as { statusCode?: unknown } | null)?.statusCode;
  return status === undefined || status === null ? null : Number(status);
};

/** Whether a failed provider call, or the error it wraps, is the provider's refusal of the key. */
export const isRefusedApiKeyError = (error: unknown): boolean => {
  for (let current = error, depth = 0; current instanceof Error && depth < 5; current = current.cause, depth += 1) {
    const status = statusOf(current);
    if (status !== null && isRefusedApiKey(status, providerErrorTexts(current).join('\n'))) return true;
  }
  return false;
};
