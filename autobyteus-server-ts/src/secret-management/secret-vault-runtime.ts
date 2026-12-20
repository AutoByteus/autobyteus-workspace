import { createServerLogger } from "../logging/server-app-logger.js";
import { SecretVaultBootstrap } from "./bootstrap/secret-vault-bootstrap.js";
import { SecretVaultError, type SecretVaultHealth } from "autobyteus-ts/secrets/vault/secret-vault-types.js";
import { SecretVaultRepository } from "./persistence/secret-vault-repository.js";
import type { SecretVaultSource } from "./secret-vault-source.js";
import { RunKeys } from "./run-keys.js";
import type { SecretManagementService } from "./services/secret-management-service.js";
import { createVaultOwners, type VaultOwners } from "./vault-owners.js";
import { openEditableTestVault } from "./test-vault/editable-test-vault.js";
import { openReadOnlyTestVault } from "./test-vault/read-only-test-vault.js";
import { TEST_VAULT_SETTING_NAME } from "autobyteus-ts/secrets/test-vault-setting.js";

/** Where the runtime announces which vault it opened (location only). */
export type SecretVaultAnnouncer = Readonly<{
  info(line: string): void;
  warn(line: string): void;
}>;

const silent: SecretVaultAnnouncer = { info: () => undefined, warn: () => undefined };

export class SecretVaultRuntime {
  private owners: VaultOwners | null = null;
  private closeSource: () => void = () => undefined;
  /** The keys the runs of this process work with, whichever vault they came from. */
  readonly runKeys = new RunKeys(() => this.requireService());

  constructor(private readonly announcer: SecretVaultAnnouncer = silent) {}

  /**
   * Opens the selected vault source and creates its owners.
   *
   * - `test`: opens the test vault read-only, or editable for provider keys
   *   when the source's access is `editable`. If it is invalid, forbidden,
   *   missing or not READY, this throws `SecretVaultError` and opens nothing;
   *   there is no fallback to the application vault.
   * - `application`: initializes or verifies the vault in the server's own
   *   database; vault problems become the health value, as before. Its saved
   *   keys get their labels from the app-data migration that follows.
   */
  async initialize(source: SecretVaultSource): Promise<void> {
    if (this.owners) return;
    if (source.kind === "test") {
      const editable = source.access === "editable";
      const vault = editable
        ? await openEditableTestVault(source.directory, undefined, source.savedKeyFacts)
        : await openReadOnlyTestVault(source.directory, undefined, source.savedKeyFacts);
      this.owners = vault.owners;
      this.closeSource = vault.close;
      this.announcer.info(
        `Secret vault: test vault ${vault.location.directory} (${editable ? "editable: provider keys" : "read-only"})`,
      );
      return;
    }
    if (source.notice) {
      this.announcer.warn(
        `Secret vault: ${TEST_VAULT_SETTING_NAME} ignored on the real app data dir (${source.notice})`,
      );
    }
    const repository = new SecretVaultRepository();
    const opened = await new SecretVaultBootstrap(source.location, repository).initializeOrVerify();
    const owners = createVaultOwners(repository, opened);
    this.owners = owners;
    this.closeSource = () => owners.entries.close();
    this.announcer.info("Secret vault: application database");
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
    if (this.owners) this.closeSource();
    this.owners = null;
    this.closeSource = () => undefined;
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
