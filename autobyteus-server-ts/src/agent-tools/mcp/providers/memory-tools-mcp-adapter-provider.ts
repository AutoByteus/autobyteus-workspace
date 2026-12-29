import { SEARCH_MEMORY_TOOL_MANIFEST, memoryToolError } from "../../memory/memory-tool-manifest.js";
import { toAgentToolMcpToolResult, type AgentToolMcpAdapterProvider, type AgentToolMcpToolAdapter } from "../agent-tool-mcp-adapter.js";
import { toAgentToolsMcpStructuredJsonResult } from "../agent-tools-mcp-structured-json-result.js";

/** `search_memory` over MCP; the asking run is the session's owner, with its run's memory folder. Selection remains session-owned. */
export class MemoryToolsMcpAdapterProvider implements AgentToolMcpAdapterProvider {
  getAdapters(): AgentToolMcpToolAdapter[] {
    const entry = SEARCH_MEMORY_TOOL_MANIFEST;
    return [{
      definition: { name: entry.name, description: entry.description, inputSchema: entry.parameterSchema },
      configuredMcpCollisionPolicy: "protect_static_adapter", isAvailable: () => true,
      execute: async ({ session, rawArguments }) => {
        const run = { runId: session.owner.runId, memoryDir: session.executionContext.memoryDir ?? null };
        try { return toAgentToolMcpToolResult(toAgentToolsMcpStructuredJsonResult(await entry.execute(rawArguments, run))); }
        catch (error) { return toAgentToolMcpToolResult(toAgentToolsMcpStructuredJsonResult(memoryToolError(error), { isError: true })); }
      },
    }];
  }
}
