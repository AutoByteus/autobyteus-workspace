import { randomUUID } from "node:crypto";
import type { ResolvedKey } from "autobyteus-ts/secrets/resolved-key.js";
import type { SecretValue } from "autobyteus-ts/secrets/secret-value.js";
import type { SecretId } from "autobyteus-ts/secrets/vault/secret-id.js";
import {
  SecretVaultError,
  type SecretStorageState,
  type SecretVaultHealth,
} from "autobyteus-ts/secrets/vault/secret-vault-types.js";
import {
  isKeyringId,
  providerCredentialCatalog,
  type ProviderCredentialCatalog,
} from "../catalog/provider-credential-catalog.js";
import type { SecretConsumerIdentity } from "../domain/secret-id.js";
import type { VaultEntries } from "../entries/vault-entries.js";
import type { KeyDescription, NodeKeyrings } from "../keyrings/node-keyrings.js";

export type SecretOperationEvent = {
  operation: "SAVE" | "REMOVE" | "STATUS" | "RESOLVE";
  outcome: "SUCCEEDED" | "FAILED";
  correlationId: string;
};

export type SecretOperationEventSink = (event: SecretOperationEvent) => void;

const notAuthorized = (cause?: unknown): SecretVaultError =>
  new SecretVaultError("ACCESS_DENIED", false, "SECRET_CONSUMER_NOT_AUTHORIZED", { cause });

/**
 * The one door every feature asks for a secret: it authorizes the consumer by the catalog and takes a provider key
 * from this node's keyrings (the organization in use) and every other secret from its single entry. Callers never learn
 * which. A provider key is saved and removed only on the Key Vault page.
 */
export class SecretManagementService {
  constructor(
    private readonly entries: VaultEntries,
    private readonly keyrings: Pick<NodeKeyrings, "resolve" | "describe" | "askAnew">,
    private readonly catalog: ProviderCredentialCatalog = providerCredentialCatalog,
    private readonly eventSink: SecretOperationEventSink = () => undefined,
  ) {}

  async getHealth(): Promise<SecretVaultHealth> {
    return this.entries.getHealth();
  }

  /** `CONFIGURED`: the secret exists; for a provider key, one is in use. */
  async getStatusForConsumer(consumer: SecretConsumerIdentity): Promise<SecretStorageState> {
    return this.statusOf(this.authorize(consumer));
  }

  /** Value-free state of one known secret ID (live test capability check). */
  async getStatusForSecretId(id: SecretId): Promise<SecretStorageState> {
    if (!this.catalog.isKnownSecretId(id)) throw notAuthorized();
    return this.statusOf(id);
  }

  async saveForConsumer(request: { consumer: SecretConsumerIdentity; value: SecretValue }): Promise<void> {
    const id = this.authorizeSingleEntry(request.consumer);
    await this.withEvent("SAVE", () => this.entries.write({ save: [{ id, value: request.value }] }));
  }

  async removeForConsumer(consumer: SecretConsumerIdentity): Promise<void> {
    const id = this.authorizeSingleEntry(consumer);
    await this.withEvent("REMOVE", () => this.entries.write({ remove: [id] }));
  }

  async resolveForUse(consumer: SecretConsumerIdentity): Promise<SecretValue> {
    const id = this.authorize(consumer);
    return this.withEvent("RESOLVE", async () =>
      isKeyringId(id) ? (await this.keyrings.resolve(id)).value : this.entries.read(id));
  }

  /** The consumer's key in use, with its label and the facts that belong to it. */
  async resolveKey(consumer: SecretConsumerIdentity): Promise<ResolvedKey> {
    const keyring = this.requireKeyring(consumer);
    return this.withEvent("RESOLVE", () => this.keyrings.resolve(keyring));
  }

  /** The label of the consumer's organization in use, or why there is none; never a value. */
  async describeKey(consumer: SecretConsumerIdentity): Promise<KeyDescription> {
    const keyring = this.requireKeyring(consumer);
    return this.withEvent("STATUS", () => this.keyrings.describe(keyring));
  }

  askAnew(): void { this.keyrings.askAnew(); }

  /** The consumer's keyring; `null` for a consumer of a single secret (a custom provider's one key). */
  keyringOf(consumer: SecretConsumerIdentity): SecretId | null {
    const id = this.authorize(consumer);
    return isKeyringId(id) ? id : null;
  }

  private requireKeyring(consumer: SecretConsumerIdentity): SecretId {
    const keyring = this.keyringOf(consumer);
    if (!keyring) throw notAuthorized();
    return keyring;
  }

  private async statusOf(id: SecretId): Promise<SecretStorageState> {
    return this.withEvent("STATUS", async () => {
      const exists = isKeyringId(id) ? "label" in await this.keyrings.describe(id) : await this.entries.has(id);
      return exists ? "CONFIGURED" : "MISSING";
    });
  }

  private authorize(consumer: SecretConsumerIdentity): SecretId {
    try {
      return this.catalog.resolve(consumer);
    } catch (cause) {
      throw notAuthorized(cause);
    }
  }

  private authorizeSingleEntry(consumer: SecretConsumerIdentity): SecretId {
    const id = this.authorize(consumer);
    if (isKeyringId(id)) throw notAuthorized();
    return id;
  }

  private async withEvent<T>(operation: SecretOperationEvent["operation"], action: () => Promise<T>): Promise<T> {
    const correlationId = randomUUID();
    try {
      const result = await action();
      this.eventSink({ operation, outcome: "SUCCEEDED", correlationId });
      return result;
    } catch (error) {
      this.eventSink({ operation, outcome: "FAILED", correlationId });
      throw error;
    }
  }
}
