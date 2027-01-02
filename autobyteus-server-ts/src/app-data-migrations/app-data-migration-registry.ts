import { appConfigProvider } from "../config/app-config-provider.js";
import { KEYRING_IDS } from "../secret-management/catalog/provider-credential-catalog.js";
import { getSecretVaultRuntime } from "../secret-management/secret-vault-runtime.js";
import { memoryHomesChanged } from "../agent-memory/store/memory-homes.js";
import type { AppDataMigrationDefinition } from "./domain/app-data-migration-types.js";
import { secretId } from "autobyteus-ts/secrets/vault/secret-id.js";
import { SecretValue } from "autobyteus-ts/secrets/secret-value.js";
import type { VaultRecords } from "./domain/vault-records.js";
import { ProviderOrganizationsMigration } from "./migrations/provider-organizations/provider-organizations-migration.js";
import type { MemoryHomesInvalidation } from "./domain/memory-homes-invalidation.js";
import { MessageSenderMarksMigration } from "./migrations/message-sender-marks/message-sender-marks-app-data-migration.js";
import { PeersToNodeKeysMigration } from "./migrations/peers-to-node-keys/peers-to-node-keys-migration.js";
import { ApplicationShortFoldersMigration } from "./migrations/application-short-folders/application-short-folders-migration.js";
import { ExtensionPrivateNetworkTailscaleIdMigration } from "./migrations/extension-private-network-tailscale-id/extension-private-network-tailscale-id-migration.js";
import { PeerPrivateNetworkProviderMigration } from "./migrations/peer-private-network-provider/peer-private-network-provider-migration.js";
import { SandboxesToComputersMigration } from "./migrations/sandboxes-to-computers/sandboxes-to-computers-migration.js";
import { RemoveDockerDesktopComputersMigration } from "./migrations/remove-docker-desktop-computers/remove-docker-desktop-computers-migration.js";
import { RemoveOldModelRoutingLogsMigration } from "./migrations/remove-old-model-routing-logs/remove-old-model-routing-logs-migration.js";
import { LabelSavedKeysMigration } from "./migrations/label-saved-keys/label-saved-keys-migration.js";
import { TokenUsageEarlierUsageRowsMigration } from "./migrations/token-usage-earlier-usage-rows/token-usage-earlier-usage-rows-migration.js";
import { ApplicationMemoryFoldersMigration } from "./migrations/application-memory-folders/application-memory-folders-migration.js";

const liveMemoryHomes: MemoryHomesInvalidation = { memoryHomesChanged };

const recordId = (id: string) => {
  if (!id.startsWith("vault.")) throw new Error("VAULT_RECORD_REQUIRED");
  return secretId(id);
};

/** Resolve after vault startup. Never expose a provider secret to a migration. */
const liveVaultRecords = (): VaultRecords => {
  const { entries } = getSecretVaultRuntime().requireOwners();
  return {
    has: id => entries.has(secretId(id)),
    read: async id => (await entries.read(recordId(id))).revealToTrustedConsumer(),
    write: records => entries.write({
      save: records.map(({ id, text }) => ({ id: recordId(id), value: SecretValue.fromString(text) })),
    }),
  };
};

/**
 * The one place that wires migrations to the application: it reads configuration and passes each migration its paths,
 * ports and live inputs.
 */
