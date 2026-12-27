import {
  LIST_AVAILABLE_AGENT_RUNTIMES_TOOL_DESCRIPTION,
  LIST_AVAILABLE_AGENT_RUNTIMES_TOOL_NAME,
  LIST_AVAILABLE_AGENT_RUNTIMES_UNAVAILABLE,
  buildListAvailableAgentRuntimesParameterSchema,
  listAvailableAgentRuntimesFor,
} from "../../agent-runtimes/list-available-agent-runtimes-contract.js";
import { toAgentToolMcpToolResult, type AgentToolMcpAdapterProvider, type AgentToolMcpToolAdapter } from "../agent-tool-mcp-adapter.js";
import { toAgentToolsMcpStructuredJsonResult } from "../agent-tools-mcp-structured-json-result.js";
import type { PeerDiscoveryAccess } from "../../../agent-collaboration/execution/remote/peer-discovery-channel.js";

/**
 * `list_available_agent_runtimes` over Agent Tools MCP (Codex, Claude, Antigravity, Grok runtimes). Needs no member
 * context; the catalog offers it only to agents whose definition lists it. `node` reads through the host's discovery
 * (autobyteus-771 DEC-017).
 */
export class ListAvailableAgentRuntimesMcpAdapterProvider implements AgentToolMcpAdapterProvider {
  constructor(private readonly peerDiscovery: PeerDiscoveryAccess) {}

  getAdapters(): AgentToolMcpToolAdapter[] {
    return [{
      definition: {
        name: LIST_AVAILABLE_AGENT_RUNTIMES_TOOL_NAME,
        description: LIST_AVAILABLE_AGENT_RUNTIMES_TOOL_DESCRIPTION,
        inputSchema: buildListAvailableAgentRuntimesParameterSchema(),
      },
      configuredMcpCollisionPolicy: "protect_static_adapter" as const,
      isAvailable: () => true,
      execute: async ({ session, rawArguments }) => {
        const report = await listAvailableAgentRuntimesFor(rawArguments, this.peerDiscovery(), session.enabledTools);
        if (typeof report === "string") return toAgentToolMcpToolResult({ content: [{ type: "text", text: report }], isError: true });
        return report
          ? toAgentToolMcpToolResult(toAgentToolsMcpStructuredJsonResult(report))
          : toAgentToolMcpToolResult({ content: [{ type: "text", text: LIST_AVAILABLE_AGENT_RUNTIMES_UNAVAILABLE }], isError: true });
      },
    }];
  }
}
