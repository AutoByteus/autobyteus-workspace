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
import { AGENT_CONVERSATION, isSameConversationLaunch, type ConversationSwitch } from "../domain/conversation-switch.js";
import type { ApplicationConversationSwitchStore } from "../stores/application-conversation-switch-store.js";
import type { ApplicationRunBindingStore } from "../stores/application-run-binding-store.js";
import type { ApplicationBindingOperationQueue } from "./application-binding-operation-queue.js";
import { ApplicationWaitingSwitchFollowUp, type WaitingSwitchReason } from "./application-waiting-switch-follow-up.js";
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
import type { QuietRunSwitchResult } from "../../agent-execution/services/switch-quiet-run-as-owner.js";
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
 * An application's own switch (a person's pick or Save): from the launch the run is on now to the chosen one. A switch
 * still pending from an earlier one is changed, not refused (SR-006): the app offers switching again before the next message.
 */
const appSwitch = (input: ConversationRunSwitch): Omit<InPlaceRuntimeSwitchInput, "agentRunId"> => switchOf(input.from, input.to);

const launchOf = (to: ApplicationAgentModelChoice): ApplicationAgentModelChoice =>
  ({ runtimeKind: to.runtimeKind, llmModelIdentifier: to.llmModelIdentifier, llmConfig: to.llmConfig });

const switchOf = (
  from: Readonly<{ runtimeKind: string; llmModelIdentifier: string }>,
  to: ApplicationAgentModelChoice,
): Omit<InPlaceRuntimeSwitchInput, "agentRunId"> => ({
  from: { runtimeKind: from.runtimeKind, llmModelIdentifier: from.llmModelIdentifier },
  launch: { ...launchOf(to), runtimeKind: to.runtimeKind as RuntimeKind },
  cause: null,
  pendingSwitch: "re_edit",
});

/** What applying one conversation's waiting switch did. */
export type WaitingSwitchOutcome =
  | Readonly<{ kind: "switched" | "already" }>
  | Readonly<{ kind: "waiting"; on: WaitingSwitchReason }>
  | Readonly<{ kind: "refused"; reason: string }>;

type ConversationSwitchedListener = (applicationId: string, address: ApplicationAgentTargetAddress) => void;

const refusedText = (refusal: Extract<QuietRunSwitchResult, { kind: "refused" }>): string =>
  applicationErrorText(refusal.reason, "keyProblem" in refusal ? refusal.keyProblem : null);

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
 * its new version (autobyteus-87), and the switches that a saved launch leaves waiting for its conversations
 * (autobyteus-98), each in the binding's operation queue. A waiting switch is applied when an agent comes to rest, before
 * the conversation's next input, before a reopen or a Continue, and when the application's bindings are resumed, and tried
 * again as its follow-up says. It writes no status itself: the observer writes ATTACHED (its initial ATTACHED handling),
 * the terminal transition service writes TERMINATED. When to reopen or shut down is the app's; whether a run is quiet is
 * its owner's.
 */
export class ApplicationRunBindingContinuationService {
  private conversationSwitched: ConversationSwitchedListener | null = null;
  private readonly followUp: ApplicationWaitingSwitchFollowUp;
  private readonly stopFollowingRest: () => void;
  private disposed = false;

  constructor(private readonly dependencies: Readonly<{
    queue: ApplicationBindingOperationQueue;
    bindingStore: ApplicationRunBindingStore;
    runObserverService: ApplicationRunObserverService;
    terminalTransitionService: ApplicationRunBindingTerminalTransitionService;
    agentExecution: ApplicationAgentExecution;
    teamExecution: ApplicationTeamExecution;
    conversationRuns: ApplicationExecutionConversationRuns;
    /** Read and removed here only; written with the Save that asks for them. */
    switchStore: Pick<ApplicationConversationSwitchStore, "listForBinding" | "listBindingIds" | "remove">;
    /** Told when a reopened binding is back in the app's Agent activity. */
    agentActivity: Pick<RunningApplicationsFeed, "agentActivityChanged">;
  }>) {
    const apply = (applicationId: string, bindingId: string): void => { void this.applyWaitingSwitches(applicationId, bindingId); };
    this.followUp = new ApplicationWaitingSwitchFollowUp({
      isWorking: (bindingId) => dependencies.runObserverService.isWorking(bindingId), tryAgain: apply });
    this.stopFollowingRest = dependencies.runObserverService.onAgentAtRest(apply);
  }

  /** No switch is started on its own from here on: the platform stops, and stopping brings runs to rest. */
  dispose(): void {
    this.disposed = true;
    this.stopFollowingRest();
    this.followUp.dispose();
  }

  /** Told after a conversation switched, a failed binding attached again by then. It has one listener. */
  onConversationSwitched(listener: ConversationSwitchedListener): () => void {
    this.conversationSwitched = listener;
    return () => { if (this.conversationSwitched === listener) this.conversationSwitched = null; };
  }

