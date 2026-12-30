import fs from "node:fs/promises";
import { memoryHomesOf, type MemoryHomes } from "../../agent-memory/store/memory-homes.js";
import { appConfigProvider } from "../../config/app-config-provider.js";
import { episodicCatalogFileOf } from "../store/episodic-catalog-store.js";

/** The catalog of the run's agent in the run's memory home; null when the agent has none there yet. */
export const episodicCatalogOfRun = async (
  run: { agentDefinitionId: string; memoryDir: string | null },
  homes?: MemoryHomes,
): Promise<string | null> => {
  if (!run.memoryDir) return null;
  try {
    const home = (homes ?? memoryHomesOf(appConfigProvider.config.getMemoryDir())).ofPath(run.memoryDir);
    if (!home) return null;
    const catalog = episodicCatalogFileOf(home, run.agentDefinitionId);
    if (!(await fs.stat(catalog)).isFile()) throw new Error(`Not a catalog file: ${catalog}`);
    return catalog;
  } catch (error) {
    if ((error as NodeJS.ErrnoException)?.code !== "ENOENT") {
      console.warn("EPISODIC_CATALOG_NOT_TOLD", {
        definitionId: run.agentDefinitionId,
        reason: error instanceof Error ? error.message : String(error),
      });
    }
    return null;
  }
};
