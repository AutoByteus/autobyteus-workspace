import fs from "node:fs/promises";
import path from "node:path";
import type {
  AppDataMigrationDefinition,
  AppDataMigrationExecutionResult,
  AppDataMigrationItemDetail,
} from "../../domain/app-data-migration-types.js";
import { isReleasedNodeId } from "../../frozen/released-node-identity-file.js";
import { RELEASED_NODE_IDENTITY_FILE } from "./frozen/released-node-identity.js";
import {
  isReleasedSandboxId,
  isReleasedSandboxPeerRow,
  RELEASED_SANDBOX_IMAGE_SETTING,
  RELEASED_SANDBOX_RECORDS_FILE,
  RELEASED_SANDBOXES_FOLDER,
  releasedSandboxIdsOf,
} from "./frozen/released-sandbox-data.js";
import { ReleasedSandboxContainers } from "./released-sandbox-containers.js";

export const SANDBOXES_TO_COMPUTERS_MIGRATION_ID = "20261207_sandboxes_to_computers";
const PREREQUISITE = "20261206_peer_private_network_provider";
const COMPUTERS_FOLDER = "computers";
const COMPUTER_NODE_IMAGE_SETTING = "AUTOBYTEUS_COMPUTER_NODE_IMAGE";
const PEERS_FILE = "remote-collaboration/peers.json";
const RETRY = "Will retry at the next start:";
const MANUAL = "Needs a manual fix:";

/**
 * One item's outcome: done (`MIGRATED`/`SKIPPED`), a failure that can clear by itself (Docker not answering), or one
 * only a person can fix (an unreadable file). Both failures are the runner's `FAILED`, told apart by their message.
 */
type ItemOutcome = Readonly<{ detail: AppDataMigrationItemDetail; failure: "retry" | "final" | null }>;

type TextFile = Readonly<{ kind: "absent" }> | Readonly<{ kind: "read"; raw: string; mode: number }>;

const readText = async (filePath: string): Promise<TextFile> => {
  try {
    const [raw, stat] = await Promise.all([fs.readFile(filePath, "utf-8"), fs.stat(filePath)]);
    return { kind: "read", raw, mode: stat.mode & 0o777 };
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return { kind: "absent" };
    throw error;
  }
};

const exists = (target: string): Promise<boolean> => fs.stat(target).then(() => true, () => false);

