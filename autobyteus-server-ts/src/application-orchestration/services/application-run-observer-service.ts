import { bindingMember, bindingRunIds, type ApplicationAgentBindingRecord } from "../domain/models.js";
import type { ObservedRunLifecycleEvent } from "../../runtime-management/domain/observed-run-lifecycle-event.js";
import type { BoundRunRuntimeDescriptor } from "../domain/models.js";
import { ApplicationBoundRunLifecycleGateway } from "./application-bound-run-lifecycle-gateway.js";
import { ApplicationExecutionEventIngressService } from "./application-execution-event-ingress-service.js";
import { ApplicationRunBindingStore } from "../stores/application-run-binding-store.js";
import { ApplicationRunLookupStore } from "../stores/application-run-lookup-store.js";
import {
  ApplicationRunBindingTerminalTransitionService,
} from "./application-run-binding-terminal-transition-service.js";

const logger = {
  error: (...args: unknown[]) => console.error(...args),
};

type DeferredPromise = {
  promise: Promise<void>;
  resolve: () => void;
  reject: (error: unknown) => void;
};

type ObserverRegistration = {
  applicationId: string;
  stop: () => void;
  processing: Promise<void>;
  emitAttachedEventPending: boolean;
  initialAttachedEvent: Promise<void>;
  initialAttachedEventSettled: boolean;
  resolveInitialAttachedEvent: () => void;
  rejectInitialAttachedEvent: (error: unknown) => void;
  /** The run is doing work now (autobyteus-732, DS-011): its `WORKING` / `WAITING` phases. */
  working: boolean;
};

/** A failure or an end of the run: any event but the members report. */
type ObservedRunEndEvent = Exclude<ObservedRunLifecycleEvent, { phase: "MEMBERS" }>;

const isWorkingPhase = (phase: ObservedRunLifecycleEvent["phase"]): phase is "WORKING" | "WAITING" =>
  phase === "WORKING" || phase === "WAITING";

const buildRuntimeDescriptor = (binding: ApplicationAgentBindingRecord): BoundRunRuntimeDescriptor =>
  binding.runtime.subject === "AGENT_RUN"
    ? { runtimeSubject: "AGENT_RUN", agentRunId: binding.runtime.agentRunId }
    : { runtimeSubject: "TEAM_RUN", teamRunId: binding.runtime.teamRunId };

/** A Team binding's member runs, current and former, in one comparable value. */
const memberRuns = (runtime: Extract<ApplicationAgentBindingRecord["runtime"], { subject: "TEAM_RUN" }>): string =>
  JSON.stringify([runtime.members, runtime.formerMembers ?? []].map((list) =>
    list.map((member) => [member.memberAddress, member.agentRunId])));

const createDeferredPromise = (): DeferredPromise => {
  let resolve!: () => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<void>((resolvePromise, rejectPromise) => {
    resolve = resolvePromise;
    reject = rejectPromise;
  });
  return { promise, resolve, reject };
};

export class ApplicationRunObserverService {
  private readonly registrations = new Map<string, ObserverRegistration>();
  private readonly workingListeners = new Set<(applicationId: string) => void>();
  private agentAtRestListener: ((applicationId: string, bindingId: string) => void) | null = null;

  constructor(
    private readonly dependencies: {
      lifecycleGateway: ApplicationBoundRunLifecycleGateway;
      bindingStore: ApplicationRunBindingStore;
      lookupStore: ApplicationRunLookupStore;
      ingressService: ApplicationExecutionEventIngressService;
      terminalTransitionService: ApplicationRunBindingTerminalTransitionService;
    },
  ) {}

  private get lifecycleGateway(): ApplicationBoundRunLifecycleGateway {
    return this.dependencies.lifecycleGateway;
  }

  private get bindingStore(): ApplicationRunBindingStore {
    return this.dependencies.bindingStore;
  }

  private get lookupStore(): ApplicationRunLookupStore {
    return this.dependencies.lookupStore;
  }

  private get ingressService(): ApplicationExecutionEventIngressService {
    return this.dependencies.ingressService;
  }

  private get terminalTransitionService(): ApplicationRunBindingTerminalTransitionService {
    return this.dependencies.terminalTransitionService;
  }

  /**
   * Whether the binding's run is working now; false when it is not observed. Every stop of an app run reads it here,
   * through the host, before the observer is detached and the run interrupted: record D (SR-007).
   */
  isWorking(bindingId: string): boolean {
    return this.registrations.get(bindingId)?.working ?? false;
  }

  /** The number of the app's observed bindings whose run is working (the running feed's `workingAgentCount`). */
  countWorkingBindings(applicationId: string): number {
    return [...this.registrations.values()]
      .filter((registration) => registration.applicationId === applicationId && registration.working).length;
  }

  /** Told the app's ID whenever one of its bindings starts or stops working, or a working binding stops being observed. */
  onWorkingChanged(listener: (applicationId: string) => void): () => void {
    this.workingListeners.add(listener);
    return () => { this.workingListeners.delete(listener); };
  }

