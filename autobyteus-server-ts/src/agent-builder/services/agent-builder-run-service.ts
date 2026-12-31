import type { AgentBuilderRunRoot } from "../../run-history/domain/agent-builder-runs.js";
import type { AgentBuilderRunStore } from "../stores/agent-builder-run-store.js";

/**
 * The one owner of which top-level runs were started in the Agent Builder (autobyteus-927), and the only writer of the
 * file. It is read once, at composition, before any run is restored or listed. A run is recorded once, before its own
 * records; an entry whose run was never created (a failed creation) or was deleted matches nothing.
 */
export class AgentBuilderRunService {
  private readonly runIds = new Set<string>();

  constructor(private readonly store: AgentBuilderRunStore) {}

  async load(): Promise<void> {
    for (const run of await this.store.read()) this.runIds.add(run.runId);
  }

  async recordStart(run: AgentBuilderRunRoot): Promise<void> {
    if (this.runIds.has(run.runId)) return;
    await this.store.append(run);
    this.runIds.add(run.runId);
  }

  has(runId: string): boolean {
    return this.runIds.has(runId);
  }
}
