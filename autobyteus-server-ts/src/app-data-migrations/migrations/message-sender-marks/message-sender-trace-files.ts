import fs from "node:fs/promises";
import path from "node:path";

/**
 * The raw trace files `20261130_message_sender_marks` scans (design S-6, N-6): every `raw_traces*.jsonl` at any depth
 * under the memory folder, which covers standalone runs, Team and Org members, delegated runs in any released place,
 * archived segments in any released layout and the released active file names (`raw_traces.jsonl`,
 * `raw_traces_active.jsonl`). The conversion reads a file's content, not its place, so an earlier migration that moves
 * or renames trace files (and may finish after this one) moves converted content. Never `memory/imports/`: Memory
 * Sync's mirror of another node's runs, which that node converts and syncs.
 */
const RAW_TRACE_FILE = /^raw_traces.*\.jsonl$/;
const SKIPPED_TOP_LEVEL = new Set(["imports"]);
/** A run folder's own subfolders that never hold trace files. */
const NOT_TRACE_FOLDERS = new Set(["context_files", "work_journal"]);

const isMissing = (error: unknown): boolean => (error as NodeJS.ErrnoException | null)?.code === "ENOENT";

export const listSenderTraceFiles = async (memoryDir: string): Promise<string[]> => {
  const found: string[] = [];
  const walk = async (folder: string, topLevel: boolean): Promise<void> => {
    let entries;
    try { entries = await fs.readdir(folder, { withFileTypes: true }); } catch (error) { if (isMissing(error)) return; throw error; }
    for (const entry of entries) {
      if (entry.name.startsWith(".")) continue;
      const full = path.join(folder, entry.name);
      if (entry.isDirectory()) {
        if ((topLevel && SKIPPED_TOP_LEVEL.has(entry.name)) || NOT_TRACE_FOLDERS.has(entry.name)) continue;
        await walk(full, false);
      } else if (entry.isFile() && RAW_TRACE_FILE.test(entry.name)) {
        found.push(full);
      }
    }
  };
  await walk(memoryDir, true);
  return found.sort();
};
