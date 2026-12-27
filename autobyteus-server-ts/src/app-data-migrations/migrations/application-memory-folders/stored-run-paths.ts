import fs from "node:fs";
import path from "node:path";
import { folderNamesIn, isThere, RUN_FAMILIES } from "./memory-folders.js";

/**
 * Step 7 (D-9): the paths a moved run stores about itself. A run names some files by absolute path (the pictures in
 * its history, attached, received and changed files); those fields are corrected to the folder's new place. Words are
 * not: message text, tool calls and results, reasoning and the agent's documents stay as they are.
 */

/** Files a person or another node gave, the agent program's own folders and the work journals: never opened. */
const NEVER_OPENED: ReadonlySet<string> = new Set(["context_files", "received_files", "published_artifacts",
  "working_context_media", "agy-project", "agy-provider-diagnostics", "work_journal"]);
const RAW_TRACES_ARCHIVE = "raw_traces_archive";
const TEMPORARY_SUFFIX = ".moved-paths.tmp";

type Json = Record<PropertyKey, unknown>;
type PathOf = (value: unknown) => string | null;
/** A file that holds paths: one JSON value, or one a line, and which fields of a value are paths. */
export type StoredFile = Readonly<{ lines: boolean; correct: (value: Json, movedPathOf: PathOf) => boolean }>;

const object = (value: unknown): Json | null =>
  value && typeof value === "object" && !Array.isArray(value) ? value as Json : null;
const objects = (value: unknown): Json[] =>
  Array.isArray(value) ? value.map(object).filter((item): item is Json => item !== null) : [];

/** Corrects one field or list entry in place; says whether it changed. */
const correctField = (holder: Json, key: PropertyKey, movedPathOf: PathOf): boolean => {
  const moved = movedPathOf(holder[key]);
  if (moved === null) return false;
  holder[key] = moved;
  return true;
};
const correctList = (list: unknown, movedPathOf: PathOf): boolean =>
  Array.isArray(list) && list.map((_, index) => correctField(list as unknown as Json, index, movedPathOf)).includes(true);
const correctLists = (holder: Json | null, keys: readonly string[], movedPathOf: PathOf): boolean =>
  keys.map((key) => correctList(holder?.[key], movedPathOf)).includes(true);

const SNAPSHOT: StoredFile = {
  lines: false,
  correct: (snapshot, movedPathOf) => objects(snapshot.messages)
    .map((message) => correctLists(message, ["image_urls", "audio_urls", "video_urls"], movedPathOf)).includes(true),
};
const RAW_TRACES: StoredFile = {
  lines: true,
  correct: (trace, movedPathOf) => [
    correctLists(object(trace.media), ["images", "audio", "video"], movedPathOf),
    ...objects(trace.file_attachments).map((attachment) => correctField(attachment, "uri", movedPathOf)),
  ].includes(true),
};
const MESSAGES: StoredFile = { lines: true, correct: (message, movedPathOf) => correctList(message.referenceFiles, movedPathOf) };
const FILE_CHANGES: StoredFile = {
  lines: false,
  correct: (changes, movedPathOf) => objects(changes.entries).map((entry) => correctField(entry, "path", movedPathOf)).includes(true),
};

export const storedFileNamed = (name: string, inArchive: boolean): StoredFile | null => {
  if (inArchive) return name.endsWith(".jsonl") ? RAW_TRACES : null;
  if (name === "working_context_snapshot.json") return SNAPSHOT;
  if (name === "file_changes.json") return FILE_CHANGES;
  if (/^raw_traces_(active|\d+)\.jsonl$/.test(name)) return RAW_TRACES;
  return /^(team_)?communication_messages_.+\.jsonl$/.test(name) ? MESSAGES : null;
};

/**
 * Corrects paths into the moved folders, keyed `agents/<runId>`, `agent_teams/<teamRunId>` or `semantic/<name>` by
 * the place they had below `memoryDir`.
 */
