import type { RunPassRevocation } from "../../credential-proxy/run-pass-revocation.js";
import { AgentRun } from "../domain/agent-run.js";
import type {
  CommittedAgentRunTermination,
  PreparedAgentRunTermination,
} from "../domain/prepared-agent-run-termination.js";
import { AgentRunContext, type RuntimeAgentRunContext } from "../domain/agent-run-context.js";
import { AgentRunConfig, profileKindOf, type AgentRunExecutionProfileKind } from "../domain/agent-run-config.js";
import {
  AgentCreationError,
  AgentRunActivationError,
  AgentTerminationError,
  PlatformAgentRunRestoreError,
  PreviousRuntimeReleasePendingError,
} from "../errors.js";
import {
  ApplicationExecutionUnavailableError,
  type AgentRunExecutionProfile,
} from "../runtime/agent-run-execution-profile.js";
import {
  AgentRunActivationRegistry,
  AgentRunRemovalCleanupError,
} from "../runtime/agent-run-activation-registry.js";
import { beginAgentRunActivation, type AgentRunActivationOperation } from "./agent-run-activation-operation.js";
import type { AgentRunProviderInputNormalizer } from "../input/agent-run-provider-input-normalizer.js";
import { createManagedAgentRunTermination } from "./managed-agent-run-termination.js";
import { buildAgentRunRestoreRuntimeContext } from "./agent-run-restore-context-factory.js";

const logger = console;

/**
 * How long a stop waits for a program to answer the interrupt of its turn: a run that is to go on (an account change, a
 * switch of a run at work), and a member stopped by the person or for a save.
 */
const INTERRUPT_LIMIT_MS = 10_000;

const normalizeRequiredRunId = (runId: string): string => {
  const normalized = runId.trim();
  if (!normalized) throw new AgentCreationError("agentRunId is required for agent run creation.");
  return normalized;
};

export type AgentRunManagerOptions = Readonly<{
  /** The rules of the runs a person starts (autobyteus-80); the Application profile is attached later by the platform. */
  general: AgentRunExecutionProfile;
  activationRegistry: AgentRunActivationRegistry;
  providerInputNormalizer: Pick<AgentRunProviderInputNormalizer, "normalizeForProvider">;
  /** Ends a run's credential-proxy pass when its activation fails before it is attached (`null`: this host issues none). */
  runPasses: RunPassRevocation | null;
}>;

export class AgentRunManager {
  private static instance: AgentRunManager | null = null;
  private readonly general: AgentRunExecutionProfile;
  /** Attached by the application platform while it runs (`attachApplicationProfile`); `null` before and after. */
  private application: AgentRunExecutionProfile | null = null;
  private readonly activationRegistry: AgentRunActivationRegistry;
  private readonly providerInputNormalizer: Pick<AgentRunProviderInputNormalizer, "normalizeForProvider">;
  private readonly runPasses: RunPassRevocation | null;
  private readonly activations = new Set<AgentRunActivationOperation>();
  private activationAdmissionOpen = true;
  private readonly managedTerminationPreparations = new WeakMap<
    AgentRun,
    Promise<PreparedAgentRunTermination>
  >();
  private readonly quiescentTerminationAttempts = new WeakMap<
    AgentRun,
    Promise<PreparedAgentRunTermination | null>
  >();

  private readonly runFollowers = new Map<string, Set<(run: AgentRun) => void>>();

  static getInstance(): AgentRunManager {
    if (!AgentRunManager.instance) {
      throw new Error("The process AgentRunManager is not initialized.");
    }
    return AgentRunManager.instance;
  }

  static initializeProcessInstance(options: AgentRunManagerOptions): AgentRunManager {
    if (AgentRunManager.instance) {
      throw new Error("The process AgentRunManager is already initialized.");
    }
    AgentRunManager.instance = new AgentRunManager(options);
    return AgentRunManager.instance;
  }

  static releaseProcessInstance(instance: AgentRunManager): void {
    if (AgentRunManager.instance === instance) AgentRunManager.instance = null;
  }

