import { existsSync, type Dirent } from "node:fs";
import fs from "node:fs/promises";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { releasedApplicationStorageKey } from "../../frozen/application-folders/released-application-storage-key.js";
import { releasedFilesystemWorkspaceId } from "./frozen/released-filesystem-workspace-id.js";
import { applicationsRootOf, type ApplicationFolderRow } from "../../frozen/application-folders/application-folder-records.js";

/*
 * Step 6 of `20261204_application_short_folders` (autobyteus-732): every stored reference into a moved application
 * folder names the folder's new path. Idempotent: the moves come from record A and the frozen released name of each
 * ID, so a retry or a later start rewrites what is left, and a rewritten value no longer matches an old prefix.
 */

const BUSY_TIMEOUT_MS = 5000;
const REFERENCE_KEY = "workspaceRootPath";

/**
 * The run records and history indexes that hold a `workspaceRootPath`, in every shape a released version or an earlier
 * migration wrote (the retired `team_run_metadata.json` included): every source an earlier migration builds a run
 * record's workspace from is rewritten here too, so one finishing late copies new paths only (see the predecessors file).
 */
export const REFERENCE_FILE_NAMES: ReadonlySet<string> = new Set([
  "run_metadata.json",
  "team_run_execution_tree.json",
  "agent_org_run_execution_tree.json",
  "team_run_metadata.json",
  "run_history_index.json",
  "team_run_history_index.json",
  "agent_org_run_history_index.json",
]);
/** Never walked into: another node's imported memory (its paths are that node's) and run journals. */
const SKIPPED_FOLDERS = new Set(["imports", "work_journal"]);

export type FolderMove = Readonly<{ oldRoot: string; newRoot: string }>;

export type ReferenceOutcome = Readonly<{ filePath: string; status: "MIGRATED" | "SKIPPED" | "FAILED"; message: string }>;

/** One move per recorded app whose folder is no longer its released name. */
export const foldersMovedByRecords = (appDataDir: string, rows: readonly ApplicationFolderRow[]): FolderMove[] => rows
  .filter((row) => releasedApplicationStorageKey(row.applicationId) !== row.folderName)
  .map((row) => ({
    oldRoot: path.join(applicationsRootOf(appDataDir), releasedApplicationStorageKey(row.applicationId)),
    newRoot: path.join(applicationsRootOf(appDataDir), row.folderName),
  }));

/** The value with a moved folder's prefix replaced, or `null` when it is in no moved folder. */
export const movedPath = (value: string, moves: readonly FolderMove[]): string | null => {
  for (const move of moves) {
    if (value === move.oldRoot) return move.newRoot;
    if (value.startsWith(`${move.oldRoot}/`) || value.startsWith(`${move.oldRoot}\\`)) {
      return `${move.newRoot}${value.slice(move.oldRoot.length)}`;
    }
  }
  return null;
};

/** Rewrites every `workspaceRootPath` string at any depth, in place; the number rewritten. */
const rewriteReferences = (value: unknown, moves: readonly FolderMove[]): number => {
  if (Array.isArray(value)) return value.reduce((count: number, item) => count + rewriteReferences(item, moves), 0);
  if (!value || typeof value !== "object") return 0;
  let count = 0;
  const record = value as Record<string, unknown>;
  for (const [key, child] of Object.entries(record)) {
    if (key === REFERENCE_KEY && typeof child === "string") {
      const next = movedPath(child, moves);
      if (next !== null) {
        record[key] = next;
        count += 1;
      }
    } else {
      count += rewriteReferences(child, moves);
    }
  }
  return count;
};

const holdsOldPrefix = (text: string, moves: readonly FolderMove[]): boolean => {
  let found = false;
  JSON.parse(text, (key, child: unknown) => {
    if (key === REFERENCE_KEY && typeof child === "string" && movedPath(child, moves) !== null) found = true;
    return child;
  });
  return found;
};

const message = (error: unknown): string => error instanceof Error ? error.message : String(error);

