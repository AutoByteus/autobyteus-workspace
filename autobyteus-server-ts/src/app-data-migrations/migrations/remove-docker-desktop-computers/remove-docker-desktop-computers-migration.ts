import fs from "node:fs/promises";
import path from "node:path";
import type { AppDataMigrationDefinition, AppDataMigrationExecutionResult } from "../../domain/app-data-migration-types.js";
import { isReleasedNodeId } from "../../frozen/released-node-identity-file.js";
import {
  isReleasedComputerId,
  RELEASED_COMPUTER_RECORDS_FILE,
  RELEASED_NODE_IDENTITY_FILE,
  releasedComputerContainerName,
  releasedComputerIdsOf,
} from "./frozen/released-computer-data.js";
import { ReleasedComputerContainers } from "./released-computer-containers.js";

export const REMOVE_DOCKER_DESKTOP_COMPUTERS_MIGRATION_ID = "20261211_remove_docker_desktop_computers";
const PREREQUISITE = "20261207_sandboxes_to_computers";
const ITEM = "containers";

type Outcome = Readonly<{ status: "SUCCEEDED" | "SUCCEEDED_WITH_WARNINGS"; item: "MIGRATED" | "SKIPPED" | "FAILED"; message: string }>;

const readIfPresent = async (filePath: string): Promise<string | null> => {
  try {
    return await fs.readFile(filePath, "utf-8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw error;
  }
};

/**
 * `20261211_remove_docker_desktop_computers` (autobyteus-770 C-4, REQ-012): computers no longer run in Docker Desktop,
 * so the containers the released app left there are removed once. Only when the released records file lists at least
 * one computer is Docker Desktop's `docker` called: the containers labelled with this node, and the recorded ones, are
 * removed with their volumes (Docker nodes and every other container are untouched). It writes no app data: the
 * records and `computer` peers go in the start sweep, as at every start; result folders stay.
 * Never retried: Docker not installed → `SUCCEEDED` (no container can exist); Docker not answering (20 s to list,
 * 60 s per removal) → `SUCCEEDED_WITH_WARNINGS` naming the containers to remove in Docker Desktop; a records file that
 * cannot be read → `SUCCEEDED_WITH_WARNINGS`, nothing removed.
 * Predecessors: only `20261207_sandboxes_to_computers` (its prerequisite) writes under `computers/` (it moves sandbox
 * folders there, never the records file); no migration writes `computers.json` or the node identity file after
 * `20261024_node_identity_file_name`. So no earlier migration finishing late changes what this one reads.
 */
export class RemoveDockerDesktopComputersMigration implements AppDataMigrationDefinition {
  readonly id = REMOVE_DOCKER_DESKTOP_COMPUTERS_MIGRATION_ID;
  readonly displayName = "Remove Docker Desktop computers";
  readonly description = "Removes the computers the released app left in Docker Desktop: computers now run in the Computer Engine.";
  readonly requiredOnStartup = true;
  /** Only at startup: before the computers' start sweep. */
  readonly executionPolicy = "STARTUP_ONLY" as const;
  readonly prerequisiteMigrationIds = [PREREQUISITE] as const;
  readonly holdsBackCapabilities = [] as const;
  private readonly containers: ReleasedComputerContainers;

  constructor(private readonly options: Readonly<{
    appDataDir: string;
    dockerCommand: string;
    /** Tests shorten the Docker timeouts. */
    dockerTimeouts?: Readonly<{ listMs: number; removeMs: number }>;
  }>) {
    this.containers = new ReleasedComputerContainers({
      dockerCommand: options.dockerCommand,
      listTimeoutMs: options.dockerTimeouts?.listMs,
      removeTimeoutMs: options.dockerTimeouts?.removeMs,
    });
  }

  async execute(): Promise<AppDataMigrationExecutionResult> {
    const filePath = this.at(RELEASED_COMPUTER_RECORDS_FILE);
    const outcome = await this.removeContainers().catch((error: unknown): Outcome => ({
      status: "SUCCEEDED_WITH_WARNINGS", item: "FAILED",
      message: `The computers left in Docker Desktop were not removed: ${error instanceof Error ? error.message : String(error)}`,
    }));
    const failed = outcome.item === "FAILED";
    return {
      status: outcome.status,
      summary: {
        scannedCount: 1,
        migratedCount: outcome.item === "MIGRATED" ? 1 : 0,
        skippedCount: outcome.item === "SKIPPED" ? 1 : 0,
        failedCount: failed ? 1 : 0,
        details: [{ itemId: ITEM, filePath, status: outcome.item, message: outcome.message }],
      },
      errorMessage: failed ? `${ITEM}: ${outcome.message}` : null,
    };
  }

  private async removeContainers(): Promise<Outcome> {
    const raw = await readIfPresent(this.at(RELEASED_COMPUTER_RECORDS_FILE));
    if (raw === null) return { status: "SUCCEEDED", item: "SKIPPED", message: "No computer ran in Docker Desktop on this node." };
    const recorded = releasedComputerIdsOf(raw);
    if (recorded === null) {
      return { status: "SUCCEEDED_WITH_WARNINGS", item: "FAILED",
        message: "The computers file cannot be read, so no Docker Desktop container was removed: remove the containers named autobyteus-cmp_… in Docker Desktop." };
    }
    if (recorded.length === 0) return { status: "SUCCEEDED", item: "SKIPPED", message: "No computer ran in Docker Desktop on this node." };

    const notInstalled: Outcome = { status: "SUCCEEDED", item: "SKIPPED", message: "Docker is not installed; no computer container can exist." };
    const ids = new Set(recorded);
    const hostNodeId = await this.hostNodeId();
    if (hostNodeId) {
      const listed = await this.containers.listForHost(hostNodeId);
      if (listed.kind === "not-installed") return notInstalled;
      if (listed.kind === "unavailable") return notAnswering(listed.message, [...ids]);
      listed.value.filter(isReleasedComputerId).forEach((id) => ids.add(id));
    }
    const left = [...ids];
    while (left.length > 0) {
      const removed = await this.containers.remove(left[0]!);
      if (removed.kind === "not-installed") return notInstalled;
      if (removed.kind === "unavailable") return notAnswering(removed.message, left);
      left.shift();
    }
    return { status: "SUCCEEDED", item: "MIGRATED", message: `Removed ${ids.size} computer container(s) and their volumes from Docker Desktop.` };
  }

  private async hostNodeId(): Promise<string | null> {
    const raw = await readIfPresent(this.at(RELEASED_NODE_IDENTITY_FILE)).catch(() => null);
    if (raw === null) return null;
    try {
      const nodeId = (JSON.parse(raw) as { nodeId?: unknown } | null)?.nodeId;
      return isReleasedNodeId(nodeId) ? nodeId : null;
    } catch {
      return null;
    }
  }

  private at(...parts: string[]): string {
    return path.join(this.options.appDataDir, ...parts);
  }
}

const notAnswering = (message: string, ids: readonly string[]): Outcome => ({
  status: "SUCCEEDED_WITH_WARNINGS", item: "FAILED",
  message: `${message.replace(/\.?$/, ".")} Remove these containers in Docker Desktop: ${ids.map(releasedComputerContainerName).join(", ")}.`,
});
