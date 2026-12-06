import { initializePrisma } from "repository_prisma";
import type {
  ApplicationConfigurationChange,
  ApplicationConfigurationView,
} from "@autobyteus/application-sdk-contracts";
import { validateStandaloneApplicationPackage } from "../application-platform/launch-configuration/application-standalone-package-validator.js";
import {
  ApplicationConfigurationSecrets,
  ApplicationConfigurationVaultError,
} from "../application-platform/configuration/application-configuration-secrets.js";
import {
  ApplicationConfigurationChangeError,
  ApplicationConfigurationService,
} from "../application-platform/configuration/application-configuration-service.js";
import { ApplicationConfigurationValueStore } from "../application-platform/configuration/application-configuration-value-store.js";
import { getAppDataMigrationRunner } from "../app-data-migrations/app-data-migration-runner.js";
import { configureApplicationStorageCapability } from "../application-storage/application-storage-capability.js";
import { ApplicationStorageLifecycleService } from "../application-storage/services/application-storage-lifecycle-service.js";
import { ApplicationFolderStore } from "../application-storage/stores/application-folder-store.js";
import { ApplicationGlobalPlatformStateStore } from "../application-storage/stores/application-global-platform-state-store.js";
import { ApplicationPlatformStateStore } from "../application-storage/stores/application-platform-state-store.js";
import { getSecretVaultRuntime } from "../secret-management/secret-vault-runtime.js";
import { applyCapabilityReadiness } from "../startup/app-data-capability-readiness.js";
import {
  resolveStandaloneApplicationHostConfig,
  type StandaloneApplicationHostConfig,
} from "./config/standalone-application-host-config.js";
import {
  closeStandaloneDataDir,
  loadStandaloneDataDirConfig,
  migrateStandaloneDatabase,
} from "./standalone-data-dir.js";

/*
 * `configureStandaloneApplication` is part of the devkit's frozen engine entry (DESIGN.md rule 9, third exception;
 * autobyteus-39 SR-007/SR-008). Its two shapes below are that contract, written normatively in
 * `docs/modules/applications.md` ("`configureStandaloneApplication`"): they grow only by optional fields and new words,
 * and they are translated here from and to the internal `ApplicationConfigurationChange` / `ApplicationConfigurationView`,
 * which stay a clean cut.
 */

/** One change; an empty list only reads. `action` is a protocol word; an engine refuses one it does not know. */
export type StandaloneConfigurationChange =
  | { key: string; action: "SET_VALUE"; value: string | number | boolean | string[] }
  | { key: string; action: "SET_SECRET"; secret: string }
  | { key: string; action: "CLEAR" };

/** What `config` reads. The word fields are open: a newer engine may add words, a reader shows one it does not know as given. */
export type StandaloneConfigurationResult = {
  fields: Array<{
    key: string;
    /** Today: text | number | boolean | choice | multiChoice | secret. */
    kind: string;
    required: boolean;
    /** A non-secret field's effective value; null for none and for every secret field. */
    value: string | number | boolean | string[] | null;
    /** Today: SAVED | DEFAULT | NONE; null for a secret field. */
    valueSource: string | null;
    /** Today: SET | NOT_SET | UNAVAILABLE; null for a non-secret field. */
    secretState: string | null;
    /** A value-free message built from the declaration. */
    issue: string | null;
  }>;
  ready: boolean;
  issues: Array<{ fieldKey: string; message: string }>;
};

/** A write of a running host held the data dir's database past the bounded wait; nothing changed. Fixed text. */
export class StandaloneDataDirBusyError extends Error {
  constructor() {
    super("The standalone data dir is busy; run the command again.");
    this.name = "StandaloneDataDirBusyError";
  }
}

/** A refusal whose message is safe to show as it is: it never carries a value. */
class StandaloneConfigurationRefusal extends Error {
  constructor(message: string) {
    super(message);
    this.name = "StandaloneConfigurationRefusal";
  }
}

/** One standalone application's opened configuration, for one call of the export. */
type StandaloneApplicationConfiguration = Readonly<{
  getView(): Promise<ApplicationConfigurationView>;
  saveChanges(changes: readonly ApplicationConfigurationChange[]): Promise<ApplicationConfigurationView>;
  close(): Promise<void>;
}>;

