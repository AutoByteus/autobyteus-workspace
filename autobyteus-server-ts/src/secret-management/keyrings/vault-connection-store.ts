import type { SharedVaultTarget } from "autobyteus-ts/secrets/shared-vault-client.js";
import { vaultUrl } from "autobyteus-ts/secrets/shared-vault-https.js";
import { readVaultAccessKey, vaultAccessKeyText } from "autobyteus-ts/secrets/vault-access-key.js";
import { SecretValue } from "autobyteus-ts/secrets/secret-value.js";
import { secretId } from "autobyteus-ts/secrets/vault/secret-id.js";
import type { VaultEntries } from "../entries/vault-entries.js";

export type VaultConnection = SharedVaultTarget & Readonly<{ organizationChoices: Readonly<Record<string, string>> }>;
const id = secretId("vault.connection");

/** One encrypted entry on this computer (C2). An unreadable connection is never permission to use local keys. */
export class VaultConnectionStore {
  constructor(private readonly entries: VaultEntries) {}

  async read(): Promise<VaultConnection | null> {
    if (!await this.entries.has(id)) return null;
    const value = await this.entries.read(id);
    try {
      const { address, nodeName, accessKey, organizationChoices } = JSON.parse(value.revealToTrustedConsumer());
      const access = typeof accessKey === "string" && readVaultAccessKey(accessKey);
      if (typeof address !== "string" || typeof nodeName !== "string" || !access || !organizationChoices
        || typeof organizationChoices !== "object" || Array.isArray(organizationChoices)
        || Object.values(organizationChoices).some(choice => typeof choice !== "string" || !choice)) throw new Error();
      vaultUrl(address);
      return { address, nodeName, access, organizationChoices };
    } catch { throw this.entries.markCorrupt(); }
  }

  save({ address, nodeName, access, organizationChoices }: VaultConnection): Promise<void> {
    const value = SecretValue.fromString(JSON.stringify({ address, nodeName, accessKey: vaultAccessKeyText(access), organizationChoices }));
    return this.entries.write({ save: [{ id, value }] });
  }

  remove(): Promise<void> { return this.entries.write({ remove: [id] }); }
}
