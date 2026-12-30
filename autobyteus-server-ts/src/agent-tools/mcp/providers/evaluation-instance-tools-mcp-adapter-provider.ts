import {
  START_EVALUATION_INSTANCE_TOOL_DESCRIPTION, START_EVALUATION_INSTANCE_TOOL_NAME,
  STOP_EVALUATION_INSTANCE_TOOL_DESCRIPTION, STOP_EVALUATION_INSTANCE_TOOL_NAME,
  buildStartEvaluationInstanceParameterSchema, buildStopEvaluationInstanceParameterSchema,
  startEvaluationInstance, stopEvaluationInstance,
} from "../../evaluation-instances/evaluation-instance-tool-contract.js";
import { toAgentToolMcpToolResult, type AgentToolMcpAdapterProvider, type AgentToolMcpToolAdapter } from "../agent-tool-mcp-adapter.js";
import { toAgentToolsMcpStructuredJsonResult } from "../agent-tools-mcp-structured-json-result.js";

const answered = (answer: object | string) => typeof answer === "string"
  ? toAgentToolMcpToolResult({ content: [{ type: "text", text: answer }], isError: true })
  : toAgentToolMcpToolResult(toAgentToolsMcpStructuredJsonResult(answer));

/**
 * The evaluation instance tools over Agent Tools MCP (Codex, Claude, Antigravity, Grok runtimes); the catalog offers
 * them only to agents whose definition lists them. The asking run is the session's sender.
 */
export class EvaluationInstanceToolsMcpAdapterProvider implements AgentToolMcpAdapterProvider {
  getAdapters(): AgentToolMcpToolAdapter[] {
    return [{
      definition: {
        name: START_EVALUATION_INSTANCE_TOOL_NAME,
        description: START_EVALUATION_INSTANCE_TOOL_DESCRIPTION,
        inputSchema: buildStartEvaluationInstanceParameterSchema(),
      },
      configuredMcpCollisionPolicy: "protect_static_adapter" as const,
      isAvailable: () => true,
      execute: async ({ session, rawArguments }) =>
        answered(await startEvaluationInstance(rawArguments, session.sender.senderRunId)),
    }, {
      definition: {
        name: STOP_EVALUATION_INSTANCE_TOOL_NAME,
        description: STOP_EVALUATION_INSTANCE_TOOL_DESCRIPTION,
        inputSchema: buildStopEvaluationInstanceParameterSchema(),
      },
      configuredMcpCollisionPolicy: "protect_static_adapter" as const,
      isAvailable: () => true,
      execute: async ({ session, rawArguments }) =>
        answered(await stopEvaluationInstance(rawArguments, session.sender.senderRunId)),
    }];
  }
}