  constructor(options: AgentRunManagerOptions) {
    if (!options?.general || !options.activationRegistry || !options.providerInputNormalizer || options.runPasses === undefined) {
      throw new Error("AgentRunManager requires its General profile, activation registry, input normalizer and run-pass disposition.");
    }
    if (options.general.kind !== "general") throw new Error("AgentRunManager's General profile must be of kind 'general'.");
    if (typeof options.providerInputNormalizer.normalizeForProvider !== "function") {
      throw new Error("AgentRunManager provider input normalizer is invalid.");
    }
    this.general = options.general;
    this.providerInputNormalizer = options.providerInputNormalizer;
    this.runPasses = options.runPasses;
    this.activationRegistry = options.activationRegistry;
    logger.info("AgentRunManager initialized.");
  }

  /**
   * Attaches the Application profile (the application platform, during its build and before its binding recovery).
   * Answers the detach the platform calls when it closes; after it an application's run cannot be activated.
   */
  attachApplicationProfile(profile: AgentRunExecutionProfile): () => void {
    if (profile?.kind !== "application") throw new Error("Only an 'application' profile can be attached.");
    if (this.application) throw new Error("An Application profile is already attached.");
    this.application = profile;
    return () => { if (this.application === profile) this.application = null; };
  }

  /**
   * The profile the manager builds a run of `kind` with: the publisher relays a no-longer-live run's artifacts through it.
   * `application` while no Application profile is attached throws `ApplicationExecutionUnavailableError`.
   */
  executionProfile(kind: AgentRunExecutionProfileKind): AgentRunExecutionProfile {
    return this.profileOf(kind, null);
  }

  private profileOf(kind: AgentRunExecutionProfileKind, agentRunId: string | null): AgentRunExecutionProfile {
    if (kind === "general") return this.general;
    if (!this.application) throw new ApplicationExecutionUnavailableError(agentRunId);
    return this.application;
  }

  beginActivation(request: AgentRunActivationRequest): AgentRunActivationOperation {
    this.assertActivationAdmissionOpen();
    const runId = normalizeRequiredRunId(request.kind === "restore" ? request.context.runId : request.runId);
    const config = request.kind === "restore" ? request.context.config : request.config;
    let expectedPlatformId: string | null = null;
    let context: AgentRunContext<RuntimeAgentRunContext> | null = null;
    if (request.kind === "restore") context = request.context;
    if (request.kind === "platform_restore") {
      expectedPlatformId = request.platformAgentRunId?.trim();
      if (!expectedPlatformId || expectedPlatformId === runId) throw new AgentRunActivationError(
        "PLATFORM_AGENT_RUN_BINDING_INVALID", "The persisted provider conversation identity is missing or invalid.");
      context = new AgentRunContext({ runId, config,
        runtimeContext: buildAgentRunRestoreRuntimeContext(config, expectedPlatformId) });
    }
    // The run's own record decides its profile (an application's run never falls back to General).
    const profile = this.profileOf(profileKindOf(config), runId);
    const factory = profile.backendFactories[config.runtimeKind] ?? null;
    if (!factory) throw new AgentCreationError(`Runtime kind '${config.runtimeKind}' is not supported.`);
    const claim = this.activationRegistry.claim(runId);
    try {
      const preparation = factory.beginPreparation(context ? { kind: "restore", context } : { kind: "new", runId, config });
      let operation!: AgentRunActivationOperation;
      operation = beginAgentRunActivation({
        claim, registry: this.activationRegistry, profile,
        preparation,
        constructRun: (backend) => {
          const run = new AgentRun({ context: backend.getContext(), backend,
            providerInputNormalizer: this.providerInputNormalizer,
            inputPreface: profile.inputPreface, executionProfileKind: profile.kind });
          return run;
        },
        onPublished: run => this.notifyPublished(profile, run, request.kind),
        validateRun: run => { if (expectedPlatformId && run.getPlatformAgentRunId() !== expectedPlatformId) throw new PlatformAgentRunRestoreError(); },
        onTerminal: () => { this.activations.delete(operation); },
        // The run's local sessions: its Agent Tools MCP session and its credential-proxy pass (AR-002).
        releaseLocalSessions: () => {
          profile.runSessions.deactivateForRun(runId);
          this.runPasses?.revokeForRun(runId);
        },
      });
      this.activations.add(operation);
      return operation;
    } catch (error) { this.activationRegistry.releaseClaim(claim); throw error; }
  }

