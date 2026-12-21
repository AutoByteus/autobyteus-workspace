import { SharedVaultClient, type SharedVaultTarget } from "autobyteus-ts/secrets/shared-vault-client.js";
import { readComputerName } from "../remote-access/services/computer-name.js";
import { VaultConnectionStore } from "./keyrings/vault-connection-store.js";
import type { SecretVaultStore } from "autobyteus-ts/secrets/vault/secret-vault-store.js";
import type { VaultVerificationResult } from "autobyteus-ts/secrets/vault/verify-established-vault.js";
import { VaultEntries } from "./entries/vault-entries.js";
import { NodeKeyrings } from "./keyrings/node-keyrings.js";
import { OwnKeyrings } from "./keyrings/own-keyrings.js";
import { SecretManagementService } from "./services/secret-management-service.js";

/** The owners over one opened vault: its entries, its keyrings, where this node's keys come from, and the door. */
export type VaultOwners = Readonly<{
  entries: VaultEntries;
  ownKeyrings: OwnKeyrings;
  keyrings: NodeKeyrings;
  service: SecretManagementService;
}>;

export const createVaultOwners = (store: SecretVaultStore, opened: VaultVerificationResult, testTarget?: SharedVaultTarget): VaultOwners => {
  const entries = new VaultEntries(store, opened.rootKey, opened.metadata, opened.health);
  const ownKeyrings = new OwnKeyrings(entries);
  const keyrings = new NodeKeyrings(ownKeyrings, new VaultConnectionStore(entries),
    target => new SharedVaultClient(target, readComputerName), testTarget);
  return Object.freeze({ entries, ownKeyrings, keyrings, service: new SecretManagementService(entries, keyrings) });
};
