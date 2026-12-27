import { createAgentOrgUnitsMigrations } from "./migrations/agent-org-units-own-runs-v1/agent-org-units-follow-ups.js";
import { TeamContextFileExecutionLocatorsV1AppDataMigration } from "./migrations/team-context-file-execution-locators-v1/team-context-file-execution-locators-v1-app-data-migration.js";
import { createDelegatedRunOwnAttachmentLinksMigrations } from "./migrations/delegated-run-own-attachment-links/delegated-run-own-attachment-links-app-data-migration.js";
import path from "node:path";
import { appConfigProvider } from "../config/app-config-provider.js";
import { KEYRING_IDS } from "../secret-management/catalog/provider-credential-catalog.js";
import type { KeyringIndexWriter } from "./domain/keyring-index-writer.js";
import { LabelSavedKeysMigration } from "./migrations/label-saved-keys/label-saved-keys-migration.js";
import { getSecretVaultRuntime } from "../secret-management/secret-vault-runtime.js";
import { getBuiltInLlmProviderCatalog } from "../llm-management/llm-providers/builtins/built-in-llm-provider-catalog.js";
import { resetAgentRunHistoryCatalogState } from "../run-history/services/agent-run-history-catalog-state.js";
import { resetCollaborationRunHistoryCatalogState } from "../run-history/services/collaboration-run-history-catalog-core.js";
import { memoryHomesChanged } from "../agent-memory/store/memory-homes.js";
import { getAppDataMigrationRecordRepository } from "./repositories/app-data-migration-record-repository.js";
import type { DefinitionNameLookup } from "./domain/definition-name-lookup.js";
import type { RunHistoryCatalogInvalidation } from "./domain/run-history-catalog-invalidation.js";
import type { MemoryHomesInvalidation } from "./domain/memory-homes-invalidation.js";
import { CustomProviderMigrationNameSnapshotReader } from "./frozen/custom-provider-migration-name-snapshot.js";
import type { AppDataMigrationDefinition } from "./domain/app-data-migration-types.js";
import { RunHistoryIndexV2AppDataMigration } from "./migrations/run-history-index-v2/run-history-index-v2-migration.js";
import { RawTraceRotationLayoutMigration } from "./migrations/raw-trace-rotation-layout/raw-trace-rotation-layout-migration.js";
import { RawTraceManifestRuntimeNamesMigration } from "./migrations/raw-trace-manifest-runtime-names/raw-trace-manifest-runtime-names-migration.js";
import { RawTraceActiveFileNameMigration } from "./migrations/raw-trace-active-file-name/raw-trace-active-file-name-migration.js";
import { TeamRunHistoryIndexV2AppDataMigration } from "./migrations/team-run-history-index-v2/team-run-history-index-v2-migration.js";
import { TeamRunMetadataMemberTreeMigration } from "./migrations/team-run-metadata-member-tree/team-run-metadata-member-tree-migration.js";
import { RemoveSelfEvolutionRunMetadataMigration } from "./migrations/remove-self-evolution-run-metadata/remove-self-evolution-run-metadata-migration.js";
import { TeamCommunicationProjectionAddressMigration } from "./migrations/team-communication-projection-address/team-communication-projection-address-migration.js";
import { TokenUsageCustomProviderModelValueBackfillMigration } from "./migrations/token-usage-custom-provider-model-value-backfill/token-usage-custom-provider-model-value-backfill-migration.js";
import { PrismaTokenUsageProviderNameSnapshotBackfillDatabase, TokenUsageProviderNameSnapshotBackfillMigration } from "./migrations/token-usage-provider-name-snapshot-backfill/token-usage-provider-name-snapshot-backfill-migration.js";
import { RemoveGlobalSkillDiscoveryModeMigration } from "./migrations/remove-global-skill-discovery-mode/remove-global-skill-discovery-mode-migration.js";
import { CustomProviderV1AppDataMigration } from "./migrations/custom-provider-v1/custom-provider-v1-app-data-migration.js";
import { RemoveExternalRuntimeWorkingContextSnapshotsMigration } from "./migrations/remove-external-runtime-working-context-snapshots/remove-external-runtime-working-context-snapshots-migration.js";
import { MigrateNativeWorkingContextSnapshotsV5Migration } from "./migrations/migrate-native-working-context-snapshots-v5/migrate-native-working-context-snapshots-v5-migration.js";
import { CustomProviderReadableIdAppDataMigration } from "./migrations/custom-provider-readable-id/custom-provider-readable-id-app-data-migration.js";
import { TeamRunExecutionTreeV1AppDataMigration } from "./migrations/team-run-execution-tree-v1/team-run-execution-tree-v1-app-data-migration.js";
import { TokenUsageRunRecordsV1AppDataMigration } from "./migrations/token-usage-run-records-v1/token-usage-run-records-v1-app-data-migration.js";
import { TokenUsageEarlierUsageRowsMigration } from "./migrations/token-usage-earlier-usage-rows/token-usage-earlier-usage-rows-migration.js";
import { TeamAgentMemoryLayoutAppDataMigration } from "./migrations/team-agent-memory-layout/team-agent-memory-layout-app-data-migration.js";
import { TeamRunExecutionTreeV2AppDataMigration } from "./migrations/team-run-execution-tree-v2/team-run-execution-tree-v2-app-data-migration.js";
import { AgentOrgFlatTeamFamiliesV1AppDataMigration } from "./migrations/agent-org-flat-team-families-v1/agent-org-flat-team-families-v1-app-data-migration.js";
import { AgentOrgHistoryFirstMessageSummaryV1AppDataMigration } from "./migrations/agent-org-history-first-message-summary-v1/agent-org-history-first-message-summary-v1-app-data-migration.js";
import { RemoveExternalMessagingDataMigration } from "./migrations/remove-external-messaging-data/remove-external-messaging-data-migration.js";
import { ProjectsPerFolderV1AppDataMigration } from "./migrations/projects-per-folder-v1/projects-per-folder-v1-app-data-migration.js";
import { ProjectTaskKeysV1AppDataMigration } from "./migrations/project-task-keys-v1/project-task-keys-v1-app-data-migration.js";
import { ProjectTaskTitlesAppDataMigration } from "./migrations/project-task-titles/project-task-titles-app-data-migration.js";
import { RemoveBuiltInProjectTaskManagerMigration } from "./migrations/remove-built-in-project-task-manager/remove-built-in-project-task-manager-migration.js";
import { RemoveRetiredBuiltInAgentsMigration } from "./migrations/remove-retired-built-in-agents/remove-retired-built-in-agents-migration.js";
import { TaskAgentOwnRunV1AppDataMigration } from "./migrations/task-agent-own-run-v1/task-agent-own-run-v1-app-data-migration.js";
import { CollaboratorsToDelegatedRunsV1AppDataMigration } from "./migrations/collaborators-to-delegated-runs-v1/collaborators-to-delegated-runs-v1-app-data-migration.js";
import { AppendOnlyMessageLogsV1AppDataMigration } from "./migrations/append-only-message-logs-v1/append-only-message-logs-v1-app-data-migration.js";
import { RemoveWorkTraceExportsMigration } from "./migrations/remove-work-trace-exports/remove-work-trace-exports-migration.js";
import { DelegatedRunsOwnRunsV1AppDataMigration } from "./migrations/delegated-runs-own-runs-v1/delegated-runs-own-runs-v1-app-data-migration.js";
import { createDelegatedRunsPreservedItemsMigrations } from "./migrations/delegated-runs-own-runs-v1/delegated-runs-preserved-items-v1.js";
import { DelegatedCopyOwnFileCompleteV1AppDataMigration } from "./migrations/delegated-copy-own-file-complete-v1/delegated-copy-own-file-complete-v1-app-data-migration.js";
import { RemoveSkillImprovementDataMigration } from "./migrations/remove-skill-improvement-data/remove-skill-improvement-data-migration.js";
import { NodeIdentityFileNameMigration } from "./migrations/node-identity-file-name/node-identity-file-name-migration.js";
import { MemorySyncSourceIdNamesMigration } from "./migrations/memory-sync-source-id-names/memory-sync-source-id-names-migration.js";
import { PeersToNodeKeysMigration } from "./migrations/peers-to-node-keys/peers-to-node-keys-migration.js";
import { MessageSenderMarksMigration } from "./migrations/message-sender-marks/message-sender-marks-app-data-migration.js";
import { ApplicationShortFoldersMigration } from "./migrations/application-short-folders/application-short-folders-migration.js";
import { ExtensionPrivateNetworkTailscaleIdMigration } from "./migrations/extension-private-network-tailscale-id/extension-private-network-tailscale-id-migration.js";
import { PeerPrivateNetworkProviderMigration } from "./migrations/peer-private-network-provider/peer-private-network-provider-migration.js";
import { SandboxesToComputersMigration } from "./migrations/sandboxes-to-computers/sandboxes-to-computers-migration.js";
import { RemoveOldModelRoutingLogsMigration } from "./migrations/remove-old-model-routing-logs/remove-old-model-routing-logs-migration.js";
import { RemoveDockerDesktopComputersMigration } from "./migrations/remove-docker-desktop-computers/remove-docker-desktop-computers-migration.js";
import { ApplicationMemoryFoldersMigration } from "./migrations/application-memory-folders/application-memory-folders-migration.js";