/** A temporary file in the same folder with the file's mode, then a rename over the target. */
const writeAtomically = async (filePath: string, content: string, mode: number): Promise<void> => {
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

const ENV_KEY = /^[ \t]*(?:export[ \t]+)?([A-Za-z_][A-Za-z0-9_]*)[ \t]*=/;
const linesOf = (content: string): string[] => content.match(/[^\r\n]*(?:\r\n|\r|\n|$)/g)?.filter((line) => line.length > 0) ?? [];
const keyOf = (line: string): string | null => ENV_KEY.exec(line)?.[1] ?? null;

/**
 * `20261207_sandboxes_to_computers` (autobyteus-739, data-contract §3.4, design Migration Plan): sandboxes are renamed
 * computers, and their stored names follow. In order:
 * 1. `containers`: every leftover sandbox container (listed in the records file or labelled with this node) is removed
 *    with its volumes, as the released start sweep would have done. Docker is called only when this node has sandbox
 *    data; not macOS or no Docker installed: nothing can be left. Docker not answering: retried at the next start.
 * 2. `records`: the records file is deleted (kept while item 1 is retried; an unparsable one is left and reported).
 * 3. `peers`: every peers.json row marked `sandbox: true` is removed, atomically, with the file's mode.
 * 4. `folders`: each `sandboxes/<id>/` moves to `computers/<id>/` (an existing target is left and reported).
 * 5. `setting`: `.env`'s `AUTOBYTEUS_SANDBOX_IMAGE` becomes `AUTOBYTEUS_COMPUTER_NODE_IMAGE`, value kept.
 * Status: any item to retry → `FAILED` (the runner runs it again; done items then skip); else any item a person must
 * fix → `SUCCEEDED_WITH_WARNINGS` (not run again); else `SUCCEEDED`. It gates nothing.
 */
export class SandboxesToComputersMigration implements AppDataMigrationDefinition {
  readonly id = SANDBOXES_TO_COMPUTERS_MIGRATION_ID;
  readonly displayName = "Sandboxes to computers migration";
  readonly description = "Removes leftover sandbox containers and peers, and renames sandbox records, folders and the image setting to computers.";
  readonly requiredOnStartup = true;
  /** Only at startup: before the peer directory and the computers read their files. */
  readonly executionPolicy = "STARTUP_ONLY" as const;
  readonly prerequisiteMigrationIds = [PREREQUISITE] as const;
  readonly holdsBackCapabilities = [] as const;
  private readonly containers: ReleasedSandboxContainers;

  constructor(private readonly options: Readonly<{
    appDataDir: string;
    dockerCommand: string;
    platform: NodeJS.Platform;
    /** Tests shorten the Docker timeouts. */
    dockerTimeouts?: Readonly<{ listMs: number; removeMs: number }>;
  }>) {
    this.containers = new ReleasedSandboxContainers({
      dockerCommand: options.dockerCommand,
      listTimeoutMs: options.dockerTimeouts?.listMs,
      removeTimeoutMs: options.dockerTimeouts?.removeMs,
    });
  }

  async execute(): Promise<AppDataMigrationExecutionResult> {
    const containers = await this.guarded("containers", RELEASED_SANDBOX_RECORDS_FILE, () => this.removeContainers());
    const outcomes = [
      containers,
      await this.guarded("records", RELEASED_SANDBOX_RECORDS_FILE, () => this.removeRecords(containers.failure === "retry")),
      await this.guarded("peers", PEERS_FILE, () => this.removeSandboxPeers()),
      await this.guarded("folders", RELEASED_SANDBOXES_FOLDER, () => this.moveFolders()),
      await this.guarded("setting", ".env", () => this.renameSetting()),
    ];
    const details = outcomes.map((outcome) => outcome.detail);
    const status = outcomes.some((outcome) => outcome.failure === "retry") ? "FAILED"
      : outcomes.some((outcome) => outcome.failure === "final") ? "SUCCEEDED_WITH_WARNINGS" : "SUCCEEDED";
    const failures = details.filter((detail) => detail.status === "FAILED");
    return {
      status,
      summary: {
        scannedCount: details.length,
        migratedCount: details.filter((detail) => detail.status === "MIGRATED").length,
        skippedCount: details.filter((detail) => detail.status === "SKIPPED").length,
        failedCount: failures.length,
        details,
      },
      errorMessage: failures.length ? failures.map((detail) => `${detail.itemId}: ${detail.message}`).join(" ") : null,
    };
  }

  private async removeContainers(): Promise<ItemOutcome> {
    const outcome = this.outcome("containers", RELEASED_SANDBOX_RECORDS_FILE);
    if (!(await this.hasSandboxData())) return outcome("SKIPPED", "This node has no sandbox data, so it has no sandbox container.");
    if (this.options.platform !== "darwin") return outcome("SKIPPED", "Sandboxes ran only on macOS; no sandbox container can exist here.");
    const notInstalled = () => outcome("SKIPPED", "Docker is not installed; no sandbox container can exist.");
    const ids = new Set(await this.recordedSandboxIds());
    const hostNodeId = await this.hostNodeId();
    if (hostNodeId) {
      const listed = await this.containers.listForHost(hostNodeId);
      if (listed.kind === "not-installed") return notInstalled();
      if (listed.kind === "unavailable") return outcome("FAILED", `${RETRY} ${listed.message}`, "retry");
      listed.value.filter(isReleasedSandboxId).forEach((id) => ids.add(id));
    }
    for (const id of ids) {
      const removed = await this.containers.remove(id);
      if (removed.kind === "not-installed") return notInstalled();
      if (removed.kind === "unavailable") return outcome("FAILED", `${RETRY} ${removed.message}`, "retry");
    }
    return ids.size
      ? outcome("MIGRATED", `Removed ${ids.size} sandbox container(s) and their volumes.`)
      : outcome("SKIPPED", "No sandbox container is left.");
  }

  private async removeRecords(containersRetry: boolean): Promise<ItemOutcome> {
    const filePath = this.at(RELEASED_SANDBOX_RECORDS_FILE);
    const outcome = this.outcome("records", filePath);
    const file = await readText(filePath);
    if (file.kind === "absent") return outcome("SKIPPED", "No sandbox records file.");
    if (releasedSandboxIdsOf(file.raw) === null) {
      return outcome("FAILED", `${MANUAL} the sandbox records file cannot be read; it was left as it is.`, "final");
    }
    if (containersRetry) return outcome("SKIPPED", "The sandbox records file is kept for the containers' retry.");
    await fs.rm(filePath, { force: true });
    return outcome("MIGRATED", "The sandbox records file was deleted.");
  }

  private async removeSandboxPeers(): Promise<ItemOutcome> {
    const filePath = this.at(PEERS_FILE);
    const outcome = this.outcome("peers", filePath);
    const file = await readText(filePath);
    if (file.kind === "absent") return outcome("SKIPPED", "No peers file.");
    const value = this.peersFileOf(file.raw);
    if (!value) return outcome("FAILED", `${MANUAL} peers.json cannot be read; it was left as it is.`, "final");
    const kept = value.peers.filter((row) => !isReleasedSandboxPeerRow(row));
    const removed = value.peers.length - kept.length;
    if (removed === 0) return outcome("SKIPPED", "No peer is marked as a sandbox.");
    await writeAtomically(filePath, `${JSON.stringify({ ...value.file, peers: kept }, null, 2)}\n`, file.mode || 0o600);
    return outcome("MIGRATED", `Removed ${removed} sandbox peer(s).`);
  }

  private async moveFolders(): Promise<ItemOutcome> {
    const source = this.at(RELEASED_SANDBOXES_FOLDER);
    const outcome = this.outcome("folders", source);
    const entries = await fs.readdir(source, { withFileTypes: true }).catch((error: NodeJS.ErrnoException) => {
      if (error.code === "ENOENT") return null;
      throw error;
    });
    if (!entries) return outcome("SKIPPED", "No sandbox folders.");
    const moved: string[] = [];
    const left: string[] = [];
    for (const entry of entries.filter((item) => item.isDirectory())) {
      const from = path.join(source, entry.name);
      const to = this.at(COMPUTERS_FOLDER, entry.name);
      if (await exists(to)) {
        left.push(`${from} (${to} already exists)`);
        continue;
      }
      await fs.mkdir(this.at(COMPUTERS_FOLDER), { recursive: true });
      await fs.rename(from, to);
      moved.push(entry.name);
    }
    if ((await fs.readdir(source)).length === 0) await fs.rmdir(source);
    const leftNote = left.length ? ` Left in place: ${left.join("; ")}.` : "";
    return moved.length
      ? outcome("MIGRATED", `Moved ${moved.length} sandbox folder(s) to ${COMPUTERS_FOLDER}/.${leftNote}`)
      : outcome("SKIPPED", left.length ? `No sandbox folder moved.${leftNote}` : "No sandbox folders.");
  }

  private async renameSetting(): Promise<ItemOutcome> {
    const filePath = this.at(".env");
    const outcome = this.outcome("setting", filePath);
    const file = await readText(filePath);
    if (file.kind === "absent") return outcome("SKIPPED", "No .env file.");
    const lines = linesOf(file.raw);
    if (!lines.some((line) => keyOf(line) === RELEASED_SANDBOX_IMAGE_SETTING)) {
      return outcome("SKIPPED", `${RELEASED_SANDBOX_IMAGE_SETTING} is not set.`);
    }
    const hasNew = lines.some((line) => keyOf(line) === COMPUTER_NODE_IMAGE_SETTING);
    const next = hasNew
      ? lines.filter((line) => keyOf(line) !== RELEASED_SANDBOX_IMAGE_SETTING)
      : lines.map((line) => (keyOf(line) === RELEASED_SANDBOX_IMAGE_SETTING
        ? line.replace(RELEASED_SANDBOX_IMAGE_SETTING, COMPUTER_NODE_IMAGE_SETTING) : line));
    await writeAtomically(filePath, next.join(""), file.mode || 0o600);
    return outcome("MIGRATED", hasNew
      ? `${RELEASED_SANDBOX_IMAGE_SETTING} was deleted; ${COMPUTER_NODE_IMAGE_SETTING} was already set.`
      : `${RELEASED_SANDBOX_IMAGE_SETTING} is now ${COMPUTER_NODE_IMAGE_SETTING}, with its value.`);
  }

  /**
   * Whether this node ever had sandboxes: a records file, a peer marked as one, or a sandbox's folders (before or after
   * item 4 moved them, so a retried run still finds a node whose records and peers are gone).
   */
  private async hasSandboxData(): Promise<boolean> {
    if (await exists(this.at(RELEASED_SANDBOX_RECORDS_FILE))) return true;
    const peers = await readText(this.at(PEERS_FILE)).catch(() => ({ kind: "absent" as const }));
    if (peers.kind === "read" && this.peersFileOf(peers.raw)?.peers.some(isReleasedSandboxPeerRow)) return true;
    for (const folder of [RELEASED_SANDBOXES_FOLDER, COMPUTERS_FOLDER]) {
      const names = await fs.readdir(this.at(folder)).catch(() => [] as string[]);
      if (names.some(isReleasedSandboxId)) return true;
    }
    return false;
  }

  private async recordedSandboxIds(): Promise<readonly string[]> {
    const file = await readText(this.at(RELEASED_SANDBOX_RECORDS_FILE)).catch(() => ({ kind: "absent" as const }));
    return file.kind === "read" ? releasedSandboxIdsOf(file.raw) ?? [] : [];
  }

  private async hostNodeId(): Promise<string | null> {
    const file = await readText(this.at(RELEASED_NODE_IDENTITY_FILE)).catch(() => ({ kind: "absent" as const }));
    if (file.kind !== "read") return null;
    try {
      const nodeId = (JSON.parse(file.raw) as { nodeId?: unknown } | null)?.nodeId;
      return isReleasedNodeId(nodeId) ? nodeId : null;
    } catch {
      return null;
    }
  }

  private peersFileOf(raw: string): Readonly<{ file: Record<string, unknown>; peers: unknown[] }> | null {
    try {
      const value = JSON.parse(raw) as unknown;
      const peers = (value as { peers?: unknown } | null)?.peers;
      if (!value || typeof value !== "object" || Array.isArray(value) || !Array.isArray(peers)) return null;
      return { file: value as Record<string, unknown>, peers };
    } catch {
      return null;
    }
  }

  private at(...parts: string[]): string {
    return path.join(this.options.appDataDir, ...parts);
  }

  private outcome(itemId: string, file: string) {
    const filePath = path.isAbsolute(file) ? file : this.at(file);
    return (status: AppDataMigrationItemDetail["status"], message: string, failure: "retry" | "final" | null = null): ItemOutcome =>
      ({ detail: { itemId, filePath, status, message }, failure });
  }

  /** An item that throws (a file system error) is reported for a person, and the other items still run. */
  private async guarded(itemId: string, file: string, run: () => Promise<ItemOutcome>): Promise<ItemOutcome> {
    try {
      return await run();
    } catch (error) {
      return this.outcome(itemId, file)("FAILED", `${MANUAL} ${error instanceof Error ? error.message : String(error)}`, "final");
    }
  }
}