  closeActivationAdmission(): void { this.activationAdmissionOpen = false; }

  /**
   * Follows one run by its id: `listener` gets its live `AgentRun` now, if any, and each later one when it is published,
   * before anything is posted to it. Returns the unfollow.
   */
  followRun(runId: string, listener: (run: AgentRun) => void): () => void {
    const id = normalizeRequiredRunId(runId);
    const live = this.getActiveRun(id);
    const followers = this.runFollowers.get(id) ?? new Set<(run: AgentRun) => void>();
    const notify = (run: AgentRun): void => {
      if (!followers.has(notify)) return; // another listener may have unsubscribed it
      try { listener(run); } catch { logger.warn(`AgentRun follower of '${id}' failed.`); }
    };
    this.runFollowers.set(id, followers.add(notify));
    if (live) notify(live);
    return () => {
      followers.delete(notify);
      if (!followers.size && this.runFollowers.get(id) === followers) this.runFollowers.delete(id);
    };
  }

  private notifyPublished(profile: AgentRunExecutionProfile, run: AgentRun, activationKind: AgentRunActivationRequest["kind"]): void {
    const followers = this.runFollowers.get(run.runId);
    if (followers) for (const follow of [...followers]) follow(run);
    try {
      profile.lifecycleObserver.runPublished(run, activationKind);
    } catch (error) {
      logger.warn(`AgentRun lifecycle observer failed on publish of '${run.runId}': ${String(error)}`);
    }
  }

  private assertActivationAdmissionOpen(): void { if (!this.activationAdmissionOpen) throw new AgentCreationError("AgentRun activation admission is closed for process shutdown."); }

  hasActiveRun(runId: string): boolean { return this.getActiveRun(runId) !== null; }

  peekPublishedRun(runId: string): AgentRun | null { return this.activationRegistry.peekPublishedRun(runId.trim()); }

  getActiveRun(runId: string): AgentRun | null {
    return this.activationRegistry.getActiveRun(runId.trim());
  }

  listActiveRuns(): string[] {
    return this.activationRegistry.listActiveRunIds();
  }

  prepareAgentRunTermination(
    expectedRun: AgentRun,
  ): Promise<PreparedAgentRunTermination> {
    if (!this.isCurrentPublishedRun(expectedRun)) {
      return Promise.reject(new AgentTerminationError(
        `Agent run '${expectedRun.runId}' is not the current published run.`,
      ));
    }
    const existing = this.managedTerminationPreparations.get(expectedRun);
    if (existing) return existing;
    const quiescentAttempt = this.quiescentTerminationAttempts.get(expectedRun);
    if (quiescentAttempt) {
      return quiescentAttempt.then((prepared) => prepared ?? this.prepareAgentRunTermination(expectedRun));
    }
    const preparation = expectedRun.prepareTermination()
      .then((runPreparation) => createManagedAgentRunTermination({
        expectedRun,
        runPreparation,
        clearPreparation: () => {
          if (this.managedTerminationPreparations.get(expectedRun) === preparation) {
            this.managedTerminationPreparations.delete(expectedRun);
          }
        },
        finishPublished: (run, termination) => this.finishPublishedAgentRunTermination(run, termination),
      }));
    this.managedTerminationPreparations.set(expectedRun, preparation);
    void preparation.catch(() => {
      if (this.managedTerminationPreparations.get(expectedRun) === preparation) {
        this.managedTerminationPreparations.delete(expectedRun);
      }
    });
    return preparation;
  }

