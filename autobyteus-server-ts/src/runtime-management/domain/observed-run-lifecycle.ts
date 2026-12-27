import type {
  ObservedRunLifecycleEvent, ObservedRunLifecyclePhase, ObservedTeamMember,
} from "./observed-run-lifecycle-event.js";

/**
 * When a bound run counts as working, failed and attached again, for a standalone agent run and for a team alike
 * (autobyteus-97). The run's reporter says what each of its agents does (a single agent is one) and which of their events
 * is a failure; this holds the rest and is the only place that builds an `ObservedRunLifecycleEvent`.
 *
 * The run works while any of its agents is `running`. A failure does not end the report: a failed run that works again is
 * `ATTACHED` again. Apart from that, one agent comes to rest when it stops working: its status is not `running` and no
 * background task of it runs (autobyteus-98), which is when a switch that waits for it can be applied.
 */
export class ObservedRunLifecycle {
  private readonly running = new Set<string>();
  /** The agents that work: `running`, or with a background task running. */
  private readonly busy = new Set<string>();
  private working = false;
  private failureNotWorkedSince = false;

  constructor(
    private readonly runtimeSubject: ObservedRunLifecycleEvent["runtimeSubject"],
    private readonly runId: string,
    private readonly listener: (event: ObservedRunLifecycleEvent) => void,
  ) {}

  /** The run failed and has not worked since. */
  get failed(): boolean {
    return this.failureNotWorkedSince;
  }

  /** A team's members as it follows its definition, and those the definition removed (autobyteus-87). */
  members(members: readonly ObservedTeamMember[], formerMembers: readonly ObservedTeamMember[]): void {
    this.listener({
      runtimeSubject: this.runtimeSubject, runId: this.runId, phase: "MEMBERS", occurredAt: new Date().toISOString(),
      members, formerMembers,
    });
  }

  /** The report's start. */
  attached(): void {
    this.emit("ATTACHED");
  }

  agentStatus(agentRunId: string, status: string): void {
    if (status === "running") this.running.add(agentRunId);
    else this.running.delete(agentRunId);
    this.update();
  }

  /** A failure of one agent; it no longer counts as running. */
  agentFailed(agentRunId: string, errorMessage: string | null): void {
    this.running.delete(agentRunId);
    this.update();
    this.failureNotWorkedSince = true;
    this.emit("FAILED", errorMessage);
  }

  /**
   * What one agent does now; tells `AGENT_AT_REST` once, when one that worked no longer does, so an agent that was only
   * stopped or started gives none. Call it last for a status, after the `agentFailed` of the same status.
   */
  agentActivity(agentRunId: string, status: string, backgroundTasksRunning: number): void {
    if (status === "running" || backgroundTasksRunning > 0) this.busy.add(agentRunId);
    else if (this.busy.delete(agentRunId)) this.emit("AGENT_AT_REST");
  }

  terminated(): void {
    this.emit("TERMINATED");
  }

  private update(): void {
    const working = this.running.size > 0;
    // `ATTACHED` before `WORKING`: the binding's status is stored before open windows read it again.
    if (working && this.failureNotWorkedSince) {
      this.failureNotWorkedSince = false;
      this.emit("ATTACHED");
    }
    if (working === this.working) return;
    this.working = working;
    this.emit(working ? "WORKING" : "WAITING");
  }

  private emit(phase: ObservedRunLifecyclePhase, errorMessage?: string | null): void {
    this.listener({
      runtimeSubject: this.runtimeSubject, runId: this.runId, phase, occurredAt: new Date().toISOString(),
      ...(errorMessage === undefined ? {} : { errorMessage }),
    });
  }
}
