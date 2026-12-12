import {
  ApplicationAgentTargetError,
  type ApplicationAgentBindingStatus,
  type ApplicationAgentConversationPage,
  type ApplicationAgentConversationReadOptions,
  type ApplicationAgentTargetAddress,
} from "@autobyteus/application-sdk-contracts";
import type { ApplicationOrchestrationHostService } from "../../application-orchestration/services/application-orchestration-host-service.js";
import type { ApplicationExecutionHistory } from "../../application-platform/execution/application-execution-scope-contracts.js";
import type { ApplicationAgentConversationMapper } from "./application-agent-conversation-mapper.js";

const invalidTarget = (detail: string): ApplicationAgentTargetError =>
  new ApplicationAgentTargetError("INVALID_TARGET", `The application agent target is invalid: ${detail}`);

const requireAddress = (address: ApplicationAgentTargetAddress): ApplicationAgentTargetAddress => {
  if (!address || typeof address.bindingId !== "string" || !address.bindingId.trim()) throw invalidTarget("no binding.");
  if (address.memberAddress !== null && typeof address.memberAddress !== "string") throw invalidTarget("a member address is text.");
  return { bindingId: address.bindingId, memberAddress: address.memberAddress };
};

/**
 * A page's agent conversation (autobyteus-789 DS-F3): its stored history read as chat entries, and the page's reopen and
 * interrupt, forwarded to the host. Only the app's own binding is read, in any status; a team's conversation is one
 * member's (a team address names the member). Read-only: it holds nothing.
 */
export class ApplicationAgentConversationService {
  constructor(private readonly dependencies: Readonly<{
    host: Pick<ApplicationOrchestrationHostService, "getRunBinding" | "isBindingWorking" | "reopenRunBinding" | "interruptRun">;
    history: ApplicationExecutionHistory;
    mapper: ApplicationAgentConversationMapper;
  }>) {}

  async read(
    applicationId: string,
    address: ApplicationAgentTargetAddress,
    options: ApplicationAgentConversationReadOptions = {},
  ): Promise<ApplicationAgentConversationPage> {
    const target = requireAddress(address);
    const binding = await this.dependencies.host.getRunBinding(applicationId, target.bindingId);
    if (!binding || binding.status === "ORPHANED") {
      throw new ApplicationAgentTargetError("TARGET_NOT_AVAILABLE", "The application agent target is not available.");
    }
    const page = options.before ? this.dependencies.mapper.fromCursor(options.before) : null;
    let read;
    if (binding.runtime.subject === "AGENT_RUN") {
      if (target.memberAddress !== null) throw invalidTarget("an agent conversation has no members.");
      read = await this.dependencies.history.agentRunHistory(binding.runtime.agentRunId, page);
    } else {
      const member = binding.runtime.members.find((candidate) => candidate.memberAddress === target.memberAddress);
      if (!member) throw invalidTarget("a team conversation is read by one of its members.");
      read = await this.dependencies.history.teamMemberHistory(binding.runtime.teamRunId, member.agentRunId, page);
    }
    const ended = binding.status !== "ATTACHED";
    const working = !ended && this.dependencies.host.isBindingWorking(binding.bindingId);
    return {
      address: target,
      entries: this.dependencies.mapper.toEntries(read, { working, newest: page === null }),
      earlier: this.dependencies.mapper.toCursor(read),
      working,
      ended,
    };
  }

  /** The page's reopen: the host's, with the reopened binding's status. */
  async reopen(applicationId: string, address: ApplicationAgentTargetAddress): Promise<{ status: ApplicationAgentBindingStatus }> {
    const binding = await this.dependencies.host.reopenRunBinding(applicationId, requireAddress(address).bindingId);
    return { status: binding.status };
  }

  /** The page's Stop: interrupts the addressed run's current turn. */
  interrupt(applicationId: string, address: ApplicationAgentTargetAddress): Promise<void> {
    return this.dependencies.host.interruptRun(applicationId, requireAddress(address));
  }
}
