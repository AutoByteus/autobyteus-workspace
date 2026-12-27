import { applicationErrorText } from "autobyteus-ts/secrets/key-problem.js";
import type { ApplicationAgentModelChoice } from "@autobyteus/application-sdk-contracts";
import { AGENT_CONVERSATION, isSameConversationLaunch, type ConversationSwitch } from "../domain/conversation-switch.js";
import type { ApplicationAgentBindingRecord } from "../domain/models.js";
import type { ApplicationConversationSwitchStore } from "../stores/application-conversation-switch-store.js";
import type { ApplicationRunBindingStore } from "../stores/application-run-binding-store.js";
import { applicationFailureText } from "./application-run-errors.js";
import { ApplicationWaitingSwitchFollowUp, type WaitingSwitchReason } from "./application-waiting-switch-follow-up.js";
import type {
  ApplicationAgentExecution,
  ApplicationConversationRun,
  ApplicationExecutionConversationRuns,
  ApplicationTeamExecution,
  InPlaceRuntimeSwitchInput,
} from "../../application-platform/execution/application-execution-scope-contracts.js";
import type { QuietRunSwitchResult } from "../../agent-execution/services/switch-quiet-run-as-owner.js";
import type { RuntimeKind } from "../../runtime-management/runtime-kind-enum.js";

const logger = { warn: (...args: unknown[]) => console.warn(...args) };

export const launchOf = (to: ApplicationAgentModelChoice): ApplicationAgentModelChoice =>
  ({ runtimeKind: to.runtimeKind, llmModelIdentifier: to.llmModelIdentifier, llmConfig: to.llmConfig });

/**
 * An application's own switch (a person's pick or Save): from the launch the run is on now to the chosen one. A switch
 * still pending from an earlier one is changed, not refused (SR-006): the app offers switching again before the next message.
 */
export const switchOf = (
  from: Readonly<{ runtimeKind: string; llmModelIdentifier: string }>,
  to: ApplicationAgentModelChoice,
): Omit<InPlaceRuntimeSwitchInput, "agentRunId"> => ({
  from: { runtimeKind: from.runtimeKind, llmModelIdentifier: from.llmModelIdentifier },
  launch: { ...launchOf(to), runtimeKind: to.runtimeKind as RuntimeKind },
  cause: null,
  pendingSwitch: "re_edit",
});

export const refusedText = (refusal: Extract<QuietRunSwitchResult, { kind: "refused" }>): string =>
  applicationErrorText(refusal.reason, "keyProblem" in refusal ? refusal.keyProblem : null);

/**
 * What applying one conversation's waiting switch did. `already`: there is nothing left to switch. `joins`: the agent it
 * was saved for joins the ended run only when that is restored.
 */
export type WaitingSwitchOutcome =
  | Readonly<{ kind: "switched" | "already" | "joins" }>
  | Readonly<{ kind: "waiting"; on: WaitingSwitchReason }>
  | Readonly<{ kind: "refused"; reason: string }>;

/**
 * The waiting switches of a binding's conversations (autobyteus-98 DS-005), for the continuation service, which calls it
 * inside the binding's queue: it alone reads and removes them. One is applied to the agent it was saved for, and is tried
 * again as the follow-up says.
 */
export class ApplicationWaitingSwitches {
  private readonly followUp: ApplicationWaitingSwitchFollowUp;

  constructor(private readonly dependencies: Readonly<{
    /** Read and removed here only; written with the Save that asks for them. */
    switchStore: Pick<ApplicationConversationSwitchStore, "listForBinding" | "listBindingIds" | "remove">;
    bindingStore: Pick<ApplicationRunBindingStore, "getBinding">;
    conversationRuns: Pick<ApplicationExecutionConversationRuns, "factsOf" | "backgroundWorkOf">;
    agentExecution: Pick<ApplicationAgentExecution, "checkRuntimeSwitch" | "switchRuntimeInPlace" | "switchQuietRunInPlace">;
    teamExecution: Pick<ApplicationTeamExecution, "saveMemberLaunch">;
    isWorking(bindingId: string): boolean;
    tryAgain(applicationId: string, bindingId: string): void;
    /** A conversation was switched here. */
    switched(applicationId: string, bindingId: string, memberAddress: string | null): Promise<void>;
  }>) {
    this.followUp = new ApplicationWaitingSwitchFollowUp(dependencies);
  }

  /** The bindings that have a waiting switch. */
  bindingIds(applicationId: string): Promise<string[]> {
    return this.dependencies.switchStore.listBindingIds(applicationId);
  }

