import type {
  ApplicationGraphqlRequest,
  ApplicationNotificationMessage,
  ApplicationRequestContext,
  ApplicationRouteRequest,
  ApplicationRouteResponse,
  ApplicationAgentTargetAddress,
  ApplicationComputer,
  ApplicationRequiredExtension,
} from "@autobyteus/application-sdk-contracts";
import type { ApplicationAgentConversationClient } from "./application-agent-conversation-client.js";
import type {
  ApplicationAgentConnection,
  ApplicationAgentConnectionOptions,
} from "./application-agent-connection.js";
import type {
  ApplicationBackendWebSocketConnection,
  ApplicationBackendWebSocketConnectOptions,
} from "./application-backend-websocket-connection.js";

/** How a page shows a computer's screen: watch it, or operate it too (autobyteus-752). */
export type ApplicationComputerScreenMode = "view" | "control";

export type ApplicationClientTransport = {
  connectAgentCommunication: (
    address: ApplicationAgentTargetAddress,
    options?: ApplicationAgentConnectionOptions,
  ) => ApplicationAgentConnection;
  invokeQuery: (args: {
    applicationId: string;
    queryName: string;
    requestContext: ApplicationRequestContext | null;
    input: unknown;
  }) => Promise<unknown>;
  invokeCommand: (args: {
    applicationId: string;
    commandName: string;
    requestContext: ApplicationRequestContext | null;
    input: unknown;
  }) => Promise<unknown>;
  executeGraphql: (args: {
    applicationId: string;
    requestContext: ApplicationRequestContext | null;
    request: ApplicationGraphqlRequest;
  }) => Promise<unknown>;
  invokeRoute?: (args: {
    applicationId: string;
    requestContext: ApplicationRequestContext | null;
    request: ApplicationRouteRequest;
  }) => Promise<ApplicationRouteResponse | unknown>;
  subscribeNotifications?: (
    args: {
      applicationId: string;
      listener: (message: ApplicationNotificationMessage) => void;
    },
  ) => { close: () => void };
  connectWebSocket?: (
    path: string,
    options?: ApplicationBackendWebSocketConnectOptions,
  ) => ApplicationBackendWebSocketConnection;
  /** autobyteus-752: the page's computers; throws `ApplicationComputersError`. */
  listComputers?: () => Promise<ApplicationComputer[]>;
  /** autobyteus-752: one computer's desktop stream URL; `null` when the host gives the page no WebSocket base. */
  computerDesktopUrl?: (computerId: string, mode: ApplicationComputerScreenMode) => string | null;
  /** autobyteus-72: the application's required extensions on this host. */
  listRequiredExtensions?: () => Promise<ApplicationRequiredExtension[]>;
  /** autobyteus-789: the page's agent conversations: a history page, reopen, interrupt. */
  agentConversations?: ApplicationAgentConversationClient;
};
