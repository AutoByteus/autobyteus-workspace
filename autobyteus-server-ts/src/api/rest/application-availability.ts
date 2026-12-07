import type { FastifyInstance } from "fastify";
import type {
  ApplicationAvailabilityRestContract,
  ApplicationBackendRestContract,
  ApplicationLinkSettingsRestContract,
  ApplicationPlatformLifecycleReadiness,
} from "../../application-platform/runtime/application-platform-runtime-contracts.js";
import { sendApplicationRouteError } from "./application-route-error.js";

const BASE = "/applications/:applicationId/backend";
/** Link trust T (autobyteus-749): an owner route (node-route-permissions); an application page has no credential. */
const LINK_SETTINGS = "/applications/:applicationId/link-settings";

export async function registerApplicationAvailabilityRoutes(
  app: FastifyInstance,
  dependencies: {
    gateway: ApplicationBackendRestContract;
    availabilityService: ApplicationAvailabilityRestContract;
    lifecycle: ApplicationPlatformLifecycleReadiness;
    linkSettings: ApplicationLinkSettingsRestContract;
  },
): Promise<void> {
  app.get<{ Params: { applicationId: string } }>(`${BASE}/status`, async (request, reply) => {
    try {
      await dependencies.lifecycle.awaitReady();
      return reply.send(await dependencies.gateway.getApplicationEngineStatus(request.params.applicationId));
    }
    catch (error) { return sendApplicationRouteError(reply, error); }
  });
  app.post<{ Params: { applicationId: string } }>(`${BASE}/ensure-ready`, async (request, reply) => {
    try {
      await dependencies.lifecycle.awaitReady();
      return reply.send(await dependencies.gateway.enterApplication(request.params.applicationId));
    }
    catch (error) { return sendApplicationRouteError(reply, error); }
  });
  app.post<{ Params: { applicationId: string } }>(`${BASE}/stop`, async (request, reply) => {
    try {
      await dependencies.lifecycle.awaitReady();
      return reply.send(await dependencies.gateway.stopApplication(request.params.applicationId));
    }
    catch (error) { return sendApplicationRouteError(reply, error); }
  });
  app.post<{ Params: { applicationId: string } }>(`${BASE}/reload`, async (request, reply) => {
    try {
      await dependencies.lifecycle.awaitReady();
      return reply.send(await dependencies.availabilityService.reloadAndReenter(request.params.applicationId));
    }
    catch (error) { return sendApplicationRouteError(reply, error); }
  });
  app.get<{ Params: { applicationId: string } }>(LINK_SETTINGS, async (request, reply) => {
    try { return reply.send(await dependencies.linkSettings.getLinkSettings(request.params.applicationId)); }
    catch (error) { return sendApplicationRouteError(reply, error); }
  });
  app.put<{ Params: { applicationId: string }; Body: unknown }>(LINK_SETTINGS, async (request, reply) => {
    const body = request.body as { askBeforeOpening?: unknown } | null;
    if (!body || typeof body !== "object" || Object.keys(body).length !== 1 || typeof body.askBeforeOpening !== "boolean") {
      return reply.code(400).send({ detail: "The body must be { askBeforeOpening: boolean }." });
    }
    try {
      return reply.send(await dependencies.linkSettings.setLinkSettings(request.params.applicationId, {
        askBeforeOpening: body.askBeforeOpening,
      }));
    }
    catch (error) { return sendApplicationRouteError(reply, error); }
  });
}
