import type {
  ApplicationGraphqlRequest,
  ApplicationNotificationMessage,
  ApplicationRequestContext,
  ApplicationRouteRequest,
  ApplicationRouteResponse,
} from "@autobyteus/application-sdk-contracts";
import type { ApplicationClientTransport, ApplicationComputerScreenMode } from "./application-client-transport.js";
import { computersUnavailable } from "./application-computers-client.js";
import { ApplicationAgentConversationError, type ApplicationAgentConversationClient } from "./application-agent-conversation-client.js";
import type { ApplicationBackendWebSocketConnectOptions } from "./application-backend-websocket-connection.js";
import type { ApplicationAgentConnectionOptions } from "./application-agent-connection.js";
import type {
  ApplicationAgentConversationReadOptions,
  ApplicationAgentTargetAddress,
  ApplicationComputer,
} from "@autobyteus/application-sdk-contracts";

export type ApplicationClientOptions = {
  applicationId: string;
  requestContext?: ApplicationRequestContext | null;
  transport: ApplicationClientTransport;
};

/**
 * Each client's way to its computers' desktop streams, for the `computer-screen` entry only (the client's public shape
 * stays `computers.list`): kept here, beside the client, so both entries share it.
 */
const computerDesktopUrls = new WeakMap<object, NonNullable<ApplicationClientTransport["computerDesktopUrl"]>>();

/** The desktop stream URL of one of a client's computers; `null` when its host gives none. */
export const computerDesktopUrlOf = (client: object, computerId: string, mode: ApplicationComputerScreenMode): string | null =>
  computerDesktopUrls.get(client)?.(computerId, mode) ?? null;

export const createApplicationClient = (options: ApplicationClientOptions) => {
  const getRequestContext = (): ApplicationRequestContext | null =>
    options.requestContext ?? { applicationId: options.applicationId };

  const conversations = (): ApplicationAgentConversationClient => {
    if (!options.transport.agentConversations) {
      throw new ApplicationAgentConversationError(null, "The application transport does not support agent conversations.");
    }
    return options.transport.agentConversations;
  };

  const client = {
    getApplicationInfo: () => ({
      applicationId: options.applicationId,
      requestContext: getRequestContext(),
    }),
    agentCommunication: {
      connect: (address: ApplicationAgentTargetAddress, connectOptions?: ApplicationAgentConnectionOptions) =>
        options.transport.connectAgentCommunication(address, connectOptions),
      /**
       * autobyteus-789: a page of the conversation's stored history (whole turns, oldest first; `before`: a page's
       * `earlier`), on an open or an ended conversation.
       */
      readConversation: (address: ApplicationAgentTargetAddress, readOptions?: ApplicationAgentConversationReadOptions) =>
        conversations().read(address, readOptions),
      /** Continues an ended conversation: its run is restored with its memory (`RUN_NOT_RESTORED` with the node's reason). */
      reopen: (address: ApplicationAgentTargetAddress) => conversations().reopen(address),
      /** Stops the conversation's current turn; the conversation stays open. */
      interrupt: (address: ApplicationAgentTargetAddress) => conversations().interrupt(address),
    },
    notifications: {
      subscribe: (listener: (message: ApplicationNotificationMessage) => void): { close: () => void } =>
        options.transport.subscribeNotifications?.({ applicationId: options.applicationId, listener }) ?? { close: () => undefined },
    },
    backend: {
      query: (queryName: string, input?: unknown) => options.transport.invokeQuery({
        applicationId: options.applicationId, queryName, requestContext: getRequestContext(), input: input ?? null,
      }),
      command: (commandName: string, input?: unknown) => options.transport.invokeCommand({
        applicationId: options.applicationId, commandName, requestContext: getRequestContext(), input: input ?? null,
      }),
      graphql: (request: ApplicationGraphqlRequest) => options.transport.executeGraphql({
        applicationId: options.applicationId, requestContext: getRequestContext(), request,
      }),
      route: (request: ApplicationRouteRequest): Promise<ApplicationRouteResponse | unknown> => {
        if (!options.transport.invokeRoute) throw new Error("The application transport does not support route invocation.");
        return options.transport.invokeRoute({ applicationId: options.applicationId, requestContext: getRequestContext(), request });
      },
      connectWebSocket: (path: string, connectOptions?: ApplicationBackendWebSocketConnectOptions) => {
        if (!options.transport.connectWebSocket) throw new Error("The application transport does not support WebSocket connections.");
        return options.transport.connectWebSocket(path, connectOptions);
      },
    },
    /** autobyteus-752: the computers this application's agents created; show one with `computer-screen`. */
    computers: {
      list: (): Promise<ApplicationComputer[]> =>
        options.transport.listComputers?.() ?? Promise.reject(computersUnavailable()),
    },
  };
  const desktopUrl = options.transport.computerDesktopUrl;
  if (desktopUrl) computerDesktopUrls.set(client, desktopUrl);
  return client;
};

export type ApplicationClient = ReturnType<typeof createApplicationClient>;
