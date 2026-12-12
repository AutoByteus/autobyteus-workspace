/**
 * `@autobyteus/application-frontend-sdk/agent-chat` (autobyteus-789): a ready-made chat panel for one of the application's
 * agent conversations. `mountAgentChat({ client, agentName, conversation })` puts it into the page.
 */
export { mountAgentChat } from "./agent-chat/agent-chat.js";
export type { AgentChatConversation, AgentChatHandle, AgentChatOptions } from "./agent-chat/agent-chat.js";
export type { AgentChatErrorDescription, AgentChatStep } from "./agent-chat/agent-chat-model.js";
