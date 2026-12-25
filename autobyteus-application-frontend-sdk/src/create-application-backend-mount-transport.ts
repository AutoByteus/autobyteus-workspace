import {
  ApplicationAgentConnectionError,
  getApplicationAgentTargetUrlSegments,
  type ApplicationNotificationMessage,
  type ApplicationRequestContext,
  type ApplicationRouteMethod,
  type ApplicationRouteRequest,
  type ApplicationRouteResponse,
} from "@autobyteus/application-sdk-contracts";
import type { ApplicationClientTransport } from "./application-client-transport.js";
import { createApplicationBackendWebSocketConnection } from "./application-backend-websocket-connection.js";
import {
  createApplicationBackendWebSocketTransport,
  type ApplicationBackendBrowserWebSocketFactory,
} from "./application-backend-websocket-transport.js";
import { createApplicationAgentConnection } from "./application-agent-connection.js";
import { createApplicationAgentConnectionTransport } from "./application-agent-connection-transport.js";
import type { ApplicationAgentBrowserWebSocketFactory } from "./application-agent-connection-transport.js";
import {
  composeApplicationWebSocketUrl,
  parseApplicationWebSocketPath,
} from "./application-websocket-url.js";
import { ApplicationBackendWebSocketConnectionError } from "./application-backend-websocket-connection.js";
import { listApplicationComputers, type ComputersFetch } from "./application-computers-client.js";
import { listApplicationRequiredExtensions, type RequiredExtensionsFetch } from "./application-required-extensions-client.js";
import {
  applicationPageBaseUrl,
  applicationPageComputerDesktopUrl,
  applicationPageComputersUrl,
  applicationPageRequiredExtensionsUrl,
} from "./application-page-base-urls.js";
import { createApplicationAgentConversationClient, type ConversationFetch } from "./application-agent-conversation-client.js";

type FetchHeaders = Record<string, string>;

type FetchResponse = {
  ok: boolean;
  status: number;
  json: () => Promise<unknown>;
  text: () => Promise<string>;
  headers?: {
    get?: (name: string) => string | null;
  };
};

type FetchLike = (
  input: string,
  init?: {
    method?: string;
    headers?: FetchHeaders;
    body?: unknown;
  },
) => Promise<FetchResponse>;

type NotificationSocket = {
  addEventListener?: (type: string, handler: (event: { data?: unknown }) => void) => void;
  close: () => void;
};

type NotificationSocketFactory = (url: string) => NotificationSocket;

export type ApplicationBackendMountRouteRequest = {
  method: ApplicationRouteMethod;
  path: string;
  headers?: Record<string, string> | null;
  query?: Record<string, string | string[] | null | undefined> | null;
  body?: unknown;
};

export type ApplicationBackendMountTransport = ApplicationClientTransport & {
  invokeRoute: (args: {
    applicationId: string;
    requestContext: ApplicationRequestContext | null;
    request: ApplicationRouteRequest;
  }) => Promise<ApplicationRouteResponse | unknown>;
};

export type ApplicationBackendMountTransportOptions = {
  backendBaseUrl: string;
  backendNotificationsUrl?: string | null;
  backendWebSocketBaseUrl?: string | null;
  agentCommunicationWebSocketBaseUrl?: string | null;
  fetchImpl?: FetchLike;
  webSocketFactory?: NotificationSocketFactory;
  applicationWebSocketFactory?: ApplicationBackendBrowserWebSocketFactory;
  agentCommunicationWebSocketFactory?: ApplicationAgentBrowserWebSocketFactory;
};

export type ApplicationBackendMountEndpoints = {
  backendBaseUrl: string;
  queriesBaseUrl: string;
  commandsBaseUrl: string;
  graphqlUrl: string;
  routesBaseUrl: string;
};

const normalizeBackendBaseUrl = (backendBaseUrl: string): string => {
  const normalized = backendBaseUrl.trim().replace(/\/+$/, "");
  if (!normalized) {
    throw new Error("backendBaseUrl is required.");
  }
  return normalized;
};

const resolveFetch = (fetchImpl?: FetchLike): FetchLike => {
  if (fetchImpl) {
    return fetchImpl;
  }
  const globalFetch = (globalThis as { fetch?: FetchLike }).fetch;
  if (typeof globalFetch !== "function") {
    throw new Error("A fetch implementation is required to use the application backend mount transport.");
  }
  return globalFetch;
};

const resolveNotificationSocketFactory = (
  socketFactory?: NotificationSocketFactory,
): NotificationSocketFactory => {
  if (socketFactory) {
    return socketFactory;
  }
  const GlobalWebSocket = (globalThis as { WebSocket?: new (url: string) => NotificationSocket }).WebSocket;
  if (typeof GlobalWebSocket !== "function") {
    throw new Error("A WebSocket implementation is required to subscribe to application notifications.");
  }
  return (url) => new GlobalWebSocket(url);
};

const readJsonPayload = async (response: FetchResponse): Promise<unknown> => {
  try {
    return await response.json();
  } catch {
    return null;
  }
};

