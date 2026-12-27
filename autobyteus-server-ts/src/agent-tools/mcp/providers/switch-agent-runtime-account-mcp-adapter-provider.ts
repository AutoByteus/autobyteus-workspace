import {
  SWITCH_AGENT_RUNTIME_ACCOUNT_TOOL_DESCRIPTION,
  SWITCH_AGENT_RUNTIME_ACCOUNT_TOOL_NAME,
  buildSwitchAgentRuntimeAccountParameterSchema,
  switchAgentRuntimeAccount,
} from "../../agent-runtimes/switch-agent-runtime-account-contract.js";
import { toAgentToolMcpToolResult, type AgentToolMcpAdapterProvider, type AgentToolMcpToolAdapter } from "../agent-tool-mcp-adapter.js";
import { toAgentToolsMcpStructuredJsonResult } from "../agent-tools-mcp-structured-json-result.js";

/**
 * `switch_agent_runtime_account` over Agent Tools MCP (Codex, Claude, Antigravity, Grok runtimes). Needs no member
 * context; the catalog offers it only to agents whose definition lists it. The caller's run is passed on, so its own
 * switch stops it last.
 */
export class SwitchAgentRuntimeAccountMcpAdapterProvider implements AgentToolMcpAdapterProvider {
  getAdapters(): AgentToolMcpToolAdapter[] {
    return [{
      definition: {
        name: SWITCH_AGENT_RUNTIME_ACCOUNT_TOOL_NAME,
        description: SWITCH_AGENT_RUNTIME_ACCOUNT_TOOL_DESCRIPTION,
        inputSchema: buildSwitchAgentRuntimeAccountParameterSchema(),
      },
      configuredMcpCollisionPolicy: "protect_static_adapter" as const,
      isAvailable: () => true,
      execute: async ({ session, rawArguments }) => {
        const answer = await switchAgentRuntimeAccount(rawArguments, session.sender.senderRunId);
        return typeof answer === "string"
          ? toAgentToolMcpToolResult({ content: [{ type: "text", text: answer }], isError: true })
          : toAgentToolMcpToolResult(toAgentToolsMcpStructuredJsonResult(answer));
      },
    }];
  }
}
