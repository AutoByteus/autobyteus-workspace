import type { InitializeResponse } from "@agentclientprotocol/sdk";
import type { AcpRunningTurnMessages, AcpSessionEffect } from "../acp/acp-agent-session-profile.js";
import { resolveGrokToolName } from "./grok-build-tool-projection.js";

/**
 * Grok Build 2.x takes a message into a running turn (autobyteus-925): `_x.ai/interject` hands it to the turn,
 * `_x.ai/terminal/background` moves a running `run_terminal_command` call to the background, and
 * `_x.ai/session/steer_settled` says whether the turn took the message or Grok runs it next. These are not a public
 * contract of Grok, so an update can change them. Grok 1.x sends no settlement; its messages wait for the turn's end.
 */
export const GROK_STEER_SETTLED_METHOD = "_x.ai/session/steer_settled";

const grokInterjection = Object.freeze<AcpRunningTurnMessages>({
  deliver: (sessionId, messageId, prompt) => {
    const text = prompt.flatMap((block) => (block.type === "text" ? [block.text] : [])).join("\n");
    // `text` is required; `content` carries all blocks when the message has more than its text.
    const content = prompt.length === 1 && prompt[0]!.type === "text" ? {} : { content: [...prompt] };
    return { method: "_x.ai/interject", params: { sessionId, interjectionId: messageId, text, ...content } };
  },
  moveToBackground: (sessionId, toolCallId) =>
    ({ method: "_x.ai/terminal/background", params: { sessionId, toolCallId, terminalId: toolCallId } }),
  isShellCommand: (call) => resolveGrokToolName(call) === "run_terminal_command",
});

/** `_meta.agentVersion` of `initialize`; a missing or unreadable version is not 2 or later. */
export const grokBuildRunningTurnMessages = (initialized: InitializeResponse): AcpRunningTurnMessages | null => {
  const version = initialized._meta?.agentVersion;
  return typeof version === "string" && Number.parseInt(version, 10) >= 2 ? grokInterjection : null;
};

export const interpretGrokSteerSettled = (params: Record<string, unknown>): AcpSessionEffect | null => {
  const { interjectionId, state } = params;
  const outcome = state === "delivered" ? "taken" : state === "queued_for_next_turn" ? "runs_next" : null;
  return typeof interjectionId === "string" && outcome ? { kind: "message_settled", messageId: interjectionId, outcome } : null;
};
