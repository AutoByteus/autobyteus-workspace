import { applicationErrorText } from "autobyteus-ts/secrets/key-problem.js";
import type { ApplicationAgentModelChoice } from "@autobyteus/application-sdk-contracts";
import { isSameConversationLaunch } from "../domain/conversation-switch.js";
import type { ApplicationAgentBindingRecord } from "../domain/models.js";
import type { ApplicationRunBindingStore } from "../stores/application-run-binding-store.js";
import { applicationFailureText } from "./application-run-errors.js";
import type {
  ApplicationAgentExecution,
  ApplicationConversationRun,
  ApplicationExecutionConversationRuns,
  ApplicationTeamExecution,
  InPlaceRuntimeSwitchInput,
} from "../../application-platform/execution/application-execution-scope-contracts.js";
import type { BoundRunSwitchResult } from "../../agent-execution/services/switch-bound-run-as-owner.js";
import type { InPlaceRuntimeSwitchResult } from "../../agent-execution/services/standalone-in-place-runtime-switch.js";
import type { ApplicationConversationWork } from "../../agent-execution/runtime/application-conversation-runs.js";
import type { RuntimeKind } from "../../runtime-management/runtime-kind-enum.js";

const logger = { warn: (...args: unknown[]) => console.warn(...args) };

/**
 * An application's own switch (a person's pick or Save): from the launch the run is on now to the chosen one. A switch
 * still pending from an earlier one is changed, not refused (SR-006): the app offers switching again before the next message.
 */
export const switchOf = (
  from: Readonly<{ runtimeKind: string; llmModelIdentifier: string }>,
  to: ApplicationAgentModelChoice,
): Omit<InPlaceRuntimeSwitchInput, "agentRunId"> => ({
  from: { runtimeKind: from.runtimeKind, llmModelIdentifier: from.llmModelIdentifier },
  launch: { runtimeKind: to.runtimeKind as RuntimeKind, llmModelIdentifier: to.llmModelIdentifier, llmConfig: to.llmConfig },
  cause: null,
  pendingSwitch: "re_edit",
});

export const refusedText = (refusal: Extract<BoundRunSwitchResult | InPlaceRuntimeSwitchResult, { kind: "refused" }>): string =>
  applicationErrorText(refusal.reason, "keyProblem" in refusal ? refusal.keyProblem : null);

/** The launch Configure gives an agent, or the member at an address, and the agent it is for (autobyteus-98). */
export type SavedLaunch = ApplicationAgentModelChoice & Readonly<{ agentDefinitionId: string }>;

/** The launch Configure gives now; `null`: none that can be used, so there is nothing to switch to. */
export type SavedLaunchNow = (memberAddress: string | null) => Promise<SavedLaunch | null>;

/**
 * What one conversation's switch to the saved launch came to. `notStarted`: it is on the launch, but its new runtime did
 * not start. `already`: there was nothing to switch.
 */
export type SavedLaunchOutcome =
  | Readonly<{ kind: "switched"; notStarted: string | null }>
  | Readonly<{ kind: "already" }>
  | Readonly<{ kind: "refused"; reason: string }>;

type MemberRun = Extract<ApplicationConversationRun, { teamRunId: string }>;

/** How an agent's own switch ended: the commit on a stopped run, or the switch of a bound one. */
export type AgentSwitchEnd = InPlaceRuntimeSwitchResult | Exclude<BoundRunSwitchResult, { kind: "not_quiet" }>;

const ALREADY: SavedLaunchOutcome = { kind: "already" };

const switchedWith = (notStarted: string | null): SavedLaunchOutcome => ({ kind: "switched", notStarted });

/**
 * A Save's switch of a binding's conversations (autobyteus-98 DS-002, DS-003), for the continuation service, which calls
 * it inside the binding's queue. An agent at work is stopped, switched and told to go on. Nothing is stored or tried
 * again, and nothing goes back (`docs/design/runtime_switch.md`).
 */
