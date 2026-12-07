import fs from "node:fs/promises";
import path from "node:path";
import type {
  AppDataMigrationDefinition,
  AppDataMigrationExecutionResult,
  AppDataMigrationItemDetail,
} from "../../domain/app-data-migration-types.js";
import {
  readReleasedExtensionStates,
  writeReleasedExtensionStates,
} from "./frozen/released-extension-states-file.js";

export const EXTENSION_PRIVATE_NETWORK_TAILSCALE_ID_MIGRATION_ID = "20261206_extension_private_network_tailscale_id";
/** The Tailscale extension's id as released (up to package 1.0.0), and its id from package 1.1.0 (DEC-737-09). */
export const RELEASED_TAILSCALE_EXTENSION_ID = "private-network";
export const TAILSCALE_EXTENSION_ID = "private-network-tailscale";

const FOLDER_ITEM_ID = "extensions/private-network";
const MANIFEST_ITEM_ID = "extensions/private-network-tailscale/package/extension.json";
const STATE_ITEM_ID = "extensions/state.json";

type Item = AppDataMigrationItemDetail;
const item = (itemId: string, filePath: string, status: Item["status"], message: string): Item => ({ itemId, filePath, status, message });
const messageOf = (error: unknown): string => (error instanceof Error ? error.message : String(error));

const exists = async (target: string): Promise<boolean> => fs.access(target).then(() => true, () => false);

const readText = async (filePath: string): Promise<string | null> => {
  try { return await fs.readFile(filePath, "utf-8"); } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw error;
  }
};

/** Writes atomically with the file's own mode: a temporary file in the same folder, then a rename over the target. */
const writeAtomically = async (filePath: string, content: string): Promise<void> => {
  const mode = await fs.stat(filePath).then((stat) => stat.mode & 0o777, () => 0o644);
  const temporary = path.join(path.dirname(filePath), `.${path.basename(filePath)}.${process.pid}.${Date.now()}.tmp`);
  try {
    await fs.writeFile(temporary, content, { encoding: "utf-8", mode });
    await fs.chmod(temporary, mode);
    await fs.rename(temporary, filePath);
  } catch (error) {
    await fs.rm(temporary, { force: true });
    throw error;
  }
};

/**
 * `20261206_extension_private_network_tailscale_id` (autobyteus-737, REQ-011; design-spec SR-003, Data Migration
 * Guideline checklist): the Tailscale extension's id moves from `private-network` to `private-network-tailscale` on a
 * node that has it installed, keeping its folder, its on/off state, its tailnet membership and its program.
 *
 * Three steps, in this order, each recognized on a retry:
 * 1. rename the folder `<data>/extensions/private-network/` to `private-network-tailscale/` (one same-filesystem rename:
 *    `package/`, a staged `package.new/`, `data/` with the membership in `data/state/`, and `extension.log` move with it);
 * 2. rewrite only the `id` of `private-network-tailscale/package/extension.json` (atomically; every other field kept);
 * 3. move the `state.json` entry `private-network` to `private-network-tailscale` (atomically; other entries kept).
 *
 * Dispositions: no `private-network` folder → nothing to move (the folder may already be at its target: steps 2 and 3
 * then finish a run that was cut short). Both folders present (an older app installed the new id beside the old one)
 * → both are left as they are, with a warning: the user removes one. Never a copy or a backup: the rename keeps the
 * original bytes. It runs at startup before the extensions start, gates nothing and holds nothing back; a failed run
 * leaves the extension working under its old id until a later start retries.
 */
export class ExtensionPrivateNetworkTailscaleIdMigration implements AppDataMigrationDefinition {
  readonly id = EXTENSION_PRIVATE_NETWORK_TAILSCALE_ID_MIGRATION_ID;
  readonly displayName = "Tailscale extension id migration";
  readonly description = "Moves the installed Tailscale extension from the id private-network to private-network-tailscale (folder, package id, on/off state).";
  /** Runs at every start until it succeeds; a failure is logged and gates nothing (no capability is held back). */
  readonly requiredOnStartup = true;
  /** Only at startup, before the extensions start: it renames an extension's folder. */
  readonly executionPolicy = "STARTUP_ONLY" as const;

  constructor(private readonly appDataDir: string) {}

  private get root(): string { return path.join(this.appDataDir, "extensions"); }

