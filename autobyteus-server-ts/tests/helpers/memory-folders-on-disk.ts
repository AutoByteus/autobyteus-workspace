import { existsSync, readdirSync } from "node:fs";
import path from "node:path";

/** A data folder's memory folders as they are on disk: the node's and every application's (autobyteus-978). */
export const memoryFoldersUnder = (dataDir: string): string[] => {
  const applications = path.join(dataDir, "applications");
  return [path.join(dataDir, "memory"), ...(existsSync(applications) ? readdirSync(applications) : [])
    .map((folder) => path.join(applications, folder, "memory")).filter((folder) => existsSync(folder))];
};

/** A run's folder, in whichever memory folder holds it; the node's when none does yet. */
export const runFolderUnder = (dataDir: string, family: "agents" | "agent_teams", runId: string): string =>
  memoryFoldersUnder(dataDir).map((memory) => path.join(memory, family, runId)).find((folder) => existsSync(folder))
    ?? path.join(dataDir, "memory", family, runId);
