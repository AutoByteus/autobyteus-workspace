import { applicationFailureText } from "./application-run-errors.js";
import type { ApplicationEngineStatus } from "@autobyteus/application-sdk-contracts";
import type { ApplicationAgentToolCallLifecycle } from "../../application-agent-tools/services/application-agent-tool-call-lifecycle.js";
import type { ApplicationBundleService } from "../../application-bundles/services/application-bundle-service.js";
import { ApplicationStoppedError } from "../../application-engine/domain/application-stopped-error.js";
import type { ApplicationEngineController } from "../../application-engine/services/application-engine-controller.js";
import type { ApplicationEngineLauncher } from "../../application-engine/services/application-engine-launcher.js";
import type { ApplicationRunBindingStore } from "../stores/application-run-binding-store.js";
import type { ApplicationStopMarks } from "../stores/application-stop-marks-store.js";
import type { ApplicationExecutionEventDispatchService } from "./application-execution-event-dispatch-service.js";
import type { ApplicationOrchestrationHostService } from "./application-orchestration-host-service.js";
import type { ApplicationComputerRemoval } from "../domain/application-computer-removal.js";
import { runningStateOf } from "./running-applications-feed.js";

/**
 * Enter and Stop of an application (autobyteus-732, DS-001, DS-003): the only writer of record C (stopped by the user).
 * Enter is the only thing that clears it; Stop marks it first, so nothing starts the app while it stops. Stop and Enter
 * of one app run one after the other (two windows of one node, or a double click).
 */
export class ApplicationRunControlService {
  private readonly tailByApplicationId = new Map<string, Promise<unknown>>();

  constructor(private readonly dependencies: Readonly<{
    stopMarks: ApplicationStopMarks;
    applicationBundleService: Pick<ApplicationBundleService, "getApplicationById">;
    toolCallLifecycle: Pick<ApplicationAgentToolCallLifecycle, "open" | "quiesceAndDrain" | "closeAsStopped">;
    eventDispatch: Pick<ApplicationExecutionEventDispatchService, "suspendApplication" | "resumePendingEventsForApplication">;
    orchestrationHost: Pick<ApplicationOrchestrationHostService, "endRunBinding">;
    bindingStore: Pick<ApplicationRunBindingStore, "listNonterminalBindings">;
    launcher: Pick<ApplicationEngineLauncher, "ensureReady" | "stop">;
    controller: Pick<ApplicationEngineController, "getStatus" | "updateStatus">;
    /** autobyteus-752: Stop removes the application's computers once its bindings ended. */
    computers: Pick<ApplicationComputerRemoval, "removeAll">;
  }>) {}

  /** Clears the stop mark, opens the tool lane, starts the app (or finds it ready) and resumes its held events. */
  enter(applicationId: string): Promise<ApplicationEngineStatus> {
    return this.serialized(applicationId, async () => {
      this.dependencies.stopMarks.clear(applicationId);
      this.dependencies.toolCallLifecycle.open(applicationId);
      const status = await this.dependencies.launcher.ensureReady(applicationId);
      await this.dependencies.eventDispatch.resumePendingEventsForApplication(applicationId);
      return status;
    });
  }

  /**
   * Stops the app and holds it until Enter: mark; hold events; drain tool calls, then refuse new ones as stopped; status
   * `stopping`; end each open binding (one at a time); remove the app's computers (autobyteus-752, DS-006: their
   * `COMPUTER_REMOVED` waits in the held journal until Enter); stop the worker. A failed binding end, computer removal or
   * worker stop keeps the mark and comes back as `lastFailure`; Try again repeats Stop, which is idempotent.
   */
  stop(applicationId: string): Promise<ApplicationEngineStatus> {
    return this.serialized(applicationId, () => this.stopNow(applicationId));
  }