  async execute(): Promise<AppDataMigrationExecutionResult> {
    const source = path.join(this.root, RELEASED_TAILSCALE_EXTENSION_ID);
    const target = path.join(this.root, TAILSCALE_EXTENSION_ID);
    const details: Item[] = [];
    try {
      const [hasSource, hasTarget] = await Promise.all([exists(source), exists(target)]);
      if (hasSource && hasTarget) {
        details.push(item(FOLDER_ITEM_ID, source, "FAILED", `Both ${RELEASED_TAILSCALE_EXTENSION_ID} and ${TAILSCALE_EXTENSION_ID} are installed;`
          + " both were left as they are. Remove one of them in Settings → Extensions."));
        return this.result(details, "SUCCEEDED_WITH_WARNINGS");
      }
      if (hasSource) {
        await fs.rename(source, target);
        details.push(item(FOLDER_ITEM_ID, source, "MIGRATED", `Moved to ${target}.`));
      } else if (!hasTarget) {
        details.push(item(FOLDER_ITEM_ID, source, "SKIPPED", `${RELEASED_TAILSCALE_EXTENSION_ID} is not installed.`));
        return this.result(details, "SUCCEEDED");
      } else {
        details.push(item(FOLDER_ITEM_ID, source, "SKIPPED", `${RELEASED_TAILSCALE_EXTENSION_ID} is already at ${TAILSCALE_EXTENSION_ID}.`));
      }
      const manifest = await this.rewriteManifestId(target);
      details.push(manifest);
      // The steps run in order: the on/off entry follows only a package that carries the new id (or has none).
      if (manifest.status !== "FAILED") details.push(await this.moveStateEntry());
    } catch (error) {
      details.push(item(FOLDER_ITEM_ID, source, "FAILED", messageOf(error)));
    }
    return this.result(details, details.some((detail) => detail.status === "FAILED") ? "FAILED" : "SUCCEEDED");
  }

  /** Step 2: the package's `id`, and nothing else; a package that already carries the new id is left as it is. */
  private async rewriteManifestId(folder: string): Promise<Item> {
    const filePath = path.join(folder, "package", "extension.json");
    const raw = await readText(filePath);
    if (raw === null) return item(MANIFEST_ITEM_ID, filePath, "SKIPPED", "No installed package (the extension reads as not installed).");
    let manifest: Record<string, unknown>;
    try {
      const parsed: unknown = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("not a JSON object");
      manifest = parsed as Record<string, unknown>;
    } catch (error) {
      return item(MANIFEST_ITEM_ID, filePath, "FAILED", `The package's extension.json cannot be read (${messageOf(error)}); it was left as it is.`);
    }
    if (manifest.id === TAILSCALE_EXTENSION_ID) return item(MANIFEST_ITEM_ID, filePath, "SKIPPED", `The package's id is already ${TAILSCALE_EXTENSION_ID}.`);
    if (manifest.id !== RELEASED_TAILSCALE_EXTENSION_ID) {
      return item(MANIFEST_ITEM_ID, filePath, "FAILED", `The package's id is ${JSON.stringify(manifest.id)}; it was left as it is.`);
    }
    await writeAtomically(filePath, `${JSON.stringify({ ...manifest, id: TAILSCALE_EXTENSION_ID }, null, 2)}\n`);
    return item(MANIFEST_ITEM_ID, filePath, "MIGRATED", `The package's id is now ${TAILSCALE_EXTENSION_ID}.`);
  }

  /** Step 3: the on/off entry moves to the new id, in the same place among the others; an entry already moved is kept. */
  private async moveStateEntry(): Promise<Item> {
    const filePath = path.join(this.root, "state.json");
    const raw = await readText(filePath);
    if (raw === null) return item(STATE_ITEM_ID, filePath, "SKIPPED", "No state.json (the extension reads as Off).");
    const states = readReleasedExtensionStates(raw);
    if (!states) return item(STATE_ITEM_ID, filePath, "FAILED", "state.json is not a JSON object; it was left as it is (every extension reads as Off).");
    if (!Object.hasOwn(states, RELEASED_TAILSCALE_EXTENSION_ID)) {
      return item(STATE_ITEM_ID, filePath, "SKIPPED", `state.json has no ${RELEASED_TAILSCALE_EXTENSION_ID} entry.`);
    }
    if (Object.hasOwn(states, TAILSCALE_EXTENSION_ID)) {
      return item(STATE_ITEM_ID, filePath, "SKIPPED", `state.json already has a ${TAILSCALE_EXTENSION_ID} entry; the ${RELEASED_TAILSCALE_EXTENSION_ID} entry was left.`);
    }
    const moved = Object.fromEntries(Object.entries(states)
      .map(([id, value]) => [id === RELEASED_TAILSCALE_EXTENSION_ID ? TAILSCALE_EXTENSION_ID : id, value]));
    await writeAtomically(filePath, writeReleasedExtensionStates(moved));
    return item(STATE_ITEM_ID, filePath, "MIGRATED", `Its on/off state is now under ${TAILSCALE_EXTENSION_ID}.`);
  }

  private result(details: Item[], status: AppDataMigrationExecutionResult["status"]): AppDataMigrationExecutionResult {
    const failed = details.filter((detail) => detail.status === "FAILED");
    return {
      status,
      summary: {
        scannedCount: details.length,
        migratedCount: details.filter((detail) => detail.status === "MIGRATED").length,
        skippedCount: details.filter((detail) => detail.status === "SKIPPED").length,
        failedCount: failed.length,
        details,
      },
      errorMessage: failed.length ? failed.map((detail) => detail.message).join(" ") : null,
    };
  }
}
