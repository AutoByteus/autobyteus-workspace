import { ComputerFolderError, isSharedFolderName, resolveGivenFolder, sharedFolderRoots, withinSharedRoots } from "./computer-folders.js";
import { ComputerRefusal } from "./computer-refusal.js";

/** A host folder an agent shares with a new computer, read-only, under its name. */
export type SharedFolder = Readonly<{ path: string; name: string }>;

type ProtectedFolders = Readonly<{ appDataDir: string; testVault: string | null }>;

/** The agent packages a new computer's node imports: each a folder `resolveGivenFolder` accepts, else `COMPUTER_PACKAGE_INVALID`. */
export const resolveAgentPackages = async (given: readonly unknown[], protectedFolders: ProtectedFolders): Promise<string[]> => {
  const resolved: string[] = [];
  for (const folder of given) {
    try {
      resolved.push(await resolveGivenFolder(folder, protectedFolders));
    } catch (error) {
      throw new ComputerRefusal("COMPUTER_PACKAGE_INVALID",
        `The agent package ${String(folder)} cannot be used: ${error instanceof ComputerFolderError ? error.message : String(error)}`);
    }
  }
  return resolved;
};

/**
 * A new computer's shared folders: valid, distinct names and folders `resolveGivenFolder` accepts, inside a shared-folder
 * root the engine's virtual machine sees (autobyteus-770), else `COMPUTER_SHARED_FOLDER_INVALID`.
 */
export const resolveSharedFolders = async (given: readonly SharedFolder[], protectedFolders: ProtectedFolders): Promise<SharedFolder[]> => {
  const names = new Set<string>();
  const resolved: SharedFolder[] = [];
  for (const folder of given) {
    const refuse = (reason: string) => new ComputerRefusal("COMPUTER_SHARED_FOLDER_INVALID", `The shared folder ${String(folder?.path)} cannot be used: ${reason}`);
    if (!isSharedFolderName(folder?.name)) throw refuse("its name must be 1 to 40 lower-case letters, digits or '-', starting with a letter or digit.");
    if (names.has(folder.name)) throw refuse(`the name '${folder.name}' is used twice.`);
    names.add(folder.name);
    let folderPath: string;
    try {
      folderPath = await resolveGivenFolder(folder.path, protectedFolders);
    } catch (error) {
      throw refuse(error instanceof ComputerFolderError ? error.message : String(error));
    }
    if (!withinSharedRoots(folderPath)) throw refuse(`it is outside the folders computers can share: ${sharedFolderRoots().join(", ")}.`);
    resolved.push(Object.freeze({ path: folderPath, name: folder.name }));
  }
  return resolved;
};
