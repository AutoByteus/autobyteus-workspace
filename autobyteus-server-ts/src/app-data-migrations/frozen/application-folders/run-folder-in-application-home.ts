import fs from "node:fs";
import path from "node:path";

/**
 * The folder of a run that `20261227_application_memory_folders` moved out of the memory folder into an application's,
 * `applications/<folder>/memory/<family>/<runId>` beside it, or null. For earlier migrations that are run again
 * (autobyteus-978, D-8): a moved run is not a deleted run. On a data folder without application memory there is none.
 */
export const runFolderInApplicationHome = (memoryDir: string, family: "agents" | "agent_teams", runId: string): string | null => {
  if (!runId || runId === "." || runId === ".." || /[\\/]/.test(runId)) return null;
  const applicationsRoot = path.join(path.dirname(path.resolve(memoryDir)), "applications");
  let applications: fs.Dirent[];
  try {
    applications = fs.readdirSync(applicationsRoot, { withFileTypes: true });
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    if (code === "ENOENT" || code === "ENOTDIR") return null;
    throw error;
  }
  for (const application of applications) {
    const runFolder = path.join(applicationsRoot, application.name, "memory", family, runId);
    if (application.isDirectory() && fs.statSync(runFolder, { throwIfNoEntry: false })?.isDirectory()) return runFolder;
  }
  return null;
};
