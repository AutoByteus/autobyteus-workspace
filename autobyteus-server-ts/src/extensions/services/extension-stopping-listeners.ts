import type { ExtensionRole } from "../domain/extension-description.js";
import { errorMessage } from "../domain/extension-error.js";

/** How long the stop of a server part waits for each `onStopping` listener (autobyteus-770 DS-004 step 1). */
export const STOPPING_LISTENER_TIMEOUT_MS = 5_000;

/** An extension whose server part is about to be stopped by Off, Update, Remove or Install again (not at the node's stop). */
export type StoppingExtension = Readonly<{ id: string; provides: ExtensionRole | null }>;
export type StoppingListener = (stopping: StoppingExtension) => Promise<void> | void;

/**
 * The listeners told before a server part stops (autobyteus-770 SR-008): the extension is already marked busy or off,
 * so no new action reaches it. Each is awaited in turn, bounded; one that fails or runs over is logged and the stop
 * goes on.
 */
export class ExtensionStoppingListeners {
  private readonly listeners = new Set<StoppingListener>();

  add(listener: StoppingListener): () => void {
    this.listeners.add(listener);
    return () => { this.listeners.delete(listener); };
  }

  async tell(stopping: StoppingExtension): Promise<void> {
    for (const listener of [...this.listeners]) {
      let timer: NodeJS.Timeout | undefined;
      const overrun = new Promise<"overrun">((resolve) => { timer = setTimeout(() => resolve("overrun"), STOPPING_LISTENER_TIMEOUT_MS); });
      try {
        const outcome = await Promise.race([Promise.resolve().then(() => listener(stopping)).then(() => "done" as const), overrun]);
        if (outcome === "overrun") console.warn(`EXTENSION_STOPPING_LISTENER_OVERRUN: ${stopping.id}: not done after ${STOPPING_LISTENER_TIMEOUT_MS} ms; the stop goes on`);
      } catch (error) {
        console.warn(`EXTENSION_STOPPING_LISTENER_FAILED: ${stopping.id}: ${errorMessage(error)}`);
      } finally {
        clearTimeout(timer);
      }
    }
  }
}