  /**
   * Told when an agent of a binding's run came to rest (autobyteus-98), after what its run reported before it, a failure
   * included, is stored. It has one listener, which is not waited for: what it does may observe the run again.
   */
  onAgentAtRest(listener: (applicationId: string, bindingId: string) => void): () => void {
    this.agentAtRestListener = listener;
    return () => { if (this.agentAtRestListener === listener) this.agentAtRestListener = null; };
  }

  /**
   * Observes the binding's run (restoring it when it is not live). `emitAttachedEvent`: resolves after the initial ATTACHED
   * is handled and RUN_STARTED appended (a launch). `awaitInitialAttached`: resolves after the initial ATTACHED is handled
   * (the binding persisted ATTACHED), with no RUN_STARTED (a reopen, autobyteus-789).
   */
  async attachBinding(
    binding: ApplicationAgentBindingRecord,
    options: { emitAttachedEvent?: boolean; awaitInitialAttached?: boolean } = {},
  ): Promise<boolean> {
    await this.detachBinding(binding.bindingId);

    const emitAttachedEvent = Boolean(options.emitAttachedEvent);
    const awaitInitialAttached = emitAttachedEvent || Boolean(options.awaitInitialAttached);
    const initialAttachedEventDeferred = createDeferredPromise();
    const registration: ObserverRegistration = {
      applicationId: binding.applicationId,
      stop: () => undefined,
      processing: Promise.resolve(),
      emitAttachedEventPending: emitAttachedEvent,
      initialAttachedEvent: awaitInitialAttached ? initialAttachedEventDeferred.promise : Promise.resolve(),
      initialAttachedEventSettled: !awaitInitialAttached,
      resolveInitialAttachedEvent: () => {
        if (registration.initialAttachedEventSettled) {
          return;
        }
        registration.initialAttachedEventSettled = true;
        initialAttachedEventDeferred.resolve();
      },
      rejectInitialAttachedEvent: (error) => {
        if (registration.initialAttachedEventSettled) {
          return;
        }
        registration.initialAttachedEventSettled = true;
        initialAttachedEventDeferred.reject(error);
      },
      working: false,
    };
    this.registrations.set(binding.bindingId, registration);

    try {
      const stop = await this.lifecycleGateway.observeBoundRun(
        buildRuntimeDescriptor(binding),
        (event) => this.queueObservedEvent(binding.bindingId, event),
      );
      if (!stop) {
        this.forget(binding.bindingId, registration);
        return false;
      }
      registration.stop = stop;
      if (awaitInitialAttached) {
        await registration.initialAttachedEvent;
      }
      return true;
    } catch (error) {
      registration.rejectInitialAttachedEvent(error);
      this.forget(binding.bindingId, registration);
      throw error;
    }
  }

  async detachBinding(bindingId: string): Promise<void> {
    const registration = this.registrations.get(bindingId);
    if (!registration) {
      return;
    }
    this.forget(bindingId, registration);
    try {
      registration.stop();
    } catch {
      // no-op
    }
    await registration.processing.catch(() => undefined);
  }

  private queueObservedEvent(bindingId: string, event: ObservedRunLifecycleEvent): void {
    const registration = this.registrations.get(bindingId);
    if (!registration) {
      return;
    }

    const nextProcessing = registration.processing.then(() => this.handleObservedEvent(bindingId, event));
    registration.processing = nextProcessing.catch((error) => {
      registration.rejectInitialAttachedEvent(error);
      logger.error(`Failed to process bound run lifecycle event for '${bindingId}': ${String(error)}`);
    });
  }

  private async handleObservedEvent(
    bindingId: string,
    event: ObservedRunLifecycleEvent,
  ): Promise<void> {
    const registration = this.registrations.get(bindingId);
    if (!registration) {
      return;
    }
    if (isWorkingPhase(event.phase)) {
      this.handleWorkingPhase(registration, event.phase);
      return;
    }
    if (event.phase === "AGENT_AT_REST") {
      this.agentAtRestListener?.(registration.applicationId, bindingId);
      return;
    }

    const currentBinding = await this.findBinding(bindingId);
    if (!currentBinding) {
      this.releaseRegistration(bindingId);
      return;
    }

    if (event.phase === "MEMBERS") {
      await this.handleMembers(currentBinding, event);
      return;
    }
    if (event.phase === "ATTACHED") {
      await this.handleAttached(bindingId, currentBinding);
      return;
    }
    if (event.phase === "FAILED") {
      await this.handleFailed(bindingId, currentBinding, event);
      return;
    }
    await this.handleTerminated(bindingId, currentBinding, event);
  }

