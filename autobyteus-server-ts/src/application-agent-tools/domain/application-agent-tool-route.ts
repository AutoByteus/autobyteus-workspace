import type { ApplicationAgentToolCaller } from "@autobyteus/application-sdk-contracts";
import type { AgentTeamAddress } from "../../agent-collaboration/domain/agent-team-address.js";
import {
  cloneDeclaredAgentToolSnapshot,
  type DeclaredAgentToolSnapshot,
} from "../../declared-agent-tools/declared-agent-tool.js";

export type ApplicationAgentToolExecutionIdentity = Readonly<{
  applicationId: string;
  bindingId: string;
  producer:
    | Readonly<{ kind: "agent"; agentRunId: string }>
    | Readonly<{
        kind: "team_member";
        rootTeamRunId: string;
        memberAddress: AgentTeamAddress;
        agentRunId: string;
      }>;
}>;

/** The live agent that produced a tool call, for its route's identity (application orchestration supplies it). */
export type ApplicationAgentToolProducerReader = Readonly<{
  requireLiveApplicationToolProducer(identity: ApplicationAgentToolExecutionIdentity): Promise<ApplicationAgentToolCaller>;
}>;

export type ApplicationAgentToolRoute = Readonly<{
  kind: "application_agent_tool";
  identity: ApplicationAgentToolExecutionIdentity;
  declarationSnapshot: DeclaredAgentToolSnapshot;
}>;

export const cloneApplicationAgentToolRoute = (
  route: ApplicationAgentToolRoute,
): ApplicationAgentToolRoute => Object.freeze({
  kind: "application_agent_tool",
  identity: Object.freeze({
    applicationId: route.identity.applicationId,
    bindingId: route.identity.bindingId,
    producer: Object.freeze({ ...route.identity.producer }),
  }),
  declarationSnapshot: cloneDeclaredAgentToolSnapshot(
    route.declarationSnapshot,
  ),
});
