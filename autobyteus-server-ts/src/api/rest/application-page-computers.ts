import type { FastifyInstance, FastifyReply } from "fastify";
import { ApplicationComputersError } from "@autobyteus/application-sdk-contracts";
import type { ApplicationComputerService } from "../../application-computers/application-computer-service.js";
import type { ApplicationPlatformLifecycleReadiness } from "../../application-platform/runtime/application-platform-runtime-contracts.js";
import { APPLICATION_PAGE_ROUTE_BASE } from "../security/application-page-origin.js";

/**
 * An application's computers as its page lists them (C1): `200 { computers }`, oldest first. A refusal
 * (`ApplicationComputersError`, the standalone host's `COMPUTERS_NEED_STUDIO`) is `409 { code, message }`.
 */
export const sendApplicationComputerList = async (
  reply: FastifyReply,
  computers: Pick<ApplicationComputerService, "list">,
  applicationId: string,
): Promise<FastifyReply> => {
  try {
    return reply.send({ computers: await computers.list(applicationId) });
  } catch (error) {
    if (error instanceof ApplicationComputersError) return reply.code(409).send({ code: error.code, message: error.message });
    return reply.code(500).send({ detail: error instanceof Error ? error.message : String(error) });
  }
};

/**
 * `GET /rest/application-pages/:applicationId/:pageToken/computers` (autobyteus-752, DS-001): registered inside the
 * page plugin, so the page token hook runs first; the owner's and a paired phone's (`node-route-permissions.ts`).
 */
export async function registerApplicationPageComputerRoutes(
  app: FastifyInstance,
  dependencies: Readonly<{
    computers: Pick<ApplicationComputerService, "list">;
    lifecycle: ApplicationPlatformLifecycleReadiness;
  }>,
): Promise<void> {
  app.get<{ Params: { applicationId: string } }>(`${APPLICATION_PAGE_ROUTE_BASE}/computers`, async (request, reply) => {
    await dependencies.lifecycle.awaitReady();
    return sendApplicationComputerList(reply, dependencies.computers, request.params.applicationId);
  });
}
