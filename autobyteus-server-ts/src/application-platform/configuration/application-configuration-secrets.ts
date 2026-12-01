import { randomUUID } from "node:crypto";
import { SecretValue } from "autobyteus-ts/secrets/secret-value.js";
import { secretId, type SecretId } from "autobyteus-ts/secrets/vault/secret-id.js";
import { SecretVaultError } from "autobyteus-ts/secrets/vault/secret-vault-types.js";
import {
  ApplicationConfigurationError,
  type ApplicationConfigurationSecretState,
} from "@autobyteus/application-sdk-contracts";
import type { SecretManagementService } from "../../secret-management/services/secret-management-service.js";

const logger = {
  warn: (...args: unknown[]) => console.warn(...args),
};

/** The vault cannot take a save: `READ_ONLY` (a test vault), or not usable now (locked, unavailable, corrupt). */
export class ApplicationConfigurationVaultError extends Error {
  constructor(readonly code: "VAULT_READ_ONLY" | "VAULT_UNAVAILABLE") {
    super(code === "VAULT_READ_ONLY"
      ? "The secret vault is read-only; the secret was not saved."
      : "The secret vault is not available; the secret was not saved.");
    this.name = "ApplicationConfigurationVaultError";
  }
}

/**
 * The only code that uses the `applicationConfiguration` vault consumer: allocates a new `app-config.<uuid>`
 * reference per saved secret, reports each reference's state, resolves one at the moment of use and removes entries.
 * Errors and warnings name IDs and codes only, never a value.
 */
export class ApplicationConfigurationSecrets {
  /** `management` resolves the vault per call (the vault source is chosen at startup); it throws while no vault is open. */
  constructor(private readonly management: () => SecretManagementService) {}

  /** Saves `value` under a new reference and returns it. */
  async save(value: SecretValue): Promise<SecretId> {
    const reference = secretId(`app-config.${randomUUID()}`);
    try {
      await this.management().saveForConsumer({
        consumer: { kind: "applicationConfiguration", vaultSecretId: reference },
        value,
      });
    } catch (error) {
      if (error instanceof SecretVaultError) {
        throw new ApplicationConfigurationVaultError(error.code === "READ_ONLY" ? "VAULT_READ_ONLY" : "VAULT_UNAVAILABLE");
      }
      throw error;
    }
    return reference;
  }

  /** `NOT_SET` without a reference or without an entry; `UNAVAILABLE` when the vault cannot answer. */
  async stateOf(reference: string | null): Promise<ApplicationConfigurationSecretState> {
    if (!reference) return "NOT_SET";
    try {
      const state = await this.management().getStatusForConsumer(consumerOf(reference));
      return state === "CONFIGURED" ? "SET" : "NOT_SET";
    } catch (error) {
      if (!(error instanceof SecretVaultError)) throw error;
      // The catalog refuses an ID that is not `app-config.<uuid>`: no entry can exist for it.
      return error.code === "ACCESS_DENIED" ? "NOT_SET" : "UNAVAILABLE";
    }
  }

  /** The plain value. Throws `ApplicationConfigurationError` `NOT_SET` or `VAULT_UNAVAILABLE`. */
  async resolve(reference: string): Promise<string> {
    try {
      return (await this.management().resolveForUse(consumerOf(reference))).revealToTrustedConsumer();
    } catch (error) {
      if (!(error instanceof SecretVaultError)) throw error;
      if (error.code === "NOT_FOUND" || error.code === "ACCESS_DENIED") {
        throw new ApplicationConfigurationError("NOT_SET", "The secret is not set.");
      }
      throw new ApplicationConfigurationError("VAULT_UNAVAILABLE", "The secret vault is not available.");
    }
  }

  /**
   * Removes entries one by one. A failure is logged (ID and error code) and the rest are still removed;
   * an entry left behind has no row referencing it and no consumer can reach it.
   */
  async remove(references: readonly string[]): Promise<void> {
    for (const reference of references) {
      try {
        await this.management().removeForConsumer(consumerOf(reference));
      } catch (error) {
        const reason = error instanceof SecretVaultError ? error.code : error instanceof Error ? error.name : "error";
        logger.warn(`Could not remove application configuration secret ${reference} from the vault (${reason}); it is left unreferenced.`);
      }
    }
  }
}

const consumerOf = (reference: string) => ({
  kind: "applicationConfiguration" as const,
  vaultSecretId: secretId(reference),
});
