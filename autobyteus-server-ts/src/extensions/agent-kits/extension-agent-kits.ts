/**
 * The Agent Kits (design DS-003, DS-004): what the extensions that are installed, on and readable give agents, held in
 * memory because a run's tools and skills are resolved synchronously. One frozen kit per extension: its declared tools
 * and the folders of its skills. All are read at the node's start, then one extension per change, one reload after
 * another, so another extension's swap in progress is never seen as a removal.
 */
import type { DeclaredAgentToolSnapshot } from "../../declared-agent-tools/declared-agent-tool.js";
import type { AgentKitRunKind, ExtensionAgentKit } from "../domain/extension-agent-kit.js";
import { errorMessage } from "../domain/extension-error.js";
import type { ExtensionManager } from "../services/extension-manager.js";

/** One tool an agent gets from a ticked extension. */
export type ExtensionKitTool = Readonly<{ extensionId: string; tool: DeclaredAgentToolSnapshot }>;
/** One skill folder an agent gets from a ticked extension. */
export type ExtensionSkillFolder = Readonly<{ extensionId: string; name: string; path: string }>;
/** A kit that was read again: whose it is, and the skill folders it had before and has now. */
export type ExtensionAgentKitChange = Readonly<{ extensionId: string; skillFolderPaths: readonly string[] }>;

/** What the rest of the node asks: the tools and skills of ticked extensions, and word of a change. */
export type ExtensionAgentKitSource = Readonly<{
  /**
   * The tools a run of this kind gets from the ticked extensions, in the order ticked, without those whose name is in
   * `taken` (the agent's own tools) or given by an extension ticked earlier.
   */
  toolsFor(extensionIds: readonly string[], taken: ReadonlySet<string>, run: AgentKitRunKind): readonly ExtensionKitTool[];
  skillFoldersFor(extensionIds: readonly string[], run: AgentKitRunKind): readonly ExtensionSkillFolder[];
  /** The tool as the extension declares it now; `null` when it gives none of that name. */
  tool(extensionId: string, name: string): DeclaredAgentToolSnapshot | null;
  /** Whether an application's run gets this extension's tools and skills; `false` when it gives nothing now. */
  servesApplications(extensionId: string): boolean;
  subscribe(listener: (change: ExtensionAgentKitChange) => void): () => void;
}>;

/** For a host without extensions (a standalone application host): nothing, and it never changes. */
export const NO_EXTENSION_AGENT_KITS: ExtensionAgentKitSource = Object.freeze({
  toolsFor: () => [],
  skillFoldersFor: () => [],
  tool: () => null,
  servesApplications: () => false,
  subscribe: () => () => undefined,
});

export const EXTENSION_AGENT_KITS_NOT_SET = "The extensions' agent kits are used before this server set them.";

type KitProvider = Pick<ExtensionManager, "installedIds" | "agentKitOf" | "onAgentKitMayHaveChanged">;

export class ExtensionAgentKits implements ExtensionAgentKitSource {
  private kits: Map<string, ExtensionAgentKit> | null = null;
  private readonly listeners = new Set<(change: ExtensionAgentKitChange) => void>();
  private reads: Promise<void> = Promise.resolve();
  private unfollow: (() => void) | null = null;

  /** Reads every kit and follows the manager's changes. Once, before any run can start. */
  load(manager: KitProvider): Promise<void> {
    if (this.unfollow) throw new Error("The extensions' agent kits are loaded once.");
    // Followed before the first read, so a change during it is read after it.
    this.unfollow = manager.onAgentKitMayHaveChanged((id) => this.inTurn(() => this.reload(manager, id)));
    return this.inTurn(async () => {
      const kits = new Map<string, ExtensionAgentKit>();
      for (const id of await manager.installedIds()) {
        try {
          const kit = await manager.agentKitOf(id);
          if (kit) kits.set(id, kit);
        } catch (error) {
          console.warn(`EXTENSION_AGENT_KIT_UNREAD: ${id}: ${errorMessage(error)}`);
        }
      }
      this.kits = kits;
    });
  }

  toolsFor(extensionIds: readonly string[], taken: ReadonlySet<string>, run: AgentKitRunKind): readonly ExtensionKitTool[] {
    const givenBy = new Map<string, string>();
    const tools: ExtensionKitTool[] = [];
    for (const { extensionId, kit } of this.kitsFor(extensionIds, run)) {
      for (const tool of kit.tools) {
        const { name } = tool.declaration;
        const holder = taken.has(name) ? "a tool of the agent's own" : givenBy.get(name);
        if (holder) {
          console.warn(`EXTENSION_TOOL_NAME_TAKEN: tool ${name} of extension ${extensionId} is left out: ${holder} has that name`);
          continue;
        }
        givenBy.set(name, `extension ${extensionId}`);
        tools.push({ extensionId, tool });
      }
    }
    return tools;
  }

  skillFoldersFor(extensionIds: readonly string[], run: AgentKitRunKind): readonly ExtensionSkillFolder[] {
    return this.kitsFor(extensionIds, run).flatMap(({ extensionId, kit }) =>
      kit.skillFolders.map((folder) => ({ extensionId, name: folder.name, path: folder.path })));
  }

  tool(extensionId: string, name: string): DeclaredAgentToolSnapshot | null {
    return this.loaded().get(extensionId)?.tools.find((tool) => tool.declaration.name === name) ?? null;
  }

  servesApplications(extensionId: string): boolean {
    return this.loaded().get(extensionId)?.servesApplications === true;
  }

  subscribe(listener: (change: ExtensionAgentKitChange) => void): () => void {
    this.listeners.add(listener);
    return () => { this.listeners.delete(listener); };
  }

  /** Stops following the manager; at the node's close. */
  release(): void {
    this.unfollow?.();
    this.listeners.clear();
  }

  /**
   * Reads one kit again and tells the subscribers, also when the new kit equals the earlier one: a kit holds only skill
   * folders, so an update that changes a skill's text leaves an equal kit. A read that fails keeps the earlier kit.
   */
  private async reload(manager: KitProvider, id: string): Promise<void> {
    const kit = await manager.agentKitOf(id);
    const kits = this.loaded();
    const before = kits.get(id);
    if (kit) kits.set(id, kit);
    else kits.delete(id);
    const skillFolderPaths = [...new Set([...before?.skillFolders ?? [], ...kit?.skillFolders ?? []].map((folder) => folder.path))];
    for (const listener of [...this.listeners]) {
      try {
        listener({ extensionId: id, skillFolderPaths });
      } catch (error) {
        console.warn(`EXTENSION_AGENT_KIT_LISTENER_FAILED: ${id}: ${errorMessage(error)}`);
      }
    }
  }

  /** The ticked extensions' kits a run of this kind gets, in the order ticked, each once. */
  private kitsFor(extensionIds: readonly string[], run: AgentKitRunKind): { extensionId: string; kit: ExtensionAgentKit }[] {
    const kits = this.loaded();
    return [...new Set(extensionIds)].flatMap((extensionId) => {
      const kit = kits.get(extensionId);
      return kit && (run === "general" || kit.servesApplications) ? [{ extensionId, kit }] : [];
    });
  }

  private inTurn(read: () => Promise<void>): Promise<void> {
    const next = this.reads.then(read);
    this.reads = next.catch(() => undefined);
    return next;
  }

  private loaded(): Map<string, ExtensionAgentKit> {
    if (!this.kits) throw new Error(EXTENSION_AGENT_KITS_NOT_SET);
    return this.kits;
  }
}
