import { COMPUTER_TOOL_MANIFESTS, computerToolError } from "../../computers/computer-tool-manifest.js";
import { toAgentToolMcpToolResult, type AgentToolMcpAdapterProvider, type AgentToolMcpToolAdapter } from "../agent-tool-mcp-adapter.js";
import { toAgentToolsMcpStructuredJsonResult } from "../agent-tools-mcp-structured-json-result.js";

/**
 * `create_computer`, `run_in_computer`, `stop_computer`, `destroy_computer` and `list_computers` over Agent Tools MCP
 * (Codex, Claude, Grok, DeepSeek Harness); the asking run is the session's owner. The catalog offers them only to agents
 * whose definition lists them.
 */
export class ComputerToolsMcpAdapterProvider implements AgentToolMcpAdapterProvider {
  getAdapters(): AgentToolMcpToolAdapter[] {
    return COMPUTER_TOOL_MANIFESTS.map((manifest) => ({
      definition: { name: manifest.name, description: manifest.description, inputSchema: manifest.parameterSchema },
      configuredMcpCollisionPolicy: "protect_static_adapter" as const,
      isAvailable: () => true,
      execute: async ({ session, rawArguments }) => {
        try { return toAgentToolMcpToolResult(toAgentToolsMcpStructuredJsonResult(await manifest.execute(rawArguments, session.owner.runId))); }
        catch (error) { return toAgentToolMcpToolResult(toAgentToolsMcpStructuredJsonResult(computerToolError(error), { isError: true })); }
      },
    }));
  }
}
