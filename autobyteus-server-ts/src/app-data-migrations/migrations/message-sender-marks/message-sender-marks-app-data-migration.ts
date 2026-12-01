import fs from "node:fs/promises";
import path from "node:path";
import type {
  AppDataMigrationDefinition,
  AppDataMigrationExecutionResult,
  AppDataMigrationItemDetail,
} from "../../domain/app-data-migration-types.js";
import { classifyTraceFile } from "./message-sender-trace-conversion.js";
import { listSenderTraceFiles } from "./message-sender-trace-files.js";

export const MESSAGE_SENDER_MARKS_MIGRATION_ID = "20261130_message_sender_marks";

/**
 * The earlier migrations that read a run's first `user` trace (its history summary): they must have run before this one
 * converts a delegated run's packet out of `user` (guideline §4, readers). The rest are classified in
 * `message-sender-marks-predecessors.ts`.
 */
export const MESSAGE_SENDER_MARKS_PREREQUISITES: readonly string[] = [
  "20260521_run_history_index_v2",
  "20260521_team_run_history_index_v2",
  "20260814_team_run_execution_tree_v1",
  "20260905_agent_org_history_first_message_summary_v1",
];

/** At most this many example files in a warning (the counts are complete). */
const WARNING_EXAMPLES = 20;

type FileOutcome =
  | Readonly<{ kind: "current" }>
  | Readonly<{ kind: "converted"; packets: number; peerMessages: number }>
  | Readonly<{ kind: "unparseable"; reason: string }>;

const message = (error: unknown): string => error instanceof Error ? error.message : String(error);

/** Writes `text` to a temporary file in `filePath`'s folder, `fsync`s it and renames it over `filePath`. */
const replaceAtomically = async (filePath: string, text: string | Buffer, tag: string): Promise<void> => {
  const temporary = path.join(path.dirname(filePath), `.${path.basename(filePath)}.${tag}.tmp`);
  const handle = await fs.open(temporary, "w");
  try {
    await handle.writeFile(text);
    await handle.sync();
  } finally {
    await handle.close();
  }
  await fs.rename(temporary, filePath);
};

/**
 * `20261130_message_sender_marks` (autobyteus-677 S-6, REQ-004; the founder's DEC-002): stored runs' traces read back as
 * the runtime writes them now. A delegation's work packet stored as a `user` trace becomes the "New task" notice trace
 * from `system.task_delegation`; a peer node's owner's `user` trace gains `peer_owner_node`; every other line keeps its
 * bytes. Per file (the founder's rule): a byte copy of the original, an atomic rewrite, a re-read that must equal what
 * was written, then the copy is deleted. A failed rewrite or re-read restores the original from its copy and fails the
 * attempt; the next start retries. A file that cannot be parsed is left exactly as it is (a warning). When the attempt
 * completes, `app-data-migration-backups/<id>/` is removed, with any copy an interrupted attempt left (a converted file
 * is recognized as current, so such a copy is never restored over it).
 */
export class MessageSenderMarksMigration implements AppDataMigrationDefinition {
  readonly id = MESSAGE_SENDER_MARKS_MIGRATION_ID;
  readonly displayName = "Conversation rows name who wrote each message";
  readonly description = "Shows stored delegation work packets as New task notices and stored peer owner messages as that owner's.";
  readonly requiredOnStartup = true;
  readonly executionPolicy = "STARTUP_ONLY" as const;
  readonly prerequisiteMigrationIds = MESSAGE_SENDER_MARKS_PREREQUISITES;

  constructor(private readonly appDataDir: string, private readonly memoryDir: string) {}

  private get backupRoot(): string {
    return path.join(this.appDataDir, "app-data-migration-backups", this.id);
  }