const isSqliteBusy = (error: unknown): boolean => {
  const candidate = error as { errcode?: unknown; code?: unknown; message?: unknown } | null;
  return candidate?.errcode === 5
    || candidate?.code === "SQLITE_BUSY"
    || (typeof candidate?.message === "string" && /\b(SQLITE_BUSY|database is locked)\b/.test(candidate.message));
};

/** Runs one step; a busy database becomes the fixed, value-free refusal. */
const busyAware = async <T>(step: () => Promise<T>): Promise<T> => {
  try {
    return await step();
  } catch (error) {
    if (isSqliteBusy(error)) throw new StandaloneDataDirBusyError();
    throw error;
  }
};

const STORAGE_NOT_PREPARED_TEXT = "Start the application host once to prepare this data folder.";

/**
 * Applies the data dir's capability readiness in this process, without running a migration: this command may run beside
 * a live host on the same data dir, and only a host runs the folder migration (`20261204_application_short_folders`).
 * Application storage is ready when the runner says so, or when nothing waits for the move: no folder under
 * `applications/` lacks its folder record (a brand-new data dir, or one with no app folder yet). Allocation writes the
 * record before it creates the folder, so a host migrating at the same moment skips it. Otherwise (an older data dir
 * with a long-named folder) the command refuses before it opens any application storage.
 */
const prepareApplicationStorageReadiness = async (folderStore: ApplicationFolderStore): Promise<void> => {
  const readiness = await busyAware(() => getAppDataMigrationRunner().capabilityReadiness());
  applyCapabilityReadiness(readiness);
  if (readiness.application_storage) return;
  const waiting = await busyAware(async () => folderStore.listUnrecordedFolderNames());
  if (waiting.length > 0) {
    throw new StandaloneConfigurationRefusal(STORAGE_NOT_PREPARED_TEXT);
  }
  configureApplicationStorageCapability(true);
};

/**
 * Opens one standalone application's configuration in its standalone data dir with the host's own parts (Part 1,
 * Part 2, Prisma, the same vault) and composes `ApplicationConfigurationService`. It builds no platform runtime: no
 * worker, no runs, no server. The rows and vault entries it writes are the ones a running host reads on its next read.
 */
const openStandaloneApplicationConfiguration = async (
  config: StandaloneApplicationHostConfig,
  validated: Awaited<ReturnType<typeof validateStandaloneApplicationPackage>>,
): Promise<StandaloneApplicationConfiguration> => {
  const { selection, bundleService } = validated;
  let prismaInitializationStarted = false;
  let vaultInitializationStarted = false;
  try {
    const appConfig = await loadStandaloneDataDirConfig(config);
    const { databaseLocation, vaultSource } = await busyAware(async () =>
      migrateStandaloneDatabase(appConfig, { migrationOutput: "stderr" }));
    prismaInitializationStarted = true;
    await initializePrisma({ datasourceUrl: databaseLocation.databaseUrl });
    vaultInitializationStarted = true;
    await busyAware(() => getSecretVaultRuntime().initialize(vaultSource));
    const folderStore = new ApplicationFolderStore({
      appConfig,
      globalPlatformStateStore: new ApplicationGlobalPlatformStateStore(appConfig),
    });
    await prepareApplicationStorageReadiness(folderStore);
    const storageLifecycleService = new ApplicationStorageLifecycleService({
      appConfig,
      applicationBundleService: bundleService,
      folderStore,
    });
    const service = new ApplicationConfigurationService({
      bundleService,
      store: new ApplicationConfigurationValueStore({
        platformStateStore: new ApplicationPlatformStateStore({ storageLifecycleService }),
      }),
      secrets: new ApplicationConfigurationSecrets(() => getSecretVaultRuntime().requireService()),
    });
    const applicationId = selection.applicationId;
    let closePromise: Promise<void> | null = null;
    return Object.freeze({
      getView: () => busyAware(() => service.getView(applicationId)),
      saveChanges: (changes: readonly ApplicationConfigurationChange[]) =>
        busyAware(() => service.saveChanges(applicationId, changes)),
      close: () => {
        closePromise ??= closeStandaloneDataDir({ vaultInitializationStarted, prismaInitializationStarted });
        return closePromise;
      },
    });
  } catch (error) {
    await closeStandaloneDataDir({ vaultInitializationStarted, prismaInitializationStarted });
    throw error;
  }
};

