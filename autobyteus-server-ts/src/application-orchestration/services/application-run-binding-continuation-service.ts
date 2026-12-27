import { applicationErrorText } from "autobyteus-ts/secrets/key-problem.js";
import { applicationFailureText, throwApplicationRunError } from "./application-run-errors.js";
import {
  ApplicationAgentTargetError,
  type ApplicationAgentContinueResult,
  type ApplicationAgentTargetAddress,
  type ApplicationAgentModelChoice,
  type ApplicationAgentModelRef,
  type ApplicationAgentSwitchOutcome,
  type ApplicationAgentSwitchResult,
} from "@autobyteus/application-sdk-contracts";
import type { ApplicationAgentBindingRecord } from "../domain/models.js";
import type { ApplicationRunBindingStore } from "../stores/application-run-binding-store.js";
import type { ApplicationBindingOperationQueue } from "./application-binding-operation-queue.js";
import {
  ApplicationSavedLaunchSwitches,
  refusedText,
  switchOf,
  type AgentSwitchEnd,
  type SavedLaunchNow,
  type SavedLaunchOutcome,
} from "./application-saved-launch-switches.js";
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
import type { ContinueOutcome } from "../../agent-collaboration/execution/services/failed-turn-continuation.js";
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

const appSwitch = (input: ConversationRunSwitch): Omit<InPlaceRuntimeSwitchInput, "agentRunId"> => switchOf(input.from, input.to);

type ConversationSwitchedListener = (applicationId: string, address: ApplicationAgentTargetAddress) => void;

const continueResult = (result: ContinueOutcome): ApplicationAgentContinueResult => {
  switch (result.outcome) {
    case "accepted": return { outcome: "ACCEPTED", reason: null };
    case "already_continued": return { outcome: "ALREADY_CONTINUED", reason: null };
    case "not_continuable": return { outcome: "NOT_CONTINUABLE", reason: null };
    case "not_accepted": return { outcome: "NOT_ACCEPTED", reason: applicationErrorText(result.reason ?? null, result.keyProblem) };
    // A Continue without a switch has no other outcome.
    default: return { outcome: "NOT_ACCEPTED", reason: null };
  }
};

/**
 * The continuation of an app's binding (autobyteus-789 DS-F2): reopen and idle shutdown, the switch of its runtime and
 * model and the Continue of its failed turn (autobyteus-844), the open conversations of a replaced app taken up again on
 * its new version (autobyteus-87), and the switch of its conversations to a saved launch (autobyteus-98), each in the
 * binding's operation queue. It writes no status itself: the observer writes ATTACHED (its initial ATTACHED handling),
 * the terminal transition service writes TERMINATED. When to reopen or shut down is the app's; whether a run is quiet is
 * its owner's.
 */
export class ApplicationRunBindingContinuationService {
  private conversationSwitched: ConversationSwitchedListener | null = null;
  private readonly savedLaunches: ApplicationSavedLaunchSwitches;

  constructor(private readonly dependencies: Readonly<{
    queue: ApplicationBindingOperationQueue;
    bindingStore: ApplicationRunBindingStore;
    runObserverService: ApplicationRunObserverService;
    terminalTransitionService: ApplicationRunBindingTerminalTransitionService;
    agentExecution: ApplicationAgentExecution;
    teamExecution: ApplicationTeamExecution;
    conversationRuns: ApplicationExecutionConversationRuns;
    /** Told when a reopened binding is back in the app's Agent activity. */
    agentActivity: Pick<RunningApplicationsFeed, "agentActivityChanged">;
  }>) {
    const { bindingStore, conversationRuns, agentExecution, teamExecution } = dependencies;
    this.savedLaunches = new ApplicationSavedLaunchSwitches({
      bindingStore, conversationRuns, agentExecution, teamExecution,
      afterAgentSwitch: (applicationId, bindingId, end) => this.afterAgentSwitch(applicationId, bindingId, end),
      memberSwitched: (applicationId, bindingId, memberAddress) => this.switched(applicationId, bindingId, memberAddress),
    });
  }

