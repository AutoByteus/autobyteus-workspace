import {
  ApplicationAgentTargetError,
  type ApplicationAgentContinueResult,
  type ApplicationAgentModelChoice,
  type ApplicationAgentModelRef,
  type ApplicationAgentSwitchOutcome,
  type ApplicationAgentSwitchResult,
} from "@autobyteus/application-sdk-contracts";
import type { ApplicationAgentBindingRecord } from "../domain/models.js";
import type { ApplicationRunBindingStore } from "../stores/application-run-binding-store.js";
import type { ApplicationBindingOperationQueue } from "./application-binding-operation-queue.js";
import type { ApplicationRunObserverService } from "./application-run-observer-service.js";
import type { ApplicationRunBindingTerminalTransitionService } from "./application-run-binding-terminal-transition-service.js";
import type { RunningApplicationsFeed } from "./running-applications-feed.js";
import type {
  ApplicationAgentExecution,
  ApplicationConversationRun,
  ApplicationExecutionConversationRuns,
  ApplicationTeamExecution,
  InPlaceRuntimeSwitchInput,
} from "../../application-platform/execution/application-execution-scope-contracts.js";
import { conversationSwitchTarget } from "./conversation-switch-target.js";
import type { PersonSwitchRecorder } from "../../model-routing/services/person-switch-recorder.js";
import type { ContinueOutcome } from "../../agent-collaboration/execution/services/failed-turn-continuation.js";
import type { RuntimeKind } from "../../runtime-management/runtime-kind-enum.js";
import type { RunIdleShutdownPreparation } from "../../agent-execution/domain/run-idle-shutdown-preparation.js";

const logger = { warn: (...args: unknown[]) => console.warn(...args) };

export const IDLE_SHUTDOWN_REASON = "idle_shutdown";

const targetNotAvailable = (detail: string): ApplicationAgentTargetError =>
  new ApplicationAgentTargetError("TARGET_NOT_AVAILABLE", `The application agent target is not available: ${detail}`);

/** Which conversation of a binding is switched or continued: a Team binding's member (`null`: the agent binding's run). */
type ConversationMember = Readonly<{ memberRunId: string | null }>;

export type ConversationRunSwitch = ConversationMember & Readonly<{
  from: ApplicationAgentModelRef;
  to: ApplicationAgentModelChoice;
  /** The run's own turn id of the failed turn the switch is for; `null`: the switch is for no failed turn. */
  turnId: string | null;
}>;

const switchResult = (outcome: ApplicationAgentSwitchOutcome, reason: string | null = null): ApplicationAgentSwitchResult =>
  ({ outcome, reason });

/**
 * An application's own switch (a person's): from the launch the run is on now to the pick. A switch still pending since an
 * earlier pick is changed, not refused (SR-006): the app offers switching again before the next message.
 */
const appSwitch = (input: ConversationRunSwitch): Omit<InPlaceRuntimeSwitchInput, "agentRunId"> => ({
  from: input.from,
  launch: { runtimeKind: input.to.runtimeKind as RuntimeKind, llmModelIdentifier: input.to.llmModelIdentifier, llmConfig: input.to.llmConfig },
  cause: null,
  pendingSwitch: "re_edit",
});

const continueResult = (result: ContinueOutcome): ApplicationAgentContinueResult => {
  switch (result.outcome) {
    case "accepted": return { outcome: "ACCEPTED", reason: null };
    case "already_continued": return { outcome: "ALREADY_CONTINUED", reason: null };
    case "not_continuable": return { outcome: "NOT_CONTINUABLE", reason: null };
    // A Continue without a switch has no other outcome.
    default: return { outcome: "NOT_ACCEPTED", reason: result.outcome === "not_accepted" ? result.reason ?? null : null };
  }
};

