import { createServerLogger } from "../logging/server-app-logger.js";
import { SecretVaultBootstrap } from "./bootstrap/secret-vault-bootstrap.js";
import { SecretVaultError, type SecretVaultHealth } from "autobyteus-ts/secrets/vault/secret-vault-types.js";
import { SecretVaultRepository } from "./persistence/secret-vault-repository.js";
import type { SecretVaultSource } from "./secret-vault-source.js";
import { RunKeys } from "./run-keys.js";
import type { SecretManagementService } from "./services/secret-management-service.js";
import { createVaultOwners, type VaultOwners } from "./vault-owners.js";
import { TEST_VAULT_SETTING_NAME } from "autobyteus-ts/secrets/test-vault-setting.js";

/** Where the runtime announces which vault it opened (location only). */
export type SecretVaultAnnouncer = Readonly<{
  info(line: string): void;
  warn(line: string): void;
}>;

const silent: SecretVaultAnnouncer = { info: () => undefined, warn: () => undefined };

export class SecretVaultRuntime {
  private owners: VaultOwners | null = null;
  /** The keys the runs of this process work with, whichever vault they came from. */
  readonly runKeys = new RunKeys(() => this.requireService());

  constructor(private readonly announcer: SecretVaultAnnouncer = silent) {}

  /** The test address selects a read-only source for keyrings, never a different database. */
  async initialize(source: SecretVaultSource): Promise<void> {
    if (this.owners) return;
    if (source.notice) {
      this.announcer.warn(
        `Secret vault: ${TEST_VAULT_SETTING_NAME} ignored on the real app data dir (${source.notice})`,
      );
    }
    const repository = new SecretVaultRepository();
    const opened = await new SecretVaultBootstrap(source.location, repository).initializeOrVerify();
    const owners = createVaultOwners(repository, opened, source.testTarget);
    this.owners = owners;
    this.announcer.info(source.testTarget ? `Secret vault: keys from ${source.testTarget.address}` : "Secret vault: application database");
  }

  requireService(): SecretManagementService {
    return this.requireOwners().service;
  }

  requireOwners(): VaultOwners {
    if (!this.owners) {
      throw new SecretVaultError("VAULT_UNAVAILABLE", true, "SECRET_VAULT_UNAVAILABLE");
    }
    return this.owners;
  }

  async getHealth(): Promise<SecretVaultHealth> {
    return this.owners?.entries.getHealth()
      ?? { state: "UNAVAILABLE", instructionCode: "SECRET_VAULT_UNAVAILABLE" };
  }

  async close(): Promise<void> {
    this.owners?.entries.close();
    this.owners = null;
  }
}

const createServerVaultAnnouncer = (): SecretVaultAnnouncer => {
  const logger = createServerLogger("secret-management.vault");
  return { info: (line) => logger.info(line), warn: (line) => logger.warn(line) };
};

let runtime = new SecretVaultRuntime(createServerVaultAnnouncer());

export const getSecretVaultRuntime = (): SecretVaultRuntime => runtime;

export const resetSecretVaultRuntimeForTests = async (): Promise<void> => {
  await runtime.close();
  runtime = new SecretVaultRuntime(createServerVaultAnnouncer());
};
