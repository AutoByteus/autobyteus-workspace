import { DESKTOP_CONTROL_TOOL_MANIFESTS, desktopControlToolError } from "../../desktop-control/desktop-control-tool-manifest.js";
import { toAgentToolMcpToolResult, type AgentToolMcpAdapterProvider, type AgentToolMcpToolAdapter } from "../agent-tool-mcp-adapter.js";
import { toAgentToolsMcpStructuredJsonResult } from "../agent-tools-mcp-structured-json-result.js";

/**
 * The desktop tools (`view_desktop` … `press_keys_on_desktop`) over Agent Tools MCP (Codex, Claude, Grok, DeepSeek
 * Harness); the asking run is the session's owner. The catalog offers them only to agents whose definition lists them.
 */
export class DesktopControlToolsMcpAdapterProvider implements AgentToolMcpAdapterProvider {
  getAdapters(): AgentToolMcpToolAdapter[] {
    return DESKTOP_CONTROL_TOOL_MANIFESTS.map((manifest) => ({
      definition: { name: manifest.name, description: manifest.description, inputSchema: manifest.parameterSchema },
      configuredMcpCollisionPolicy: "protect_static_adapter" as const,
      isAvailable: () => true,
      execute: async ({ session, rawArguments }) => {
        try { return toAgentToolMcpToolResult(toAgentToolsMcpStructuredJsonResult(await manifest.execute(rawArguments, session.owner.runId))); }
        catch (error) { return toAgentToolMcpToolResult(toAgentToolsMcpStructuredJsonResult(desktopControlToolError(error), { isError: true })); }
      },
    }));
  }
}
