import type { DeclaredAgentToolSnapshot } from "../../declared-agent-tools/declared-agent-tool.js";
import { getProcessExtensionToolGateway } from "../../extensions/agent-kits/extension-agent-kits-process-binding.js";
import { toAgentToolMcpToolResult, type AgentToolMcpToolAdapter } from "./agent-tool-mcp-adapter.js";
import type { McpToolResult } from "./agent-tools-mcp-result-mapper.js";

/**
 * One tool of a ticked extension over Agent Tools MCP (Codex, Claude, Grok, DeepSeek Harness, AGY). The asking run is
 * the session's owner; the gateway decides whether it may call and what it hears.
 */
export const createExtensionAgentToolMcpAdapter = (input: Readonly<{
  extensionId: string;
  tool: DeclaredAgentToolSnapshot;
}>): AgentToolMcpToolAdapter => ({
  definition: {
    name: input.tool.declaration.name,
    description: input.tool.declaration.description,
    inputSchema: input.tool.declaration.inputSchema,
  },
  isAvailable: () => true,
  execute: async ({ session, rawArguments }) => {
    try {
      const result = await getProcessExtensionToolGateway().invoke({
        extensionId: input.extensionId,
        toolName: input.tool.declaration.name,
        runId: session.owner.runId,
        arguments: rawArguments,
      });
      const mcpResult: McpToolResult = {
        content: result.content.map((block) => structuredClone(block)),
        ...(result.structuredContent === undefined ? {} : { structuredContent: structuredClone(result.structuredContent) }),
        ...(result.isError === undefined ? {} : { isError: result.isError }),
      };
      return toAgentToolMcpToolResult(mcpResult);
    } catch (error) {
      return toAgentToolMcpToolResult({
        content: [{ type: "text", text: error instanceof Error ? error.message : String(error) }],
        isError: true,
      });
    }
  },
});
