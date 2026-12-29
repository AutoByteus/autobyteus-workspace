import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import type { ComputerManager } from "../../computers/computer-manager.js";
import { ComputerRefusal, type ComputerRefusalCode } from "../../computers/computer-refusal.js";

/** Refusals of what was asked (400) and of a computer that is not there (404); every other refusal is about state (409). */
const INPUT_CODES: ReadonlySet<ComputerRefusalCode> = new Set<ComputerRefusalCode>([
  "COMPUTER_NAME_INVALID", "COMPUTER_ARGUMENT_INVALID", "COMPUTER_SHARED_FOLDER_NOT_LISTED", "COMPUTER_SHARED_FOLDER_INVALID",
]);

const statusOf = (code: ComputerRefusalCode): number => (code === "COMPUTER_NOT_FOUND" ? 404 : INPUT_CODES.has(code) ? 400 : 409);

type IdRequest = FastifyRequest<{ Params: { computerId: string } }>;
type BodyRequest = FastifyRequest<{ Params: { computerId: string }; Body: Record<string, unknown> | undefined }>;

/** Answers a route's work, or its refusal as `{ code, message }` (C-E); anything else is the server's error. */
const answer = async (reply: FastifyReply, work: () => Promise<unknown>, status = 200) => {
  try {
    const value = await work();
    return value === undefined ? reply.code(204).send() : reply.code(status).send(value);
  } catch (error) {
    if (!(error instanceof ComputerRefusal)) throw error;
    return reply.code(statusOf(error.code)).send({ code: error.code, message: error.message });
  }
};

/**
 * The node's computers for the app (autobyteus-808 C-E): the list of every computer, the user's kept computers (create,
 * start, stop, restart, edit, delete, access code), Close of a temporary computer, and Restart now of the Computer
 * Engine. Who may call (`phone-permissions.ts`): the owner; a paired phone only the list and Start (autobyteus-996).
 * Thin transport: `ComputerManager` decides everything.
 */
export async function registerComputerRoutes(
  app: FastifyInstance,
  computers: Pick<ComputerManager, "list" | "createKept" | "startKept" | "stopKept" | "restartKept" | "editKept" | "deleteKept"
    | "closeTemporary" | "accessCode" | "restartEngine">,
): Promise<void> {
  app.get("/computers", async (_request, reply) => answer(reply, () => computers.list()));
  app.post("/computers", async (request: BodyRequest, reply) => answer(reply, () => computers.createKept({
    name: request.body?.name, kind: request.body?.kind, folders: request.body?.folders,
  }), 201));
  app.post("/computers/:computerId/start", async (request: IdRequest, reply) => answer(reply, () => computers.startKept(request.params.computerId)));
  app.post("/computers/:computerId/stop", async (request: IdRequest, reply) => answer(reply, () => computers.stopKept(request.params.computerId)));
  app.post("/computers/:computerId/restart", async (request: IdRequest, reply) => answer(reply, () => computers.restartKept(request.params.computerId)));
  app.post("/computers/:computerId/close", async (request: IdRequest, reply) => answer(reply, () => computers.closeTemporary(request.params.computerId)));
  app.patch("/computers/:computerId", async (request: BodyRequest, reply) => answer(reply, () => computers.editKept(request.params.computerId, {
    ...(request.body?.name !== undefined ? { name: request.body.name } : {}),
    ...(request.body?.folders !== undefined ? { folders: request.body.folders } : {}),
  })));
  app.delete("/computers/:computerId", async (request: IdRequest, reply) => answer(reply, () => computers.deleteKept(request.params.computerId)));
  app.post("/computers/:computerId/access-code", async (request: IdRequest, reply) =>
    answer(reply, async () => ({ accessCode: await computers.accessCode(request.params.computerId) })));
  app.post("/computer-engine/restart", async (_request, reply) => answer(reply, () => computers.restartEngine()));
}