  private async handleAttached(
    bindingId: string,
    binding: ApplicationAgentBindingRecord,
  ): Promise<void> {
    const registration = this.registrations.get(bindingId);
    if (!registration) {
      return;
    }

    const attachedBinding: ApplicationAgentBindingRecord = binding.status === "ATTACHED"
      ? binding
      : {
          ...binding,
          status: "ATTACHED",
          updatedAt: new Date().toISOString(),
          terminatedAt: null,
          lastErrorMessage: null,
        };

    if (attachedBinding !== binding) {
      await this.bindingStore.persistBinding(attachedBinding);
    }
    this.lookupStore.replaceBindingLookups(
      attachedBinding.applicationId,
      attachedBinding.bindingId,
      bindingRunIds(attachedBinding),
    );

    if (!registration.emitAttachedEventPending) {
      registration.resolveInitialAttachedEvent();
      return;
    }

    registration.emitAttachedEventPending = false;
    try {
      await this.ingressService.appendBindingLifecycleEvent({
        family: "RUN_STARTED",
        binding: attachedBinding,
        payload: {},
      });
      registration.resolveInitialAttachedEvent();
    } catch (error) {
      registration.rejectInitialAttachedEvent(error);
      throw error;
    }
  }

  /** The team follows its definition: stores its current members and those it removed. The status is not touched. */
  private async handleMembers(
    binding: ApplicationAgentBindingRecord,
    event: Extract<ObservedRunLifecycleEvent, { phase: "MEMBERS" }>,
  ): Promise<void> {
    if (binding.runtime.subject !== "TEAM_RUN") return;
    const runtime = {
      ...binding.runtime,
      members: event.members.map((member) => bindingMember(member)),
      formerMembers: event.formerMembers.map((member) => bindingMember(member)),
    };
    if (memberRuns(runtime) === memberRuns(binding.runtime)) return;
    const followed: ApplicationAgentBindingRecord = { ...binding, runtime, updatedAt: event.occurredAt };
    await this.bindingStore.persistBinding(followed);
    this.lookupStore.replaceBindingLookups(followed.applicationId, followed.bindingId, bindingRunIds(followed));
  }

  private async handleFailed(
    bindingId: string,
    binding: ApplicationAgentBindingRecord,
    event: ObservedRunEndEvent,
  ): Promise<void> {
    if (binding.status === "TERMINATED" || binding.status === "ORPHANED") {
      this.releaseRegistration(bindingId);
      return;
    }

    const failedBinding: ApplicationAgentBindingRecord = {
      ...binding,
      status: "FAILED",
      updatedAt: event.occurredAt,
      terminatedAt: null,
      lastErrorMessage: event.errorMessage ?? binding.lastErrorMessage,
    };
    await this.bindingStore.persistBinding(failedBinding);
    await this.ingressService.appendBindingLifecycleEvent({
      family: "RUN_FAILED",
      binding: failedBinding,
      payload: {
        errorMessage: event.errorMessage ?? binding.lastErrorMessage,
      },
    });
  }

  private async handleTerminated(
    bindingId: string,
    binding: ApplicationAgentBindingRecord,
    event: ObservedRunEndEvent,
  ): Promise<void> {
    if (binding.status === "TERMINATED" || binding.status === "ORPHANED") {
      this.releaseRegistration(bindingId);
      return;
    }

    try {
      await this.terminalTransitionService.transition({
        applicationId: binding.applicationId,
        bindingId,
        status: "TERMINATED",
        occurredAt: event.occurredAt,
        reason: "runtime_terminated",
        endedWhileWorking: this.isWorking(bindingId),
      });
    } finally {
      this.releaseRegistration(bindingId);
    }
  }

  private async findBinding(bindingId: string): Promise<ApplicationAgentBindingRecord | null> {
    const registration = this.registrations.get(bindingId);
    if (!registration) {
      return null;
    }
    return this.bindingStore.getBinding(registration.applicationId, bindingId);
  }

  private releaseRegistration(bindingId: string): void {
    const registration = this.registrations.get(bindingId);
    if (!registration) {
      return;
    }
    this.forget(bindingId, registration);
    registration.resolveInitialAttachedEvent();
    try {
      registration.stop();
    } catch {
      // no-op
    }
  }

  private handleWorkingPhase(registration: ObserverRegistration, phase: "WORKING" | "WAITING"): void {
    const working = phase === "WORKING";
    if (registration.working === working) return;
    registration.working = working;
    this.notifyWorkingChanged(registration.applicationId);
  }

  private forget(bindingId: string, registration: ObserverRegistration): void {
    if (this.registrations.get(bindingId) !== registration) return;
    this.registrations.delete(bindingId);
    if (registration.working) this.notifyWorkingChanged(registration.applicationId);
  }

  private notifyWorkingChanged(applicationId: string): void {
    for (const listener of [...this.workingListeners]) {
      try {
        listener(applicationId);
      } catch (error) {
        logger.error(`Working-state listener failed for '${applicationId}': ${String(error)}`);
      }
    }
  }

  dispose(): void {
    for (const bindingId of Array.from(this.registrations.keys())) {
      this.releaseRegistration(bindingId);
    }
  }
}