/**
 * Definition names as the application resolves them. The definition providers are loaded only when a migration needs a
 * name, as the migrations' own lookup did before it was a port.
 */
export const liveDefinitionNames: DefinitionNameLookup = {
  agentDefinitionName: async (agentDefinitionId) => {
    const { FileAgentDefinitionProvider } = await import("../agent-definition/providers/file-agent-definition-provider.js");
    return (await new FileAgentDefinitionProvider().getById(agentDefinitionId))?.name ?? null;
  },
  teamDefinitionName: async (teamDefinitionId) => {
    const { FileAgentTeamDefinitionProvider } = await import("../agent-team-definition/providers/file-agent-team-definition-provider.js");
    return (await new FileAgentTeamDefinitionProvider().getById(teamDefinitionId))?.name ?? null;
  },
};

export const liveRunHistoryCatalogs: RunHistoryCatalogInvalidation = {
  agentRunHistoryChanged: (memoryDir) => resetAgentRunHistoryCatalogState(memoryDir),
  collaborationRunHistoryChanged: (memoryDir, family) => resetCollaborationRunHistoryCatalogState(memoryDir, family),
};

const liveMemoryHomes: MemoryHomesInvalidation = { memoryHomesChanged };

/** The live vault's keyrings; ready only once startup opened the vault. */
const liveKeyringIndexWriter = (): KeyringIndexWriter => {
  const { ownKeyrings } = getSecretVaultRuntime().requireOwners();
  return {
    hasIndex: async () => {
      if (!await ownKeyrings.hasIndex()) return false;
      // A retry after the first write must verify the record before removing the old settings.
      await ownKeyrings.list();
      return true;
    },
    writeFirstIndex: (facts) => ownKeyrings.labelSavedKeys(KEYRING_IDS, facts),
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
  const ledger = getAppDataMigrationRecordRepository();
  return [
    new CustomProviderV1AppDataMigration(appDataDir),
    new RemoveGlobalSkillDiscoveryModeMigration(memoryDir),
    new TeamRunMetadataMemberTreeMigration(memoryDir),
    new TeamRunExecutionTreeV1AppDataMigration(
      memoryDir,
      appDataDir,
    ),
    new TeamAgentMemoryLayoutAppDataMigration(
      memoryDir,
    ),
    new TeamRunExecutionTreeV2AppDataMigration(
      memoryDir,
    ),
    new TokenUsageCustomProviderModelValueBackfillMigration(),
    new TokenUsageProviderNameSnapshotBackfillMigration(
      new PrismaTokenUsageProviderNameSnapshotBackfillDatabase(),
      new CustomProviderMigrationNameSnapshotReader(appDataDir),
    ),
    new TokenUsageRunRecordsV1AppDataMigration(),
    new AgentOrgFlatTeamFamiliesV1AppDataMigration(memoryDir, config, liveRunHistoryCatalogs),
    new RemoveExternalRuntimeWorkingContextSnapshotsMigration(
      memoryDir,
    ),
    // Native snapshot conversion resolves provenance through the current raw-trace layout.
    new RawTraceRotationLayoutMigration(memoryDir),
    new RawTraceActiveFileNameMigration(memoryDir),
    new TeamContextFileExecutionLocatorsV1AppDataMigration(
      memoryDir,
      () => appConfigProvider.config.getBaseUrl(),
    ),
    new MigrateNativeWorkingContextSnapshotsV5Migration(
      memoryDir,
    ),
    new AgentOrgHistoryFirstMessageSummaryV1AppDataMigration(
      memoryDir,
    ),
    new TeamCommunicationProjectionAddressMigration(memoryDir),
    new RemoveSelfEvolutionRunMetadataMigration(memoryDir),
    new TeamRunHistoryIndexV2AppDataMigration(memoryDir, liveDefinitionNames, liveRunHistoryCatalogs),
    new RunHistoryIndexV2AppDataMigration(memoryDir, liveDefinitionNames, liveRunHistoryCatalogs),
    new CustomProviderReadableIdAppDataMigration(
      appDataDir,
      // The live vault stays the only writer of secrets; it is ready only once startup opened it.
      () => getSecretVaultRuntime().requireService(),
      [appDataDir, ...config.getAdditionalAgentPackageRoots(), ...config.getAdditionalApplicationPackageRoots()],
      getBuiltInLlmProviderCatalog().listProviders().map(({ name }) => name),
    ),
    new RemoveExternalMessagingDataMigration({
      bindingDataDir: path.join(appDataDir, "external-channel"),
      gatewayInstallDir: path.join(appDataDir, "extensions", "messaging-gateway"),
      gatewayDownloadDir: path.join(config.getDownloadDir(), "messaging-gateway"),
      gatewayLogsDir: path.join(config.getLogsDir(), "messaging-gateway"),
    }),
    new ProjectsPerFolderV1AppDataMigration(appDataDir),
    // Keys existing Project Tasks; needs the per-Project folders.
    new ProjectTaskKeysV1AppDataMigration(appDataDir),
    // Titles existing Project Tasks from their descriptions' first lines; needs the per-Project folders, not the
    // Task keys (SR-012): an unkeyable Project must not leave every Project untitled. keys-v1 keeps a title it finds.
    new ProjectTaskTitlesAppDataMigration(appDataDir),
    new RemoveBuiltInProjectTaskManagerMigration(
      path.join(config.getAgentsDir(), "autobyteus-project-task-manager"),
    ),
    // Converts stored collaborators into delegated runs; must stay after every tree-shape migration above.
    new CollaboratorsToDelegatedRunsV1AppDataMigration(memoryDir),
    // On every start each pending or failed predecessor runs before it (contract §5.4).
    new TaskAgentOwnRunV1AppDataMigration(memoryDir, { ledger }),
    // Registered after every released migration that may still write a JSON message log: converts
    // each one on the same start (append-only message logs, DS-005).
    new AppendOnlyMessageLogsV1AppDataMigration(memoryDir, { ledger }),
    // Deletes the retired work-trace export folders once run folders are in their current place.
    new RemoveWorkTraceExportsMigration(memoryDir),
    // Completes delegated copies' own files so each restores on its own, and removes their origin field.
    new DelegatedCopyOwnFileCompleteV1AppDataMigration(memoryDir, { ledger }),
    // Deletes the removed Skill Improvement feature's data once (records, sessions, helper runs, built-in agent).
    new RemoveSkillImprovementDataMigration(
      memoryDir,
      config.getAgentsDir(),
    ),
    // The node identity file follows the code's name (autobyteus-290 SM-1); holds back `node_identity`.
    new NodeIdentityFileNameMigration(appDataDir),
    // Memory Sync's stored names follow the code (autobyteus-290 SM-2 … SM-5); holds back `memory_sync`.
    new MemorySyncSourceIdNamesMigration(appDataDir, memoryDir),
    // The runtime of each archived raw-trace segment follows the code's RuntimeKind values (autobyteus-343).
    new RawTraceManifestRuntimeNamesMigration(memoryDir),
    // autobyteus-461: a delegated run becomes a run of its own; with no hold (AR-005). Registered after every released
    // migration (CR-461-048): data that has not run one yet runs it first, so 20261020 removes the improver's helper
    // runs before this makes delegated copies runs of their own.
    new DelegatedRunsOwnRunsV1AppDataMigration(appDataDir, memoryDir, liveDefinitionNames, liveRunHistoryCatalogs, { ledger }),
    // autobyteus-461 SR-078, SR-079: one follow-up per writer or reader predecessor, each after it and our migration,
    // converts what that predecessor produces after ours ran (with our migration's builders); a predecessor FAILED or
    // NOT_RUN holds back only its own.
    ...createDelegatedRunsPreservedItemsMigrations(appDataDir, memoryDir, liveDefinitionNames, liveRunHistoryCatalogs, ledger),
    // autobyteus-491: deletes the installed folders of the retired built-in Skill Self-Evolver and Memory Compactor;
    // their runs stay. Depends on nothing; no later migration reads agent folders. (Released in v1.5.14-beta.1.)
    new RemoveRetiredBuiltInAgentsMigration([
      { itemId: "skillSelfEvolverDir", dirPath: path.join(config.getAgentsDir(), "autobyteus-skill-evolver") },
      { itemId: "memoryCompactorDir", dirPath: path.join(config.getAgentsDir(), "autobyteus-memory-compactor") },
    ]),
    // autobyteus-500 FU-020 (SR-017 D-15: dated and appended after 491's released entry): a delegated run's stored
    // attachment links name its own run (a backup of each file first), then its follow-up after
    // 20261017_task_agent_own_run_v1, the one later writer of a scanned folder (M-7). 491's migration touches
    // definition folders under agents/, these only raw traces under memory/: either order gives the same result.
    ...createDelegatedRunOwnAttachmentLinksMigrations(appDataDir, memoryDir),
    // org-teams-follow-definition (design DS-005): each stored Org run becomes a container whose mounted Teams and direct
    // agents are runs of their own; registered after every released migration (guideline §4), then one follow-up per
    // writer or reader predecessor (each after it and ours) converts what that predecessor left.
    ...createAgentOrgUnitsMigrations(appDataDir, memoryDir, liveDefinitionNames, liveRunHistoryCatalogs, ledger),
    // autobyteus-677 S-6 (the founder's DEC-002): stored delegation packets become New task notices and peer owner
    // messages name their node, once; appended after every released migration, after the four that read a run's first
    // user trace (its prerequisites; every other predecessor is classified in its predecessors file).
    new MessageSenderMarksMigration(appDataDir, memoryDir),
    // autobyteus-661 (D-2…D-4): pairings move to node keys: peers.json drops its shared secrets (baseUrl → address,
    // role → sandbox) and .env loses ENABLE_REMOTE_COLLABORATION. Reads only its own files; no other migration touches
    // them (677's reads only run traces under memory/), so it is appended after 677's, released in v1.5.15-beta.5.
    new PeersToNodeKeysMigration(appDataDir),
    // autobyteus-732 (REQ-012, REQ-013): each application folder gets a short name, recorded in record A, and every
    // stored reference into it follows; holds back `application_storage`. Appended last; every earlier migration is
    // classified in its predecessors file (none writes an old folder path after it, so it has no follow-up).
    new ApplicationShortFoldersMigration(appDataDir, memoryDir),
    // autobyteus-737 (REQ-011, REQ-012; DEC-737-09): the Tailscale extension's id becomes private-network-tailscale
    // (its folder, package id and state.json entry), and each peer paired over the private network names that provider.
    // No other migration writes the extension's folder or state.json (remove_external_messaging_data removes only the
    // retired extensions/messaging-gateway/); the only other writer of peers.json, 20261201_peers_to_node_keys, writes
    // rows without a machine, which need no provider (checked by their tests over every migration's source).
    // Appended after every released and pending migration.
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
    new LabelSavedKeysMigration(liveKeyringIndexWriter, {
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