export class ApplicationSavedLaunchSwitches {
  constructor(private readonly dependencies: Readonly<{
    bindingStore: Pick<ApplicationRunBindingStore, "getBinding">;
    conversationRuns: Pick<ApplicationExecutionConversationRuns, "factsOf" | "workOf" | "continueStopped">;
    agentExecution: Pick<ApplicationAgentExecution, "checkRuntimeSwitch" | "switchRuntimeInPlace" | "switchBoundRunInPlace">;
    teamExecution: Pick<ApplicationTeamExecution, "saveMemberLaunch">;
    /** What follows an agent's switch in its binding: its end when the run is left down, else another launch is told. */
    afterAgentSwitch(applicationId: string, bindingId: string, end: AgentSwitchEnd): Promise<void>;
    /** A member is on another launch than before: its pages are to read again. */
    memberSwitched(applicationId: string, bindingId: string, memberAddress: string): Promise<void>;
  }>) {}

  /** One outcome per address (`null`: the agent binding's one conversation), in turn. It never rejects. */
  async switchTo(
    applicationId: string,
    bindingId: string,
    memberAddresses: readonly (string | null)[],
    launchNow: SavedLaunchNow,
  ): Promise<SavedLaunchOutcome[]> {
    const outcomes: SavedLaunchOutcome[] = [];
    for (const memberAddress of memberAddresses) {
      const outcome = await this.switchOne(applicationId, bindingId, memberAddress, launchNow)
        .catch((error: unknown): SavedLaunchOutcome => ({ kind: "refused", reason: applicationFailureText(error) }));
      if (outcome.kind === "refused") logger.warn(`Binding '${bindingId}' could not be switched: ${outcome.reason}`);
      if (outcome.kind === "switched" && outcome.notStarted !== null) {
        logger.warn(`Binding '${bindingId}' is switched, but its new runtime did not start: ${outcome.notStarted}`);
      }
      outcomes.push(outcome);
    }
    return outcomes;
  }

  /** A run that is on the launch already is not stopped. */
  private async switchOne(
    applicationId: string,
    bindingId: string,
    memberAddress: string | null,
    launchNow: SavedLaunchNow,
  ): Promise<SavedLaunchOutcome> {
    const binding = await this.dependencies.bindingStore.getBinding(applicationId, bindingId);
    if (!binding || binding.status === "ORPHANED") return ALREADY;
    const launch = await launchNow(memberAddress);
    if (!launch) return ALREADY;
    const { runtime } = binding;
    let run: ApplicationConversationRun;
    if (runtime.subject === "AGENT_RUN") {
      run = { agentRunId: runtime.agentRunId };
    } else {
      // Nobody at the address: an ended conversation from before an update, whose member joins at its next opening.
      const member = runtime.members.find((candidate) => candidate.memberAddress === memberAddress);
      if (!member) return ALREADY;
      run = { teamRunId: runtime.teamRunId, memberRunId: member.agentRunId };
    }
    const facts = await this.dependencies.conversationRuns.factsOf(run);
    if (!facts) return { kind: "refused", reason: "the conversation has no stored run" };
    // An agent's binding has one agent for good; an update of the application can put another one at a member's address.
    if ("memberRunId" in run && facts.agentDefinitionId !== launch.agentDefinitionId) return ALREADY;
    if (isSameConversationLaunch(facts, launch)) return ALREADY;
    if (binding.status === "TERMINATING") return { kind: "refused", reason: "its run is ending" };
    return "agentRunId" in run
      ? this.switchAgentRun(applicationId, binding, run, switchOf(facts, launch))
      : this.switchTeamMember(applicationId, binding, run, memberAddress!, launch);
  }

