import { errorMessage } from "../domain/extension-error.js";
import type { LoadedServerPart } from "../server-parts/server-part-host.js";
import type { ExtensionLog } from "../storage/extension-log.js";

export type ExtensionStartDependencies = Readonly<{ loadedPart: (id: string) => Promise<LoadedServerPart>; log: ExtensionLog }>;

/**
 * The server parts' `start()`, each in the background (DS-006): which are starting, and why one failed.
 *
 * autobyteus-945: an extension that is on counts as starting until this node has tried to start it. The node answers
 * requests from before that (its control socket opens before it listens), and a part not yet started says it is turned
 * off.
 */
export class ExtensionStarts {
  private readonly failures = new Map<string, string>();
  /** A running `start()`; a later on/off or update replaces or deletes its token, so its late result is ignored. */
  private readonly tokens = new Map<string, number>();
  private readonly tried = new Set<string>();
  private counter = 0;
  /** The pass over the extensions that were on when the node started is over. */
  private passed = false;

  constructor(private readonly deps: ExtensionStartDependencies) {}

  start(id: string): void {
    const token = ++this.counter;
    this.tried.add(id);
    this.tokens.set(id, token);
    this.failures.delete(id);
    const current = () => this.tokens.get(id) === token;
    void (async () => {
      try {
        const part = await this.deps.loadedPart(id);
        // Turned off, removed, updated or stopped while the part loaded: its stop may already have run, so it is not
        // started after it (autobyteus-661 T-4 CR-001).
        if (!current() || !part.hasStart) return;
        this.deps.log.append(id, "start: starting");
        await part.start();
        if (current()) this.deps.log.append(id, "start: started");
      } catch (error) {
        if (!current()) return;
        this.failures.set(id, `Could not start: ${errorMessage(error)}`);
        this.deps.log.append(id, `start failed: ${errorMessage(error)}`);
      } finally {
        if (current()) this.tokens.delete(id);
      }
    })();
  }

  /** The node's one start of the extensions that are on, as `on` names them; one already tried is left as it is. */
  async startThoseOn(on: () => Promise<readonly string[]>): Promise<void> {
    try {
      for (const id of await on()) if (!this.tried.has(id)) this.start(id);
    } finally {
      // Also when `on` failed: no start will come any more.
      this.passed = true;
    }
  }

  isStarting(id: string, enabled: boolean): boolean {
    return this.tokens.has(id) || (enabled && !this.passed && !this.tried.has(id));
  }

  failureOf(id: string): string | null {
    return this.failures.get(id) ?? null;
  }

  clearFailure(id: string): void {
    this.failures.delete(id);
  }

  /** A start of `id` that still runs no longer counts (off, update, remove). */
  cancel(id: string): void {
    this.tokens.delete(id);
  }

  cancelAll(): void {
    this.tokens.clear();
  }
}
