import fs from "node:fs/promises";
import path from "node:path";
import {
  ContextFileRecordValidationError,
  listContextFileRecordSources,
  transformContextFileRecordLocators,
  type ContextFileRecordSource,
} from "../../frozen/server/context-files/services/context-file-record-locators.js";
import type {
  AppDataMigrationDefinition,
  AppDataMigrationExecutionResult,
  AppDataMigrationItemDetail,
} from "../../domain/app-data-migration-types.js";
import { convertOldMemberLink, mayHoldConvertibleLink } from "./old-member-link-conversion.js";
import { listOldLinkOwnerFolders, type OldLinkOwnerFolder } from "./old-member-link-folders.js";
import { readOwnRunKind, type OwnRunKind } from "./old-member-link-run-kind.js";
import { readTeamTreeMembers, type TeamTreeMembers } from "./old-member-link-team-tree.js";

export const OLD_TEAM_MEMBER_ATTACHMENT_LINKS_V1_MIGRATION_ID = "20261203_old_team_member_attachment_links_v1";

/**
 * The migrations that put run folders where this one proves their owners (K1–K3): a delegated run's own folder
 * (`20261017_task_agent_own_run_v1`, `20261111_delegated_runs_own_runs_v1`) and an Org's units (`20261122_…`). Until they
 * have succeeded, it waits, so no link is judged in a folder that is still to move. Every other earlier migration is
 * classified in `old-team-member-attachment-links-predecessors.ts`.
 */
export const OLD_TEAM_MEMBER_ATTACHMENT_LINKS_PREREQUISITES: readonly string[] = [
  "20261017_task_agent_own_run_v1",
  "20261111_delegated_runs_own_runs_v1",
  "20261122_agent_org_units_own_runs_v1",
];