/**
 * The continuation of an app's binding (autobyteus-789 DS-F2): reopen and idle shutdown, and the switch of its runtime and
 * model and the Continue of its failed turn (autobyteus-844), each in the binding's operation queue. It writes no status itself: the observer writes ATTACHED (its initial ATTACHED handling), the terminal transition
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
    conversationRuns: ApplicationExecutionConversationRuns;
    switchRecorder: Pick<PersonSwitchRecorder, "record">;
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
    return this.dependencies.queue.run(applicationId, bindingId, async () =>
      this.reopenEnded(applicationId, await this.requireBinding(applicationId, bindingId)));
  }

  /**
   * Switches the runtime and model of one conversation (autobyteus-844 DS-003). It acts only while the run is still on
   * `from`, and, with `turnId`, while that failure is open.
   * - An agent binding: the switch's checks first (a refused switch leaves the conversation as it was); then a live binding
   *   (ATTACHED or FAILED) is ended as idle, `WORKING` when its run is not quiet, and the switch is committed on the stopped
   *   run. The binding stays TERMINATED: the app reopens it and follows before the next input, which applies the switch.
   * - A Team binding: the Team runs on and only the member stops and is switched; an ended binding is reopened first, so the
   *   Team ends by the app's usual idle shutdown.
   */
  switchModel(applicationId: string, bindingId: string, input: ConversationRunSwitch): Promise<ApplicationAgentSwitchResult> {
    return this.dependencies.queue.run(applicationId, bindingId, async () => {
      const binding = await this.requireBinding(applicationId, bindingId);
      if (binding.status === "TERMINATING") return switchResult("WORKING");
      return binding.runtime.subject === "AGENT_RUN"
        ? this.switchAgent(applicationId, binding, binding.runtime.agentRunId, input)
        : this.switchMember(applicationId, binding, binding.runtime.teamRunId, input);
    });
  }

  /** Continues a conversation's failed turn on its current model (DS-004): an ended binding is reopened first. */
  continueTurn(
    applicationId: string,
    bindingId: string,
    input: ConversationMember & Readonly<{ turnId: string }>,
  ): Promise<ApplicationAgentContinueResult> {
    return this.dependencies.queue.run(applicationId, bindingId, async () => {
      const stored = await this.requireBinding(applicationId, bindingId);
      if (stored.status === "TERMINATING") return { outcome: "NOT_ACCEPTED", reason: "its run is ending" };
      const binding = await this.reopenEnded(applicationId, stored);
      return continueResult(binding.runtime.subject === "AGENT_RUN"
        ? await this.dependencies.agentExecution.continueFailedTurn(binding.runtime.agentRunId, input.turnId)
        : await this.dependencies.teamExecution.continueMemberTurn(binding.runtime.teamRunId, input.memberRunId!, input.turnId));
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
      return { shutDown: true, binding: await this.endAsIdle(applicationId, binding, prepared) };
    });
  }

  private async requireBinding(applicationId: string, bindingId: string): Promise<ApplicationAgentBindingRecord> {
    const binding = await this.dependencies.bindingStore.getBinding(applicationId, bindingId);
    if (!binding || binding.status === "ORPHANED") throw targetNotAvailable("its run is gone.");
    return binding;
  }

  /** `reopen`, for a caller already in the binding's queue. */
  private async reopenEnded(applicationId: string, binding: ApplicationAgentBindingRecord): Promise<ApplicationAgentBindingRecord> {
    if (binding.status !== "TERMINATED") return binding;
    try {
      if (binding.runtime.subject === "AGENT_RUN") await this.dependencies.agentExecution.restoreAgentRun(binding.runtime.agentRunId);
      else await this.dependencies.teamExecution.restoreTeamRunForInput(binding.runtime.teamRunId);
    } catch (error) {
      throw new ApplicationAgentTargetError("RUN_NOT_RESTORED", error instanceof Error ? error.message : String(error));
    }
    const attached = await this.dependencies.runObserverService.attachBinding(binding, { awaitInitialAttached: true });
    const reopened = attached ? await this.dependencies.bindingStore.getBinding(applicationId, binding.bindingId) : null;
    if (reopened?.status !== "ATTACHED") throw targetNotAvailable("its run ended before it was reopened.");
    this.dependencies.agentActivity.agentActivityChanged(applicationId);
    return reopened;
  }

  /**
   * Ends a live binding as idle, its run quiet (`prepared`) or already stopped (`null`): detach the observer → finish →
   * TERMINATED `idle_shutdown` (the order and failure handling of `shutDownIfIdle`).
   */
  private async endAsIdle(
    applicationId: string,
    binding: ApplicationAgentBindingRecord,
    prepared: Extract<RunIdleShutdownPreparation, { kind: "prepared" }> | null,
  ): Promise<ApplicationAgentBindingRecord | null> {
    const { bindingId } = binding;
    try {
      await this.dependencies.runObserverService.detachBinding(bindingId);
    } catch (error) {
      prepared?.cancel();
      void this.dependencies.runObserverService.attachBinding(binding).catch((attachError: unknown) => {
        logger.warn(`Binding '${bindingId}' could not be observed again after a cancelled idle shutdown: ${String(attachError)}`);
      });
      throw error;
    }
    if (prepared && !(await this.finish(prepared))) await this.stopAsOwner(binding);
    return this.dependencies.terminalTransitionService.transition({
      applicationId, bindingId, status: "TERMINATED", reason: IDLE_SHUTDOWN_REASON, endedWhileWorking: false,
    });
  }

  private async switchAgent(
    applicationId: string,
    binding: ApplicationAgentBindingRecord,
    agentRunId: string,
    input: ConversationRunSwitch,
  ): Promise<ApplicationAgentSwitchResult> {
    const { agentExecution } = this.dependencies;
    const change: InPlaceRuntimeSwitchInput = { agentRunId, ...appSwitch(input) };
    const refusal = await agentExecution.checkRuntimeSwitch(change);
    if (refusal) return refusal.kind === "refused" ? switchResult("REFUSED", refusal.reason) : switchResult("ALREADY_SWITCHED");
    if (await this.isTaken({ agentRunId }, input.turnId)) return switchResult("ALREADY_CONTINUED");
    if (binding.status === "ATTACHED" || binding.status === "FAILED") {
      const prepared = await this.prepare(binding);
      if (prepared.kind === "not_quiet") return switchResult("WORKING");
      await this.endAsIdle(applicationId, binding, prepared.kind === "prepared" ? prepared : null);
    }
    const switched = await agentExecution.switchRuntimeInPlace(change);
    if (switched.kind === "switched") return this.committedSwitch({ agentRunId }, input);
    return switched.kind === "refused" ? switchResult("REFUSED", switched.reason) : switchResult("ALREADY_SWITCHED");
  }

  private async switchMember(
    applicationId: string,
    binding: ApplicationAgentBindingRecord,
    teamRunId: string,
    input: ConversationRunSwitch,
  ): Promise<ApplicationAgentSwitchResult> {
    const run = { teamRunId, memberRunId: input.memberRunId! };
    const facts = await this.dependencies.conversationRuns.factsOf(run);
    if (!facts) return switchResult("REFUSED", "the member has no stored run");
    // Asked before an ended Team is restored; the member switch checks it again in the Team's gate (R-12).
    if (facts.runtimeKind !== input.from.runtimeKind || facts.llmModelIdentifier !== input.from.llmModelIdentifier) {
      return switchResult("ALREADY_SWITCHED");
    }
    if (await this.isTaken(run, input.turnId)) return switchResult("ALREADY_CONTINUED");
    await this.reopenEnded(applicationId, binding);
    const outcome = await this.dependencies.teamExecution.switchMemberRuntime(teamRunId, run.memberRunId, appSwitch(input));
    switch (outcome.kind) {
      case "already_switched": return switchResult("ALREADY_SWITCHED");
      case "not_quiet": return switchResult("WORKING");
      case "failed": return switchResult("REFUSED", outcome.reason);
      // Nothing is posted with a member switch, so it is switched.
      case "switched": case "switched_not_posted": return this.committedSwitch(run, input);
    }
  }

  /** A record failure cannot undo the committed switch. A header switch is not a response to a proposal. */
  private async committedSwitch(run: ApplicationConversationRun, input: ConversationRunSwitch): Promise<ApplicationAgentSwitchResult> {
    if (input.turnId !== null) {
      const target = conversationSwitchTarget(run);
      try {
        await this.dependencies.switchRecorder.record({
          ...target, turnId: input.turnId, to: { ...input.to, llmConfig: input.to.llmConfig ?? {} },
        });
      } catch (error) {
        logger.warn(`The switch record of application agent run '${target.agentRunId}' could not be written: ${String(error)}`);
      }
    }
    return switchResult("SWITCHED");
  }

  /** The switch is for a failed turn that can no longer be continued. */
  private async isTaken(run: ApplicationConversationRun, turnId: string | null): Promise<boolean> {
    return turnId !== null && await this.dependencies.conversationRuns.failureStateOf(run, turnId) !== "open";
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
