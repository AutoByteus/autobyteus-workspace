import fs from "node:fs";
import type { RunFamily } from "./memory-owner.js";

/** What the move and the correction of stored paths read of a memory home's folders. */

export const RUN_FAMILIES: readonly RunFamily[] = ["agents", "agent_teams"];

/** Whether anything is at the path, a link that leads nowhere included. */
export const isThere = (target: string): boolean => fs.lstatSync(target, { throwIfNoEntry: false }) !== undefined;

export const isFolder = (target: string): boolean => fs.lstatSync(target, { throwIfNoEntry: false })?.isDirectory() === true;

/** The names of a folder's direct folders, sorted; none when the folder is not there. */
export const folderNamesIn = (folder: string): string[] => {
  if (!isFolder(folder)) return [];
  return fs.readdirSync(folder, { withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => entry.name).sort();
};
