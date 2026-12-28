import type {
  ApplicationAgentTargetAddress,
  ApplicationBackendCallArgs,
  ApplicationBackendCallResult,
  ApplicationBackendCalls,
  ApplicationBackendCommands,
  ApplicationBackendQueries,
  ApplicationComputer,
  ApplicationGraphqlRequest,
  ApplicationNotificationMessage,
  ApplicationRequestContext,
  ApplicationRequiredExtension,
  ApplicationRouteRequest,
  ApplicationRouteResponse,
} from "@autobyteus/application-sdk-contracts";
import type { ApplicationClientTransport, ApplicationComputerScreenMode } from "./application-client-transport.js";
import { computersUnavailable } from "./application-computers-client.js";
import { requiredExtensionsUnreadable } from "./application-required-extensions-client.js";
import { ApplicationAgentConversationError, type ApplicationAgentConversationClient } from "./application-agent-conversation-client.js";
import type {
  ApplicationBackendWebSocketConnection,
  ApplicationBackendWebSocketConnectOptions,
} from "./application-backend-websocket-connection.js";
import type { ApplicationAgentConnection, ApplicationAgentConnectionOptions } from "./application-agent-connection.js";

export type ApplicationClientOptions = {
  applicationId: string;
  requestContext?: ApplicationRequestContext | null;
  transport: ApplicationClientTransport;
};

/**
 * A page's calls to its backend (autobyteus-810). `D` is the backend definition's type, imported with
 * `import type backend from '../backend/index.js'`: then `query` and `command` take only its handlers' names, each
 * handler's declared input, and give its result as JSON brings it (`JsonSerialized`). Without `D` they take any name
 * and input and give `unknown`, as before. Types only: the input is not checked at run time.
 */
export type ApplicationBackendClient<D extends ApplicationBackendCalls = ApplicationBackendCalls> = {
  query<K extends keyof ApplicationBackendQueries<D> & string>(
    queryName: K,
    ...input: ApplicationBackendCallArgs<ApplicationBackendQueries<D>[K]>
  ): Promise<ApplicationBackendCallResult<ApplicationBackendQueries<D>[K]>>;
  command<K extends keyof ApplicationBackendCommands<D> & string>(
    commandName: K,
    ...input: ApplicationBackendCallArgs<ApplicationBackendCommands<D>[K]>
  ): Promise<ApplicationBackendCallResult<ApplicationBackendCommands<D>[K]>>;
  graphql: (request: ApplicationGraphqlRequest) => Promise<unknown>;
  route: (request: ApplicationRouteRequest) => Promise<ApplicationRouteResponse | unknown>;
  connectWebSocket: (
    path: string,
    connectOptions?: ApplicationBackendWebSocketConnectOptions,
  ) => ApplicationBackendWebSocketConnection;
};

/** What a page gets from `startApplication`; `D` types its backend calls (see `ApplicationBackendClient`). */
export type ApplicationClient<D extends ApplicationBackendCalls = ApplicationBackendCalls> = {
  getApplicationInfo: () => { applicationId: string; requestContext: ApplicationRequestContext | null };
  agentCommunication: {
    connect: (address: ApplicationAgentTargetAddress, connectOptions?: ApplicationAgentConnectionOptions) =>
      ApplicationAgentConnection;
    /**
     * autobyteus-789: a page of the conversation's stored history (whole turns, oldest first; `before`: a page's
     * `earlier`), on an open or an ended conversation.
     */
    readConversation: ApplicationAgentConversationClient["read"];
    switchOptions: ApplicationAgentConversationClient["switchOptions"];
    switchModel: ApplicationAgentConversationClient["switchModel"];
    continueTurn: ApplicationAgentConversationClient["continueTurn"];
    /** Continues an ended conversation: its run is restored with its memory (`RUN_NOT_RESTORED` with the node's reason). */
    reopen: ApplicationAgentConversationClient["reopen"];
    /** Stops the conversation's current turn; the conversation stays open. */
    interrupt: ApplicationAgentConversationClient["interrupt"];
  };
  notifications: {
    subscribe: (listener: (message: ApplicationNotificationMessage) => void) => { close: () => void };
  };
  backend: ApplicationBackendClient<D>;
  /** autobyteus-752: the computers this application's agents created; show one with `computer-screen`. */
  computers: {
    list: () => Promise<ApplicationComputer[]>;
  };
  /**
   * autobyteus-72: the extensions this application declares in `requiredExtensions`, in that order, with what this node
   * has of each. Read it when the part that needs one is used: an open page stays while the user installs it in Settings.
   */
  requiredExtensions: {
    list: () => Promise<ApplicationRequiredExtension[]>;
  };
};

