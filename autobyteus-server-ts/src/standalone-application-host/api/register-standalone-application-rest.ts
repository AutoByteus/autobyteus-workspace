import type { FastifyInstance, FastifyReply } from "fastify";
import type { ApplicationGraphqlRequest } from "@autobyteus/application-sdk-contracts";
import type {
  ApplicationBackendRestContract,
  ApplicationPlatformLifecycleReadiness,
  ApplicationPlatformRestContracts,
} from "../../application-platform/runtime/application-platform-runtime-contracts.js";
import type { StandaloneApplicationSelection } from "../domain/standalone-application-selection.js";
import { StandaloneApplicationBootstrapService } from "../services/standalone-application-bootstrap-service.js";
import {
  invokeApplicationCommand,
  invokeApplicationGraphql,
  invokeApplicationQuery,
  invokeApplicationRoute,
} from "../../api/rest/application-backend-route-handlers.js";
import { sendApplicationRouteError } from "../../api/rest/application-route-error.js";
import { sendApplicationComputerList } from "../../api/rest/application-page-computers.js";
import { sendApplicationRequiredExtensions } from "../../api/rest/application-required-extensions.js";
import {
  sendApplicationAgentConversation,
  type ApplicationAgentConversationRestContract,
  type ApplicationAgentConversationQuery,
  type ApplicationAgentConversationRouteAction,
} from "../../api/rest/application-page-agent-conversations.js";
import type { ApplicationComputerService } from "../../application-computers/application-computer-service.js";

const applyRouteResponse = (
  reply: FastifyReply,
  result: unknown,
) => {
  const response = result as {
    status?: number;
    headers?: Record<string, string>;
    body?: unknown;
  };
  for (const [name, value] of Object.entries(response.headers ?? {})) {
    reply.header(name, value);
  }
  return reply.code(response.status ?? 200).send(response.body ?? null);
};

export const registerStandaloneApplicationRest = async (
  app: FastifyInstance,
  dependencies: {
    selection: StandaloneApplicationSelection;
    lifecycle: ApplicationPlatformLifecycleReadiness;
    gateway: ApplicationBackendRestContract;
    /** The standalone host's computers: none (`COMPUTERS_NEED_STUDIO`, autobyteus-752 DS-008). */
    computers: Pick<ApplicationComputerService, "list">;
    /** Its required extensions: the standalone host has none (`notAvailable`, autobyteus-72). */
    requiredExtensions: ApplicationPlatformRestContracts["requiredExtensions"];
    /** The page's agent conversation (autobyteus-789), as Studio's page routes answer it. */
    agentConversations: ApplicationAgentConversationRestContract;
  },
): Promise<void> => {
  const { applicationId } = dependencies.selection;
  const bootstrapService = new StandaloneApplicationBootstrapService(dependencies);

  app.get("/_autobyteus/health", async (_request, reply) => {
    const state = dependencies.lifecycle.getState();
    const failure = dependencies.lifecycle.getFailure();
    return reply.code(state === "ready" ? 200 : state === "failed" ? 503 : 202).send({
      state,
      ready: state === "ready",
      detail: failure?.message ?? null,
    });
  });
  app.get("/_autobyteus/computers", async (_request, reply) =>
    sendApplicationComputerList(reply, dependencies.computers, applicationId));
  app.get("/_autobyteus/required-extensions", async (_request, reply) => {
    await dependencies.lifecycle.awaitReady();
    return sendApplicationRequiredExtensions(reply, dependencies.requiredExtensions, applicationId);
  });
  type ConversationRoute = { Params: { bindingId: string }; Querystring: ApplicationAgentConversationQuery };
  const conversation = (action: ApplicationAgentConversationRouteAction) =>
    async (request: { params: ConversationRoute["Params"]; query: ConversationRoute["Querystring"]; body?: unknown }, reply: FastifyReply) => {
      await dependencies.lifecycle.awaitReady();
      return sendApplicationAgentConversation(reply, dependencies.agentConversations, action, applicationId, {
        ...request.query, bindingId: request.params.bindingId, body: request.body,
      });
    };
  const conversationBase = "/_autobyteus/agent-conversations/:bindingId";
  app.get<ConversationRoute>(conversationBase, conversation("read"));
  app.get<ConversationRoute>(`${conversationBase}/switch-options`, conversation("switch-options"));
  app.post<ConversationRoute>(`${conversationBase}/reopen`, conversation("reopen"));
  app.post<ConversationRoute>(`${conversationBase}/interrupt`, conversation("interrupt"));
  app.post<ConversationRoute>(`${conversationBase}/model`, conversation("model"));
  app.post<ConversationRoute>(`${conversationBase}/continue`, conversation("continue"));
  app.get("/_autobyteus/bootstrap", async (_request, reply) => {
    try {
      return reply.send(await bootstrapService.getBootstrap());
    } catch (error) {
      return sendApplicationRouteError(reply, error);
    }
  });
  app.post<{
    Params: { queryName: string };
    Body: { input?: unknown };
  }>("/_autobyteus/backend/queries/:queryName", async (request, reply) => {
    try {
      await dependencies.lifecycle.awaitReady();
      const result = await invokeApplicationQuery({
        gateway: dependencies.gateway,
        applicationId,
        queryName: request.params.queryName,
        value: request.body?.input ?? null,
      });
      return reply.send({ result });
    } catch (error) {
      return sendApplicationRouteError(reply, error);
    }
  });
  app.post<{
    Params: { commandName: string };
    Body: { input?: unknown };
  }>("/_autobyteus/backend/commands/:commandName", async (request, reply) => {
    try {
      await dependencies.lifecycle.awaitReady();
      const result = await invokeApplicationCommand({
        gateway: dependencies.gateway,
        applicationId,
        commandName: request.params.commandName,
        value: request.body?.input ?? null,
      });
      return reply.send({ result });
    } catch (error) {
      return sendApplicationRouteError(reply, error);
    }
  });
  app.post<{
    Body: { request: ApplicationGraphqlRequest };
  }>("/_autobyteus/backend/graphql", async (request, reply) => {
    try {
      await dependencies.lifecycle.awaitReady();
      const result = await invokeApplicationGraphql({
        gateway: dependencies.gateway,
        applicationId,
        request: request.body.request,
      });
      return reply.send({ result });
    } catch (error) {
      return sendApplicationRouteError(reply, error);
    }
  });
  app.route<{ Params: { "*": string } }>({
    method: ["GET", "POST", "PUT", "PATCH", "DELETE", "HEAD", "OPTIONS"],
    url: "/_autobyteus/backend/routes/*",
    handler: async (request, reply) => {
      try {
        await dependencies.lifecycle.awaitReady();
        return applyRouteResponse(reply, await invokeApplicationRoute({
          gateway: dependencies.gateway,
          applicationId,
          routePath: `/${request.params["*"] ?? ""}`.replace(/\/+/g, "/"),
          request,
        }));
      } catch (error) {
        return sendApplicationRouteError(reply, error);
      }
    },
  });
};
