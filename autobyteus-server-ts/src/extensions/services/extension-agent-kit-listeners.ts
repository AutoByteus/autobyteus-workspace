import { errorMessage } from "../domain/extension-error.js";

export type AgentKitListener = (id: string) => Promise<void>;

/**
 * Those told after a change of what an extension gives agents. Each is awaited before the lifecycle step goes on; one
 * that fails is logged and the step goes on.
 */
export class ExtensionAgentKitListeners {
  private readonly listeners = new Set<AgentKitListener>();

  add(listener: AgentKitListener): () => void {
    this.listeners.add(listener);
    return () => { this.listeners.delete(listener); };
  }

  async tell(id: string): Promise<void> {
    for (const listener of [...this.listeners]) {
      await listener(id).catch((error) => console.warn(`EXTENSION_AGENT_KIT_LISTENER_FAILED: ${id}: ${errorMessage(error)}`));
    }
  }
}
