import type {
  ApplicationAgentConversationPage, ApplicationAgentConversationPageV2,
  ApplicationAgentModelChoice, ApplicationAgentModelRef,
  ApplicationAgentSwitchResult, ApplicationAgentContinueResult,
} from "@autobyteus/application-sdk-contracts";
import type { AgentChatConversation } from "./agent-chat.js";
import type { Outcome } from "./agent-chat-switch.js";

export type ContinueInput = {
  turnId: string;
  from: ApplicationAgentModelRef;
  switchTo: ApplicationAgentModelChoice | null;
};

export type ContinueResult = {
  switched: ApplicationAgentSwitchResult | null;
  continued: ApplicationAgentContinueResult | null;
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
    case "WORKING": return { outcome: "switch_refused", reason: "The agent is working." };
    case "REFUSED": return { outcome: "switch_refused", reason: result.reason ?? "" };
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