  /** Applies what waits for the binding's conversations (DS-005). One outcome per waiting switch; it switches nothing else. */
  applyWaitingSwitches(applicationId: string, bindingId: string): Promise<WaitingSwitchOutcome[]> {
    return this.dependencies.queue.run(applicationId, bindingId, () => this.applyWaiting(applicationId, bindingId));
  }

  /** `applyWaitingSwitches` before an input, for a caller already in the binding's queue. It never rejects: a conversation
   * that could not switch takes the input on the model it has. */
  async beforeInput(applicationId: string, bindingId: string): Promise<void> {
    await this.applyWaiting(applicationId, bindingId);
  }

  /** At the start: every binding of the application that has a waiting switch, one after the other. It never rejects. */
  async applyAllWaitingSwitches(applicationId: string): Promise<void> {
    try {
      for (const bindingId of await this.dependencies.switchStore.listBindingIds(applicationId)) {
        if (this.disposed) return;
        await this.applyWaitingSwitches(applicationId, bindingId);
      }
    } catch (error) {
      logger.warn(`The waiting switches of application '${applicationId}' could not be applied: ${applicationFailureText(error)}`);
    }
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
      this.reopenEnded(applicationId, await this.requireSwitchedBinding(applicationId, bindingId)));
  }

  /**
   * Switches the runtime and model of one conversation (autobyteus-844 DS-003). It acts only while the run is still on
   * `from`, and, with `turnId`, while that failure is open.
   * - An agent binding: the switch's checks first (a refused switch leaves the conversation as it was); then a live binding
   *   (ATTACHED or FAILED) is switched in place and stays attached, `WORKING` when its run is not quiet (autobyteus-98). An
   *   ended one only has the switch committed: it applies when the run is restored.
   * - A Team binding: the Team runs on and only the member stops and is switched; an ended binding is reopened first, so the
   *   Team ends by the app's usual idle shutdown.
   * A conversation a pick switched has no waiting switch any more.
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
      const stored = await this.requireSwitchedBinding(applicationId, bindingId);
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

  /**
   * The binding, read after its waiting switches were tried: a conversation whose old runtime is gone can then still be
   * reopened or continued, on the new one. For a caller already in the binding's queue.
   */
  private async requireSwitchedBinding(applicationId: string, bindingId: string): Promise<ApplicationAgentBindingRecord> {
    await this.applyWaiting(applicationId, bindingId);
    return this.requireBinding(applicationId, bindingId);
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
    prepared: Extract<RunIdleShutdownPreparation, { kind: "prepared" }> | null,
    whenNotStopped: () => Promise<void> = async () => undefined,
  ): Promise<void> {
    try {
      await this.dependencies.runObserverService.detachBinding(binding.bindingId);
    } catch (error) {
      prepared?.cancel();
      void this.observeAgain(binding);
      throw error;
    }
    if (!prepared || await this.finish(prepared)) return;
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

  /** `applyWaitingSwitches`, for a caller already in the binding's queue. It never rejects. */
  private async applyWaiting(applicationId: string, bindingId: string): Promise<WaitingSwitchOutcome[]> {
    const outcomes: WaitingSwitchOutcome[] = [];
    try {
      for (const waiting of await this.dependencies.switchStore.listForBinding(applicationId, bindingId)) {
        const binding = await this.dependencies.bindingStore.getBinding(applicationId, bindingId);
        if (!binding || binding.status === "ORPHANED") break;
        const outcome = await this.applyOne(applicationId, binding, waiting)
          .catch((error: unknown): WaitingSwitchOutcome => ({ kind: "refused", reason: applicationFailureText(error) }));
        if (outcome.kind === "refused") logger.warn(`Binding '${bindingId}' could not be switched: ${outcome.reason}`);
        outcomes.push(outcome);
      }
    } catch (error) {
      logger.warn(`The waiting switches of binding '${bindingId}' could not be read: ${applicationFailureText(error)}`);
    }
    this.followUp.follow(applicationId, bindingId, outcomes.flatMap((outcome) => outcome.kind === "waiting" ? [outcome.on] : []));
    return outcomes;
  }

  /**
   * One conversation's waiting switch: removed when the run is on its launch, started on it now or before; kept while the
   * agent works, in a turn or in a command in the background, or the switch is refused. A run already on it is not stopped.
   */
  private async applyOne(
    applicationId: string,
    binding: ApplicationAgentBindingRecord,
    waiting: ConversationSwitch,
  ): Promise<WaitingSwitchOutcome> {
    if (binding.status === "TERMINATING") return { kind: "waiting", on: "binding_ending" };
    const member = binding.runtime.subject === "TEAM_RUN"
      ? binding.runtime.members.find((candidate) => candidate.memberAddress === waiting.memberAddress)
      : null;
    if (member === undefined) return { kind: "already" };
    const run: ApplicationConversationRun = binding.runtime.subject === "AGENT_RUN"
      ? { agentRunId: binding.runtime.agentRunId }
      : { teamRunId: binding.runtime.teamRunId, memberRunId: member!.agentRunId };
    const facts = await this.dependencies.conversationRuns.factsOf(run);
    const outcome: WaitingSwitchOutcome = facts && isSameConversationLaunch(facts, waiting) ? { kind: "already" }
      : await this.runsInBackground(run, waiting) ? { kind: "waiting", on: "background_work" }
      : "agentRunId" in run ? await this.switchWaitingAgent(binding, run.agentRunId, facts, waiting)
      : await this.switchWaitingMember(run.teamRunId, member!.memberAddress, waiting);
    if (outcome.kind !== "waiting") this.followUp.forget(binding.bindingId, waiting.memberAddress);
    if (outcome.kind === "switched" || outcome.kind === "already") {
      await this.dependencies.switchStore.remove(applicationId, waiting);
    }
    if (outcome.kind === "switched") await this.switched(applicationId, binding.bindingId, member?.memberAddress ?? null);
    return outcome;
  }

  /** A command the agent runs in the background is work too: the switch waits for it, and nothing is stopped. */
  private async runsInBackground(run: ApplicationConversationRun, waiting: ConversationSwitch): Promise<boolean> {
    const answer = await this.dependencies.conversationRuns.backgroundWorkOf(run);
    return this.followUp.backgroundWork(waiting.bindingId, waiting.memberAddress, answer) !== "none";
  }

  private async switchWaitingAgent(
    binding: ApplicationAgentBindingRecord,
    agentRunId: string,
    facts: Readonly<{ runtimeKind: string; llmModelIdentifier: string }> | null,
    waiting: ConversationSwitch,
  ): Promise<WaitingSwitchOutcome> {
    if (!facts) return { kind: "refused", reason: "the conversation has no stored run" };
    const change: InPlaceRuntimeSwitchInput = { agentRunId, ...switchOf(facts, waiting) };
    const { agentExecution } = this.dependencies;
    const result = binding.status === "TERMINATED"
      ? await agentExecution.switchRuntimeInPlace(change)
      : await agentExecution.checkRuntimeSwitch(change) ?? await agentExecution.switchQuietRunInPlace(change);
    switch (result.kind) {
      case "switched": return { kind: "switched" };
      case "not_quiet": case "already_switched": return { kind: "waiting", on: "not_quiet" };
      // A stopped run whose commit changes nothing is on the launch already.
      case "refused": return result.code === "same_launch" ? { kind: "already" } : { kind: "refused", reason: refusedText(result) };
    }
  }

  private async switchWaitingMember(teamRunId: string, memberAddress: string, waiting: ConversationSwitch): Promise<WaitingSwitchOutcome> {
    const result = await this.dependencies.teamExecution.saveMemberLaunch(teamRunId, memberAddress, launchOf(waiting));
    switch (result.kind) {
      case "switched": return { kind: "switched" };
      case "unchanged": return { kind: "already" };
      case "working": return { kind: "waiting", on: "not_quiet" };
      case "refused": return result;
    }
  }

  /** A conversation switched: a failed binding counts as attached again, then the conversation's open pages are told. */
  private async switched(applicationId: string, bindingId: string, memberAddress: string | null): Promise<void> {
    try {
      const binding = await this.dependencies.bindingStore.getBinding(applicationId, bindingId);
      if (binding?.status === "FAILED") {
        await this.dependencies.runObserverService.attachBinding(binding, { awaitInitialAttached: true });
        this.dependencies.agentActivity.agentActivityChanged(applicationId);
      }
      this.conversationSwitched?.(applicationId, { bindingId, memberAddress: memberAddress as ApplicationAgentTargetAddress["memberAddress"] });
    } catch (error) {
      logger.warn(`Binding '${bindingId}' could not be observed again after its switch: ${applicationFailureText(error)}`);
    }
  }

  /** A pick counts over every earlier Save: the conversation's waiting switch goes, whatever it was. */
  private async picked(applicationId: string, bindingId: string, memberAddress: string | null): Promise<void> {
    await this.dependencies.switchStore.remove(applicationId, { bindingId, memberAddress: memberAddress ?? AGENT_CONVERSATION })
      .catch((error: unknown) => logger.warn(`A waiting switch of binding '${bindingId}' could not be removed: ${applicationFailureText(error)}`));
    this.followUp.forget(bindingId, memberAddress ?? AGENT_CONVERSATION);
    await this.switched(applicationId, bindingId, memberAddress);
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
      : await agentExecution.switchQuietRunInPlace(change);
    switch (switched.kind) {
      case "switched":
        await this.picked(applicationId, binding.bindingId, null);
        return switchResult("SWITCHED");
      case "not_quiet": return switchResult("WORKING");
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
        if (member) await this.picked(applicationId, binding.bindingId, member.memberAddress);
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
