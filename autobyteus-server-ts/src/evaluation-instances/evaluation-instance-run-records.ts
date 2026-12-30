import fs from "node:fs/promises";
import path from "node:path";
import { AgentMemoryLayout } from "../agent-memory/store/agent-memory-layout.js";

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

/** When something last happened in an evaluation instance, as its run records say it (autobyteus-927). */
export class EvaluationInstanceRunRecords {
  /** When a run record was last written; `0`: the instance has no run yet. */
  async newestChange(memoryFolder: string): Promise<number> {
    const layout = new AgentMemoryLayout(memoryFolder);
    const roots = (["agent", "agent_team", "agent_org"] as const).flatMap((kind) => layout.runRootDirPaths(kind));
    const times = await Promise.all(roots.map(newestFileChange));
    return times.reduce((newest, time) => Math.max(newest, time), 0);
  }
}