  async tryPrepareAgentRunTerminationIfQuiescent(
    expectedRun: AgentRun,
  ): Promise<PreparedAgentRunTermination | null> {
    this.assertCurrentPublishedRun(expectedRun);
    const existing = this.managedTerminationPreparations.get(expectedRun);
    if (existing || this.quiescentTerminationAttempts.has(expectedRun)) return null;
    let attempt!: Promise<PreparedAgentRunTermination | null>;
    attempt = expectedRun.tryPrepareTerminationIfQuiescent().then((runPreparation) => {
      if (!runPreparation) return null;
      let managedPromise!: Promise<PreparedAgentRunTermination>;
      const managed = createManagedAgentRunTermination({
        expectedRun,
        runPreparation,
        clearPreparation: () => {
          if (this.managedTerminationPreparations.get(expectedRun) === managedPromise) {
            this.managedTerminationPreparations.delete(expectedRun);
          }
        },
        finishPublished: (run, termination) => this.finishPublishedAgentRunTermination(run, termination),
      });
      managedPromise = Promise.resolve(managed);
      this.managedTerminationPreparations.set(expectedRun, managedPromise);
      return managed;
    });
    this.quiescentTerminationAttempts.set(expectedRun, attempt);
    void attempt.finally(() => {
      if (this.quiescentTerminationAttempts.get(expectedRun) === attempt) {
        this.quiescentTerminationAttempts.delete(expectedRun);
      }
    }).catch(() => undefined);
    return attempt;
  }

  private assertCurrentPublishedRun(expectedRun: AgentRun): void {
    if (!this.isCurrentPublishedRun(expectedRun)) {
      throw new AgentTerminationError(
        `Agent run '${expectedRun.runId}' is not the current published run.`,
      );
    }
  }

  private isCurrentPublishedRun(expectedRun: AgentRun): boolean {
    return this.activationRegistry.ownsPublishedOrRetired(expectedRun);
  }

  async terminateAgentRun(runId: string, onFenced?: () => void): Promise<boolean> {
    const normalizedRunId = normalizeRequiredRunId(runId);
    try {
      const activeRun = this.getActiveRun(normalizedRunId);
      if (!activeRun) return false;
      // Stop now: interrupt the active turn and cancel unstarted queued input before preparing.
      if (!(await activeRun.fenceInputAndInterruptForRootShutdown()).accepted) return false;
      onFenced?.();
      const prepared = await this.prepareAgentRunTermination(activeRun);
      return (await prepared.commit().finish()).accepted;
    } catch (error) {
      logger.error(`Failed to terminate agent run '${normalizedRunId}': ${String(error)}`);
      if (error instanceof AgentRunRemovalCleanupError || error instanceof AgentTerminationError) {
        throw error;
      }
      throw new AgentTerminationError(String(error));
    }
  }

  /**
   * Stops a run that is to go on: its turn is interrupted, then its runtime released, also when the interrupt went
   * unanswered. For an account change, and for a switch of a run at work (autobyteus-98).
   */
  async interruptAndRelease(run: AgentRun): Promise<boolean> {
    await this.interruptWithLimit(run);
    return (await this.releaseExactRun(run)).accepted;
  }

  /** Closes the run's input and interrupts its turn; waits a bounded time for the answer of the program. */
  async interruptWithLimit(run: AgentRun): Promise<void> {
    let timer: NodeJS.Timeout | undefined;
    const limit = new Promise<void>((resolve) => { timer = setTimeout(resolve, INTERRUPT_LIMIT_MS); });
    try {
      await Promise.race([run.fenceInputAndInterruptForRootShutdown().then(() => undefined, () => undefined), limit]);
    } finally { clearTimeout(timer); }
  }

  async stopAllAgentRuns(): Promise<void> {
    this.activationRegistry.blockNewClaims();
    const errors: unknown[] = [];
    for (const operation of this.activations) operation.cancel();
    for (const operation of this.activations) {
      const result = await operation.releasePrivate();
      if (result.kind === "quarantined") errors.push(result.error);
      if (result.kind === "pending") errors.push(new Error("AgentRun preparation is still pending during shutdown."));
      if (result.kind === "released") this.activations.delete(operation);
    }
    const snapshot = this.activationRegistry.snapshotForStop();
    errors.push(...snapshot.pruningErrors);

    // Fence every run at once so busy turns are interrupted together; then finish them in order.
    const fences = await Promise.allSettled(snapshot.activeRuns.map((run) => run.fenceInputAndInterruptForRootShutdown()));
    for (const [index, run] of snapshot.activeRuns.entries()) {
      const fence = fences[index]!;
      if (fence.status === "rejected") { errors.push(fence.reason); continue; }
      if (!fence.value.accepted) {
        errors.push(new Error(`Agent run '${run.runId}' did not accept the stop fence: ${fence.value.message ?? "no reason"}`));
        continue;
      }
      try {
        const prepared = await this.prepareAgentRunTermination(run);
        const termination = await prepared.commit().finish();
        if (!termination.accepted) {
          errors.push(new Error(`Agent run '${run.runId}' did not become inactive during stop.`));
        }
      } catch (error) {
        errors.push(error);
      }
    }
    if (errors.length > 0) throw new AggregateError(errors, "Failed to stop all agent runs.");
  }

