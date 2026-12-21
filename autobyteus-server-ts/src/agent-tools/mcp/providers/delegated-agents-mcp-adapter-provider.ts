import { delegatedAgentTools, executeDelegatedAgentTool } from "../../delegated-agents/agent-runtime-model-contract.js";
import { toAgentToolMcpToolResult, type AgentToolMcpAdapterProvider, type AgentToolMcpToolAdapter } from "../agent-tool-mcp-adapter.js";
import { createAgentToolsMcpErrorResult } from "../agent-tools-mcp-operation-result.js";
import { toAgentToolsMcpStructuredJsonResult } from "../agent-tools-mcp-structured-json-result.js";

export class DelegatedAgentsMcpAdapterProvider implements AgentToolMcpAdapterProvider {
  getAdapters(): AgentToolMcpToolAdapter[] {
    return delegatedAgentTools.map(entry => ({
      definition: { name: entry.name, description: entry.description, inputSchema: entry.inputSchema },
      configuredMcpCollisionPolicy: "protect_static_adapter",
      isAvailable: ({ sender }) => !!sender?.memberExecutionContext,
      execute: async ({ session, rawArguments }) => {
        const capabilities = session.executionCapabilities;
        if (capabilities.kind !== "collaboration_member") return createAgentToolsMcpErrorResult("A bound collaboration member is required.");
        const answer = await executeDelegatedAgentTool(entry, capabilities.taskDelegation, rawArguments);
        return toAgentToolMcpToolResult(toAgentToolsMcpStructuredJsonResult(answer));
      },
    }));
  }
}
