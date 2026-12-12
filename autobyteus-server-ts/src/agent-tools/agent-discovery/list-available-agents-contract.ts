import { ParameterDefinition, ParameterSchema, ParameterType } from "autobyteus-ts/utils/parameter-schema.js";
import { availableCollaboratorEntry, type AvailableCollaboratorEntry } from "../../agent-collaboration/collaborators/available-collaborator-entry.js";
import type { MemberCollaborationContext } from "../../agent-collaboration/execution/domain/member-execution-context.js";
import type { PeerDiscoveryChannel } from "../../agent-collaboration/execution/remote/peer-discovery-channel.js";
import { isAgentDiscoveryRefusal, requireDiscoveryContext, type AgentDiscoveryRefusal } from "./agent-discovery-refusal.js";

export const LIST_AVAILABLE_AGENTS_TOOL_NAME = "list_available_agents";

/** The same wording on every runtime (local tool and Agent Tools MCP); wording authority §6 (autobyteus-261 DEC-406). */
export const LIST_AVAILABLE_AGENTS_TOOL_DESCRIPTION =
  "List the agents and agent teams you can work with, each with its name, kind (agent or agent_team), address and description (when it has one). With node, list what that peer node offers for delegation instead; use an address from that list as recipient_address in delegate_task with the same node. With team, give a local team address from this list to see member names for runtime_model, the coordinator and configured runtime and model (omitted means not set). Do not combine team and node. This tool is read-only.";

export const LIST_AVAILABLE_AGENTS_NODE_DESCRIPTION =
  "Optional: the name of a peer node registered on this node. Without it, this node's agents and agent teams are listed.";

export type ListAvailableAgentsResult =
  | Readonly<{ agents: readonly AvailableCollaboratorEntry[] }>
  | Readonly<{ team: { name: string; address: string; members: readonly {
      name: string; coordinator?: true; runtime: string | null; model: string | null;
    }[] } }>;

export const buildListAvailableAgentsParameterSchema = (): ParameterSchema => new ParameterSchema([
  new ParameterDefinition({ name: "team", type: ParameterType.STRING, required: false, description: "Local team address from this list, e.g. /design_team." }),
  new ParameterDefinition({ name: "node", type: ParameterType.STRING, description: LIST_AVAILABLE_AGENTS_NODE_DESCRIPTION, required: false }),
]);

/**
 * Without `node`, the sender's root answers (DS-001), as before. With `node` (autobyteus-261 DS-002), what that
 * peer offers for delegation, through `PeerDiscoveryChannel`; a refusal has the same texts as `delegate_task`.
 * The handler adds nothing and writes nothing.
 */
export const listAvailableAgentsFor = async (
  collaboration: MemberCollaborationContext | null | undefined,
  args: Readonly<Record<string, unknown>>,
  discovery: PeerDiscoveryChannel,
): Promise<ListAvailableAgentsResult | AgentDiscoveryRefusal> => {
  const lister = requireDiscoveryContext(collaboration, LIST_AVAILABLE_AGENTS_TOOL_NAME);
  if (args.team !== undefined) {
    if (args.node !== undefined) return { accepted: false, code: "VALIDATION_ERROR", message: "Use team only on this node; omit node." };
    const address = typeof args.team === "string" ? args.team.trim() : "";
    const target = address ? await collaboration?.describeTeam?.(address) : null;
    if (target?.kind !== "agent_team") return { accepted: false, code: "VALIDATION_ERROR",
      message: "Give a local team address from list_available_agents." };
    return { team: { name: target.name, address, members: target.members.map(member => ({
      name: member.name, ...(member.coordinator ? { coordinator: true as const } : {}),
      runtime: member.configured?.runtime ?? null, model: member.configured?.model ?? null,
    })) } };
  }
  if (args.node === undefined) {
    return Object.freeze({ agents: Object.freeze((await lister()).map(availableCollaboratorEntry)) });
  }
  if (typeof args.node !== "string" || !args.node.trim()) {
    return Object.freeze({ accepted: false, code: "VALIDATION_ERROR",
      message: "node must be the name of a peer node registered on this node; leave it out to list this node's agents and agent teams." });
  }
  const agents = await discovery.listAvailableAgents(args.node.trim());
  return isAgentDiscoveryRefusal(agents) ? agents : Object.freeze({ agents });
};
