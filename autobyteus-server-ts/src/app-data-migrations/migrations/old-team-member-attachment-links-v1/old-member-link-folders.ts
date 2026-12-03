import fs from "node:fs/promises";
import path from "node:path";

/**
 * The run folders whose traces may still hold a Team member's old attachment link (autobyteus-708 R2-b, AR-003), by
 * exact place, as the folder that holds the trace proves the owner:
 * - `memory/agents/{runId}/` itself (K2): a run of its own, autobyteus-461's own run or an Org agent unit
 *   (autobyteus-29). Nothing below it is scanned.
 * - a Team member's folder (K1, K3): a folder under `memory/agent_teams/` that directly holds a raw trace file; its
 *   parent folder is its Team run, whose `team_run_execution_tree.json` names the members (a Team of its own, or a Team
 *   unit of an Org container: the same layout).
 * Never `memory/imports/` (Memory Sync's mirror) or `memory/agent_orgs/` (an Org container holds no member's trace).
 */
export type OldLinkOwnerFolder =
  | Readonly<{ kind: "own_run"; folder: string; runId: string }>
  | Readonly<{ kind: "team_member"; folder: string; teamFolder: string; teamRunId: string; agentRunId: string }>;

const RAW_TRACE_FILE = /^raw_traces_(active|\d{6,})\.jsonl$/;
/** A run folder's own subfolders: never a member folder, never a Team folder. */
const RUN_OWN_SUBFOLDERS = new Set(["raw_traces_archive", "context_files", "work_journal"]);

const entriesOf = async (directory: string) => fs.readdir(directory, { withFileTypes: true }).catch((error: unknown) => {
  if ((error as NodeJS.ErrnoException | null)?.code === "ENOENT") return [];
  throw error;
});

const ownRunFolders = async (memoryDir: string): Promise<OldLinkOwnerFolder[]> => {
  const root = path.join(memoryDir, "agents");
  return (await entriesOf(root)).filter((entry) => entry.isDirectory() && !entry.name.startsWith("."))
    .map((entry) => Object.freeze({ kind: "own_run" as const, folder: path.join(root, entry.name), runId: entry.name }));
};

const teamMemberFolders = async (memoryDir: string): Promise<OldLinkOwnerFolder[]> => {
  const found: OldLinkOwnerFolder[] = [];
  const walk = async (folder: string, isTopLevel: boolean): Promise<void> => {
    const entries = await entriesOf(folder);
    if (!isTopLevel && entries.some((entry) => entry.isFile() && RAW_TRACE_FILE.test(entry.name))) {
      const teamFolder = path.dirname(folder);
      found.push(Object.freeze({ kind: "team_member" as const, folder, teamFolder, teamRunId: path.basename(teamFolder),
        agentRunId: path.basename(folder) }));
      return;
    }
    for (const entry of entries) {
      if (entry.isDirectory() && !entry.name.startsWith(".") && !RUN_OWN_SUBFOLDERS.has(entry.name)) {
        await walk(path.join(folder, entry.name), false);
      }
    }
  };
  for (const entry of await entriesOf(path.join(memoryDir, "agent_teams"))) {
    if (entry.isDirectory() && !entry.name.startsWith(".")) await walk(path.join(memoryDir, "agent_teams", entry.name), true);
  }
  return found;
};

/** Every scanned folder: runs of their own first, then Team members, each in path order. */
export const listOldLinkOwnerFolders = async (memoryDir: string): Promise<OldLinkOwnerFolder[]> => [
  ...(await ownRunFolders(memoryDir)).sort((a, b) => a.folder.localeCompare(b.folder)),
  ...(await teamMemberFolders(memoryDir)).sort((a, b) => a.folder.localeCompare(b.folder)),
];
