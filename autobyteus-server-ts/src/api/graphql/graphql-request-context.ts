import type { FastifyReply, FastifyRequest } from "fastify";
import type { ClientIdentity } from "../../node-access/domain/client-identity.js";
import { getClientIdentity } from "../security/node-access-gate.js";
import type { ExtensionManager } from "../../extensions/services/extension-manager.js";
import type { FileShares } from "../../file-shares/file-shares.js";

/** The composed owners GraphQL resolvers reach through each request's context (built in the composition root). */
export type GraphqlServices = Readonly<{
  /** The node's extensions (autobyteus-516). */
  extensions: ExtensionManager;
  /** What the node knows about file shares (autobyteus-834). */
  fileShares: Pick<FileShares, "list">;
}>;

export type GraphqlRequestContext = GraphqlServices & {
  readonly requestAbortSignal: AbortSignal;
  /** The client the node access gate established for the request (every GraphQL request has one). */
  readonly clientIdentity: ClientIdentity | null;
};

export const createGraphqlRequestContext = (services: GraphqlServices) => (
  request: FastifyRequest,
  reply: FastifyReply,
): GraphqlRequestContext => ({
  ...services,
  requestAbortSignal: createRequestAbortSignal(request, reply),
  clientIdentity: getClientIdentity(request),
});

const createRequestAbortSignal = (request: FastifyRequest, reply: FastifyReply): AbortSignal => {
  const abortController = new AbortController();
  let cleanedUp = false;
  const cleanup = (): void => {
    if (cleanedUp) {
      return;
    }
    cleanedUp = true;
    request.raw.off("aborted", abort);
    reply.raw.off("close", abort);
    reply.raw.off("finish", cleanup);
  };
  const abort = (): void => {
    abortController.abort();
    cleanup();
  };

  // An abort is the client going away: the request aborted, or the response closed before it finished. A request
  // whose body was read (its stream ended and was destroyed by a body hook, autobyteus-437) is not an abort.
  if (request.raw.aborted || reply.raw.destroyed) {
    abort();
    return abortController.signal;
  }

  request.raw.once("aborted", abort);
  reply.raw.once("close", abort);
  reply.raw.once("finish", cleanup);
  return abortController.signal;
};