  private async finishPublishedAgentRunTermination(
    expectedRun: AgentRun,
    runTermination: CommittedAgentRunTermination,
  ) {
    const result = await runTermination.finish();
    if (!result.accepted) return result;
    if (expectedRun.isActive()) {
      throw new AgentTerminationError(
        `Agent run '${expectedRun.runId}' accepted termination but remained active.`,
      );
    }
    const removal = this.activationRegistry.removeIfCurrent({
      runId: expectedRun.runId,
      expectedRun,
      reason: "explicit_termination",
    });
    if (removal.kind !== "removed") {
      throw new AgentTerminationError(
        `Agent run '${expectedRun.runId}' is no longer the current published run.`,
      );
    }
    this.activationRegistry.assertCleanupSucceeded(removal);
    return result;
  }

  /** Uses retained exact authority; never materializes or substitutes a run by ID. */
  async releaseExactRun(expectedRun: AgentRun) {
    if (!this.isCurrentPublishedRun(expectedRun)) throw new AgentTerminationError("Exact published/retired release authority is unavailable.");
    const errors: unknown[] = [];
    let result: Awaited<ReturnType<AgentRun["forceReleaseRuntime"]>> | undefined;
    try { result = await expectedRun.forceReleaseRuntime(); } catch (error) { errors.push(error); }
    // Listener/MCP attachment release is independent of provider stop proof. Keep the exact claim until both succeed.
    const attachments = this.activationRegistry.releaseRuntimeAttachments(expectedRun);
    errors.push(...attachments.errors);
    if (errors.length) throw new AggregateError(errors, "Exact AgentRun runtime/component release failed.");
    if (!result!.accepted) return result!;
    if (expectedRun.isActive()) throw new AgentTerminationError("Exact runtime accepted release but remained active.");
    const removal = this.activationRegistry.removeIfCurrent({ runId: expectedRun.runId, expectedRun, reason: "explicit_termination" });
    if (removal.kind !== "removed") throw new AgentTerminationError("Exact runtime removal authority is unavailable.");
    this.activationRegistry.assertCleanupSucceeded(removal);
    return result!;
  }

  /**
   * Exact-releases the run for this id that went offline and still owes its release, proving its
   * runtime stopped before a replacement may be claimed. No-op when nothing is owed; a published run
   * only when its stop is under way and its runtime has ended. Every failure is retryable: a later
   * call joins or repeats the same release.
   */
  async releaseRetiredRun(runId: string): Promise<void> {
    const retiredRun = this.activationRegistry.getRetiredRun(normalizeRequiredRunId(runId));
    if (!retiredRun) return;
    let failure: unknown;
    try {
      const result = await this.releaseExactRun(retiredRun);
      if (result.accepted) return;
      failure = new AgentTerminationError(result.message ?? "The previous runtime did not accept its release.");
    } catch (error) {
      failure = error;
    }
    logger.warn(`AGENT_RUN_PREVIOUS_RUNTIME_RELEASE_PENDING agentRunId=${retiredRun.runId}: ${String(failure)}`);
    throw new PreviousRuntimeReleasePendingError(failure);
  }
}

export type AgentRunActivationRequest =
  | Readonly<{ kind: "new"; runId: string; config: AgentRunConfig }>
  | Readonly<{ kind: "restore"; context: AgentRunContext<RuntimeAgentRunContext> }>
  | Readonly<{ kind: "platform_restore"; runId: string; config: AgentRunConfig; platformAgentRunId: string }>;
