import { providerErrorTexts } from './provider-error.js';

/**
 * The wording of a provider's refusal of kept reasoning (Anthropic thinking and redacted thinking) that no longer matches
 * the history before it: "messages.4.content.0: Invalid `signature` in `thinking` block. The block is bound to a
 * different conversation. … Content before this block differs from when it was created." (also "The `tools` list
 * differs …" and `redacted_thinking`). Two stable fragments: the block kind that failed, and the binding sentence.
 */
const REFUSAL_PATTERNS: readonly RegExp[] = [
  /invalid\s+`?signature`?\s+in\s+`?(?:redacted_)?thinking`?\s+block/i,
  /bound to a different conversation/i,
];

/**
 * Whether `error` is a provider's refusal of a request because prefix-bound reasoning it replays no longer matches the
 * history before it (REQ-003). It reads the error's texts only; acting on the refusal is the caller's.
 */
export const isPrefixBoundReasoningRefusal = (error: unknown): boolean =>
  providerErrorTexts(error).some((text) => REFUSAL_PATTERNS.some((pattern) => pattern.test(text)));