const readErrorMessage = async (response: FetchResponse): Promise<string> => {
  const payload = await readJsonPayload(response);
  if (payload && typeof payload === "object") {
    const record = payload as Record<string, unknown>;
    if (typeof record.error === "string" && record.error.trim()) {
      return record.error;
    }
    if (typeof record.detail === "string" && record.detail.trim()) {
      return record.detail;
    }
    if (typeof record.message === "string" && record.message.trim()) {
      return record.message;
    }
  }

  const text = await response.text().catch(() => "");
  return text || `Request failed with status ${response.status}.`;
};

const invokeJsonResult = async (
  fetchImpl: FetchLike,
  url: string,
  body: Record<string, unknown>,
): Promise<unknown> => {
  const response = await fetchImpl(url, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      accept: "application/json",
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    throw new Error(await readErrorMessage(response));
  }

  const payload = await readJsonPayload(response);
  if (payload && typeof payload === "object" && "result" in (payload as Record<string, unknown>)) {
    return (payload as Record<string, unknown>).result;
  }
  return payload;
};

const appendQueryParams = (
  url: string,
  query: Record<string, string | string[] | null | undefined>,
): string => {
  const nextUrl = new URL(url);
  for (const [key, value] of Object.entries(query)) {
    if (value == null) {
      continue;
    }
    if (Array.isArray(value)) {
      for (const entry of value) {
        nextUrl.searchParams.append(key, entry);
      }
      continue;
    }
    nextUrl.searchParams.set(key, value);
  }
  return nextUrl.toString();
};

const normalizeRoutePath = (value: string): string => {
  const trimmed = value.trim();
  if (!trimmed) {
    return "/";
  }
  return `/${trimmed.replace(/^\/+/, "")}`.replace(/\/+/g, "/");
};

const toRouteHeaders = (
  requestContext: ApplicationRequestContext | null,
  headers: Record<string, string | string[] | undefined> | null | undefined,
): Record<string, string> => {
  const nextHeaders: Record<string, string> = {
    accept: "application/json",
  };
  for (const [key, value] of Object.entries(headers ?? {})) {
    if (typeof value === "string") {
      nextHeaders[key] = value;
    }
  }
  if (requestContext && requestContext.applicationId.trim()) {
    nextHeaders["x-autobyteus-application-id"] = requestContext.applicationId.trim();
  }
  return nextHeaders;
};

const findHeaderKey = (headers: Record<string, string>, name: string): string | null => {
  const normalizedName = name.toLowerCase();
  for (const key of Object.keys(headers)) {
    if (key.toLowerCase() === normalizedName) {
      return key;
    }
  }
  return null;
};

const isJsonContentType = (value: string | null | undefined): boolean => {
  if (typeof value !== "string") {
    return false;
  }
  const normalized = value.toLowerCase();
  return normalized.includes("/json") || normalized.includes("+json");
};

const hasConstructorName = (value: unknown, expectedName: string): boolean =>
  !!value
  && typeof value === "object"
  && (value as { constructor?: { name?: string } }).constructor?.name === expectedName;

const isNonJsonRouteBody = (value: unknown): boolean =>
  typeof value === "string"
  || value instanceof ArrayBuffer
  || ArrayBuffer.isView(value)
  || hasConstructorName(value, "Blob")
  || hasConstructorName(value, "File")
  || hasConstructorName(value, "FormData")
  || hasConstructorName(value, "URLSearchParams")
  || hasConstructorName(value, "ReadableStream");

const prepareRouteFetchRequest = (input: {
  requestContext: ApplicationRequestContext | null;
  request: ApplicationRouteRequest;
}): { headers: Record<string, string>; body?: unknown } => {
  const headers = toRouteHeaders(input.requestContext, input.request.headers);
  const requestBody = input.request.body;
  if (requestBody == null || isNonJsonRouteBody(requestBody)) {
    return { headers, body: requestBody ?? undefined };
  }

  const contentTypeHeader = findHeaderKey(headers, "content-type");
  if (!isJsonContentType(contentTypeHeader ? headers[contentTypeHeader] : null)) {
    headers[contentTypeHeader ?? "content-type"] = "application/json";
  }

  return { headers, body: JSON.stringify(requestBody) };
};

const parseRouteResponseBody = async (response: FetchResponse): Promise<unknown> => {
  const contentType = response.headers?.get?.("content-type") ?? "";
  if (contentType.toLowerCase().includes("application/json")) {
    return await readJsonPayload(response);
  }
  const text = await response.text().catch(() => "");
  return text || null;
};

export const deriveApplicationBackendMountEndpoints = (
  backendBaseUrl: string,
): ApplicationBackendMountEndpoints => {
  const normalizedBaseUrl = normalizeBackendBaseUrl(backendBaseUrl);
  return {
    backendBaseUrl: normalizedBaseUrl,
    queriesBaseUrl: `${normalizedBaseUrl}/queries`,
    commandsBaseUrl: `${normalizedBaseUrl}/commands`,
    graphqlUrl: `${normalizedBaseUrl}/graphql`,
    routesBaseUrl: `${normalizedBaseUrl}/routes`,
  };
};

