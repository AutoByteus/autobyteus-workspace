import type { AgentRun } from "../../agent-execution/domain/agent-run.js";
import type { AgentRunManager } from "../../agent-execution/services/agent-run-manager.js";
import { normalizeAgentApiStatus } from "../../agent-execution/domain/agent-status-payload.js";
import { parseBackgroundTaskUpdatedPayload } from "../../agent-execution/domain/agent-background-task.js";
import { AgentRunEventType } from "../../agent-execution/domain/agent-run-event.js";
import {
  TaskExecutionIdleShutdownSchedule,
  type IdleShutdownFireOutcome,
  type TaskExecutionIdleTimers,
} from "../../agent-collaboration/execution/task/task-execution-idle-shutdown-schedule.js";
import { resolveTaskExecutionIdleShutdownGraceMs } from "../../config/task-execution-idle-shutdown-setting.js";

/**
 * The idle schedule of a delegated run, local or started by a peer (autobyteus-461 DS-7, AC-013; it is `isDelegated`):
 * the run's own idle shutdown, never the user Stop. It maps the run's events to the one idle policy of delegated runs
 * (`TaskExecutionIdleShutdownSchedule`, autobyteus-725 C1): the run's status, and the end of a background task.
 * When the timer fires, the root runs `shutDownIfQuiet` inside its gate: the agent shuts down only when it is quiet and
 * the root's own children have no open work; the answer tells the schedule whether to arm again. The schedule outlives
 * an idle shutdown: the next inbound message restores the run with its conversation, and its watch starts it again.
 */
export class DelegatedRunIdleShutdown {
  private readonly schedule: TaskExecutionIdleShutdownSchedule;
  private watched: AgentRun | null = null;
  private unsubscribe: (() => void) | null = null;
  private disposed = false;

  constructor(private readonly options: Readonly<{
    agentRunId: string;
    agentRunManager: Pick<AgentRunManager, "tryPrepareAgentRunTerminationIfQuiescent">;
    /** Runs the fire-time check in the root's gate (no root-mediated input interleaves); a closed gate rejects. */
    runInGate<T>(operation: () => Promise<T>): Promise<T>;
    gracePeriodMs?: () => number;
    timers?: TaskExecutionIdleTimers;
  }>) {
    this.schedule = new TaskExecutionIdleShutdownSchedule({
      gracePeriodMs: options.gracePeriodMs ?? (() => resolveTaskExecutionIdleShutdownGraceMs()),
      onFire: () => options.runInGate(() => this.shutDownIfQuiet()),
      timers: options.timers,
    });
  }

  /** Follows the run's events from now on (idempotent per run instance); a fresh run starts the schedule. */
  watch(run: AgentRun): void {
    if (this.disposed || this.watched === run) return;
    this.unsubscribe?.();
    this.watched = run;
    this.schedule.start(this.reference);
    this.unsubscribe = run.subscribeToEvents((event) => {
      if (event.eventType === AgentRunEventType.AGENT_STATUS) {
        this.schedule.observeStatus(this.reference, this.options.agentRunId, normalizeAgentApiStatus(event.payload.status));
      } else if (event.eventType === AgentRunEventType.BACKGROUND_TASK_UPDATED
        && parseBackgroundTaskUpdatedPayload(event.payload).status !== "running") {
        this.schedule.observeTaskEnded(this.reference);
      }
    });
  }

  dispose(): void {
    this.disposed = true;
    this.schedule.dispose();
    this.unsubscribe?.();
    this.unsubscribe = null;
    this.watched = null;
  }

  private async shutDownIfQuiet(): Promise<IdleShutdownFireOutcome> {
    const run = this.watched;
    if (this.disposed || !run?.isActive()) return "not_applicable";
    const prepared = await this.options.agentRunManager.tryPrepareAgentRunTerminationIfQuiescent(run);
    if (!prepared) return "not_quiet";
    const result = await prepared.commit().finish();
    if (result.accepted) return "shut_down";
    console.warn(`Agent run '${this.options.agentRunId}' idle shutdown was not accepted: ${result.message ?? result.code ?? ""}`);
    return "failed";
  }

  private get reference() { return { agentRunId: this.options.agentRunId }; }
}
