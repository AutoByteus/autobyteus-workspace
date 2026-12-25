import type { FastifyInstance, FastifyReply } from "fastify";
import type {
  ApplicationPlatformLifecycleReadiness,
  ApplicationPlatformRestContracts,
} from "../../application-platform/runtime/application-platform-runtime-contracts.js";
import { APPLICATION_PAGE_ROUTE_BASE } from "../security/application-page-origin.js";
import { sendApplicationRouteError } from "./application-route-error.js";

type RequiredExtensions = ApplicationPlatformRestContracts["requiredExtensions"];

/** An application's required extensions on this host (autobyteus-72): `200 { requiredExtensions }`, in declared order. */
export const sendApplicationRequiredExtensions = async (
  reply: FastifyReply,
  requiredExtensions: RequiredExtensions,
  applicationId: string,
): Promise<FastifyReply> => {
  try {
    return reply.send({ requiredExtensions: await requiredExtensions.list(applicationId) });
  } catch (error) {
    sendApplicationRouteError(reply, error);
    return reply;
  }
};

/** `GET /rest/applications/:applicationId/required-extensions`, for Studio's screens (owner and phone). */
export async function registerApplicationRequiredExtensionRoutes(
  app: FastifyInstance,
  requiredExtensions: RequiredExtensions,
): Promise<void> {
  app.get<{ Params: { applicationId: string } }>(
    "/applications/:applicationId/required-extensions",
    async (request, reply) => sendApplicationRequiredExtensions(reply, requiredExtensions, request.params.applicationId),
  );
}

/**
 * `GET /rest/application-pages/:applicationId/:pageToken/required-extensions`, for the application's own page:
 * registered inside the page plugin, so the page token hook runs first.
 */
export async function registerApplicationPageRequiredExtensionRoutes(
  app: FastifyInstance,
  dependencies: Readonly<{
    requiredExtensions: RequiredExtensions;
    lifecycle: ApplicationPlatformLifecycleReadiness;
  }>,
): Promise<void> {
  app.get<{ Params: { applicationId: string } }>(
    `${APPLICATION_PAGE_ROUTE_BASE}/required-extensions`,
    async (request, reply) => {
      await dependencies.lifecycle.awaitReady();
      return sendApplicationRequiredExtensions(reply, dependencies.requiredExtensions, request.params.applicationId);
    },
  );
}
