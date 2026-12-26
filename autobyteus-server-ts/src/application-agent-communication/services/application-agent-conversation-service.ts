import { agentRuntimeName } from "@autobyteus/agent-presentation-contracts";
import {
  ApplicationAgentTargetError,
  type ApplicationAgentBindingStatus,
  type ApplicationAgentContinueResult,
  type ApplicationAgentContinueTurnInput,
  type ApplicationAgentConversationModel,
  type ApplicationAgentConversationPage,
  type ApplicationAgentConversationPageV2,
  type ApplicationAgentConversationReadOptions,
  type ApplicationAgentModelSwitch,
  type ApplicationAgentSwitchOptions,
  type ApplicationAgentSwitchResult,
  type ApplicationAgentTargetAddress,
} from "@autobyteus/application-sdk-contracts";
import type { ApplicationOrchestrationHostService } from "../../application-orchestration/services/application-orchestration-host-service.js";
import type { ApplicationAgentConversationHistory } from "../domain/application-agent-conversation-history.js";
import type { ApplicationAgentConversationRunRef, ApplicationAgentConversationRunsReading } from "../domain/application-agent-conversation-runs-reading.js";
import type { ApplicationAgentConversationModelNames } from "./application-agent-conversation-model-names.js";
import type { ApplicationAgentConversationMapper } from "./application-agent-conversation-mapper.js";

const invalidTarget = (detail: string): ApplicationAgentTargetError =>
  new ApplicationAgentTargetError("INVALID_TARGET", `The application agent target is invalid: ${detail}`);

const requireAddress = (address: ApplicationAgentTargetAddress): ApplicationAgentTargetAddress => {
  if (!address || typeof address.bindingId !== "string" || !address.bindingId.trim()) throw invalidTarget("no binding.");
  if (address.memberAddress !== null && typeof address.memberAddress !== "string") throw invalidTarget("a member address is text.");
  return { bindingId: address.bindingId, memberAddress: address.memberAddress };
};

/**
 * A page's agent conversation (autobyteus-789 DS-F3): its stored history read as chat entries, and the page's reopen,
 * interrupt, switch and continue, forwarded to the host. Only the app's own binding is read, in any status; a team's
 * conversation is one member's (a team address names the member). The read changes nothing and holds nothing.
 */
export class ApplicationAgentConversationService {
  constructor(private readonly dependencies: Readonly<{
    host: Pick<ApplicationOrchestrationHostService, "getRunBinding" | "isBindingWorking" | "reopenRunBinding" | "interruptRun"
      | "readSwitchOptions" | "switchConversationModel" | "continueConversationTurn">;
    history: ApplicationAgentConversationHistory;
    mapper: ApplicationAgentConversationMapper;
    runs: ApplicationAgentConversationRunsReading;
    modelNames: Pick<ApplicationAgentConversationModelNames, "of">;
    /** When a failed model's usage limit resets, or `null`; it never rejects. */
    resetsAtOf(runtimeKind: string, llmModelIdentifier: string): Promise<string | null>;
  }>) {}

  async read(
    applicationId: string,
    address: ApplicationAgentTargetAddress,
    options: ApplicationAgentConversationReadOptions = {},
  ): Promise<ApplicationAgentConversationPage> {
    const found = await this.find(applicationId, address, options);
    return { ...found.page, entries: this.dependencies.mapper.toEntries(found.read, found.current) };
  }

  /** The version-2 read: the same page with the facts switching needs (the conversation's model, each failure's, notices). */
  async readWithSwitching(
    applicationId: string,
    address: ApplicationAgentTargetAddress,
    options: ApplicationAgentConversationReadOptions = {},
  ): Promise<ApplicationAgentConversationPageV2> {
    const found = await this.find(applicationId, address, options);
    const [model, openTurnId] = await Promise.all([this.modelOf(found.run), this.dependencies.runs.continuableTurnOf(found.run)]);
    const openFailure = found.current.newest
      ? found.read.replay.find((event) => event.kind === "turn_failure" && event.turnId === openTurnId)
      : undefined;
    const resetsAt = openFailure?.kind === "turn_failure" && openFailure.errorKind === "usage_limit"
      ? await this.dependencies.resetsAtOf(openFailure.runtimeKind, openFailure.llmModelIdentifier)
      : null;
    return {
      ...found.page,
      version: 2,
      entries: this.dependencies.mapper.toEntriesWithSwitching(found.read, found.current, { turnId: openTurnId, resetsAt }),
      model,
    };
  }

