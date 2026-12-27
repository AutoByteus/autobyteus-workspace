import {
  applicationMemberOfRun,
  type ApplicationComputerRemovalReason,
  type ApplicationExecutionProducer,
} from "@autobyteus/application-sdk-contracts";
import { createServerLogger } from "../logging/server-app-logger.js";
import type { ComputerLifecycleEvent, ComputerLifecycleListener, ComputerRemovalReason } from "../computers/computer-lifecycle.js";
import { toPublicApplicationAgentBinding } from "../application-orchestration/domain/models.js";
import type { ApplicationOrchestrationStartupGate } from "../application-orchestration/services/application-orchestration-startup-gate.js";
import type { ApplicationRunBindingStore } from "../application-orchestration/stores/application-run-binding-store.js";
import type { ApplicationExecutionEventIngressService } from "../application-orchestration/services/application-execution-event-ingress-service.js";
import type { StudioApplicationComputerService } from "./studio-application-computer-service.js";

const logger = createServerLogger("application-computers");

/** The removal reasons an application hears about; the others (`application_removed`, `run_deleted`, `start_failed`) are internal. */
const REPORTED_REASONS: ReadonlySet<ComputerRemovalReason> = new Set<ApplicationComputerRemovalReason>([
  "destroyed_by_agent", "idle", "removed_by_application", "application_stopped", "node_restarted", "computer_engine_stopped",
]);

const isReported = (reason: ComputerRemovalReason): reason is ApplicationComputerRemovalReason => REPORTED_REASONS.has(reason);

/**
 * Turns `ComputerManager`'s `ready` / `removed` announcements into the owning application's `COMPUTER_READY` /
 * `COMPUTER_REMOVED` events (DS-003, DS-004, DS-010). Each announcement waits for the orchestration startup recovery,
 * then finds the owner through the service; a computer no application owns, or a removal for a removed application,
 * gives no event. Announcements are journaled one after another, in the order they came; a failure logs one warning
 * and never reaches the manager.
 */
export class ApplicationComputerEventRelay {
  private tail: Promise<void> = Promise.resolve();

  constructor(private readonly deps: Readonly<{
    computers: Pick<StudioApplicationComputerService, "ownerOf">;
    startupGate: Pick<ApplicationOrchestrationStartupGate, "awaitReady">;
    bindings: Pick<ApplicationRunBindingStore, "getBinding">;
    ingress: Pick<ApplicationExecutionEventIngressService, "appendComputerEvent">;
  }>) {}

  /** The manager's listener: returns at once. */
  readonly listener: ComputerLifecycleListener = (event) => {
    this.tail = this.tail.then(() => this.relay(event)).catch((error: unknown) => {
      const reason = event.type === "removed" ? ` (${event.reason})` : "";
      logger.warn(`The ${event.type}${reason} event of computer ${event.computer.computerId} was not delivered to its application: ${String(error)}`);
    });
  };

  private async relay(event: ComputerLifecycleEvent): Promise<void> {
    await this.deps.startupGate.awaitReady();
    const { computer } = event;
    const owner = this.deps.computers.ownerOf(computer);
    if (!owner || computer.owner.kind !== "run") return;
    const agentRunId = computer.owner.runId;
    let removedFor: ApplicationComputerRemovalReason | null = null;
    if (event.type === "removed") {
      if (!isReported(event.reason)) return;
      removedFor = event.reason;
    }
    const binding = await this.deps.bindings.getBinding(owner.applicationId, owner.bindingId);
    if (!binding) throw new Error(`binding ${owner.bindingId} of application ${owner.applicationId} is not found`);
    const member = applicationMemberOfRun(toPublicApplicationAgentBinding(binding), agentRunId);
    const producer: ApplicationExecutionProducer = { agentRunId, displayName: member?.displayName ?? null };
    const payload = { computerId: computer.computerId, kind: computer.kind };
    await this.deps.ingress.appendComputerEvent(removedFor === null
      ? { family: "COMPUTER_READY", binding, producer, payload }
      : { family: "COMPUTER_REMOVED", binding, producer, payload: { ...payload, reason: removedFor } });
  }
}
