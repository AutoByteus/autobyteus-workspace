import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import type { ApplicationPageDescriptor } from "@autobyteus/application-sdk-contracts";
import type { ApplicationPageTokens } from "../../application-platform/page-access/application-page-tokens.js";
import type {
  ApplicationAssetRestContract,
  ApplicationBackendRestContract,
  ApplicationPlatformLifecycleReadiness,
  ApplicationPlatformRestContracts,
} from "../../application-platform/runtime/application-platform-runtime-contracts.js";
import { APPLICATION_PAGE_ROUTE_BASE } from "../security/application-page-origin.js";
import { getClientIdentity, getWebSocketRefusal } from "../security/node-access-gate.js";
import { refuseRequest, type RequestRefusal } from "../security/request-refusal.js";
import { registerApplicationBackendRoutes } from "./application-backends.js";
import { registerApplicationPageComputerRoutes } from "./application-page-computers.js";
import { registerApplicationPageRequiredExtensionRoutes } from "./application-required-extensions.js";
import { registerApplicationPageAgentConversationRoutes, type ApplicationAgentConversationRestContract } from "./application-page-agent-conversations.js";
import type { ApplicationComputerService } from "../../application-computers/application-computer-service.js";
import { sendApplicationUiAsset } from "./application-bundles.js";

const APPLICATION_PAGE_NOT_FOUND: RequestRefusal = {
  statusCode: 404,
  code: "APPLICATION_PAGE_NOT_FOUND",
  message: "This application page was not found.",
};

/**
 * The hook of every application page route: the path's page token must be the application's own (the owner's token,
 * or a phone page pass made for this application, autobyteus-781), or the request is answered 404 before any handler
 * runs (and a WebSocket is not upgraded). It runs after the node access gate, which already checked a pass's device;
 * an upgrade the gate refused keeps the gate's close code (its handler never runs either).
 */
export const createApplicationPageTokenHook = (pageTokens: ApplicationPageTokens) =>
  async (request: FastifyRequest, reply: FastifyReply): Promise<FastifyReply | undefined> => {
    if (getWebSocketRefusal(request)) return undefined;
    const { applicationId, pageToken } = request.params as { applicationId?: string; pageToken?: string };
    if (applicationId && pageToken && pageTokens.isPagePathOf(applicationId, pageToken)) return undefined;
    return refuseRequest(request, reply, APPLICATION_PAGE_NOT_FOUND);
  };

/**
 * The application page REST routes: the page descriptor for Studio (an owner gets the page token; a phone gets its
 * own phone page pass, autobyteus-781), and, under each application's page path, the page's assets (with the sandbox
 * policy) and its backend gateway routes, all behind the page token hook.
 */
export async function registerApplicationPageRestRoutes(
  app: FastifyInstance,
  dependencies: {
    pageTokens: ApplicationPageTokens;
    assets: ApplicationAssetRestContract;
    gateway: ApplicationBackendRestContract;
    lifecycle: ApplicationPlatformLifecycleReadiness;
    /** The page's computer list (autobyteus-752). */
    computers: Pick<ApplicationComputerService, "list">;
    /** The application's required extensions (autobyteus-72). */
    requiredExtensions: ApplicationPlatformRestContracts["requiredExtensions"];
    /** The page's agent conversation: history read, reopen, interrupt (autobyteus-789). */
    agentConversations: ApplicationAgentConversationRestContract;
  },
): Promise<void> {
  app.get<{ Params: { applicationId: string } }>("/applications/:applicationId/page", async (request, reply) => {
    const { applicationId } = request.params;
    const entryHtmlRelativePath = await dependencies.assets.getEntryHtmlRelativePath(applicationId);
    if (entryHtmlRelativePath === null) {
      return reply.code(404).send({ detail: `Application '${applicationId}' was not found.` });
    }
    const identity = getClientIdentity(request);
    const pageToken = identity?.kind === "phone"
      ? dependencies.pageTokens.phonePassFor(applicationId, identity.deviceId)
      : dependencies.pageTokens.tokenFor(applicationId);
    const pagePath = `/application-pages/${encodeURIComponent(applicationId)}/${pageToken}`;
    return reply.send({
      pagePath,
      entryAssetPath: `${pagePath}/assets/${entryHtmlRelativePath}`,
    } satisfies ApplicationPageDescriptor);
  });

  await app.register(async (pages) => {
    pages.addHook("onRequest", createApplicationPageTokenHook(dependencies.pageTokens));
    pages.get<{ Params: { applicationId: string } & Record<string, string> }>(
      `${APPLICATION_PAGE_ROUTE_BASE}/assets/*`,
      async (request, reply) =>
        sendApplicationUiAsset(reply, dependencies.assets, request.params.applicationId, request.params["*"]),
    );
    await registerApplicationBackendRoutes(pages, {
      gateway: dependencies.gateway,
      lifecycle: dependencies.lifecycle,
    });
    await registerApplicationPageComputerRoutes(pages, { computers: dependencies.computers, lifecycle: dependencies.lifecycle });
    await registerApplicationPageRequiredExtensionRoutes(pages, {
      requiredExtensions: dependencies.requiredExtensions, lifecycle: dependencies.lifecycle,
    });
    await registerApplicationPageAgentConversationRoutes(pages, {
      conversations: dependencies.agentConversations, lifecycle: dependencies.lifecycle,
    });
  });
}