  private async find(applicationId: string, address: ApplicationAgentTargetAddress, options: ApplicationAgentConversationReadOptions) {
    const target = requireAddress(address);
    const binding = await this.dependencies.host.getRunBinding(applicationId, target.bindingId);
    if (!binding || binding.status === "ORPHANED") {
      throw new ApplicationAgentTargetError("TARGET_NOT_AVAILABLE", "The application agent target is not available.");
    }
    const page = options.before ? this.dependencies.mapper.fromCursor(options.before) : null;
    let read;
    let run: ApplicationAgentConversationRunRef;
    if (binding.runtime.subject === "AGENT_RUN") {
      if (target.memberAddress !== null) throw invalidTarget("an agent conversation has no members.");
      run = { agentRunId: binding.runtime.agentRunId };
      read = await this.dependencies.history.agentRunHistory(binding.runtime.agentRunId, page);
    } else {
      const member = binding.runtime.members.find((candidate) => candidate.memberAddress === target.memberAddress);
      if (!member) throw invalidTarget("a team conversation is read by one of its members.");
      run = { teamRunId: binding.runtime.teamRunId, memberRunId: member.agentRunId };
      read = await this.dependencies.history.teamMemberHistory(binding.runtime.teamRunId, member.agentRunId, page);
    }
    // Not live: no connection until it is reopened. A FAILED one is live and takes a message.
    const ended = binding.status !== "ATTACHED" && binding.status !== "FAILED";
    const working = !ended && this.dependencies.host.isBindingWorking(binding.bindingId);
    return {
      run,
      read,
      current: { working, newest: page === null },
      page: { address: target, earlier: this.dependencies.mapper.toCursor(read), working, ended },
    };
  }

  private async modelOf(run: ApplicationAgentConversationRunRef): Promise<ApplicationAgentConversationModel | null> {
    const facts = await this.dependencies.runs.factsOf(run);
    if (!facts) return null;
    const { runtimeKind, llmModelIdentifier, llmConfig } = facts;
    return {
      runtimeKind, llmModelIdentifier, llmConfig: llmConfig ? { ...llmConfig } : null,
      runtimeName: agentRuntimeName(runtimeKind),
      modelName: await this.dependencies.modelNames.of(runtimeKind, llmModelIdentifier),
    };
  }

  /** The page's reopen: the host's, with the reopened binding's status. */
  async reopen(applicationId: string, address: ApplicationAgentTargetAddress): Promise<{ status: ApplicationAgentBindingStatus }> {
    const binding = await this.dependencies.host.reopenRunBinding(applicationId, requireAddress(address).bindingId);
    return { status: binding.status };
  }

  /** The page's picker: what the conversation can switch to now (`turnId`: for that failed turn). */
  switchOptions(applicationId: string, address: ApplicationAgentTargetAddress, turnId: string | null): Promise<ApplicationAgentSwitchOptions> {
    return this.dependencies.host.readSwitchOptions(applicationId, requireAddress(address), turnId);
  }

  switchModel(applicationId: string, address: ApplicationAgentTargetAddress, change: ApplicationAgentModelSwitch): Promise<ApplicationAgentSwitchResult> {
    return this.dependencies.host.switchConversationModel(applicationId, {
      address: requireAddress(address), from: change.from, to: change.to, turnId: change.turnId,
    });
  }

  continueTurn(applicationId: string, address: ApplicationAgentTargetAddress, turnId: ApplicationAgentContinueTurnInput["turnId"]): Promise<ApplicationAgentContinueResult> {
    return this.dependencies.host.continueConversationTurn(applicationId, { address: requireAddress(address), turnId });
  }

  /** The page's Stop: interrupts the addressed run's current turn. */
  interrupt(applicationId: string, address: ApplicationAgentTargetAddress): Promise<void> {
    return this.dependencies.host.interruptRun(applicationId, requireAddress(address));
  }
}