export const storedPathCorrection = (memoryDir: string, movedFolders: ReadonlyMap<string, string>) => {
  const oldRoot = `${memoryDir.replaceAll("\\", "/").replace(/\/+$/, "")}/`;
  // The memory folder as JSON writes it (Windows: doubled backslashes) and with forward slashes (changed files).
  const needles = [JSON.stringify(memoryDir).slice(1, -1), oldRoot.slice(0, -1)].map((text) => Buffer.from(text));

  /** The value's new path when it names a moved folder by its old place (`\` counts as `/`), else null. */
  const movedPathOf: PathOf = (value) => {
    if (typeof value !== "string" || !value.replaceAll("\\", "/").startsWith(oldRoot)) return null;
    const [family = "", name = ""] = value.replaceAll("\\", "/").slice(oldRoot.length).split("/", 2);
    const folder = movedFolders.get(`${family}/${name}`);
    if (folder === undefined) return null;
    const backslashes = value.slice(0, oldRoot.length).includes("\\");
    return (backslashes ? folder.replaceAll("/", "\\") : folder.replaceAll("\\", "/"))
      + value.slice(oldRoot.length + family.length + 1 + name.length);
  };

  /**
   * The file's content with its paths corrected, or `content: null` when none changes. `notJson`: a part that names
   * the memory folder cannot be read. Unchanged lines stay byte for byte.
   */
  const correct = (file: StoredFile, content: Buffer): { content: Buffer | null; notJson: boolean } => {
    let notJson = false;
    const correctedText = (bytes: Buffer): string | null => {
      if (!needles.some((needle) => bytes.includes(needle))) return null;
      const text = bytes.toString("utf8");
      let value: Json | null;
      try {
        value = object(JSON.parse(text));
      } catch {
        notJson = true;
        return null;
      }
      if (!value || !file.correct(value, movedPathOf)) return null;
      const indent = file.lines ? undefined : /^\s*\{\r?\n([ \t]+)/.exec(text)?.[1];
      return JSON.stringify(value, null, indent) + (/\r?\n$/.exec(text)?.[0] ?? "");
    };
    if (!file.lines) {
      const corrected = correctedText(content);
      return { content: corrected === null ? null : Buffer.from(corrected), notJson };
    }
    const lines: Buffer[] = [];
    let changed = false;
    for (let start = 0, end = 0; start < content.length; start = end) {
      const newline = content.indexOf(0x0a, start);
      end = newline === -1 ? content.length : newline + 1;
      const line = content.subarray(start, end);
      const corrected = correctedText(line);
      changed ||= corrected !== null;
      lines.push(corrected === null ? line : Buffer.from(corrected));
    }
    return { content: changed ? Buffer.concat(lines) : null, notJson };
  };

  return { correct };
};

export type PathProblem = Readonly<{ path: string; reason: string }>;
export type CorrectedRun = Readonly<{
  runFolder: string;
  correctedFiles: number;
  /** What was left as it is, and why. */
  warnings: readonly PathProblem[];
  /** The first file that could not be written; the next start corrects the run again. */
  failure: PathProblem | null;
}>;

const message = (error: unknown): string => error instanceof Error ? error.message : String(error);

/** The files of a run folder that hold paths, Team members' folders included. No link is followed. */
const storedFilesIn = (folder: string, warnings: PathProblem[], inArchive = false): Array<[string, StoredFile]> => {
  let entries: fs.Dirent[];
  try {
    entries = fs.readdirSync(folder, { withFileTypes: true });
  } catch (error) {
    warnings.push({ path: folder, reason: `left as it is: the folder cannot be read (${message(error)})` });
    return [];
  }
  return entries.flatMap((entry): Array<[string, StoredFile]> => {
    const target = path.join(folder, entry.name);
    if (entry.isDirectory()) {
      return NEVER_OPENED.has(entry.name) ? [] : storedFilesIn(target, warnings, entry.name === RAW_TRACES_ARCHIVE);
    }
    const file = entry.isFile() ? storedFileNamed(entry.name, inArchive) : null;
    return file ? [[target, file]] : [];
  });
};

/** So that the rename itself survives a power cut; not every system lets a folder be synced. */
const syncFolder = (folder: string): void => {
  let descriptor: number | null = null;
  try {
    descriptor = fs.openSync(folder, "r");
    fs.fsyncSync(descriptor);
  } catch (error) {
    if (!["EPERM", "EISDIR", "EINVAL"].includes((error as NodeJS.ErrnoException).code ?? "")) throw error;
  } finally {
    if (descriptor !== null) fs.closeSync(descriptor);
  }
};

/** Replaces the file in one step, keeping its mode and modification time (the Memory page's last activity). */
const replaceKeepingTimes = (file: string, content: Buffer): void => {
  const { mode, atimeMs, mtimeMs } = fs.statSync(file);
  const temporary = `${file}${TEMPORARY_SUFFIX}`;
  fs.rmSync(temporary, { force: true });
  const descriptor = fs.openSync(temporary, "wx", mode & 0o777);
  try {
    fs.writeFileSync(descriptor, content);
    fs.fchmodSync(descriptor, mode & 0o777);
    fs.futimesSync(descriptor, atimeMs / 1000, mtimeMs / 1000);
    fs.fsyncSync(descriptor);
  } finally {
    fs.closeSync(descriptor);
  }
  fs.renameSync(temporary, file);
  syncFolder(path.dirname(file));
};

const correctRun = (runFolder: string, correction: ReturnType<typeof storedPathCorrection>): CorrectedRun => {
  const warnings: PathProblem[] = [];
  let correctedFiles = 0;
  let failure: PathProblem | null = null;
  for (const [file, stored] of storedFilesIn(runFolder, warnings)) {
    let corrected: Buffer | null;
    try {
      const result = correction.correct(stored, fs.readFileSync(file));
      if (result.notJson) warnings.push({ path: file, reason: "left as it is: a part that names the old memory folder is not JSON" });
      corrected = result.content;
    } catch (error) {
      warnings.push({ path: file, reason: `left as it is: it cannot be read (${message(error)})` });
      continue;
    }
    if (!corrected) continue;
    try {
      replaceKeepingTimes(file, corrected);
      if (correction.correct(stored, fs.readFileSync(file)).content) throw new Error("it still names an old path");
      correctedFiles += 1;
    } catch (error) {
      failure ??= { path: file, reason: message(error) };
    }
  }
  return { runFolder, correctedFiles, warnings, failure };
};

/**
 * Corrects the stored paths of every run in the applications' memory folders; returns the runs where something
 * happened. The moved folders are found on disk, so an attempt that stopped after the renames is finished here: each
 * run folder of an application's home, and each semantic folder there that the node's memory does not have.
 */
export const correctStoredRunPaths = (memoryDir: string, applicationMemoryDirs: readonly string[]): CorrectedRun[] => {
  const movedFolders = new Map<string, string>();
  const runFolders: string[] = [];
  for (const home of applicationMemoryDirs) {
    for (const family of RUN_FAMILIES) {
      for (const runId of folderNamesIn(path.join(home, family))) {
        const runFolder = path.join(home, family, runId);
        movedFolders.set(`${family}/${runId}`, runFolder);
        runFolders.push(runFolder);
      }
    }
    for (const name of folderNamesIn(path.join(home, "semantic"))) {
      if (!isThere(path.join(memoryDir, "semantic", name))) movedFolders.set(`semantic/${name}`, path.join(home, "semantic", name));
    }
  }
  const correction = storedPathCorrection(memoryDir, movedFolders);
  return runFolders.map((runFolder) => correctRun(runFolder, correction))
    .filter((run) => run.correctedFiles > 0 || run.warnings.length > 0 || run.failure !== null);
};
