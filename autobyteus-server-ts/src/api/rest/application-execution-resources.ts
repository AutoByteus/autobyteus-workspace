import type { FastifyInstance } from "fastify";
import type { ApplicationLaunchOverride } from "@autobyteus/application-sdk-contracts";
import type { ApplicationExecutionResourceRestContract } from "../../application-platform/runtime/application-platform-runtime-contracts.js";
import { sendApplicationRouteError } from "./application-route-error.js";

export async function registerApplicationExecutionResourceRoutes(
  app: FastifyInstance,
  orchestration: ApplicationExecutionResourceRestContract,
): Promise<void> {
  app.get<{ Params: { applicationId: string } }>(
    "/applications/:applicationId/execution-resource-configurations",
    async (request, reply) => {
      try { return reply.send(await orchestration.getApplicationLaunchConfigurationView(request.params.applicationId)); }
      catch (error) { return sendApplicationRouteError(reply, error); }
    },
  );
  app.put<{
    Params: { applicationId: string; slotKey: string };
    Body: { launchOverride?: ApplicationLaunchOverride | null };
  }>(
    "/applications/:applicationId/execution-resource-configurations/:slotKey",
    async (request, reply) => {
      try {
        return reply.send(await orchestration.upsertApplicationLaunchOverride(
          request.params.applicationId,
          request.params.slotKey,
          { launchOverride: request.body?.launchOverride ?? null },
        ));
      } catch (error) { return sendApplicationRouteError(reply, error); }
    },
  );
  app.delete<{ Params: { applicationId: string; slotKey: string } }>(
    "/applications/:applicationId/execution-resource-configurations/:slotKey",
    async (request, reply) => {
      try {
        return reply.send(await orchestration.removeApplicationLaunchOverride(
          request.params.applicationId,
          request.params.slotKey,
        ));
      } catch (error) { return sendApplicationRouteError(reply, error); }
    },
  );
}
