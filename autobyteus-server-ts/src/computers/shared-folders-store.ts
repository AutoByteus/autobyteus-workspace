import { readFile } from "node:fs/promises";
import path from "node:path";
import { createServerLogger } from "../logging/server-app-logger.js";
import { writeJsonFile } from "../persistence/file/store-utils.js";
import { computerListsFolder, isFolderName } from "./computer-folders.js";

const logger = createServerLogger("computers.shared-folders");

/** A folder the user added to the Shared folders list (C-A): its name, its real path when added, its access. */
export type AddedFolder = Readonly<{ name: string; path: string; writable: boolean }>;

/** The stored list (C-A): AutoByteus-Shared's access and the added folders. */
export type SharedFoldersList = Readonly<{ sharedRoot: Readonly<{ writable: boolean }>; added: readonly AddedFolder[] }>;

export const DEFAULT_SHARED_FOLDERS: SharedFoldersList = Object.freeze({ sharedRoot: Object.freeze({ writable: false }), added: Object.freeze([]) });

const parseAdded = (value: unknown): AddedFolder | null => {
  if (!value || typeof value !== "object") return null;
  const row = value as Record<string, unknown>;
  if (!isFolderName(row.name) || typeof row.path !== "string" || !path.isAbsolute(row.path) || typeof row.writable !== "boolean") return null;
  return Object.freeze({ name: row.name, path: row.path, writable: row.writable });
};

/**
 * `<appData>/computer-lists/shared-folders.json` (C-A), outside every folder the engine's virtual machine can write; only
 * `SharedFolders` uses it. A missing file is the default list. An unreadable file is logged and read as the default list,
 * and is not rewritten until the user changes the list (DESIGN rule 7); an unreadable entry is logged and left out.
 */
export class SharedFoldersStore {
  private readonly filePath: string;

  constructor(appDataDir: string) {
    this.filePath = path.join(computerListsFolder(appDataDir), "shared-folders.json");
  }

  async read(): Promise<SharedFoldersList> {
    let raw: unknown;
    try {
      raw = JSON.parse(await readFile(this.filePath, "utf8"));
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
        logger.warn(`shared-folders.json cannot be read; the default list is used until the list changes: ${String(error)}`);
      }
      return DEFAULT_SHARED_FOLDERS;
    }
    const list = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
    const root = list.sharedRoot as Record<string, unknown> | undefined;
    const added: AddedFolder[] = [];
    (Array.isArray(list.added) ? list.added : []).forEach((row, index) => {
      const entry = parseAdded(row);
      if (entry) added.push(entry);
      else logger.warn(`Shared folder ${index} in shared-folders.json cannot be read; it is left out.`);
    });
    return Object.freeze({
      sharedRoot: Object.freeze({ writable: root?.writable === true }),
      added: Object.freeze(added),
    });
  }

  async write(list: SharedFoldersList): Promise<void> {
    await writeJsonFile(this.filePath, list);
  }
}
