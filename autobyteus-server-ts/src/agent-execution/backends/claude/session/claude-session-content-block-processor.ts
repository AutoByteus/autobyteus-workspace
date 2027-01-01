import type { ClaudeRunContext } from "../backend/claude-agent-run-context.js";
import { asObject, asString } from "../../../../runtime-management/claude/client/claude-sdk-values.js";
import { isClaudeNoCredential } from "./claude-session-output-events.js";
import type { ClaudeSessionToolUseCoordinator } from "./claude-session-tool-use-coordinator.js";
import type { ClaudeTextSegmentProjector } from "./claude-text-segment-projector.js";

export const processOrderedClaudeContentBlocks = (input: {
  chunk: unknown;
  textProjector: ClaudeTextSegmentProjector;
  runContext: ClaudeRunContext;
  toolingCoordinator: ClaudeSessionToolUseCoordinator;
}): boolean => {
  const payload = asObject(input.chunk);
  if (!payload) {
    return false;
  }

  const messagePayload = asObject(payload.message);
  const contentBlocks = Array.isArray(messagePayload?.content)
    ? (messagePayload.content as unknown[])
    : [];
  if (contentBlocks.length === 0) {
    return false;
  }

  const messageType = asString(payload.type);
  // Claude's synthetic "Not logged in" message is not a reply: the turn's RUNTIME_NOT_SIGNED_IN error says it instead.
  const projectsText = messageType === "assistant" && !isClaudeNoCredential(payload);
  for (let index = 0; index < contentBlocks.length; index += 1) {
    const block = contentBlocks[index];
    if (projectsText) {
      input.textProjector.processAssistantContentBlock({
        chunk: payload,
        message: messagePayload ?? {},
        block,
        contentBlockIndex: index,
      });
    }
    input.toolingCoordinator.processToolLifecycleContentBlock(input.runContext, {
      messageType,
      block,
    });
  }
  return true;
};
