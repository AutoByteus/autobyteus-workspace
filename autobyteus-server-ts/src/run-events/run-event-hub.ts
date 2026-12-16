import type { RunEvent, RunEventKind } from "./run-event-types.js";

export type RunEventListener<K extends RunEventKind = RunEventKind> = (event: RunEvent<K>) => Promise<void>;

/** In-process only. Subscribers see live events in order; one failed listener never stops another. */
export class RunEventHub {
  private readonly listeners = new Map<RunEventKind, Set<RunEventListener>>();

  async publish(event: RunEvent): Promise<void> {
    console.info(`Run event ${event.kind} for agent run '${event.agentRunId}'`);
    for (const listener of [...this.listeners.get(event.kind) ?? []]) {
      try {
        await listener(event);
      } catch (error) {
        console.warn(`Run events: a ${event.kind} listener failed for agent run '${event.agentRunId}': ${String(error)}`);
      }
    }
  }

  subscribe<K extends RunEventKind>(kind: K, listener: RunEventListener<K>): () => void {
    const listeners = this.listeners.get(kind) ?? new Set<RunEventListener>();
    listeners.add(listener as RunEventListener);
    this.listeners.set(kind, listeners);
    return () => { listeners.delete(listener as RunEventListener); };
  }
}