  /** Told after a conversation switched, its binding attached again or ended by then. It has one listener. */
  onConversationSwitched(listener: ConversationSwitchedListener): () => void {
    this.conversationSwitched = listener;
    return () => { if (this.conversationSwitched === listener) this.conversationSwitched = null; };
  }

  /**
   * Switches the binding's conversations to the launch Configure gives them (autobyteus-98 DS-002, DS-003), read when
   * their turn comes: one outcome per address, `null` for an agent binding's. An agent at work is stopped, switched and
   * told to go on. It never rejects for a conversation that could not be switched.
   */
  switchToSaved(
    applicationId: string,
    bindingId: string,
    memberAddresses: readonly (string | null)[],
    launchNow: SavedLaunchNow,
  ): Promise<SavedLaunchOutcome[]> {
    return this.dependencies.queue.run(applicationId, bindingId, () =>
      this.savedLaunches.switchTo(applicationId, bindingId, memberAddresses, launchNow));
  }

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
   *   (ATTACHED or FAILED) is switched in place and stays attached, `WORKING` when its run is not quiet (autobyteus-98);
   *   one whose run the switch leaves down ends. An ended one only has the switch committed: it applies when the run is
   *   restored.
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
    }).catch(throwApplicationRunError);
  }

  /** Continues a conversation's failed turn on its current model (DS-004): an ended binding is reopened first. */
  continueTurn(
    applicationId: string,
    bindingId: string,
    input: ConversationMember & Readonly<{ turnId: string }>,
  ): Promise<ApplicationAgentContinueResult> {
    return this.dependencies.queue.run<ApplicationAgentContinueResult>(applicationId, bindingId, async () => {
      const stored = await this.requireBinding(applicationId, bindingId);
      if (stored.status === "TERMINATING") return { outcome: "NOT_ACCEPTED", reason: "its run is ending" };
      const binding = await this.reopenEnded(applicationId, stored);
      return continueResult(binding.runtime.subject === "AGENT_RUN"
        ? await this.dependencies.agentExecution.continueFailedTurn(binding.runtime.agentRunId, input.turnId)
        : await this.dependencies.teamExecution.continueMemberTurn(binding.runtime.teamRunId, input.memberRunId!, input.turnId));
    }).catch(throwApplicationRunError);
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

  /**
   * After a replaced application returns to service (autobyteus-87, DS-004): each open conversation at rest is ended by
   * its owner and brought back, as a restart of AutoByteus does, so its agents start on the version now in place. All are
   * ended before the first is brought back: a run still alive holds the workspace's skill folders of the old version, and
   * a new one with a skill of the same name in another folder could not start (UC-014). The bindings stay open and the
   * application is told nothing. One that works is left as it is until it next starts. One that cannot be brought back
   * ends as idle, so it can be reopened later and then says why. Never rejects.
   */
  async takeUpOpenConversationsAgain(applicationId: string): Promise<void> {
    const failed = (what: string) => (error: unknown): void =>
      logger.warn(`${what} could not be taken up again after its application changed: ${applicationFailureText(error)}`);
    const inTurn = <T>(bindingId: string, step: () => Promise<T>): Promise<T | void> =>
      this.dependencies.queue.run(applicationId, bindingId, step).catch(failed(`Application conversation '${bindingId}'`));
    try {
      const ended: string[] = [];
      for (const { bindingId } of await this.dependencies.bindingStore.listNonterminalBindings(applicationId)) {
        if (await inTurn(bindingId, () => this.endIfQuiet(applicationId, bindingId))) ended.push(bindingId);
      }
      for (const bindingId of ended) await inTurn(bindingId, () => this.bringBackOrEnd(applicationId, bindingId));
    } catch (error) {
      failed(`The open conversations of '${applicationId}'`)(error);
    }
  }

  /** The first pass for one binding, in its queue: true when its run was ended and is to be brought back. */
  private async endIfQuiet(applicationId: string, bindingId: string): Promise<boolean> {
    const binding = await this.openBinding(applicationId, bindingId);
    if (!binding) return false;
    const prepared = await this.prepare(binding);
    if (prepared.kind !== "prepared") return false;
    // A run that was not ended keeps its binding open, so it is observed again.
    await this.endRun(binding, prepared, () => this.observeAgain(binding));
    return true;
  }

  /** The second pass for one ended binding, in its queue. One stopped since the first pass stays stopped. */
  private async bringBackOrEnd(applicationId: string, bindingId: string): Promise<void> {
    const binding = await this.openBinding(applicationId, bindingId);
    if (!binding) return;
    try {
      await this.bringBack(applicationId, binding);
    } catch (error) {
      logger.warn(`Application conversation '${bindingId}' could not be brought back and is ended: ${applicationFailureText(error)}`);
      await this.endedAsIdle(applicationId, binding);
    }
  }

  /** The binding while its conversation is open (ATTACHED or FAILED), else null. */
  private async openBinding(applicationId: string, bindingId: string): Promise<ApplicationAgentBindingRecord | null> {
    const binding = await this.dependencies.bindingStore.getBinding(applicationId, bindingId);
    return binding && (binding.status === "ATTACHED" || binding.status === "FAILED") ? binding : null;
  }

  private async requireBinding(applicationId: string, bindingId: string): Promise<ApplicationAgentBindingRecord> {
    const binding = await this.dependencies.bindingStore.getBinding(applicationId, bindingId);
    if (!binding || binding.status === "ORPHANED") throw targetNotAvailable("its run is gone.");
    return binding;
  }

  /** `reopen`, for a caller already in the binding's queue. */
  private async reopenEnded(applicationId: string, binding: ApplicationAgentBindingRecord): Promise<ApplicationAgentBindingRecord> {
    return binding.status === "TERMINATED" ? this.bringBack(applicationId, binding) : binding;
  }

  /** Restores the binding's stopped run through its owner and observes it again; resolves when it is ATTACHED. */
  private async bringBack(applicationId: string, binding: ApplicationAgentBindingRecord): Promise<ApplicationAgentBindingRecord> {
    try {
      if (binding.runtime.subject === "AGENT_RUN") await this.dependencies.agentExecution.restoreAgentRun(binding.runtime.agentRunId);
      else await this.dependencies.teamExecution.restoreTeamRunForInput(binding.runtime.teamRunId);
    } catch (error) {
      throw new ApplicationAgentTargetError("RUN_NOT_RESTORED", applicationFailureText(error));
    }
    const attached = await this.dependencies.runObserverService.attachBinding(binding, { awaitInitialAttached: true });
    const reopened = attached ? await this.dependencies.bindingStore.getBinding(applicationId, binding.bindingId) : null;
    if (reopened?.status !== "ATTACHED") throw targetNotAvailable("its run ended before it was reopened.");
    this.dependencies.agentActivity.agentActivityChanged(applicationId);
    return reopened;
  }

  /** Ends a quiet run's binding as idle, in the order and with the failure handling `shutDownIfIdle` states. */
  private async endAsIdle(
    applicationId: string,
    binding: ApplicationAgentBindingRecord,
    prepared: Extract<RunIdleShutdownPreparation, { kind: "prepared" }>,
  ): Promise<ApplicationAgentBindingRecord | null> {
    await this.endRun(binding, prepared);
    return this.endedAsIdle(applicationId, binding);
  }

  /** Ends the run unseen by the application: detach the observer → finish (else the owner's Stop). */
  private async endRun(
    binding: ApplicationAgentBindingRecord,
    prepared: Extract<RunIdleShutdownPreparation, { kind: "prepared" }>,
    whenNotStopped: () => Promise<void> = async () => undefined,
  ): Promise<void> {
    try {
      await this.dependencies.runObserverService.detachBinding(binding.bindingId);
    } catch (error) {
      prepared.cancel();
      void this.observeAgain(binding);
      throw error;
    }
    if (await this.finish(prepared)) return;
    try {
      await this.stopAsOwner(binding);
    } catch (error) {
      await whenNotStopped();
      throw error;
    }
  }

  /** The end of a binding whose run ended as idle: TERMINATED, and the application is told. */
  private endedAsIdle(applicationId: string, binding: ApplicationAgentBindingRecord): Promise<ApplicationAgentBindingRecord | null> {
    return this.dependencies.terminalTransitionService.transition({
      applicationId, bindingId: binding.bindingId, status: "TERMINATED", reason: IDLE_SHUTDOWN_REASON, endedWhileWorking: false,
    });
  }

  private async observeAgain(binding: ApplicationAgentBindingRecord): Promise<void> {
    await this.dependencies.runObserverService.attachBinding(binding).catch((error: unknown) => {
      logger.warn(`Binding '${binding.bindingId}' could not be observed again after an end that did not happen: ${String(error)}`);
    });
  }

  /**
   * What follows an agent's switch. A run it left down ends the binding here: nobody else ends a failed one, and a chat
   * brings back only an ended conversation. Otherwise another launch is told.
   */
  private async afterAgentSwitch(applicationId: string, bindingId: string, end: AgentSwitchEnd): Promise<void> {
    if ("notStarted" in end && end.notStarted) await this.endWithoutRun(applicationId, bindingId, end.interrupted);
    else if (end.kind === "switched") await this.switched(applicationId, bindingId, null);
  }

  /**
   * A conversation is on another launch: a failed binding counts as attached again, then the conversation's open pages
   * are told.
   */
  private async switched(applicationId: string, bindingId: string, memberAddress: string | null): Promise<void> {
    try {
      const binding = await this.dependencies.bindingStore.getBinding(applicationId, bindingId);
      if (binding?.status === "FAILED") {
        await this.dependencies.runObserverService.attachBinding(binding, { awaitInitialAttached: true });
        this.dependencies.agentActivity.agentActivityChanged(applicationId);
      }
      this.tellSwitched(applicationId, bindingId, memberAddress);
    } catch (error) {
      logger.warn(`Binding '${bindingId}' could not be observed again after its switch: ${applicationFailureText(error)}`);
    }
  }

  /**
   * Ends an agent's binding whose run a switch left down, as its observer ends one. Detached first, so the application is
   * told once; a binding that ended meanwhile stays as it is. A failure changes nothing of the switch's outcome.
   */
  private async endWithoutRun(applicationId: string, bindingId: string, endedWhileWorking: boolean): Promise<void> {
    try {
      await this.dependencies.runObserverService.detachBinding(bindingId);
      await this.dependencies.terminalTransitionService.transition({
        applicationId, bindingId, status: "TERMINATED", reason: "runtime_terminated", endedWhileWorking,
      });
      this.tellSwitched(applicationId, bindingId, null);
    } catch (error) {
      logger.warn(`Binding '${bindingId}' could not be ended after its switch left it without a run: ${applicationFailureText(error)}`);
    }
  }

  private tellSwitched(applicationId: string, bindingId: string, memberAddress: string | null): void {
    this.conversationSwitched?.(applicationId, { bindingId, memberAddress: memberAddress as ApplicationAgentTargetAddress["memberAddress"] });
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
    const switched = binding.status === "TERMINATED"
      ? await agentExecution.switchRuntimeInPlace(change)
      : await agentExecution.switchBoundRunInPlace(change, "idle");
    if (switched.kind === "not_quiet") return switchResult("WORKING");
    await this.afterAgentSwitch(applicationId, binding.bindingId, switched);
    switch (switched.kind) {
      case "switched": {
        // As for any pick, a runtime that does not start is told with the next message; the pick is switched and saved.
        const notStarted = "notStarted" in switched ? switched.notStarted : null;
        if (notStarted) logger.warn(`Binding '${binding.bindingId}' is switched, but its new runtime did not start: ${notStarted.reason}`);
        return switchResult("SWITCHED");
      }
      case "already_switched": return switchResult("ALREADY_SWITCHED");
      case "refused": return switchResult("REFUSED", refusedText(switched));
    }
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
      case "failed": return switchResult("REFUSED", applicationErrorText(outcome.reason, outcome.keyProblem));
      // Nothing is posted with a member switch, so it is switched.
      case "switched": case "switched_not_posted": {
        const member = binding.runtime.members.find((candidate) => candidate.agentRunId === run.memberRunId);
        if (member) await this.switched(applicationId, binding.bindingId, member.memberAddress);
        return switchResult("SWITCHED");
      }
    }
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
