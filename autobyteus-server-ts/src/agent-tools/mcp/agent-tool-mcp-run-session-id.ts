import { createHash } from "node:crypto";
import { normalizeStoredAgentRunId } from "../../agent-execution/identity/agent-run-id.js";

const AGENT_TOOL_MCP_RUN_SESSION_ID_PREFIX = "agtrun_";

declare const agentToolMcpRunSessionIdBrand: unique symbol;

export type AgentToolMcpRunSessionId = string & {
  readonly [agentToolMcpRunSessionIdBrand]: true;
};

export const deriveAgentToolMcpRunSessionId = (
  runId: string,
): AgentToolMcpRunSessionId => {
  const normalizedRunId = normalizeStoredAgentRunId(runId);
  const digest = createHash("sha256")
    .update(normalizedRunId, "utf8")
    .digest("base64url");
  return `${AGENT_TOOL_MCP_RUN_SESSION_ID_PREFIX}${digest}` as AgentToolMcpRunSessionId;
};
