import { getSessionMessages } from "@anthropic-ai/claude-agent-sdk";

/**
 * What a Claude session holds, read from the Claude SDK itself, for the gated integration tests that check a restored
 * session kept its conversation. The product no longer reads a session's messages (autobyteus-654 CR-654-02).
 */
export const readClaudeSessionMessages = (sessionId: string): Promise<unknown> => getSessionMessages(sessionId);