  /**
   * An application about to be replaced (autobyteus-87): stopped as `stop` does when it runs, or when its last Stop did
   * not finish (marked stopped, a binding still open). Otherwise nothing happens, and no mark is set. Rejects with
   * Stop's own failure, so that nothing is replaced under agents that are still alive.
   */
  stopBeforeReplacement(applicationId: string): Promise<void> {
    return this.serialized(applicationId, async () => {
      const open = await this.dependencies.bindingStore.listNonterminalBindings(applicationId);
      const unfinishedStop = this.dependencies.stopMarks.isStopped(applicationId) && open.length > 0;
      if (!runningStateOf(this.dependencies.controller.getStatus(applicationId)) && !unfinishedStop) return;
      const status = await this.stopNow(applicationId);
      if (status.lastFailure) {
        const bundle = await this.dependencies.applicationBundleService.getApplicationById(applicationId);
        throw new Error(`${bundle?.name ?? applicationId} could not be stopped, so it was not replaced: ${status.lastFailure}`);
      }
    });
  }

  /** The steps of `stop`, for a caller that already holds the application's turn. */
  private async stopNow(applicationId: string): Promise<ApplicationEngineStatus> {
    const { stopMarks, eventDispatch, toolCallLifecycle, controller } = this.dependencies;
    stopMarks.mark(applicationId);
    eventDispatch.suspendApplication(applicationId);
    await toolCallLifecycle.quiesceAndDrain(applicationId);
    toolCallLifecycle.closeAsStopped(applicationId, await this.stoppedError(applicationId));
    controller.updateStatus(applicationId, { ...controller.getStatus(applicationId), state: "stopping", ready: false });

    const failures: string[] = [];
    for (const binding of await this.dependencies.bindingStore.listNonterminalBindings(applicationId)) {
      try {
        await this.dependencies.orchestrationHost.endRunBinding(applicationId, binding.bindingId, "application_stopped");
      } catch (error) {
        failures.push(applicationFailureText(error));
      }
    }
    for (const failure of await this.dependencies.computers.removeAll(applicationId, "application_stopped")) {
      failures.push(failure.computerId
        ? `Computer ${failure.computerId} was not removed: ${applicationFailureText(failure.error)}`
        : `The application's computers could not be listed: ${applicationFailureText(failure.error)}`);
    }
    try {
      await this.dependencies.launcher.stop(applicationId);
    } catch (error) {
      failures.push(applicationFailureText(error));
    }

    const status = controller.getStatus(applicationId);
    if (failures.length === 0) {
      // A stopped app answers stopped, without an earlier start's failure: the window reads `lastFailure` as Stop's own.
      if (status.state === "stopped" && !status.lastFailure) return status;
      const stopped: ApplicationEngineStatus = { ...status, state: "stopped", ready: false, lastFailure: null };
      controller.updateStatus(applicationId, stopped);
      return stopped;
    }
    const failed: ApplicationEngineStatus = {
      ...status,
      // A worker that did not stop is not left `stopping` (a frozen STOPPING in the running feed).
      ...(status.state === "stopping" ? { state: "failed" as const, ready: false } : {}),
      lastFailure: failures.join(" "),
    };
    controller.updateStatus(applicationId, failed);
    return failed;
  }

  /**
   * The tool lane of an app returning to service (startup, reentry): open, or closed as stopped when the user stopped it.
   * Its events need nothing here: dispatch holds a stopped app's events by itself.
   */
  async returnToolLaneToService(applicationId: string): Promise<void> {
    if (this.dependencies.stopMarks.isStopped(applicationId)) {
      this.dependencies.toolCallLifecycle.closeAsStopped(applicationId, await this.stoppedError(applicationId));
    } else {
      this.dependencies.toolCallLifecycle.open(applicationId);
    }
  }

  private async stoppedError(applicationId: string): Promise<ApplicationStoppedError> {
    const bundle = await this.dependencies.applicationBundleService.getApplicationById(applicationId);
    return new ApplicationStoppedError(applicationId, bundle?.name ?? applicationId);
  }

  private serialized<T>(applicationId: string, work: () => Promise<T>): Promise<T> {
    const previous = this.tailByApplicationId.get(applicationId) ?? Promise.resolve();
    const next = previous.catch(() => undefined).then(work);
    this.tailByApplicationId.set(applicationId, next);
    const forget = (): void => {
      if (this.tailByApplicationId.get(applicationId) === next) this.tailByApplicationId.delete(applicationId);
    };
    next.then(forget, forget);
    return next;
  }
}
