import type { FastifyInstance } from "fastify";
import type { ApplicationConfigurationSaveRequest } from "@autobyteus/application-sdk-contracts";
import type { ApplicationConfigurationRestContract } from "../../application-platform/runtime/application-platform-runtime-contracts.js";
import { getClientIdentity } from "../security/node-access-gate.js";
import { sendApplicationRouteError } from "./application-route-error.js";

/**
 * An application's own configuration: declarations, value-free state and readiness (autobyteus-37). A paired phone
 * saves everything but secrets (autobyteus-781): its secret change is refused with 403 and nothing is saved.
 */
export async function registerApplicationConfigurationRoutes(
  app: FastifyInstance,
  configuration: ApplicationConfigurationRestContract,
): Promise<void> {
  app.get<{ Params: { applicationId: string } }>(
    "/applications/:applicationId/configuration",
    async (request, reply) => {
      try { return reply.send(await configuration.getView(request.params.applicationId)); }
      catch (error) { return sendApplicationRouteError(reply, error); }
    },
  );
  app.put<{
    Params: { applicationId: string };
    Body: Partial<ApplicationConfigurationSaveRequest>;
  }>(
    "/applications/:applicationId/configuration",
    async (request, reply) => {
      try {
        const changes = request.body?.changes;
        if (!Array.isArray(changes)) return reply.code(400).send({ detail: "changes must be an array." });
        const { applicationId } = request.params;
        return reply.send(getClientIdentity(request)?.kind === "phone"
          ? await configuration.saveNonSecretChanges(applicationId, changes)
          : await configuration.saveChanges(applicationId, changes));
      } catch (error) { return sendApplicationRouteError(reply, error); }
    },
  );
}
