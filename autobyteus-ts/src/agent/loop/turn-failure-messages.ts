/** The texts a native turn ends with when its request cannot be sent: one wording per cause. */

const formatTokens = (tokens: number): string => tokens.toLocaleString('en-US');

/** A provider stopped the response because the request exceeded the model's context window. */
export const contextWindowExceededMessage = (providerReason: string | null): string =>
  `The request exceeded the model's context window${providerReason ? ` (provider reason: ${providerReason})` : ''}. `
  + 'Compact or shorten the conversation, then try again.';

/**
 * Not even a compaction that keeps only the system prompt, the tool definitions and the current
 * tool step fits the input budget, or one history message alone is too large to summarize
 * (REQ-007): waiting for a retry cannot help.
 */
export const compactionCannotFitMessage = (input: {
  requiredTokens: number;
  inputBudgetTokens: number;
  oversizedMessage: string | null;
}): string =>
  `The conversation cannot fit this model's input budget, even after compaction: `
  + (input.oversizedMessage
    ? `one message in it (${input.oversizedMessage}) alone needs about ${formatTokens(input.requiredTokens)} tokens, `
      + 'too many to summarize within '
    : `the system prompt, tool definitions and the current tool step alone need about `
      + `${formatTokens(input.requiredTokens)} tokens, and `)
  + `the budget${input.oversizedMessage ? ' of' : ' is'} ${formatTokens(input.inputBudgetTokens)} tokens. `
  + 'Start a new run, or use a model with a larger context window.';

/**
 * The provider refused the request as too long again after its one compaction and resend
 * (REQ-003): the provider's numbers when it gave them, and what to do.
 */
export const contextTooLongMessage = (input: { promptTokens: number | null; limitTokens: number | null }): string => {
  const { promptTokens, limitTokens } = input;
  const numbers = promptTokens !== null && limitTokens !== null
    ? ` (${formatTokens(promptTokens)} tokens > ${formatTokens(limitTokens)})`
    : limitTokens !== null
      ? ` (limit ${formatTokens(limitTokens)} tokens)`
      : promptTokens !== null ? ` (${formatTokens(promptTokens)} tokens)` : '';
  return `The conversation is too long for this model${numbers}. Compacting it did not free enough room. `
    + 'Send a message to try again, or start a new run with a model that has a larger context window.';
};
