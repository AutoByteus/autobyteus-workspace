import { asObject, asString } from "../../../runtime-management/claude/client/claude-sdk-values.js";

export const resolveClaudeStreamChunkSessionId = (chunk: unknown): string | null => {
  const payload = asObject(chunk);
  if (!payload) {
    return null;
  }
  return (
    asString(payload.sessionId) ??
    asString(payload.session_id) ??
    asString(payload.threadId) ??
    asString(payload.thread_id) ??
    null
  );
};
