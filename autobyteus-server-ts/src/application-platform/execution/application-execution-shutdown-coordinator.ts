import type { ApplicationRunAccess } from "../../agent-execution/runtime/application-run-access.js";

/**
 * Stops the applications' runs when the application platform stops (autobyteus-80, DS-015): first the live team runs
 * bound to an application (their tree's `applicationBinding`), which stop their members; then the live agent runs the
 * manager stamped `application`. The user's runs keep running; the process's close stops them later.
 */
export class ApplicationExecutionShutdownCoordinator {
  private stopPromise: Promise<void> | null = null;

  constructor(private readonly runs: Pick<ApplicationRunAccess, "agentRunReads" | "teamRunReads">) {}

  stopApplicationRuns(): Promise<void> {
    this.stopPromise ??= this.stopApplicationRunsInternal();
    return this.stopPromise;
  }

  private async stopApplicationRunsInternal(): Promise<void> {
    const errors: unknown[] = [];
    const teamRunIds = this.runs.teamRunReads.listActiveTeamRuns()
      .filter((root) => root.getExecutionTreeSnapshot().applicationBinding)
      .map((root) => root.teamRunId);
    for (const teamRunId of teamRunIds) {
      await this.stop(errors, `Application team run '${teamRunId}'`, () => this.runs.teamRunReads.terminateTeamRun(teamRunId));
    }
    const agentRunIds = this.runs.agentRunReads.listActiveRuns()
      .filter((runId) => this.runs.agentRunReads.getActiveRun(runId)?.executionProfileKind === "application");
    for (const runId of agentRunIds) {
      await this.stop(errors, `Application agent run '${runId}'`, () => this.runs.agentRunReads.terminateAgentRun(runId));
    }
    if (errors.length > 0) {
      throw new AggregateError(errors, "Application execution shutdown failed.");
    }
  }

  private async stop(errors: unknown[], subject: string, terminate: () => Promise<boolean>): Promise<void> {
    try {
      if (!(await terminate())) errors.push(new Error(`${subject} did not stop.`));
    } catch (error) {
      errors.push(error);
    }
  }
}
