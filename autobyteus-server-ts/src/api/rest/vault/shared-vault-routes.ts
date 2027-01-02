import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { getClientIdentity } from "../../security/node-access-gate.js";
import { SharedReadRefused, type VaultSharing } from "../../../secret-management/sharing/vault-sharing.js";

const status = { NODE_CREDENTIAL_INVALID: 401, VAULT_SHARING_OFF: 403, VAULT_KEY_NOT_FOUND: 404 };

const shared = async (request: FastifyRequest, reply: FastifyReply, work: (id: string, name: string) => Promise<unknown>) => {
  reply.header("Cache-Control", "no-store");
  try {
    const identity = getClientIdentity(request);
    if (identity?.kind !== "vault_client") throw new SharedReadRefused("NODE_CREDENTIAL_INVALID", "Expected a vault access key.");
    const header = request.headers["x-autobyteus-node-name"];
    let name = "";
    if (typeof header === "string") {
      try { name = decodeURIComponent(header).trim(); } catch { /* No caller name available. */ }
    }
    return reply.send(await work(identity.credentialId, name));
  } catch (error) {
    if (error instanceof SharedReadRefused) return reply.code(status[error.code]).send({ code: error.code, message: error.message });
    return reply.code(503).send({ code: "VAULT_UNAVAILABLE", message: "Cannot read this vault." });
  }
};

export const registerSharedVaultRoutes = (app: FastifyInstance, sharing: VaultSharing): void => {
  app.get("/vault/shared/keyrings", (request, reply) => shared(request, reply, (id, name) => sharing.list(id, name)));
  app.post("/vault/shared/read", (request, reply) => shared(request, reply, (id, name) => {
    const body = request.body as Record<string, unknown> | null;
    return sharing.read(id, name, typeof body?.keyring === "string" ? body.keyring : "", typeof body?.organizationId === "string" ? body.organizationId : "");
  }));
};