  private async switchAgentRun(
    applicationId: string,
    binding: ApplicationAgentBindingRecord,
    run: Extract<ApplicationConversationRun, { agentRunId: string }>,
    to: Omit<InPlaceRuntimeSwitchInput, "agentRunId">,
  ): Promise<SavedLaunchOutcome> {
    const change: InPlaceRuntimeSwitchInput = { agentRunId: run.agentRunId, ...to };
    const { agentExecution, conversationRuns } = this.dependencies;
    const settle = (end: AgentSwitchEnd) => this.settleAgentSwitch(applicationId, binding.bindingId, end);
    // A stopped run has nothing to stop or start: the commit applies when it is restored.
    if (binding.status === "TERMINATED") return settle(await agentExecution.switchRuntimeInPlace(change));
    // A switch that would be refused stops nothing.
    const refusal = await agentExecution.checkRuntimeSwitch(change);
    if (refusal) return settle(refusal);
    const work = await conversationRuns.workOf(run);
    const result = await agentExecution.switchBoundRunInPlace(change, "all");
    // Only a pick's switch, which stops no agent at work, is answered so.
    if (result.kind === "not_quiet") return { kind: "refused", reason: "it is working" };
    const outcome = await settle(result);
    // What `workOf` saw stands; a turn that began after it answered nothing is told by the stop. A run that is down is
    // not told.
    const stoppedAt = result.stopped ? work ?? (result.interrupted ? { interruptedTurn: true } : null) : null;
    if (stoppedAt && !result.notStarted) await this.goOn(binding.bindingId, run, stoppedAt);
    return outcome;
  }

  /** What an agent's own switch came to. It tells no agent to go on. */
  private async settleAgentSwitch(applicationId: string, bindingId: string, end: AgentSwitchEnd): Promise<SavedLaunchOutcome> {
    await this.dependencies.afterAgentSwitch(applicationId, bindingId, end);
    switch (end.kind) {
      case "switched": {
        const notStarted = "notStarted" in end ? end.notStarted : null;
        return switchedWith(notStarted ? applicationErrorText(notStarted.reason, notStarted.keyProblem) : null);
      }
      // Something else, such as Model Routing, changed the stored launch between the reading and the commit.
      case "already_switched": return { kind: "refused", reason: "its model was changed at the same moment" };
      // A stopped run whose commit changes nothing is on the launch already.
      case "refused": return end.code === "same_launch" ? ALREADY : { kind: "refused", reason: refusedText(end) };
    }
  }

  private async switchTeamMember(
    applicationId: string,
    binding: ApplicationAgentBindingRecord,
    run: MemberRun,
    memberAddress: string,
    launch: SavedLaunch,
  ): Promise<SavedLaunchOutcome> {
    const { conversationRuns, teamExecution } = this.dependencies;
    const { runtimeKind, llmModelIdentifier, llmConfig } = launch;
    const work = await conversationRuns.workOf(run);
    const result = await teamExecution.saveMemberLaunch(run.teamRunId, memberAddress, { runtimeKind, llmModelIdentifier, llmConfig });
    // Stopped at work: the save's stop found it so, or it worked and the save went through, which stops a live member.
    const stoppedAt = result.interrupted || (work && result.kind === "switched") ? work ?? { interruptedTurn: true } : null;
    if (result.kind !== "switched") {
      if (stoppedAt) await this.goOn(binding.bindingId, run, stoppedAt);
      return result.kind === "unchanged" ? ALREADY : { kind: "refused", reason: result.reason };
    }
    // The pages are told before the notice: the turn it starts can take hours.
    await this.dependencies.memberSwitched(applicationId, binding.bindingId, memberAddress);
    if (!stoppedAt) return switchedWith(null);
    // The notice starts the stopped member.
    const posted = await this.goOn(binding.bindingId, run, stoppedAt);
    return switchedWith(posted.accepted ? null : applicationErrorText(posted.reason, posted.keyProblem));
  }

  /** Tells a stopped agent to go on; a notice it does not take is logged. */
  private async goOn(bindingId: string, run: ApplicationConversationRun, work: ApplicationConversationWork) {
    const posted = await this.dependencies.conversationRuns.continueStopped(run, work);
    if (!posted.accepted) {
      logger.warn(`Binding '${bindingId}': a stopped agent could not be told to go on: ${applicationErrorText(posted.reason, posted.keyProblem)}`);
    }
    return posted;
  }
}
