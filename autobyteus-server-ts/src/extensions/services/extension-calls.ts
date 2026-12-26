import { isExtensionId } from "../domain/extension-description.js";
import { ExtensionError, errorMessage } from "../domain/extension-error.js";
import type {
  LoadedServerPart, OwnNodeRef, ServerPartActionInput, ServerPartStreamAnswer, ServerPartToolInput,
} from "../server-parts/server-part-host.js";
import type { ExtensionLog } from "../storage/extension-log.js";

export type ExtensionCallsDependencies = Readonly<{
  /** Being installed, updated or removed now. */
  isBusy(id: string): boolean;
  isInstalled(id: string): Promise<boolean>;
  isOn(id: string): Promise<boolean>;
  loadedPart(id: string): Promise<LoadedServerPart>;
  log: ExtensionLog;
}>;

/**
 * Whether a call reaches an extension's server part (contract §6), and the call itself: an action of its page or of
 * another part of the node, a tool an agent calls (contract 8), and a question or stream of the same extension on an own node (contract 5). The extension
 * must be installed, on and not busy, and the call one of its own. Its output is returned as the extension gave it.
 * `ExtensionManager` owns the lifecycle it asks about.
 */
export class ExtensionCalls {
  constructor(private readonly deps: ExtensionCallsDependencies) {}

  async call(id: string, action: string, input: ServerPartActionInput): Promise<unknown> {
    const part = await this.usablePart(id);
    if (!part.hasAction(action)) throw new ExtensionError("UNKNOWN_ACTION", `${id} has no action ${action}.`);
    return this.run(id, action, () => part.call(action, input));
  }

  /** One tool call of an agent's run, under the same gate as an action. */
  async callAgentTool(id: string, name: string, input: ServerPartToolInput): Promise<unknown> {
    const part = await this.usablePart(id);
    return this.run(id, `tool ${name}`, () => part.callAgentTool(name, input));
  }

  /** Whether a call reaches the extension now; throws the reason when not. */
  async usable(id: string): Promise<void> {
    await this.usablePart(id);
  }

  async askFromOwnNode(id: string, from: OwnNodeRef, input: unknown): Promise<unknown> {
    const part = await this.partForOwnNodes(id);
    return this.run(id, "a question from another node", () => part.askFromOwnNode(from, input));
  }

  async openFromOwnNode(id: string, from: OwnNodeRef, input: unknown): Promise<ServerPartStreamAnswer> {
    const part = await this.partForOwnNodes(id);
    return this.run(id, "a stream from another node", () => part.openFromOwnNode(from, input));
  }

  private async partForOwnNodes(id: string): Promise<LoadedServerPart> {
    const part = await this.usablePart(id);
    if (!part.takesOwnNodes) throw new ExtensionError("EXTENSION_NOT_INSTALLED", `${id} takes no calls from other nodes.`);
    return part;
  }

  private async usablePart(id: string): Promise<LoadedServerPart> {
    if (!isExtensionId(id)) throw new ExtensionError("EXTENSION_NOT_INSTALLED", `${id} is not installed on this node.`);
    if (this.deps.isBusy(id)) throw new ExtensionError("EXTENSION_BUSY", `${id} is being installed, updated or removed.`);
    if (!(await this.deps.isInstalled(id))) throw new ExtensionError("EXTENSION_NOT_INSTALLED", `${id} is not installed on this node.`);
    if (!(await this.deps.isOn(id))) throw new ExtensionError("EXTENSION_OFF", `${id} is turned off on this node.`);
    try {
      return await this.deps.loadedPart(id);
    } catch (error) {
      throw new ExtensionError("ACTION_FAILED", errorMessage(error));
    }
  }

  private async run<T>(id: string, what: string, call: () => Promise<T>): Promise<T> {
    try {
      return await call();
    } catch (error) {
      this.deps.log.append(id, `${what} failed: ${errorMessage(error)}`);
      throw new ExtensionError("ACTION_FAILED", errorMessage(error));
    }
  }
}
