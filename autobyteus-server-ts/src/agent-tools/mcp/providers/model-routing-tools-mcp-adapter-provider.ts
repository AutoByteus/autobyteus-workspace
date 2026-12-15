import {
  PROPOSE_RUNTIME_AND_MODEL_TOOL_DESCRIPTION,
  PROPOSE_RUNTIME_AND_MODEL_TOOL_NAME,
  buildProposeRuntimeAndModelParameterSchema,
  proposeRuntimeAndModel,
} from "../../model-routing/propose-runtime-and-model-contract.js";
import { toAgentToolMcpToolResult, type AgentToolMcpAdapterProvider, type AgentToolMcpToolAdapter } from "../agent-tool-mcp-adapter.js";

/**
 * `propose_runtime_and_model` (autobyteus-771, contract § 6) over Agent Tools MCP (Codex, Claude, Antigravity, Grok
 * runtimes). Needs no member context (the Model Router agent's run has none); the catalog offers it only to agents whose
 * definition lists it, and the tool accepts only the node's Model Router agent's run as caller.
 */
export class ModelRoutingToolsMcpAdapterProvider implements AgentToolMcpAdapterProvider {
  getAdapters(): AgentToolMcpToolAdapter[] {
    return [{
      definition: {
        name: PROPOSE_RUNTIME_AND_MODEL_TOOL_NAME,
        description: PROPOSE_RUNTIME_AND_MODEL_TOOL_DESCRIPTION,
        inputSchema: buildProposeRuntimeAndModelParameterSchema(),
      },
      configuredMcpCollisionPolicy: "protect_static_adapter" as const,
      isAvailable: () => true,
      execute: async ({ session, rawArguments }) => {
        const result = await proposeRuntimeAndModel(session.owner.runId, rawArguments);
        return toAgentToolMcpToolResult({ content: [{ type: "text", text: result.text }], isError: result.isError });
      },
    }];
  }
}
