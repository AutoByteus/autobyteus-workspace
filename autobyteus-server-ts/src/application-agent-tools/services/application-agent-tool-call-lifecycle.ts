import type { ApplicationStoppedError } from "../../application-engine/domain/application-stopped-error.js";
import { ApplicationAgentToolError } from "../domain/application-agent-tool-errors.js";

type ApplicationLane = {
  open: boolean;
  /** Set while the lane is closed because the user stopped the app: calls are refused with its message. */
  stoppedError: ApplicationStoppedError | null;
  inFlight: number;
  waiters: Array<() => void>;
};

export class ApplicationAgentToolCallLifecycle {
  private readonly lanes = new Map<string, ApplicationLane>();
  private closed = false;

  open(applicationId: string): void {
    if (this.closed) {
      throw new ApplicationAgentToolError(
        "APPLICATION_TOOL_UNAVAILABLE",
        "Application tool execution is shutting down.",
      );
    }
    const lane = this.requireLane(applicationId);
    lane.open = true;
    lane.stoppedError = null;
  }

  close(applicationId: string): void {
    const lane = this.requireLane(applicationId);
    lane.open = false;
    lane.stoppedError = null;
  }

  /** Closes the lane because the user stopped the app (autobyteus-732): calls get `APPLICATION_STOPPED` until Enter opens it. */
  closeAsStopped(applicationId: string, error: ApplicationStoppedError): void {
    const lane = this.requireLane(applicationId);
    lane.open = false;
    lane.stoppedError = error;
  }

  async runAdmitted<TResult>(
    applicationId: string,
    work: () => Promise<TResult>,
  ): Promise<TResult> {
    const lane = this.requireLane(applicationId);
    if (!this.closed && lane.stoppedError) {
      throw new ApplicationAgentToolError("APPLICATION_STOPPED", lane.stoppedError.message);
    }
    if (this.closed || !lane.open) {
      throw new ApplicationAgentToolError(
        "APPLICATION_TOOL_UNAVAILABLE",
        "Application tool execution is unavailable.",
      );
    }
    lane.inFlight += 1;
    try {
      return await work();
    } finally {
      lane.inFlight -= 1;
      if (lane.inFlight === 0) {
        const waiters = lane.waiters.splice(0);
        waiters.forEach((resolve) => resolve());
      }
    }
  }

  async quiesceAndDrain(applicationId: string): Promise<void> {
    const lane = this.requireLane(applicationId);
    lane.open = false;
    if (lane.inFlight === 0) return;
    await new Promise<void>((resolve) => lane.waiters.push(resolve));
  }

  async quiesceAndDrainAll(): Promise<void> {
    this.closed = true;
    await Promise.all([...this.lanes.keys()].map((applicationId) =>
      this.quiesceAndDrain(applicationId)));
  }

  async closeAll(): Promise<void> {
    await this.quiesceAndDrainAll();
    this.lanes.clear();
  }

  private requireLane(applicationId: string): ApplicationLane {
    const normalized = applicationId.trim();
    if (!normalized) throw new Error("applicationId is required.");
    let lane = this.lanes.get(normalized);
    if (!lane) {
      lane = { open: false, stoppedError: null, inFlight: 0, waiters: [] };
      this.lanes.set(normalized, lane);
    }
    return lane;
  }
}
