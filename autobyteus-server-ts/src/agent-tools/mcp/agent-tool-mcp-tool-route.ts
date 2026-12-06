import type { ConfiguredMcpAgentToolSource } from "./configured-mcp/configured-mcp-agent-tool-source.js";
import type { ApplicationAgentToolRoute } from "../../application-agent-tools/domain/application-agent-tool-route.js";
import { cloneApplicationAgentToolRoute } from "../../application-agent-tools/domain/application-agent-tool-route.js";

export const AGENT_TOOL_MCP_STATIC_ADAPTER_ROUTE_KIND = "static_adapter" as const;
export const AGENT_TOOL_MCP_CONFIGURED_MCP_ROUTE_KIND = "configured_mcp_tool" as const;
export const AGENT_TOOL_MCP_APPLICATION_TOOL_ROUTE_KIND = "application_agent_tool" as const;

export type AgentToolMcpStaticAdapterToolRoute = {
  kind: typeof AGENT_TOOL_MCP_STATIC_ADAPTER_ROUTE_KIND;
  toolName: string;
};

export type AgentToolMcpConfiguredMcpToolRoute = ConfiguredMcpAgentToolSource & {
  kind: typeof AGENT_TOOL_MCP_CONFIGURED_MCP_ROUTE_KIND;
};

export type AgentToolMcpApplicationToolRoute = ApplicationAgentToolRoute;

export type AgentToolMcpToolRoute =
  | AgentToolMcpStaticAdapterToolRoute
  | AgentToolMcpConfiguredMcpToolRoute
  | AgentToolMcpApplicationToolRoute;

export type AgentToolMcpToolRouteTable = Record<string, AgentToolMcpToolRoute>;

export const toStaticAdapterToolRoute = (toolName: string): AgentToolMcpStaticAdapterToolRoute => ({
  kind: AGENT_TOOL_MCP_STATIC_ADAPTER_ROUTE_KIND,
  toolName,
});

export const toConfiguredMcpToolRoute = (
  source: ConfiguredMcpAgentToolSource,
): AgentToolMcpConfiguredMcpToolRoute => ({
  ...source,
  kind: AGENT_TOOL_MCP_CONFIGURED_MCP_ROUTE_KIND,
});

export const cloneAgentToolMcpToolRoute = (
  route: AgentToolMcpToolRoute,
): AgentToolMcpToolRoute => route.kind === AGENT_TOOL_MCP_APPLICATION_TOOL_ROUTE_KIND
  ? cloneApplicationAgentToolRoute(route)
  : Object.freeze({ ...route });

export const cloneAgentToolMcpToolRouteTable = (
  routes: AgentToolMcpToolRouteTable,
): AgentToolMcpToolRouteTable => Object.freeze(Object.fromEntries(
  Object.entries(routes).map(([toolName, route]) => [
    toolName,
    cloneAgentToolMcpToolRoute(route),
  ]),
));

const isSameApplicationToolRoute = (
  left: AgentToolMcpApplicationToolRoute,
  right: AgentToolMcpApplicationToolRoute,
): boolean => {
  const [a, b] = [left.identity, right.identity];
  if (a.applicationId !== b.applicationId || a.bindingId !== b.bindingId) return false;
  if (a.producer.kind !== b.producer.kind || a.producer.agentRunId !== b.producer.agentRunId) return false;
  if (a.producer.kind === "team_member" && b.producer.kind === "team_member"
    && (a.producer.rootTeamRunId !== b.producer.rootTeamRunId || a.producer.memberAddress !== b.producer.memberAddress)) {
    return false;
  }
  // The fingerprint identifies the declaration (a hash of its canonical form).
  return left.declarationSnapshot.fingerprint === right.declarationSnapshot.fingerprint;
};

const isSameToolRoute = (left: AgentToolMcpToolRoute, right: AgentToolMcpToolRoute): boolean => {
  if (left.kind === AGENT_TOOL_MCP_STATIC_ADAPTER_ROUTE_KIND) {
    return right.kind === left.kind && right.toolName === left.toolName;
  }
  if (left.kind === AGENT_TOOL_MCP_CONFIGURED_MCP_ROUTE_KIND) {
    return right.kind === left.kind
      && right.registeredToolName === left.registeredToolName
      && right.mcpServerId === left.mcpServerId;
  }
  return right.kind === left.kind && isSameApplicationToolRoute(left, right);
};

/**
 * Whether two route tables route the same tool names the same way. Routes are compared by value: each
 * resolution builds (and the session record clones) its own route objects, so never by reference.
 */
export const isSameAgentToolMcpToolRouteTable = (
  left: AgentToolMcpToolRouteTable,
  right: AgentToolMcpToolRouteTable,
): boolean => {
  const names = Object.keys(left);
  if (names.length !== Object.keys(right).length) return false;
  return names.every((name) => {
    const other = right[name];
    return other !== undefined && isSameToolRoute(left[name]!, other);
  });
};
