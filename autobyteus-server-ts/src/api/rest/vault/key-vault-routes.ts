import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { SecretVaultError, type SecretVaultErrorCode } from "autobyteus-ts/secrets/vault/secret-vault-types.js";
import { KeyVaultRefusal, type KeyVaultRefusalCode } from "../../../key-vault/key-vault-refusal.js";
import type { KeyInput, KeyVault, VaultState } from "../../../key-vault/key-vault.js";
import type { OtherSecrets } from "../../../key-vault/other-secrets.js";
import { KeyringChangeError } from "../../../secret-management/keyrings/keyring-index.js";

import { VaultRequestError } from "autobyteus-ts/secrets/shared-vault-https.js";
import type { VaultSharing } from "../../../secret-management/sharing/vault-sharing.js";
import { registerSharedVaultRoutes } from "./shared-vault-routes.js";

export type KeyVaultPage = Readonly<{ keyVault: KeyVault; otherSecrets: OtherSecrets; sharing: VaultSharing }>;

const STATUS: Readonly<Record<KeyVaultRefusalCode | KeyringChangeError["code"], number>> = Object.freeze({
  VAULT_IS_ANOTHER_NODES: 409,
  VAULT_SHARING_AND_CONNECTION: 409,
  VAULT_SET_BY_TEST_ADDRESS: 409,
  VAULT_INPUT_INVALID: 400,
  VAULT_KEY_NOT_FOUND: 404,
  SECRET_NOT_FOUND: 404,
  VAULT_LABEL_TAKEN: 409,
  QWEN_ADDRESS_NO_ANSWER: 422,
  QWEN_KEY_REFUSED: 422,
  SECRET_REFUSED: 422,
  TOKEN_REJECTED: 422,
  TOKEN_CHECK_FAILED: 422,
});

/** A vault that cannot be read answers with the state that the page shows for it. */
const VAULT_STATES: Partial<Record<SecretVaultErrorCode, VaultState>> = Object.freeze({
  VAULT_LOCKED: "LOCKED",
  VAULT_UNAVAILABLE: "UNAVAILABLE",
  CORRUPT_VAULT: "CORRUPT",
  CORRUPT_STORED_VALUE: "CORRUPT",
  INCOMPATIBLE_FORMAT: "INCOMPATIBLE",
});

/** Answers a route's work, or its refusal as `{ code, message, field? }`; a vault that cannot be read is `503`. */
const answer = async (reply: FastifyReply, work: () => Promise<unknown>, status = 200) => {
  try {
    return reply.code(status).send(await work());
  } catch (error) {
    if (error instanceof KeyVaultRefusal || error instanceof KeyringChangeError) {
      return reply.code(STATUS[error.code]).send({
        code: error.code, message: error.message, ...(error.field ? { field: error.field } : {}),
      });
    }
    if (error instanceof VaultRequestError) return reply.code(422).send({
      code: "VAULT_CONNECT_FAILED", reason: error.reason, message: "Cannot connect to this vault.",
    });
    if (error instanceof SecretVaultError) return reply.code(503).send({ code: VAULT_STATES[error.code] ?? error.code, message: error.message });
    throw error;
  }
};

const text = (body: unknown, field: string): string | undefined => {
  const value = (body as Record<string, unknown> | null | undefined)?.[field];
  return typeof value === "string" ? value : undefined;
};
const keyInput = (body: unknown): KeyInput => Object.fromEntries(
  (["label", "value", "baseUrl", "servingConfig"] as const)
    .map((field) => [field, text(body, field)] as const).filter(([, value]) => value !== undefined),
);

type KeyringRequest = FastifyRequest<{ Params: { keyring: string }; Body: unknown }>;
type OrganizationRequest = FastifyRequest<{ Params: { keyring: string; organizationId: string }; Body: unknown }>;

/**
 * Settings → Key Vault (data contract C13), owner actions (node-route-permissions). The sole owner answer with a value
 * is the one-time access key. Never send an entry name or a hash.
 */
export async function registerKeyVaultRoutes(app: FastifyInstance, { keyVault, otherSecrets, sharing }: KeyVaultPage): Promise<void> {
  registerSharedVaultRoutes(app, sharing);
  type RecordRequest = FastifyRequest<{ Params: { id: string }; Body: unknown }>;
  const address = (req: FastifyRequest) => text(req.query, "address");
  app.get("/vault/sharing", async (req, reply) => answer(reply, () => keyVault.sharing(address(req))));
  app.put("/vault/sharing", async (req, reply) => answer(reply, async () => {
    const enabled = (req.body as { sharing?: unknown } | null)?.sharing;
    if (typeof enabled !== "boolean") throw new KeyVaultRefusal("VAULT_INPUT_INVALID", "Choose whether to enable sharing.");
    return keyVault.setSharing(enabled, address(req));
  }));
  app.post("/vault/sharing/access-keys", async (req, reply) => {
    reply.header("Cache-Control", "no-store");
    return answer(reply, () => keyVault.createAccessKey(text(req.body, "name") ?? ""), 201);
  });
  app.patch("/vault/sharing/access-keys/:id", async (req: RecordRequest, reply) =>
    answer(reply, async () => keyVault.renameAccessKey(req.params.id, text(req.body, "name") ?? "")));
  app.delete("/vault/sharing/access-keys/:id", async (req: RecordRequest, reply) =>
    answer(reply, async () => keyVault.revokeAccessKey(req.params.id)));
  app.put("/vault/connection", async (req, reply) =>
    answer(reply, () => keyVault.connect(text(req.body, "address") ?? "", text(req.body, "accessKey"))));
  app.delete("/vault/connection", async (_req, reply) => answer(reply, () => keyVault.disconnect()));
  app.post("/vault/connection/check", async (_req, reply) => answer(reply, () => keyVault.view(true)));

  app.get("/vault", async (_request, reply) => answer(reply, () => keyVault.view()));
  app.post("/vault/keyrings/:keyring/organizations", async (request: KeyringRequest, reply) =>
    answer(reply, () => keyVault.addOrganization(request.params.keyring, keyInput(request.body)), 201));
  app.patch("/vault/keyrings/:keyring/organizations/:organizationId", async (request: OrganizationRequest, reply) =>
    answer(reply, () => keyVault.changeOrganization(request.params.keyring, request.params.organizationId, keyInput(request.body))));
  app.delete("/vault/keyrings/:keyring/organizations/:organizationId", async (request: OrganizationRequest, reply) =>
    answer(reply, () => keyVault.removeOrganization(request.params.keyring, request.params.organizationId)));
  app.delete("/vault/keyrings/:keyring/organizations/:organizationId/key", async (request: OrganizationRequest, reply) =>
    answer(reply, () => keyVault.removeKey(request.params.keyring, request.params.organizationId)));
  app.put("/vault/keyrings/:keyring/in-use", async (request: KeyringRequest, reply) =>
    answer(reply, () => keyVault.useOrganization(request.params.keyring, text(request.body, "organizationId") ?? "")));

  const others = async () => ({ owners: await otherSecrets.list() });
  app.get("/vault/others", async (_request, reply) => answer(reply, others));
  app.put("/vault/others", async (request: FastifyRequest<{ Body: unknown }>, reply) => answer(reply, async () => {
    const field = (name: string) => text(request.body, name) ?? "";
    await otherSecrets.save({ kind: field("kind"), ownerId: field("ownerId"), field: field("field"), value: field("value") });
    return others();
  }));
}
