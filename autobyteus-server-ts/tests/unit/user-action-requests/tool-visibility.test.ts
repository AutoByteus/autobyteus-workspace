import { expect, it } from "vitest";
import { testMemberExecutionContext } from "../../fixtures/current-team-run-fixtures.js";
import { serverInstructions } from "../../../src/agent-tools/mcp/agent-tools-mcp-instructions.js";
import { buildRuntimeAgentToolExposure, isSameRuntimeAgentToolExposure } from "../../../src/agent-execution/shared/runtime-agent-tool-exposure.js";
import { listedToolNames } from "../../../src/agent-execution/backends/autobyteus/autobyteus-runtime-tool-exposure.js";
import { projectAgyMcpToolCall, isAgyMcpToolCall } from "../../../src/agent-execution/backends/antigravity/stream/agy-mcp-tool-call.js";

const name = "request_user_action";
it("only shows chat agents the platform tool up front, even with identical requested names", () => {
  const memberExecutionContext = testMemberExecutionContext({});
  const chat = buildRuntimeAgentToolExposure([name], { memberExecutionContext, applicationExecutionContext: null });
  const app = buildRuntimeAgentToolExposure([name], { memberExecutionContext, applicationExecutionContext: {
    applicationId: "app", bindingId: "binding", producer: { agentRunId: "id", displayName: "agent" },
  } });
  expect(isSameRuntimeAgentToolExposure(chat, app)).toBe(false);
  expect(listedToolNames(chat)).toContain(name);
  const { instructions } = serverInstructions(chat);
  expect(instructions).toContain(name);
  expect(Buffer.byteLength(instructions!)).toBeLessThan(250);
  for (const exposure of [buildRuntimeAgentToolExposure([], { memberExecutionContext, applicationExecutionContext: null }), app, buildRuntimeAgentToolExposure([name])]) {
    expect(exposure.requestUserActionEnabled).toBe(false);
    expect(listedToolNames(exposure)).not.toContain(name);
    expect(serverInstructions(exposure)).toEqual({});
  }
});

it("projects eager and wrapped calls to the same arguments", () => {
  const args = { action: "other", action_name: "Confirm" };
  const eager = "mcp_autobyteus_agent_tools_" + name;
  expect(isAgyMcpToolCall(eager)).toBe(true);
  expect(projectAgyMcpToolCall(eager, { ...args, toolSummary: "Confirm" })).toEqual(
    projectAgyMcpToolCall("call_mcp_tool", { ServerName: "autobyteus_agent_tools", ToolName: name, Arguments: args }));
});
