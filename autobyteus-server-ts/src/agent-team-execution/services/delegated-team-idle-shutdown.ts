import {
  TaskExecutionIdleShutdownSchedule,
  type IdleShutdownFireOutcome,
  type TaskExecutionIdleTimers,
} from "../../agent-collaboration/execution/task/task-execution-idle-shutdown-schedule.js";
import { resolveTaskExecutionIdleShutdownGraceMs } from "../../config/task-execution-idle-shutdown-setting.js";
import { normalizeAgentApiStatus } from "../../agent-execution/domain/agent-status-payload.js";
import { TeamRunEventSourceType, type TeamRunEvent } from "../domain/team-run-event.js";

/**
 * The idle schedule of a delegated Team run, local or started by a peer (autobyteus-461 DS-7, AC-013; it is
 * `isDelegated`; autobyteus-247 DS-004, AR-301): a quiet shutdown, never the user Stop. It maps every member's events
 * (each member by its run ID) to the one idle policy of delegated runs (`TaskExecutionIdleShutdownSchedule`,
 * autobyteus-725 C1): a member's status, and the end of a background task. It starts when the root opens, so a Team
 * never given work stops. On fire it asks the root for `shutDownIfQuiet()`, which decides in its gate with the Team's
 * own all-or-nothing quiescent preparation; its answer tells the schedule whether to arm again. The schedule is
 * disposed with the Team.
 */
export class DelegatedTeamIdleShutdown {
  private readonly schedule: TaskExecutionIdleShutdownSchedule;
  private readonly reference: Readonly<{ teamRunId: string }>;

  constructor(private readonly options: Readonly<{
    teamRunId: string;
    shutDownIfQuiet(): Promise<IdleShutdownFireOutcome>;
    gracePeriodMs?: () => number;
    timers?: TaskExecutionIdleTimers;
  }>) {
    this.reference = Object.freeze({ teamRunId: options.teamRunId });
    this.schedule = new TaskExecutionIdleShutdownSchedule({
      gracePeriodMs: options.gracePeriodMs ?? (() => resolveTaskExecutionIdleShutdownGraceMs()),
      onFire: () => options.shutDownIfQuiet(),
      timers: options.timers,
    });
    this.schedule.start(this.reference);
  }

  /** A root event: a member's status, or the end of a member's background task. */
  onRootEvent(event: TeamRunEvent): void {
    if (event.eventSourceType !== TeamRunEventSourceType.AGENT) return;
    if (event.payload.eventType === "AGENT_STATUS") {
      this.schedule.observeStatus(this.reference, event.execution.agentRunId, normalizeAgentApiStatus(event.payload.details.status));
    } else if (event.payload.eventType === "BACKGROUND_TASK_UPDATED" && event.payload.details.status !== "running") {
      this.schedule.observeTaskEnded(this.reference);
    }
  }

  dispose(): void { this.schedule.dispose(); }
}
