/**
 * `@autobyteus/application-frontend-sdk/agent-chat` (autobyteus-789): a ready-made chat panel for one of the application's
 * agent conversations. `mountAgentChat({ client, agentName, conversation })` puts it into the page.
 * The entry lives inside the panel's folder (SR-013): the package root never imports `agent-chat/`.
 */
export { mountAgentChat } from "./agent-chat.js";
export type { AgentChatHandle, AgentChatOptions, AgentChatTexts } from "./agent-chat.js";
export type { AgentChatErrorDescription, AgentChatStep } from "./agent-chat-model.js";
export type {
  AgentChatConversation,
  ContinueInput as AgentChatContinueInput,
  ContinueResult as AgentChatContinueResult,
} from "./conversation-actions.js";