/**
 * Each client's way to its computers' desktop streams, for the `computer-screen` entry only (the client's public shape
 * stays `computers.list`): kept here, beside the client, so both entries share it.
 */
const computerDesktopUrls = new WeakMap<object, NonNullable<ApplicationClientTransport["computerDesktopUrl"]>>();

/** The desktop stream URL of one of a client's computers; `null` when its host gives none. */
export const computerDesktopUrlOf = (client: object, computerId: string, mode: ApplicationComputerScreenMode): string | null =>
  computerDesktopUrls.get(client)?.(computerId, mode) ?? null;

export const createApplicationClient = <D extends ApplicationBackendCalls = ApplicationBackendCalls>(
  options: ApplicationClientOptions,
): ApplicationClient<D> => {
  const getRequestContext = (): ApplicationRequestContext | null =>
    options.requestContext ?? { applicationId: options.applicationId };

  const conversations = (): ApplicationAgentConversationClient => {
    if (!options.transport.agentConversations) {
      throw new ApplicationAgentConversationError(null, "The application transport does not support agent conversations.");
    }
    return options.transport.agentConversations;
  };

  const client: ApplicationClient = {
    getApplicationInfo: () => ({
      applicationId: options.applicationId,
      requestContext: getRequestContext(),
    }),
    agentCommunication: {
      connect: (address, connectOptions) =>
        options.transport.connectAgentCommunication(address, connectOptions),
      switchOptions: (address, turnId) => conversations().switchOptions(address, turnId),
      switchModel: (address, change) => conversations().switchModel(address, change),
      continueTurn: (address, turnId) => conversations().continueTurn(address, turnId),
      readConversation: (address, readOptions) => conversations().read(address, readOptions),
      reopen: (address) => conversations().reopen(address),
      interrupt: (address) => conversations().interrupt(address),
    },
    notifications: {
      subscribe: (listener) =>
        options.transport.subscribeNotifications?.({ applicationId: options.applicationId, listener }) ?? { close: () => undefined },
    },
    backend: {
      query: (queryName: string, input?: unknown) => options.transport.invokeQuery({
        applicationId: options.applicationId, queryName, requestContext: getRequestContext(), input: input ?? null,
      }),
      command: (commandName: string, input?: unknown) => options.transport.invokeCommand({
        applicationId: options.applicationId, commandName, requestContext: getRequestContext(), input: input ?? null,
      }),
      graphql: (request) => options.transport.executeGraphql({
        applicationId: options.applicationId, requestContext: getRequestContext(), request,
      }),
      route: (request) => {
        if (!options.transport.invokeRoute) throw new Error("The application transport does not support route invocation.");
        return options.transport.invokeRoute({ applicationId: options.applicationId, requestContext: getRequestContext(), request });
      },
      connectWebSocket: (path, connectOptions) => {
        if (!options.transport.connectWebSocket) throw new Error("The application transport does not support WebSocket connections.");
        return options.transport.connectWebSocket(path, connectOptions);
      },
    },
    computers: {
      list: () =>
        options.transport.listComputers?.() ?? Promise.reject(computersUnavailable()),
    },
    requiredExtensions: {
      list: () =>
        options.transport.listRequiredExtensions?.() ?? Promise.reject(requiredExtensionsUnreadable()),
    },
  };
  const desktopUrl = options.transport.computerDesktopUrl;
  if (desktopUrl) computerDesktopUrls.set(client, desktopUrl);
  // The same object, its backend calls seen through the page's backend type: `D` changes types only.
  return client as ApplicationClient<D>;
};