const registeredMigrations = (): AppDataMigrationDefinition[] => {
  const config = appConfigProvider.config;
  const memoryDir = config.getMemoryDir();
  const appDataDir = config.getAppDataDir();
  return [
    // autobyteus-677 S-6 (the founder's DEC-002): stored delegation packets become New task notices and peer owner
    // messages name their node, once.
    new MessageSenderMarksMigration(appDataDir, memoryDir),
    // autobyteus-661 (D-2…D-4): pairings move to node keys: peers.json drops its shared secrets (baseUrl → address,
    // role → sandbox) and .env loses ENABLE_REMOTE_COLLABORATION. Reads only its own files; no other migration touches
    // them (677's reads only run traces under memory/), so it is appended after 677's, released in v1.5.15-beta.5.
    new PeersToNodeKeysMigration(appDataDir),
    // autobyteus-732 (REQ-012, REQ-013): each application folder gets a short name, recorded in record A, and every
    // stored reference into it follows; holds back `application_storage`. Every earlier migration is classified in its
    // predecessors file (none writes an old folder path after it, so it has no follow-up).
    new ApplicationShortFoldersMigration(appDataDir, memoryDir),
    // autobyteus-737 (REQ-011, REQ-012; DEC-737-09): the Tailscale extension's id becomes private-network-tailscale
    // (its folder, package id and state.json entry), and each peer paired over the private network names that provider.
    // No other migration writes the extension's folder or state.json; the only other writer of peers.json,
    // 20261201_peers_to_node_keys, writes rows without a machine, which need no provider (checked by their tests over
    // every migration's source). Appended after every released and pending migration.
    new ExtensionPrivateNetworkTailscaleIdMigration(appDataDir),
    new PeerPrivateNetworkProviderMigration(appDataDir),
    // autobyteus-739 (data-contract §3.4, DEC-004 A): sandboxes are renamed computers. Leftover sandbox containers and
    // sandbox peers are removed, the records file deleted, the result folders and the image setting renamed. It reads
    // peers.json in the layout 20261206_peer_private_network_provider leaves (its prerequisite); no other migration
    // writes the sandboxes folder, the computers folder or the image setting. Appended after every released migration.
    new SandboxesToComputersMigration({ appDataDir, dockerCommand: "docker", platform: process.platform }),
    // autobyteus-770 (C-4, REQ-012): computers run in the Computer Engine; the containers the released app left in Docker
    // Desktop are removed once. It writes no app data, and no earlier migration writes what it reads after its
    // prerequisite (classified in its class). Appended after every released migration.
    new RemoveDockerDesktopComputersMigration({ appDataDir, dockerCommand: "docker" }),
    new RemoveOldModelRoutingLogsMigration(appDataDir),
    // autobyteus-779 (C7): the saved provider and search keys get labels. No earlier migration reads or writes a
    // provider key or one of its three settings. Appended after every released migration.
    new LabelSavedKeysMigration(liveVaultRecords, KEYRING_IDS, {
      read: (setting) => config.get(setting),
      remove: (setting) => config.deleteDurably(setting),
    }),
    // autobyteus-687 (M-1): each run record with usage gets the row that token usage is read from now. Every earlier
    // migration is classified in its class. Appended after every released migration.
    new TokenUsageEarlierUsageRowsMigration(),
    // autobyteus-978: the memory of an application's agents moves into the application's folder; holds back
    // `application_memory`. Appended last; every earlier migration is classified in its predecessors file, and those
    // that read or write run folders are its prerequisites.
    new ApplicationMemoryFoldersMigration(appDataDir, memoryDir, liveMemoryHomes),
    // The label migration is the only predecessor that writes a vault record.
    new ProviderOrganizationsMigration(liveVaultRecords),
  ];
};

export class AppDataMigrationRegistry {
  private readonly definitions: AppDataMigrationDefinition[];

  constructor(definitions?: AppDataMigrationDefinition[]) {
    this.definitions = definitions ?? registeredMigrations();
    this.validateDefinitions();
  }

  listDefinitions(): AppDataMigrationDefinition[] {
    return [...this.definitions];
  }

  getDefinition(migrationId: string): AppDataMigrationDefinition | null {
    const normalized = migrationId.trim();
    return this.definitions.find((definition) => definition.id === normalized) ?? null;
  }

  private validateDefinitions(): void {
    const seen = new Set<string>();
    for (const definition of this.definitions) {
      if (!definition.id.trim()) {
        throw new Error("App data migration ID is required.");
      }
      if (seen.has(definition.id)) {
        throw new Error(`Duplicate app data migration ID '${definition.id}'.`);
      }
      const uniquePrerequisites = new Set<string>();
      for (const prerequisiteId of definition.prerequisiteMigrationIds ?? []) {
        if (!prerequisiteId.trim()) {
          throw new Error(`App data migration '${definition.id}' has an empty prerequisite ID.`);
        }
        if (uniquePrerequisites.has(prerequisiteId)) {
          throw new Error(
            `App data migration '${definition.id}' repeats prerequisite '${prerequisiteId}'.`,
          );
        }
        if (!seen.has(prerequisiteId)) {
          throw new Error(
            `App data migration '${definition.id}' prerequisite '${prerequisiteId}' must be registered earlier.`,
          );
        }
        uniquePrerequisites.add(prerequisiteId);
      }
      seen.add(definition.id);
    }
  }
}

let cachedAppDataMigrationRegistry: AppDataMigrationRegistry | null = null;

export const getAppDataMigrationRegistry = (): AppDataMigrationRegistry => {
  if (!cachedAppDataMigrationRegistry) {
    cachedAppDataMigrationRegistry = new AppDataMigrationRegistry();
  }
  return cachedAppDataMigrationRegistry;
};
