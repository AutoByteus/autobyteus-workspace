import { checkShareable, FolderRefusal, type ProtectedPlaces } from "./computer-folder-refusals.js";
import { ComputerRefusal } from "./computer-refusal.js";

/**
 * The agent packages a new computer's node imports (copied in, never shared): each a folder `checkShareable` accepts,
 * else `COMPUTER_PACKAGE_INVALID`. Returns their real paths.
 */
export const resolveAgentPackages = async (given: readonly unknown[], places: ProtectedPlaces): Promise<string[]> => {
  const resolved: string[] = [];
  for (const folder of given) {
    try {
      resolved.push((await checkShareable(folder, places)).path);
    } catch (error) {
      throw new ComputerRefusal("COMPUTER_PACKAGE_INVALID",
        `The agent package ${String(folder)} cannot be used: ${error instanceof FolderRefusal ? error.message : String(error)}`);
    }
  }
  return resolved;
};
