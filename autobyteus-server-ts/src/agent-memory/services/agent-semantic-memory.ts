import fs from "node:fs/promises";
import path from "node:path";
import { appConfigProvider } from "../../config/app-config-provider.js";
import { definitionIdOfFolderName } from "../store/definition-folder-name.js";
import { memoryHomesOf, type MemoryHome, type MemoryHomes } from "../store/memory-homes.js";
import { memoryHomeRule } from "./memory-home-rule.js";

/**
 * The two semantic memory folders a run is told about and may use: its agent's own, and the global one of the run's
 * memory home. A null folder could not be prepared for this run and was logged (`SEMANTIC_MEMORY_PREPARE_FAILED`,
 * DEC-015); the run starts without it. Null never means "this agent has no semantic memory": every agent has one (N-14).
 */
export type RunSemanticMemoryFolders = Readonly<{
  agentFolder: string | null;
  globalFolder: string | null;
  /** Who the folders are shared by: the node's memory, or one application's. */
  sharedIn: "node" | "application";
}>;

/** The prepared folders of a run, for a runtime's access list (Claude's additional directories, Codex's writable roots). */
export const preparedSemanticMemoryFolders = (folders: RunSemanticMemoryFolders): string[] =>
  [folders.agentFolder, folders.globalFolder].filter((folder): folder is string => folder !== null);

/** A semantic memory folder as the Memory page shows it; reading it never creates it. */
export type SemanticMemoryFolderState = Readonly<{ folderPath: string; exists: boolean; isEmpty: boolean }>;

const isNotFound = (error: unknown): boolean => (error as NodeJS.ErrnoException | null)?.code === "ENOENT";

/**
 * Semantic memory (autobyteus-554): every agent definition has its own folder of reusable knowledge, shared by every
 * run of the definition (standalone, team member, delegated copy) in every Project, and each memory home has one global
 * folder shared by every agent of the home. The node's runs use the platform's home; an application's use its own.
 * What the folders hold is the agents' own: the system creates them for a run and never deletes or rewrites what is in
 * them.
 */
export class AgentSemanticMemory {
  private homes: MemoryHomes | null;

  /** `memoryDir`: the server's memory folder; read from the app config on first use when absent. */
  constructor(options: { memoryDir?: string } = {}) {
    this.homes = options.memoryDir ? memoryHomesOf(options.memoryDir) : null;
  }

  /**
   * The absolute semantic memory folder of an agent definition outside any run: in its application's home when the
   * definition belongs to one, else in the platform's. Creates no folder.
   */
  folderOf(agentDefinitionId: string): string {
    return memoryHomeRule().homeOfDefinition(this.memoryHomes(), agentDefinitionId).agentSemanticDir(agentDefinitionId);
  }

  /** A home's absolute global semantic memory folder; the platform's when none is given. Touches no files. */
  globalFolder(home: MemoryHome = this.memoryHomes().platform): string {
    return home.globalSemanticDir();
  }

  /**
   * The agents' semantic memory folders that exist in a home (the platform's when none is given), sorted: the direct
   * folders under its `semantic/`, whoever made them. A link is not followed. Creates nothing.
   */
  async agentFolders(home: MemoryHome = this.memoryHomes().platform): Promise<string[]> {
    const root = home.semanticRootDir();
    try {
      const entries = await fs.readdir(root, { withFileTypes: true });
      return entries.filter((entry) => entry.isDirectory()).map((entry) => path.join(root, entry.name)).sort();
    } catch (error) {
      if (isNotFound(error)) return [];
      throw error;
    }
  }

  /** The definition ID an agent's folder is named from, or null when its name does not say it (`agentFolders`). */
  definitionIdOf(folder: string): string | null {
    return definitionIdOfFolderName(path.basename(folder));
  }

  /**
   * For a run being prepared, in the home the run's memory folder is in: the agent's own and the global folder, each
   * created when missing, independently. Memory is auxiliary to a run (DEC-015): a folder that cannot be prepared is
   * logged and returned as null, and the run starts.
   */
  async prepareForRun(run: { agentDefinitionId: string; memoryDir: string | null }): Promise<RunSemanticMemoryFolders> {
    const home = run.memoryDir ? this.memoryHomes().ofPath(run.memoryDir) : null;
    const homeOfRun = (): MemoryHome => {
      if (!home) throw new Error(`The run's memory folder is in no memory home: ${run.memoryDir}`);
      return home;
    };
    const [agentFolder, globalFolder] = await Promise.all([
      prepared(run.agentDefinitionId, "agent", () => homeOfRun().agentSemanticDir(run.agentDefinitionId)),
      prepared(run.agentDefinitionId, "global", () => homeOfRun().globalSemanticDir()),
    ]);
    return { agentFolder, globalFolder, sharedIn: home?.applicationFolderName ? "application" : "node" };
  }

  /** An agent's folder for the Memory page: whether it exists and holds anything. Never creates it. */
  async folderState(agentDefinitionId: string): Promise<SemanticMemoryFolderState> {
    return stateOf(this.folderOf(agentDefinitionId));
  }

  /** The node's global folder for the Memory page. Never creates it. */
  async globalFolderState(): Promise<SemanticMemoryFolderState> {
    return stateOf(this.globalFolder());
  }

  private memoryHomes(): MemoryHomes {
    return (this.homes ??= memoryHomesOf(appConfigProvider.config.getMemoryDir()));
  }
}

/** One folder created for a run, or null with `SEMANTIC_MEMORY_PREPARE_FAILED` logged when its path or creation fails. */
const prepared = async (definitionId: string, folder: "agent" | "global", pathOf: () => string): Promise<string | null> => {
  try {
    const folderPath = pathOf();
    await fs.mkdir(folderPath, { recursive: true });
    return folderPath;
  } catch (error) {
    console.warn("SEMANTIC_MEMORY_PREPARE_FAILED", { definitionId, folder, reason: error instanceof Error ? error.message : String(error) });
    return null;
  }
};

const stateOf = async (folderPath: string): Promise<SemanticMemoryFolderState> => {
  try {
    const entries = await fs.readdir(folderPath);
    return { folderPath, exists: true, isEmpty: entries.length === 0 };
  } catch (error) {
    if (isNotFound(error)) return { folderPath, exists: false, isEmpty: true };
    throw error;
  }
};

let defaultSemanticMemory: AgentSemanticMemory | null = null;

/** The process instance, over the server's memory folder. */
export const getAgentSemanticMemory = (): AgentSemanticMemory => (defaultSemanticMemory ??= new AgentSemanticMemory());
