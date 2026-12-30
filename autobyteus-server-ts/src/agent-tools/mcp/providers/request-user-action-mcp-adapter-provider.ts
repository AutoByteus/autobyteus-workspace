import {
  REQUEST_USER_ACTION_TOOL_DESCRIPTION,
  REQUEST_USER_ACTION_TOOL_NAME,
  buildRequestUserActionSchema,
} from "../../user-action/request-user-action-tool-contract.js";
import { requestUserAction, requestUserActionError } from "../../user-action/request-user-action.js";
import { toAgentToolMcpToolResult, type AgentToolMcpAdapterProvider, type AgentToolMcpToolAdapter } from "../agent-tool-mcp-adapter.js";
import { toAgentToolsMcpStructuredJsonResult } from "../agent-tools-mcp-structured-json-result.js";

/** `request_user_action` over Agent Tools MCP; the asking run is the session's owner. */
export class RequestUserActionMcpAdapterProvider implements AgentToolMcpAdapterProvider {
  getAdapters(): AgentToolMcpToolAdapter[] {
    return [{
      definition: {
        name: REQUEST_USER_ACTION_TOOL_NAME,
        description: REQUEST_USER_ACTION_TOOL_DESCRIPTION,
        inputSchema: buildRequestUserActionSchema(),
      },
      configuredMcpCollisionPolicy: "protect_static_adapter",
      applicationCollisionPolicy: "application_tool_wins",
      isAvailable: ({ runtimeExposure }) => runtimeExposure.requestUserActionEnabled,
      execute: async ({ session, rawArguments }) => {
        try { return toAgentToolMcpToolResult(toAgentToolsMcpStructuredJsonResult(await requestUserAction(rawArguments, session.owner.runId))); }
        catch (error) { return toAgentToolMcpToolResult(toAgentToolsMcpStructuredJsonResult(requestUserActionError(error), { isError: true })); }
      },
    }];
  }
}
