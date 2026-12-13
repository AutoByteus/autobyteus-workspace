import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { SharedFolderRefusal, type SharedFolders } from "../../computers/shared-folders.js";

type NameRequest = FastifyRequest<{ Params: { name: string }; Body: Record<string, unknown> | undefined }>;
type BodyRequest = FastifyRequest<{ Body: Record<string, unknown> | undefined }>;

const answer = async (reply: FastifyReply, work: () => Promise<unknown>, status = 200) => {
  try {
    const value = await work();
    return value === undefined ? reply.code(204).send() : reply.code(status).send(value);
  } catch (error) {
    if (!(error instanceof SharedFolderRefusal)) throw error;
    return reply.code(error.status).send({ code: error.code, message: error.message, ...error.details });
  }
};

const writableOf = (body: Record<string, unknown> | undefined): boolean => {
  if (typeof body?.writable !== "boolean") {
    throw new SharedFolderRefusal("SHARED_FOLDERS_INVALID_REQUEST", "writable must be true or false.");
  }
  return body.writable;
};

/**
 * The Shared folders list for the app (autobyteus-808 C-E), owner actions (node-route-permissions): the list, Add folder,
 * an added folder's access and its removal, and AutoByteus-Shared's access. Thin transport: `SharedFolders` decides.
 */
export async function registerSharedFolderRoutes(
  app: FastifyInstance,
  sharedFolders: Pick<SharedFolders, "view" | "add" | "setAccess" | "remove" | "setSharedRootAccess">,
): Promise<void> {
  app.get("/shared-folders", async (_request, reply) => answer(reply, () => sharedFolders.view()));
  app.post("/shared-folders/added", async (request: BodyRequest, reply) =>
    answer(reply, () => sharedFolders.add({ path: request.body?.path, name: request.body?.name }), 201));
  app.patch("/shared-folders/added/:name", async (request: NameRequest, reply) =>
    answer(reply, async () => sharedFolders.setAccess(request.params.name, writableOf(request.body))));
  app.delete("/shared-folders/added/:name", async (request: NameRequest, reply) => answer(reply, () => sharedFolders.remove(request.params.name)));
  app.put("/shared-folders/autobyteus-shared", async (request: BodyRequest, reply) =>
    answer(reply, async () => sharedFolders.setSharedRootAccess(writableOf(request.body))));
}