/** A link left as it is: where it is in its file (`line N.media.images[i]`, `line N.file_attachments[i].uri`) and why. */
type Unprovable = Readonly<{ field: string; reason: string }>;
type FileOutcome =
  | Readonly<{ kind: "current"; unprovable: readonly Unprovable[] }>
  | Readonly<{ kind: "converted"; links: number; unprovable: readonly Unprovable[] }>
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
 * `20261203_old_team_member_attachment_links_v1` (autobyteus-708 R2-b; REQ-R2-2): a run trace that still holds a Team
 * member's old attachment link gets the link today's server serves for that file. `20260926` converted these links, but
 * an upgrade interrupted during it and restarted within its lease let `20261111_delegated_runs_own_runs_v1` reshape the
 * Team trees first, and `20260926`'s frozen reader then skipped them; this one reads today's folders and trees. It also
 * converts the Team-route link `20260926` gave a task run that `20261017_task_agent_own_run_v1` then moved to a run of its
 * own (K4, SR-006): today's server serves that route only for a run of the Team's tree. And an Org member's delegated run's
 * Org-route link (K5, SR-007): the v1.5.12 web stored it, and today's Org route does not serve a delegated run. An Org agent
 * unit's Org-route link is the form today's app writes and serves for it, and is never touched.
 *
 * Per trace file (the founder's rule, as `20261130_message_sender_marks`): a byte pre-check; the frozen locator
 * transform (only `media.*[]` and `file_attachments[].uri`; unchanged lines keep their bytes); a byte copy of the
 * original; an atomic rewrite; a re-read that must equal what was written; then the copy is deleted. A failed rewrite or
 * re-read restores the original from its copy and fails the attempt; the next start retries. A converted link no longer
 * matches, so a retry finds a converted file current, and a copy an interrupted attempt left is never restored over it:
 * it is replaced by the file's current bytes when the file still needs converting, and removed when the attempt ends.
 * A link it cannot prove stays as it is and is named (a `SKIPPED` detail with its reason; the attempt then succeeds
 * with warnings). A file that cannot be parsed is left exactly as it is.
 */
export class OldTeamMemberAttachmentLinksV1AppDataMigration implements AppDataMigrationDefinition {
  readonly id = OLD_TEAM_MEMBER_ATTACHMENT_LINKS_V1_MIGRATION_ID;
  readonly displayName = "Team members' old attachment links open their files again";
  readonly description = "Converts each attachment link left in a form today's server does not serve (a Team member's old link an interrupted upgrade left, a moved task run's Team-route link, or an Org member's delegated run's Org-route link) to the link served today, after a backup of the file.";
  readonly requiredOnStartup = true;
  readonly executionPolicy = "STARTUP_ONLY" as const;
  readonly prerequisiteMigrationIds = OLD_TEAM_MEMBER_ATTACHMENT_LINKS_PREREQUISITES;

  constructor(private readonly appDataDir: string, private readonly memoryDir: string) {}

  private get backupRoot(): string {
    return path.join(this.appDataDir, "app-data-migration-backups", this.id);
  }

  async execute(): Promise<AppDataMigrationExecutionResult> {
    const details: AppDataMigrationItemDetail[] = [];
    let scanned = 0, migrated = 0, skipped = 0, failed = 0, links = 0, unprovableCount = 0, unparseable = 0, keptBackups = 0;
    const trees = new Map<string, Promise<TeamTreeMembers>>();
    const treeOf = (owner: OldLinkOwnerFolder): Promise<TeamTreeMembers> | null => {
      if (owner.kind !== "team_member") return null;
      if (!trees.has(owner.teamFolder)) trees.set(owner.teamFolder, readTeamTreeMembers(owner.teamFolder));
      return trees.get(owner.teamFolder)!;
    };
    for (const owner of await listOldLinkOwnerFolders(this.memoryDir)) {
      const sources = await listContextFileRecordSources({ rootDirectories: [], agentDirectories: [owner.folder] });
      for (const source of sources) {
        scanned += 1;
        const relative = path.relative(this.memoryDir, source.filePath);
        // A temporary file an interrupted attempt left beside this one (its rename never happened) goes.
        await fs.rm(path.join(path.dirname(source.filePath), `.${path.basename(source.filePath)}.${this.id}.tmp`), { force: true });
        try {
          const outcome = await this.convertFile(owner, source, await treeOf(owner));
          if (outcome.kind === "unparseable") {
            skipped += 1; unparseable += 1;
            details.push({ itemId: relative, filePath: source.filePath, status: "SKIPPED", message: `left unchanged: ${outcome.reason}` });
            continue;
          }
          for (const { field, reason } of outcome.unprovable) {
            unprovableCount += 1;
            details.push({ itemId: `${relative} ${field}`, filePath: source.filePath, status: "SKIPPED", message: `left as it is: ${reason}` });
          }
          if (outcome.kind === "converted") {
            migrated += 1; links += outcome.links;
            details.push({ itemId: relative, filePath: source.filePath, status: "MIGRATED", message: `${outcome.links} link(s) converted to the form served today` });
          } else skipped += 1;
        } catch (error) {
          failed += 1;
          if (error instanceof BackupKeptError) keptBackups += 1;
          details.push({ itemId: relative, filePath: source.filePath, status: "FAILED", message: message(error) });
        }
      }
    }
    // Every converted file verified and its copy was deleted; a copy an interrupted attempt left is of a file now current.
    // Only a copy whose restore failed is kept (it is that file's original).
    if (keptBackups === 0) {
      await fs.rm(this.backupRoot, { recursive: true, force: true });
      // The shared backups folder goes too when no other migration keeps anything in it.
      await fs.rmdir(path.dirname(this.backupRoot)).catch(() => undefined);
    }
    if (unprovableCount > 0) console.warn(`${this.id}: ${unprovableCount} attachment link(s) cannot be proven and were left as they are.`);
    const status = failed > 0 ? "FAILED" : unprovableCount > 0 || unparseable > 0 ? "SUCCEEDED_WITH_WARNINGS" : "SUCCEEDED";
    console.info(`${this.id}: ${scanned} trace file(s) scanned, ${migrated} converted (${links} link(s)), ${unprovableCount} link(s) unprovable, ${failed} failed.`);
    return {
      status,
      summary: { scannedCount: scanned, migratedCount: migrated, skippedCount: skipped, failedCount: failed, details },
      errorMessage: failed > 0 ? `${failed} trace file(s) could not be converted and were restored; the next start retries them.` : null,
    };
  }

  private async convertFile(owner: OldLinkOwnerFolder, source: ContextFileRecordSource, tree: TeamTreeMembers | null): Promise<FileOutcome> {
    const original = await fs.readFile(source.filePath);
    // The byte pre-check: a file without these bytes holds no link this migration converts.
    if (!mayHoldConvertibleLink(original, owner)) return { kind: "current", unprovable: [] };
    const text = original.toString("utf8");
    const unprovable: Unprovable[] = [];
    let links = 0;
    // What a run of its own is (K5), read from its `run_metadata.json` once, only when one of its links needs it.
    let kind: OwnRunKind | null = null;
    const runKind = (): OwnRunKind => (kind ??= readOwnRunKind(owner.folder));
    let next: string;
    try {
      next = await transformContextFileRecordLocators(source, text, async (locator, field) => {
        const conversion = convertOldMemberLink(locator, owner, tree, runKind);
        if (conversion.kind === "converted") { links += 1; return conversion.target; }
        // The frozen transform names a field after its file (`<file>:line N.media…`); the detail names the file already.
        if (conversion.kind === "unprovable") unprovable.push({ field: field.startsWith(`${source.filePath}:`) ? field.slice(source.filePath.length + 1) : field, reason: conversion.reason });
        return locator;
      });
    } catch (error) {
      if (error instanceof ContextFileRecordValidationError) return { kind: "unparseable", reason: error.message };
      throw error;
    }
    if (next === text) return { kind: "current", unprovable };
    const backupPath = path.join(this.backupRoot, "memory", path.relative(this.memoryDir, source.filePath));
    await fs.mkdir(path.dirname(backupPath), { recursive: true });
    // A copy an interrupted attempt left is replaced: this file still needs converting, so its current bytes are the original.
    await replaceAtomically(backupPath, original, this.id);
    try {
      await replaceAtomically(source.filePath, next, this.id);
      const written = await fs.readFile(source.filePath, "utf8");
      if (written !== next) throw new Error("the rewritten file does not read back as written");
    } catch (error) {
      await this.restore(source.filePath, backupPath, error);
      throw error;
    }
    await fs.rm(backupPath, { force: true });
    return { kind: "converted", links, unprovable };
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