export const createApplicationBackendMountTransport = (
  options: ApplicationBackendMountTransportOptions,
): ApplicationBackendMountTransport => {
  const endpoints = deriveApplicationBackendMountEndpoints(options.backendBaseUrl);
  const fetchImpl = resolveFetch(options.fetchImpl);

  return {
    connectAgentCommunication: (address, connectOptions) => {
      const baseUrl = options.agentCommunicationWebSocketBaseUrl?.trim();
      if (!baseUrl) {
        throw new ApplicationAgentConnectionError({
          code: "TRANSPORT_FAILED",
          message: "The application agent connection transport failed.",
          recoverable: true,
        });
      }
      let url: string;
      try {
        url = composeApplicationWebSocketUrl({
          baseUrl,
          pathSegments: getApplicationAgentTargetUrlSegments(address),
        });
      } catch {
        throw new ApplicationAgentConnectionError({
          code: "TRANSPORT_FAILED",
          message: "The application agent connection transport failed.",
          recoverable: true,
        });
      }
      return createApplicationAgentConnection({
        address,
        signal: connectOptions?.signal,
        transport: createApplicationAgentConnectionTransport({
          url,
          webSocketFactory: options.agentCommunicationWebSocketFactory,
        }),
      });
    },
    invokeQuery: async ({ queryName, requestContext, input }) =>
      invokeJsonResult(
        fetchImpl,
        `${endpoints.queriesBaseUrl}/${encodeURIComponent(queryName)}`,
        { requestContext, input },
      ),
    invokeCommand: async ({ commandName, requestContext, input }) =>
      invokeJsonResult(
        fetchImpl,
        `${endpoints.commandsBaseUrl}/${encodeURIComponent(commandName)}`,
        { requestContext, input },
      ),
    executeGraphql: async ({ requestContext, request }) =>
      invokeJsonResult(fetchImpl, endpoints.graphqlUrl, { requestContext, request }),
    invokeRoute: async ({ requestContext, request }) => {
      const url = appendQueryParams(
        `${endpoints.routesBaseUrl}${normalizeRoutePath(request.path)}`,
        request.query,
      );
      const routeRequest = prepareRouteFetchRequest({ requestContext, request });
      const response = await fetchImpl(url, {
        method: request.method,
        headers: routeRequest.headers,
        body: routeRequest.body,
      });

      if (!response.ok) {
        throw new Error(await readErrorMessage(response));
      }

      return {
        status: response.status,
        body: await parseRouteResponseBody(response),
      } satisfies ApplicationRouteResponse;
    },
    subscribeNotifications: ({ listener }) => {
      const notificationsUrl = options.backendNotificationsUrl?.trim();
      if (!notificationsUrl) {
        return { close: () => undefined };
      }

      const socket = resolveNotificationSocketFactory(options.webSocketFactory)(notificationsUrl);
      socket.addEventListener?.("message", (event) => {
        try {
          const message = JSON.parse(String(event.data)) as {
            type?: string;
            notification?: ApplicationNotificationMessage;
          };
          if (message.type === "notification" && message.notification) {
            listener(message.notification);
          }
        } catch {
          // ignore malformed notifications
        }
      });

      return {
        close: () => {
          try {
            socket.close();
          } catch {
            // ignore close failures
          }
        },
      };
    },
    connectWebSocket: (path, connectOptions) => {
      const baseUrl = options.backendWebSocketBaseUrl?.trim();
      if (!baseUrl) {
        throw new Error("The application transport does not provide a backend WebSocket base URL.");
      }
      let url: string;
      try {
        url = composeApplicationWebSocketUrl({
          baseUrl,
          pathSegments: parseApplicationWebSocketPath(path),
          query: connectOptions?.query,
        });
      } catch {
        throw new ApplicationBackendWebSocketConnectionError("CONNECTION_REJECTED");
      }
      return createApplicationBackendWebSocketConnection({
        transport: createApplicationBackendWebSocketTransport({
          url,
          webSocketFactory: options.applicationWebSocketFactory,
        }),
        signal: connectOptions?.signal,
      });
    },
    agentConversations: createApplicationAgentConversationClient(
      fetchImpl as ConversationFetch, applicationPageBaseUrl(options.backendBaseUrl)),
    listComputers: () => listApplicationComputers(fetchImpl as ComputersFetch, applicationPageComputersUrl(options.backendBaseUrl)),
    computerDesktopUrl: (computerId, mode) =>
      applicationPageComputerDesktopUrl(options.agentCommunicationWebSocketBaseUrl, computerId, mode),
    listRequiredExtensions: () => listApplicationRequiredExtensions(
      fetchImpl as RequiredExtensionsFetch, applicationPageRequiredExtensionsUrl(options.backendBaseUrl)),
  };
};
