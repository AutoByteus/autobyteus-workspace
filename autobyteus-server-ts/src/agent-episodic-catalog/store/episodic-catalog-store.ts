import { randomBytes } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { definitionFolderName, definitionIdOfFolderName } from "../../agent-memory/store/definition-folder-name.js";
import type { MemoryHome } from "../../agent-memory/store/memory-homes.js";

export const EPISODIC_CATALOG_FILE_NAME = "catalog.md";
export const EPISODIC_INDEX_FILE_NAME = "index.md";

export const episodicCatalogFileOf = (home: MemoryHome, agentDefinitionId: string): string =>
  path.join(home.agentEpisodicDir(agentDefinitionId), EPISODIC_CATALOG_FILE_NAME);

/**
 * The files under a memory home's `episodic/` (contract §1), the only place the episodic catalog writes. A file is
 * written only when its content differs from the one on disk, and then whole: a temporary file renamed over it.
 */
export class EpisodicCatalogStore {
  /** An agent definition's folder name under `episodic/` (the definition folder name, as its semantic folder). */
  folderNameOf(agentDefinitionId: string): string {
    return definitionFolderName(agentDefinitionId);
  }

  /**
   * The agent definitions that already have an episodic folder in a home, decoded from the folder names: a name counts
   * only when the naming rule gives it back for the decoded ID. A shortened name (an ID too long for one name,
   * `<prefix>#<hash>`) cannot be decoded to its ID and is skipped here; the start pass reaches it through the
   * definitions it discovers. A folder whose name is not a definition folder name is not a catalog folder and is left
   * alone.
   */
  async listCatalogDefinitionIds(home: MemoryHome): Promise<string[]> {
    const entries = await fs.readdir(home.episodicRootDir(), { withFileTypes: true }).catch(() => []);
    const ids: string[] = [];
    for (const entry of entries) {
      if (!entry.isDirectory()) continue;
      const id = definitionIdOfFolderName(entry.name);
      if (id !== null && this.isFolderNameOf(id, entry.name)) ids.push(id);
    }
    return ids.sort();
  }

  /** Writes an agent's `catalog.md` in a home when its content changed; true when it was written. */
  writeCatalog(home: MemoryHome, agentDefinitionId: string, markdown: string): Promise<boolean> {
    return this.writeIfChanged(episodicCatalogFileOf(home, agentDefinitionId), markdown);
  }

  /** Writes a home's `index.md` when its content changed; true when it was written. */
  writeIndex(home: MemoryHome, markdown: string): Promise<boolean> {
    return this.writeIfChanged(path.join(home.episodicRootDir(), EPISODIC_INDEX_FILE_NAME), markdown);
  }

  /** Whether `name` is the definition folder name of `id`; an ID the rule refuses (blank, say) has none. */
  private isFolderNameOf(id: string, name: string): boolean {
    try {
      return this.folderNameOf(id) === name;
    } catch {
      return false;
    }
  }

  private async writeIfChanged(filePath: string, content: string): Promise<boolean> {
    const current = await fs.readFile(filePath, "utf-8").catch(() => null);
    if (current === content) return false;
    await fs.mkdir(path.dirname(filePath), { recursive: true });
    const tempPath = `${filePath}.${randomBytes(6).toString("hex")}.tmp`;
    try {
      await fs.writeFile(tempPath, content, "utf-8");
      await fs.rename(tempPath, filePath);
    } catch (error) {
      await fs.rm(tempPath, { force: true }).catch(() => undefined);
      throw error;
    }
    return true;
  }
}