/** The engine rule for changes: every action is checked before anything is opened or written. */
const toInternalChanges = (changes: readonly StandaloneConfigurationChange[]): ApplicationConfigurationChange[] => {
  const known = changes.map((change) => {
    const action = (change as { action?: unknown }).action;
    switch (action) {
      case "SET_VALUE":
        return { key: change.key, action, value: (change as { value: string | number | boolean | string[] }).value };
      case "SET_SECRET":
        return { key: change.key, action, secret: (change as { secret: string }).secret };
      case "CLEAR":
        return { key: change.key, action };
      default:
        throw new StandaloneConfigurationRefusal(
          `This AutoByteus does not support the configuration change '${String(action)}'. Update AutoByteus.`,
        );
    }
  });
  return known as ApplicationConfigurationChange[];
};

const toResult = (view: ApplicationConfigurationView): StandaloneConfigurationResult => ({
  fields: view.fields.map(({ field, state }) => state.kind === "SECRET"
    ? {
      key: field.key,
      kind: field.kind,
      required: field.required === true,
      value: null,
      valueSource: null,
      secretState: state.secretState,
      issue: null,
    }
    : {
      key: field.key,
      kind: field.kind,
      required: field.required === true,
      value: state.value === null ? null : Array.isArray(state.value) ? [...state.value] : state.value as string | number | boolean,
      valueSource: state.source,
      secretState: null,
      issue: state.issue?.message ?? null,
    }),
  ready: view.readiness.status === "READY",
  issues: view.readiness.issues.map((issue) => ({ fieldKey: issue.fieldKey, message: issue.message })),
});

/** Only value-free errors leave the export; anything unexpected is named by its error name, never its message. */
const configurationFailure = (error: unknown): Error => {
  if (error instanceof ApplicationConfigurationChangeError) {
    return new StandaloneConfigurationRefusal(error.issues.map((issue) => `${issue.fieldKey}: ${issue.message}`).join("\n"));
  }
  if (
    error instanceof StandaloneConfigurationRefusal
    || error instanceof StandaloneDataDirBusyError
    || error instanceof ApplicationConfigurationVaultError
  ) {
    return error;
  }
  const name = error instanceof Error ? error.name : typeof error;
  return new StandaloneConfigurationRefusal(`The application configuration could not be read or saved (${name}).`);
};

/**
 * One call of standalone configuration, for the devkit's `config` command through its engine (autobyteus-39 REQ-008):
 * checks every change's action, validates the package and derives the application ID as the host does, opens the data
 * dir, reads (`changes` empty) or saves the changes, closes the data dir and returns the result.
 *
 * Errors: the package check's own messages (as `validateStandaloneApplicationPackage` throws them); the declaration-
 * based change messages, one `<key>: <message>` line per issue; an unsupported action; the vault's read-only and
 * unavailable messages; the busy line; for anything else `The application configuration could not be read or saved
 * (<error name>).` None of them carries a value, so the engine runner's `failed` message never does.
 */
export const configureStandaloneApplication = async (input: {
  packageRoot: string;
  localApplicationId: string;
  appDataDir: string;
  changes: readonly StandaloneConfigurationChange[];
}): Promise<StandaloneConfigurationResult> => {
  const changes = toInternalChanges(input.changes);
  // No host or port: the host's own defaults, so AUTOBYTEUS_SERVER_HOST is what a host of this data dir has by default.
  const config = resolveStandaloneApplicationHostConfig({
    packageRoot: input.packageRoot,
    localApplicationId: input.localApplicationId,
    appDataDir: input.appDataDir,
  });
  const validated = await validateStandaloneApplicationPackage({
    packageRoot: config.packageRoot,
    localApplicationId: config.localApplicationId,
  });
  let configuration: StandaloneApplicationConfiguration | null = null;
  try {
    configuration = await openStandaloneApplicationConfiguration(config, validated);
    const view = changes.length === 0 ? await configuration.getView() : await configuration.saveChanges(changes);
    return toResult(view);
  } catch (error) {
    throw configurationFailure(error);
  } finally {
    await configuration?.close();
  }
};