/** A temporary file beside `filePath`, then a rename over it. */
const replaceAtomically = async (filePath: string, text: string, tag: string): Promise<void> => {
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

const listReferenceFiles = async (folder: string): Promise<string[]> => {
  let entries: Dirent[];
  try {
    entries = await fs.readdir(folder, { withFileTypes: true });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw error;
  }
  const files: string[] = [];
  for (const entry of entries) {
    const entryPath = path.join(folder, entry.name);
    if (entry.isDirectory() && !(SKIPPED_FOLDERS.has(entry.name))) files.push(...await listReferenceFiles(entryPath));
    else if (entry.isFile() && REFERENCE_FILE_NAMES.has(entry.name)) files.push(entryPath);
  }
  return files.sort();
};

/** Rewrites one JSON file when it holds a moved reference; re-reads it to check no old prefix is left. */
const rewriteJsonFile = async (filePath: string, moves: readonly FolderMove[], tag: string,
  rewrite: (parsed: unknown) => number): Promise<ReferenceOutcome | null> => {
  const original = await fs.readFile(filePath, "utf8");
  let parsed: unknown;
  try {
    parsed = JSON.parse(original);
  } catch (error) {
    return { filePath, status: "SKIPPED", message: `left unchanged: it cannot be parsed (${message(error)})` };
  }
  const count = rewrite(parsed);
  if (count === 0) return null;
  const text = `${JSON.stringify(parsed, null, 2)}${original.endsWith("\n") ? "\n" : ""}`;
  await replaceAtomically(filePath, text, tag);
  if (holdsOldPrefix(await fs.readFile(filePath, "utf8"), moves)) throw new Error("the rewritten file still holds an old folder path");
  return { filePath, status: "MIGRATED", message: `${count} folder path(s) rewritten` };
};

/** The run records and indexes under `memory/`. */
export const rewriteRunReferences = async (memoryDir: string, moves: readonly FolderMove[], tag: string): Promise<ReferenceOutcome[]> => {
  if (moves.length === 0) return [];
  const outcomes: ReferenceOutcome[] = [];
  for (const filePath of await listReferenceFiles(memoryDir)) {
    await fs.rm(path.join(path.dirname(filePath), `.${path.basename(filePath)}.${tag}.tmp`), { force: true });
    try {
      const outcome = await rewriteJsonFile(filePath, moves, tag, (parsed) => rewriteReferences(parsed, moves));
      if (outcome) outcomes.push(outcome);
    } catch (error) {
      outcomes.push({ filePath, status: "FAILED", message: message(error) });
    }
  }
  return outcomes;
};

/** `workspaces.json`: an entry in a moved folder is replaced by the entry for its new path (the released ID rule). */
export const rewriteWorkspaceRegistry = async (appDataDir: string, moves: readonly FolderMove[], tag: string): Promise<ReferenceOutcome | null> => {
  const filePath = path.join(appDataDir, "workspaces.json");
  if (moves.length === 0) return null;
  try {
    await fs.access(filePath);
  } catch {
    return null;
  }
  try {
    return await rewriteJsonFile(filePath, moves, tag, (parsed) => {
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("workspaces.json is not an object record");
      const registry = parsed as Record<string, unknown>;
      let count = 0;
      for (const [workspaceId, rootPath] of Object.entries(registry)) {
        const next = typeof rootPath === "string" ? movedPath(rootPath, moves) : null;
        if (next === null) continue;
        delete registry[workspaceId];
        registry[releasedFilesystemWorkspaceId(next)] = next;
        count += 1;
      }
      // The released file keeps its entries sorted by ID.
      const sorted = Object.fromEntries(Object.entries(registry).sort(([left], [right]) => left.localeCompare(right)));
      for (const key of Object.keys(registry)) delete registry[key];
      Object.assign(registry, sorted);
      return count;
    });
  } catch (error) {
    return { filePath, status: "FAILED", message: message(error) };
  }
};

/**
 * Each recorded app's saved launch overrides (`__autobyteus_resource_configurations.launch_profile_json`, in its
 * `db/platform.sqlite` at its current path): agent, team default and member `workspaceRootPath` values, one transaction
 * per app. A reference into another app's moved folder is rewritten too.
 */
export const rewriteLaunchOverrides = (appDataDir: string, rows: readonly ApplicationFolderRow[],
  moves: readonly FolderMove[]): ReferenceOutcome[] => {
  if (moves.length === 0) return [];
  const outcomes: ReferenceOutcome[] = [];
  for (const row of rows) {
    const databasePath = path.join(applicationsRootOf(appDataDir), row.folderName, "db", "platform.sqlite");
    if (!existsSync(databasePath)) continue;
    let db: DatabaseSync | null = null;
    try {
      db = new DatabaseSync(databasePath, { timeout: BUSY_TIMEOUT_MS });
      const hasTable = db.prepare(`SELECT 1 AS found FROM sqlite_master WHERE type = 'table' AND name = '__autobyteus_resource_configurations' LIMIT 1`).get();
      if (!hasTable) continue;
      const slots = db.prepare(`SELECT slot_key, launch_profile_json FROM __autobyteus_resource_configurations WHERE launch_profile_json IS NOT NULL`)
        .all() as Array<{ slot_key: string; launch_profile_json: string }>;
      const updates: Array<{ slotKey: string; json: string; count: number }> = [];
      for (const slot of slots) {
        let profile: unknown;
        try {
          profile = JSON.parse(slot.launch_profile_json);
        } catch {
          continue;
        }
        const count = rewriteReferences(profile, moves);
        if (count > 0) updates.push({ slotKey: slot.slot_key, json: JSON.stringify(profile), count });
      }
      if (updates.length === 0) continue;
      db.exec("BEGIN IMMEDIATE");
      try {
        const update = db.prepare(`UPDATE __autobyteus_resource_configurations SET launch_profile_json = ? WHERE slot_key = ?`);
        for (const entry of updates) update.run(entry.json, entry.slotKey);
        db.exec("COMMIT");
      } catch (error) {
        db.exec("ROLLBACK");
        throw error;
      }
      outcomes.push({ filePath: databasePath, status: "MIGRATED",
        message: `${updates.reduce((total, entry) => total + entry.count, 0)} saved launch folder(s) rewritten` });
    } catch (error) {
      outcomes.push({ filePath: databasePath, status: "FAILED", message: message(error) });
    } finally {
      db?.close();
    }
  }
  return outcomes;
};
