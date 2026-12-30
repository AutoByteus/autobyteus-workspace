import type {
  ApplicationAgentTargetAddress, ApplicationAgentConversationPage, ApplicationAgentConversationPageV2,
  ApplicationAgentModelChoice, ApplicationAgentModelRef,
  ApplicationAgentSwitchResult, ApplicationAgentContinueResult,
} from "@autobyteus/application-sdk-contracts";
import type { AgentChatErrorDescription, AgentChatStep, ChatReason } from "./agent-chat-model.js";

export type Refusal = "already_continued" | "not_continuable" | "already_switched" | "agent_working"
  | "switched_not_continued" | "not_accepted";
export type Outcome = { outcome: "accepted" | Refusal } | { outcome: "switch_refused"; reason: ChatReason };

export type ContinueInput = {
  turnId: string;
  from: ApplicationAgentModelRef;
  switchTo: ApplicationAgentModelChoice | null;
};

export type ContinueResult = {
  switched: ApplicationAgentSwitchResult | null;
  continued: ApplicationAgentContinueResult | null;
};

/** One agent conversation the panel shows, and how the app sends to it and stops it. */
export type AgentChatConversation = {
  address: ApplicationAgentTargetAddress;
  /** Sends a message. Default: `agentCommunication.reopen(address)`, connect, then the connection's `sendInput`. */
  send?: (text: string) => Promise<void>;
  /** App-owned switch (when requested), reopen, follow and continue. Required to offer switching with a custom send. */
  continueTurn?: (input: ContinueInput) => Promise<ContinueResult>;
  /** Stops the agent's current turn. Default: `agentCommunication.interrupt(address)`. */
  stop?: () => Promise<void>;
  /** A step's words in the current language, asked at each draw. Default: the tool's name. */
  describeStep?: (step: AgentChatStep) => string;
  /** How a person's stored message shows (`isFirst`: the conversation's first). Default: its text. */
  presentUserMessage?: (message: { text: string; isFirst: boolean }) => string;
  /**
   * The error box's title and reason for a refused send (`during: "send"`) or a failed turn (`"turn"`). Default:
   * "The agent couldn't start" / "The agent couldn't finish", with the reason. Asked at each draw; SDK reasons use the current language.
   */
  describeError?: (error: { message: string; during: "send" | "turn" }) => AgentChatErrorDescription;
};

// A custom sender owns the app's work rules. Never bypass it with a direct Continue.
export const switchingOffered = (
  conversation: AgentChatConversation | null,
  page: ApplicationAgentConversationPage | ApplicationAgentConversationPageV2 | null,
): boolean => Boolean(page && "version" in page && page.version === 2 && conversation
  && (!conversation.send || conversation.continueTurn));

export const modelRef = ({ runtimeKind, llmModelIdentifier }: ApplicationAgentModelRef) =>
  ({ runtimeKind, llmModelIdentifier });

export const switchOutcome = (result: ApplicationAgentSwitchResult): Outcome => {
  switch (result.outcome) {
    case "SWITCHED": return { outcome: "accepted" };
    case "ALREADY_SWITCHED": return { outcome: "already_switched" };
    case "ALREADY_CONTINUED": return { outcome: "already_continued" };
    case "WORKING": return { outcome: "agent_working" };
    case "REFUSED": return { outcome: "switch_refused", reason: { sent: result.reason ?? "" } };
  }
};

export const continueOutcome = ({ switched, continued }: ContinueResult): Outcome => {
  if (switched && switched.outcome !== "SWITCHED") return switchOutcome(switched);
  if (continued?.outcome === "ACCEPTED") return { outcome: "accepted" };
  if (switched) return { outcome: "switched_not_continued" };
  if (continued?.outcome === "ALREADY_CONTINUED") return { outcome: "already_continued" };
  if (continued?.outcome === "NOT_CONTINUABLE") return { outcome: "not_continuable" };
  return { outcome: "not_accepted" };
};
