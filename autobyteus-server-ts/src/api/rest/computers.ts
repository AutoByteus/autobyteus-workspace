import type { FastifyInstance, FastifyRequest } from "fastify";
import type { ComputerManager } from "../../computers/computer-manager.js";

/**
 * GET /rest/computers?runId=<runId> → 200 { computers: [{ computerId, state }] }: the computers that run created,
 * oldest first, while they start or are ready (data-contract §2; Studio's tiles). An unknown run has none. 400 when
 * `runId` is missing, empty or given more than once. An owner action (node-route-permissions).
 */
export async function registerComputerRoutes(
  app: FastifyInstance,
  computers: Pick<ComputerManager, "listForRun">,
): Promise<void> {
  app.get("/computers", async (request: FastifyRequest<{ Querystring: Record<string, string | string[] | undefined> }>, reply) => {
    const runId = request.query.runId;
    if (typeof runId !== "string" || !runId.trim()) {
      return reply.code(400).send({ code: "COMPUTERS_INVALID_REQUEST", message: "Give exactly one runId." });
    }
    return { computers: await computers.listForRun(runId) };
  });
}