  async execute(): Promise<AppDataMigrationExecutionResult> {
    const details: AppDataMigrationItemDetail[] = [];
    const unparseable: string[] = [];
    let scanned = 0, migrated = 0, skipped = 0, failed = 0, packets = 0, peerMessages = 0, keptBackups = 0;
    for (const filePath of await listSenderTraceFiles(this.memoryDir)) {
      scanned += 1;
      const relative = path.relative(this.memoryDir, filePath);
      // A temporary file an interrupted attempt left beside this one (its rename never happened) goes.
      await fs.rm(path.join(path.dirname(filePath), `.${path.basename(filePath)}.${this.id}.tmp`), { force: true });
      try {
        const outcome = await this.convertFile(filePath);
        if (outcome.kind === "converted") {
          migrated += 1; packets += outcome.packets; peerMessages += outcome.peerMessages;
          details.push({ itemId: relative, filePath, status: "MIGRATED",
            message: `${outcome.packets} work packet(s) as New task notices, ${outcome.peerMessages} peer owner message(s) marked` });
        } else if (outcome.kind === "unparseable") {
          skipped += 1;
          if (unparseable.length < WARNING_EXAMPLES) unparseable.push(`${relative} (${outcome.reason})`);
          details.push({ itemId: relative, filePath, status: "SKIPPED", message: `left unchanged: ${outcome.reason}` });
        } else {
          skipped += 1;
        }
      } catch (error) {
        failed += 1;
        if (error instanceof BackupKeptError) keptBackups += 1;
        details.push({ itemId: relative, filePath, status: "FAILED", message: message(error) });
      }
    }
    const unparseableCount = details.filter((detail) => detail.status === "SKIPPED").length;
    if (unparseableCount > 0) {
      details.push({ itemId: "PRESERVED_UNPARSEABLE", status: "SKIPPED",
        message: `${unparseableCount} trace file(s) that cannot be parsed were left as they are (examples: ${unparseable.join("; ")})` });
      console.warn(`${this.id}: ${unparseableCount} trace file(s) that cannot be parsed were left as they are.`, unparseable);
    }
    // Every converted file verified and its copy was deleted; a copy left by an interrupted attempt is of a file now
    // current. Only a copy whose restore failed is kept (it is that file's original).
    if (keptBackups === 0) {
      await fs.rm(this.backupRoot, { recursive: true, force: true });
      // The shared backups folder goes too when no other migration keeps anything in it.
      await fs.rmdir(path.dirname(this.backupRoot)).catch(() => undefined);
    }
    const status = failed > 0 ? "FAILED" : unparseableCount > 0 ? "SUCCEEDED_WITH_WARNINGS" : "SUCCEEDED";
    console.info(`${this.id}: ${scanned} trace file(s) scanned, ${migrated} converted (${packets} work packet(s), ${peerMessages} peer owner message(s)), ${failed} failed.`);
    return {
      status,
      summary: { scannedCount: scanned, migratedCount: migrated, skippedCount: skipped, failedCount: failed, details },
      errorMessage: failed > 0 ? `${failed} trace file(s) could not be converted and were restored; the next start retries them.` : null,
    };
  }

  private async convertFile(filePath: string): Promise<FileOutcome> {
    const original = await fs.readFile(filePath);
    const conversion = classifyTraceFile(original);
    if (conversion.kind !== "converted") return conversion;
    const backupPath = path.join(this.backupRoot, "memory", path.relative(this.memoryDir, filePath));
    await fs.mkdir(path.dirname(backupPath), { recursive: true });
    // A copy an interrupted attempt left is replaced: this file is unconverted again, so its current bytes are the original.
    await replaceAtomically(backupPath, original, this.id);
    try {
      await replaceAtomically(filePath, conversion.text, this.id);
      const written = await fs.readFile(filePath, "utf8");
      if (written !== conversion.text) throw new Error("the rewritten file does not read back as written");
    } catch (error) {
      await this.restore(filePath, backupPath, error);
      throw error;
    }
    await fs.rm(backupPath, { force: true });
    return { kind: "converted", packets: conversion.packets, peerMessages: conversion.peerMessages };
  }

  /** Puts the original back from its copy and checks it byte for byte; the copy is deleted only then. */
  private async restore(filePath: string, backupPath: string, cause: unknown): Promise<void> {
    try {
      const copy = await fs.readFile(backupPath);
      await replaceAtomically(filePath, copy, `${this.id}-restore`);
      if (!(await fs.readFile(filePath)).equals(copy)) throw new Error("the restored file does not match its copy");
      await fs.rm(backupPath, { force: true });
    } catch (restoreError) {
      throw new BackupKeptError(`${message(cause)}; restoring the original failed (${message(restoreError)}), its copy is kept at ${backupPath}`);
    }
  }
}

class BackupKeptError extends Error {}