  /** One outcome per waiting switch of the binding; it switches nothing else. It never rejects. */
  async apply(applicationId: string, bindingId: string): Promise<WaitingSwitchOutcome[]> {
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

  /** The conversation's waiting switch goes, whatever it was: a pick counts over every earlier Save. */
  async drop(applicationId: string, bindingId: string, memberAddress: string | null): Promise<void> {
    const conversation = memberAddress ?? AGENT_CONVERSATION;
    await this.dependencies.switchStore.remove(applicationId, { bindingId, memberAddress: conversation })
      .catch((error: unknown) => logger.warn(`A waiting switch of binding '${bindingId}' could not be removed: ${applicationFailureText(error)}`));
    this.followUp.forget(bindingId, conversation);
  }

  dispose(): void {
    this.followUp.dispose();
  }

  /**
   * One conversation's waiting switch: removed when there is nothing left to switch; kept while the agent works, in a turn
   * or in a command in the background, has yet to join, or the switch is refused.
   */
  private async applyOne(
    applicationId: string,
    binding: ApplicationAgentBindingRecord,
    waiting: ConversationSwitch,
  ): Promise<WaitingSwitchOutcome> {
    if (binding.status === "TERMINATING") return { kind: "waiting", on: "binding_ending" };
    const outcome = await this.switchConversation(binding, waiting);
    if (outcome.kind !== "waiting") this.followUp.forget(binding.bindingId, waiting.memberAddress);
    if (outcome.kind === "switched" || outcome.kind === "already") {
      await this.dependencies.switchStore.remove(applicationId, waiting);
    }
    if (outcome.kind === "switched") {
      await this.dependencies.switched(
        applicationId, binding.bindingId, binding.runtime.subject === "AGENT_RUN" ? null : waiting.memberAddress);
    }
    return outcome;
  }

  /** Switches the agent the Save was for, where the conversation has it. A run already on the launch is not stopped. */
  private async switchConversation(
    binding: ApplicationAgentBindingRecord,
    waiting: ConversationSwitch,
  ): Promise<WaitingSwitchOutcome> {
    const { runtime } = binding;
    // The agent is not in the run. An ended Team follows its definition only when it is restored, so the agent has yet to
    // join; an open one follows it already, so the agent has left.
    const absent: WaitingSwitchOutcome = { kind: binding.status === "TERMINATED" ? "joins" : "already" };
    let run: ApplicationConversationRun;
    if (runtime.subject === "AGENT_RUN") {
      run = { agentRunId: runtime.agentRunId };
    } else {
      const member = runtime.members.find((candidate) => candidate.memberAddress === waiting.memberAddress);
      if (!member) return absent;
      run = { teamRunId: runtime.teamRunId, memberRunId: member.agentRunId };
    }
    const facts = await this.dependencies.conversationRuns.factsOf(run);
    if (!facts) return { kind: "refused", reason: "the conversation has no stored run" };
    // An agent's binding has one agent for good; an update of the application can put another one at a member's address.
    if ("memberRunId" in run && facts.agentDefinitionId !== waiting.agentDefinitionId) return absent;
    if (isSameConversationLaunch(facts, waiting)) return { kind: "already" };
    if (await this.runsInBackground(run, waiting)) return { kind: "waiting", on: "background_work" };
    return "agentRunId" in run
      ? this.switchAgentRun(binding, run.agentRunId, facts, waiting)
      : this.switchTeamMember(run.teamRunId, waiting);
  }

  /** A command the agent runs in the background is work too: the switch waits for it, and nothing is stopped. */
  private async runsInBackground(run: ApplicationConversationRun, waiting: ConversationSwitch): Promise<boolean> {
    const answer = await this.dependencies.conversationRuns.backgroundWorkOf(run);
    return this.followUp.backgroundWork(waiting.bindingId, waiting.memberAddress, answer) !== "none";
  }

  private async switchAgentRun(
    binding: ApplicationAgentBindingRecord,
    agentRunId: string,
    from: Readonly<{ runtimeKind: string; llmModelIdentifier: string }>,
    waiting: ConversationSwitch,
  ): Promise<WaitingSwitchOutcome> {
    const change: InPlaceRuntimeSwitchInput = { agentRunId, ...switchOf(from, waiting) };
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

  private async switchTeamMember(teamRunId: string, waiting: ConversationSwitch): Promise<WaitingSwitchOutcome> {
    const result = await this.dependencies.teamExecution.saveMemberLaunch(teamRunId, waiting.memberAddress, launchOf(waiting));
    switch (result.kind) {
      case "switched": return { kind: "switched" };
      case "unchanged": return { kind: "already" };
      case "working": return { kind: "waiting", on: "not_quiet" };
      case "refused": return result;
    }
  }
}
