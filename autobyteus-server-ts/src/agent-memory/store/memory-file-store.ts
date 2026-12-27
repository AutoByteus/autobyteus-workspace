import fs from "node:fs";
import path from "node:path";
import {
  RAW_TRACES_ACTIVE_MEMORY_FILE_NAME,
} from "autobyteus-ts/memory/store/memory-file-names.js";
import { RunMemoryFileStore } from "autobyteus-ts/memory/store/run-memory-file-store.js";
import { RAW_TRACES_MANIFEST_FILE_NAME } from "autobyteus-ts/memory/store/raw-trace-archive-manifest.js";
import { AgentMemoryLayout } from "./agent-memory-layout.js";

const logger = {
  warn: (...args: unknown[]) => console.warn(...args),
};

export type FileInfo = {
  exists: true;
  mtime: number;
};

export type ActiveRawTraceSnapshot = {
  records: Array<Record<string, unknown>>;
  device: string | null;
  inode: string | null;
  manifestGeneration: string | null;
};

export class MemoryFileStore {
  private baseDir: string;
  /** Null when the run folders lie directly under `baseDir`. */
  private readonly layout: AgentMemoryLayout | null;
  private readonly warnOnMissingFiles: boolean;

  /**
   * `baseDir` is a memory folder, and the runs are its Agent runs, in every memory home; with `runRootSubdir: ""` it is
   * the folder that holds the run folders themselves.
   */
  constructor(
    baseDir: string,
    options: { runRootSubdir?: ""; warnOnMissingFiles?: boolean } = {},
  ) {
    this.baseDir = baseDir;
    this.layout = options.runRootSubdir === "" ? null : new AgentMemoryLayout(baseDir);
    this.warnOnMissingFiles = options.warnOnMissingFiles ?? true;
  }

  getRunDir(runId: string): string {
    return this.layout ? this.layout.getStandaloneRunDirPath(runId) : path.join(this.baseDir, runId);
  }

