import { callBoundOf } from "../../agent-tools-call-bound.js";
import {
  SEND_MESSAGE_TO_TOOL_NAME,
} from "../../../../agent-communication/services/send-message-to-tool-contract.js";
import type { AgentToolMcpDescriptor } from "../../../../agent-tools/mcp/agent-tool-mcp-session.js";
import {
  AGENT_TOOLS_MCP_SERVER_NAME,
} from "../../../../agent-tools/mcp/agent-tool-mcp-session.js";
import {
  buildAgentToolsMcpWireToolName,
  normalizeAgentToolsMcpToolNameForEvent,
} from "../../../../agent-tools/mcp/agent-tools-mcp-tool-name.js";
import type { JsonObject } from "../codex-app-server-json.js";

/**
 * autobyteus-587 (RFC-001 RF-6): a tool call that sends files to another node waits until they arrived; the largest
 * (4 GiB at 20 Mbit/s) takes about 27 minutes, so the Agent Tools server's calls may take up to an hour.
 */
export const AGENT_TOOLS_TOOL_CALL_TIMEOUT_SEC = callBoundOf("codex_app_server") / 1000;

export type CodexAgentToolsMcpServerConfig = {
  url: string;
  enabled_tools: string[];
  startup_timeout_sec: 5;
  tool_timeout_sec: typeof AGENT_TOOLS_TOOL_CALL_TIMEOUT_SEC;
};

export type CodexAgentToolsMcpConfig = JsonObject & {
  mcp_servers: {
    [AGENT_TOOLS_MCP_SERVER_NAME]: CodexAgentToolsMcpServerConfig;
  };
};

export const CODEX_AGENT_TOOLS_SEND_MESSAGE_MCP_TOOL_NAME =
  buildAgentToolsMcpWireToolName(SEND_MESSAGE_TO_TOOL_NAME);

export const materializeCodexAgentToolsMcpThreadConfig = (
  descriptor: AgentToolMcpDescriptor,
): CodexAgentToolsMcpConfig => ({
  mcp_servers: {
    [AGENT_TOOLS_MCP_SERVER_NAME]: {
      url: descriptor.serverUrl,
      enabled_tools: [...descriptor.enabledTools],
      startup_timeout_sec: 5,
      tool_timeout_sec: AGENT_TOOLS_TOOL_CALL_TIMEOUT_SEC,
    },
  },
});

export const normalizeCodexAgentToolsToolNameForEvent = (
  value: string | null,
): string | null => normalizeAgentToolsMcpToolNameForEvent(value);

export const isCodexAgentToolsSendMessageToolName = (
  value: string | null,
): boolean => normalizeCodexAgentToolsToolNameForEvent(value) === SEND_MESSAGE_TO_TOOL_NAME;
