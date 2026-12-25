import type { AgentRunEventType } from "../../agent-execution/domain/agent-run-event.js";
import type { AgentRun } from "../../agent-execution/domain/agent-run.js";
import type { AgentRunPlatformNoticeSource } from "../../agent-execution/domain/agent-run-platform-notices.js";

/** One event of an agent run on this node: the time the run stamped on it, and what it is. */
export type AgentRunActivityListener = (agentRunId: string, occurredAt: number, eventType: AgentRunEventType) => void;

/**
 * Every agent run's activity on this node (autobyteus-688 C-8): each of its events, with the time `AgentRun` stamps on
 * it, for `RunStatusService`, which tells each held run's last activity, and `RunUsageFeed`. It follows runs from their publication to their
 * release, as a run-lifecycle observer in the node's notice slot; it hands over no notice.
 */
export class AgentRunActivity implements AgentRunPlatformNoticeSource {
  private readonly runs = new Map<string, Readonly<{ run: AgentRun; off: () => void }>>();
  private readonly listeners = new Set<AgentRunActivityListener>();

  takePreface(): Promise<null> { return Promise.resolve(null); }
  prefaceDelivered(): void { /* hands over no notice */ }
  prefaceReturned(): void { /* hands over no notice */ }

  runPublished(run: AgentRun): void {
    this.runs.get(run.runId)?.off();
    this.runs.set(run.runId, { run, off: run.subscribeToEvents((event) => {
      if (event.occurredAt === undefined) return;
      for (const listener of [...this.listeners]) {
        try { listener(run.runId, event.occurredAt, event.eventType); }
        catch (error) { console.warn(`Agent run '${run.runId}': its activity was not told: ${String(error)}`); }
      }
    }) });
  }

  /** A released run stops being followed; a later run of the same ID (a restore) keeps its own following. */
  runReleased(run: AgentRun): void {
    const followed = this.runs.get(run.runId);
    if (followed?.run !== run) return;
    followed.off();
    this.runs.delete(run.runId);
  }

  subscribe(listener: AgentRunActivityListener): () => void {
    this.listeners.add(listener);
    return () => { this.listeners.delete(listener); };
  }
}