  listRunDirs(): string[] {
    const roots = this.layout ? this.layout.runRootDirPaths("agent") : [this.baseDir];
    return roots
      .filter((root) => fs.existsSync(root))
      .flatMap((root) => fs.readdirSync(root, { withFileTypes: true }))
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name)
      .sort();
  }

  getFileInfo(filePath: string): FileInfo | null {
    if (!fs.existsSync(filePath)) {
      return null;
    }
    const stat = fs.statSync(filePath);
    return { exists: true, mtime: stat.mtimeMs / 1000 };
  }

  readJson(filePath: string): Record<string, unknown> | null {
    if (!fs.existsSync(filePath)) {
      if (this.warnOnMissingFiles) {
        logger.warn(`Memory file missing: ${filePath}`);
      }
      return null;
    }
    try {
      const raw = fs.readFileSync(filePath, "utf-8");
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        return parsed as Record<string, unknown>;
      }
      return null;
    } catch (error) {
      logger.warn(`Failed to decode JSON file ${filePath}: ${String(error)}`);
      return null;
    }
  }

  readJsonl(
    filePath: string,
    limit?: number,
    options: { warnIfMissing?: boolean } = {},
  ): Array<Record<string, unknown>> {
    if (!fs.existsSync(filePath)) {
      if (this.warnOnMissingFiles && options.warnIfMissing !== false) {
        logger.warn(`Memory file missing: ${filePath}`);
      }
      return [];
    }
    const raw = fs.readFileSync(filePath, "utf-8");
    let lines = raw.split(/\r?\n/);
    if (limit && limit > 0 && lines.length > limit) {
      lines = lines.slice(-limit);
    }
    const records: Array<Record<string, unknown>> = [];
    for (const line of lines) {
      if (!line.trim()) {
        continue;
      }
      try {
        const record = JSON.parse(line);
        if (record && typeof record === "object" && !Array.isArray(record)) {
          records.push(record as Record<string, unknown>);
        }
      } catch (error) {
        logger.warn(`Skipping malformed JSONL line in ${filePath}: ${String(error)}`);
      }
    }
    return records;
  }

  readRawTracesActive(runId: string, limit?: number): Array<Record<string, unknown>> {
    const filePath = path.join(this.getRunDir(runId), RAW_TRACES_ACTIVE_MEMORY_FILE_NAME);
    return this.readJsonl(filePath, limit);
  }

  readRawTracesActiveSnapshot(runId: string): ActiveRawTraceSnapshot {
    const filePath = path.join(this.getRunDir(runId), RAW_TRACES_ACTIVE_MEMORY_FILE_NAME);
    if (!fs.existsSync(filePath)) {
      return { records: [], device: null, inode: null, manifestGeneration: this.readRawTraceManifestGeneration(runId) };
    }
    const fd = fs.openSync(filePath, "r");
    try {
      const stat = fs.fstatSync(fd);
      const raw = fs.readFileSync(fd, "utf8");
      const records: Array<Record<string, unknown>> = [];
      for (const line of raw.split(/\r?\n/)) {
        if (!line.trim()) continue;
        try {
          const record = JSON.parse(line);
          if (record && typeof record === "object" && !Array.isArray(record)) {
            records.push(record as Record<string, unknown>);
          }
        } catch (error) {
          logger.warn(`Skipping malformed JSONL line in ${filePath}: ${String(error)}`);
        }
      }
      return {
        records,
        device: Number.isFinite(stat.dev) ? String(stat.dev) : null,
        inode: Number.isFinite(stat.ino) ? String(stat.ino) : null,
        manifestGeneration: this.readRawTraceManifestGeneration(runId),
      };
    } finally {
      fs.closeSync(fd);
    }
  }

  /**
   * The records the chat is built from (autobyteus-316): the run's `runtime_switch` segments in index order, then the active
   * file. Segments of any other boundary (compaction) are not read: compaction deliberately shows only the records after it.
   * The device, inode and manifest generation are the active file's, as before, so a page cursor sees one generation. A run
   * that never switched reads the active file only.
   */
  readChatRawTraces(runId: string): ActiveRawTraceSnapshot {
    const active = this.readRawTracesActiveSnapshot(runId);
    const runFiles = new RunMemoryFileStore(this.getRunDir(runId));
    const earlier = runFiles.listCompleteRawTraceArchiveSegments()
      .filter((segment) => segment.boundary_type === "runtime_switch")
      .flatMap((segment) => runFiles.readCompleteRawTraceArchiveSegmentDictsByFileName(segment.file_name) ?? []);
    return earlier.length ? { ...active, records: [...earlier, ...active.records] } : active;
  }

  private readRawTraceManifestGeneration(runId: string): string | null {
    const manifest = this.readJson(path.join(this.getRunDir(runId), RAW_TRACES_MANIFEST_FILE_NAME));
    if (!manifest || !Array.isArray(manifest.segments)) return null;
    const completed = manifest.segments.filter((segment): segment is Record<string, unknown> => (
      Boolean(segment) && typeof segment === "object" && !Array.isArray(segment)
      && (segment as Record<string, unknown>).status === "complete"
    ));
    const latest = completed.at(-1);
    if (!latest) return null;
    const index = typeof latest.index === "number" ? latest.index : "";
    const boundary = typeof latest.boundary_key === "string" ? latest.boundary_key : "";
    return `${index}:${boundary}`;
  }

  readRawTracesArchive(runId: string, limit?: number): Array<Record<string, unknown>> {
    const records = new RunMemoryFileStore(this.getRunDir(runId)).readCompleteArchiveRawTraceDicts();
    return limit && limit > 0 ? records.slice(-limit) : records;
  }

  getRawTraceArchiveInfo(runId: string): FileInfo | null {
    return new RunMemoryFileStore(this.getRunDir(runId)).getRawTraceArchiveRevisionInfo();
  }

  readRawTraceCorpus(runId: string, limit?: number): Array<Record<string, unknown>> {
    return new RunMemoryFileStore(this.getRunDir(runId)).readCompleteRawTraceCorpusDicts(limit);
  }
}
