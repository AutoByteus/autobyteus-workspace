import fs from "node:fs/promises";
import path from "node:path";
import { AgentMemoryLayout } from "../agent-memory/store/agent-memory-layout.js";
import { AgentRunMetadataStore } from "../run-history/store/agent-run-metadata-store.js";
import { TeamRunExecutionTreeStore } from "../run-history/store/team-run-execution-tree-store.js";
import type { VendorChat } from "./vendor-chat-removal.js";

/**
 * What an evaluation instance's run records say (autobyteus-927): the chats its runs opened with a vendor and when they
 * last changed. Reads the files only, so it works after a restart too.
 */

const foldersIn = async (folder: string): Promise<string[]> => {
  try {
    return (await fs.readdir(folder, { withFileTypes: true })).filter((entry) => entry.isDirectory()).map((entry) => entry.name);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw error;
  }
};

/** The newest change time of the files below a folder, in epoch milliseconds; `0` when there are none. */
const newestFileChange = async (folder: string): Promise<number> => {
  let entries;
  try { entries = await fs.readdir(folder, { withFileTypes: true }); }
  catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return 0;
    throw error;
  }
  const times = await Promise.all(entries.map(async (entry) => {
    const below = path.join(folder, entry.name);
    if (entry.isDirectory()) return newestFileChange(below);
    // A file replaced while it is read has a newer one next to it.
    return fs.lstat(below).then((stat) => stat.mtimeMs, () => 0);
  }));
  return times.reduce((newest, time) => Math.max(newest, time), 0);
};

export class EvaluationInstanceRunRecords {
  /** Every vendor chat the instance's agents and team members have or had. */
  async chats(memoryFolder: string): Promise<VendorChat[]> {
    const layout = new AgentMemoryLayout(memoryFolder);
    const metadata = new AgentRunMetadataStore(memoryFolder);
    const trees = new TeamRunExecutionTreeStore();
    const chats: VendorChat[] = [];
    const add = (runtimeKind: string, chatId: string | null | undefined) => { if (chatId) chats.push({ runtimeKind, chatId }); };

    for (const root of layout.runRootDirPaths("agent")) {
      for (const runId of await foldersIn(root)) {
        const run = await metadata.readMetadata(runId);
        if (run) add(run.runtimeKind, run.platformAgentRunId);
      }
    }
    for (const root of layout.runRootDirPaths("agent_team")) {
      for (const teamRunId of await foldersIn(root)) {
        try {
          const tree = await trees.read(path.join(root, teamRunId), teamRunId);
          for (const member of [...(tree?.rootTeam.members ?? []), ...(tree?.rootTeam.formerMembers ?? [])]) {
            add(member.launchConfiguration.runtimeKind, member.platformAgentRunId);
          }
        } catch (error) {
          console.warn("EVALUATION_INSTANCE_TREE_UNREAD", { teamRunId, reason: String(error) });
        }
      }
    }
    return chats;
  }

  /** When a run record was last written; `0`: the instance has no run yet. */
  async newestChange(memoryFolder: string): Promise<number> {
    const layout = new AgentMemoryLayout(memoryFolder);
    const roots = (["agent", "agent_team", "agent_org"] as const).flatMap((kind) => layout.runRootDirPaths(kind));
    const times = await Promise.all(roots.map(newestFileChange));
    return times.reduce((newest, time) => Math.max(newest, time), 0);
  }
}
