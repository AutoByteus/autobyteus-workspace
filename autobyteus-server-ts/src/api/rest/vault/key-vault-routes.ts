import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { SecretVaultError, type SecretVaultErrorCode } from "autobyteus-ts/secrets/vault/secret-vault-types.js";
import { KeyVaultRefusal, type KeyVaultRefusalCode } from "../../../key-vault/key-vault-refusal.js";
import type { KeyInput, KeyVault, VaultState } from "../../../key-vault/key-vault.js";
import type { OtherSecrets } from "../../../key-vault/other-secrets.js";
import { KeyringChangeError } from "../../../secret-management/keyrings/keyring-index.js";

export type KeyVaultPage = Readonly<{ keyVault: KeyVault; otherSecrets: OtherSecrets }>;

const STATUS: Readonly<Record<KeyVaultRefusalCode | KeyringChangeError["code"], number>> = Object.freeze({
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
type KeyRequest = FastifyRequest<{ Params: { keyring: string; keyId: string }; Body: unknown }>;

/**
 * Settings → Key Vault (data contract C13), owner actions (node-route-permissions). Thin transport: no answer holds a
 * value, an entry name or a hash.
 */
export async function registerKeyVaultRoutes(app: FastifyInstance, { keyVault, otherSecrets }: KeyVaultPage): Promise<void> {
  app.get("/vault", async (_request, reply) => answer(reply, () => keyVault.view()));
  app.post("/vault/keyrings/:keyring/keys", async (request: KeyringRequest, reply) =>
    answer(reply, () => keyVault.addKey(request.params.keyring, keyInput(request.body)), 201));
  app.patch("/vault/keyrings/:keyring/keys/:keyId", async (request: KeyRequest, reply) =>
    answer(reply, () => keyVault.changeKey(request.params.keyring, request.params.keyId, keyInput(request.body))));
  app.delete("/vault/keyrings/:keyring/keys/:keyId", async (request: KeyRequest, reply) =>
    answer(reply, () => keyVault.removeKey(request.params.keyring, request.params.keyId)));
  app.put("/vault/keyrings/:keyring/in-use", async (request: KeyringRequest, reply) =>
    answer(reply, () => keyVault.useKey(request.params.keyring, text(request.body, "keyId") ?? "")));

  const others = async () => ({ owners: await otherSecrets.list() });
  app.get("/vault/others", async (_request, reply) => answer(reply, others));
  app.put("/vault/others", async (request: FastifyRequest<{ Body: unknown }>, reply) => answer(reply, async () => {
    const field = (name: string) => text(request.body, name) ?? "";
    await otherSecrets.save({ kind: field("kind"), ownerId: field("ownerId"), field: field("field"), value: field("value") });
    return others();
  }));
}
