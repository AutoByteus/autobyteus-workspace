import { ApplicationAgentTargetError } from "@autobyteus/application-sdk-contracts";
import type { ApplicationAgentBindingRecord } from "../domain/models.js";
import type { ApplicationRunBindingStore } from "../stores/application-run-binding-store.js";
import type { ApplicationBindingOperationQueue } from "./application-binding-operation-queue.js";
import type { ApplicationRunObserverService } from "./application-run-observer-service.js";
import type { ApplicationRunBindingTerminalTransitionService } from "./application-run-binding-terminal-transition-service.js";
import type { RunningApplicationsFeed } from "./running-applications-feed.js";
import type {
  ApplicationAgentExecution,
  ApplicationTeamExecution,
} from "../../application-platform/execution/application-execution-scope-contracts.js";
import type { RunIdleShutdownPreparation } from "../../agent-execution/domain/run-idle-shutdown-preparation.js";

const logger = { warn: (...args: unknown[]) => console.warn(...args) };

export const IDLE_SHUTDOWN_REASON = "idle_shutdown";

const targetNotAvailable = (detail: string): ApplicationAgentTargetError =>
  new ApplicationAgentTargetError("TARGET_NOT_AVAILABLE", `The application agent target is not available: ${detail}`);

/**
 * The continuation of an app's binding (autobyteus-789 DS-F2): reopen and idle shutdown, each in the binding's operation
 * queue. It writes no status itself: the observer writes ATTACHED (its initial ATTACHED handling), the terminal transition
 * service writes TERMINATED. When to reopen or shut down is the app's; whether a run is quiet is its owner's.
 */
export class ApplicationRunBindingContinuationService {
  constructor(private readonly dependencies: Readonly<{
    queue: ApplicationBindingOperationQueue;
    bindingStore: ApplicationRunBindingStore;
    runObserverService: ApplicationRunObserverService;
    terminalTransitionService: ApplicationRunBindingTerminalTransitionService;
    agentExecution: ApplicationAgentExecution;
    teamExecution: ApplicationTeamExecution;
    /** Told when a reopened binding is back in the app's Agent activity. */
    agentActivity: Pick<RunningApplicationsFeed, "agentActivityChanged">;
  }>) {}

  /**
   * Reopen: a TERMINATED binding's run is restored through its owner's restore that reports its reason, then observed
   * again; resolves when the binding is persisted ATTACHED (no RUN_STARTED: the app asked). ATTACHED, TERMINATING and
   * FAILED bindings are answered as they are. A restore that fails rejects `RUN_NOT_RESTORED` with its text; ORPHANED,
   * unknown, or a run that ended again before it was observed rejects `TARGET_NOT_AVAILABLE`. The binding then stays
   * TERMINATED.
   */
  reopen(applicationId: string, bindingId: string): Promise<ApplicationAgentBindingRecord> {
    return this.dependencies.queue.run(applicationId, bindingId, async () => {
      const binding = await this.dependencies.bindingStore.getBinding(applicationId, bindingId);
      if (!binding || binding.status === "ORPHANED") throw targetNotAvailable("its run is gone.");
      if (binding.status !== "TERMINATED") return binding;
      try {
        if (binding.runtime.subject === "AGENT_RUN") await this.dependencies.agentExecution.restoreAgentRun(binding.runtime.agentRunId);
        else await this.dependencies.teamExecution.restoreTeamRunForInput(binding.runtime.teamRunId);
      } catch (error) {
        throw new ApplicationAgentTargetError("RUN_NOT_RESTORED", error instanceof Error ? error.message : String(error));
      }
      const attached = await this.dependencies.runObserverService.attachBinding(binding, { awaitInitialAttached: true });
      const reopened = attached ? await this.dependencies.bindingStore.getBinding(applicationId, bindingId) : null;
      if (reopened?.status !== "ATTACHED") throw targetNotAvailable("its run ended before it was reopened.");
      this.dependencies.agentActivity.agentActivityChanged(applicationId);
      return reopened;
    });
  }

  /**
   * Idle shutdown (DS-F2): an ATTACHED or FAILED binding's run ends only when its owner prepares the end because the run
   * is quiet. Order: prepare (the run keeps its observer while it is not quiet) → detach the observer (it would otherwise
   * report the end as `runtime_terminated`) → finish → TERMINATED with reason `idle_shutdown`. Before `finish` a failure
   * cancels the preparation, observes the run again and rethrows; after it the preparation is committed, so a finish that
   * is not accepted is followed by the owner's Stop, and the transition is written either way (as `endBinding` does).
   */
  shutDownIfIdle(applicationId: string, bindingId: string): Promise<{ shutDown: boolean; binding: ApplicationAgentBindingRecord | null }> {
    return this.dependencies.queue.run(applicationId, bindingId, async () => {
      const binding = await this.dependencies.bindingStore.getBinding(applicationId, bindingId);
      if (!binding || (binding.status !== "ATTACHED" && binding.status !== "FAILED")) return { shutDown: false, binding };
      const prepared = await this.prepare(binding);
      if (prepared.kind !== "prepared") return { shutDown: false, binding };
      try {
        await this.dependencies.runObserverService.detachBinding(bindingId);
      } catch (error) {
        prepared.cancel();
        void this.dependencies.runObserverService.attachBinding(binding).catch((attachError: unknown) => {
          logger.warn(`Binding '${bindingId}' could not be observed again after a cancelled idle shutdown: ${String(attachError)}`);
        });
        throw error;
      }
      if (!(await this.finish(prepared))) await this.stopAsOwner(binding);
      const ended = await this.dependencies.terminalTransitionService.transition({
        applicationId, bindingId, status: "TERMINATED", reason: IDLE_SHUTDOWN_REASON, endedWhileWorking: false,
      });
      return { shutDown: true, binding: ended };
    });
  }

  private prepare(binding: ApplicationAgentBindingRecord): Promise<RunIdleShutdownPreparation> {
    return binding.runtime.subject === "AGENT_RUN"
      ? this.dependencies.agentExecution.prepareIdleShutdown(binding.runtime.agentRunId)
      : this.dependencies.teamExecution.prepareIdleShutdown(binding.runtime.teamRunId);
  }

  private async finish(prepared: Extract<RunIdleShutdownPreparation, { kind: "prepared" }>): Promise<boolean> {
    try {
      return await prepared.finish();
    } catch (error) {
      logger.warn(`An application run's idle shutdown failed to finish: ${String(error)}`);
      return false;
    }
  }

  private async stopAsOwner(binding: ApplicationAgentBindingRecord): Promise<void> {
    if (binding.runtime.subject === "AGENT_RUN") await this.dependencies.agentExecution.terminateAgentRun(binding.runtime.agentRunId);
    else await this.dependencies.teamExecution.terminateTeamRun(binding.runtime.teamRunId);
  }
}
