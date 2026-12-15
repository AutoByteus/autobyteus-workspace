import { RuntimeKind } from "../../runtime-management/runtime-kind-enum.js";

/** Agent Tools call bound, in ms. Native tools run in process. ACP clients (including
 * Grok and DeepSeek Harness over HTTP MCP) own their timeout: assume only one minute. */
export const callBoundOf = (runtime?: string): number => {
  switch (runtime) {
    case RuntimeKind.AUTOBYTEUS:
    case RuntimeKind.CODEX_APP_SERVER:
    case RuntimeKind.CLAUDE_AGENT_SDK:
      return 3_600_000;
    default:
      return 60_000;
  }
};
