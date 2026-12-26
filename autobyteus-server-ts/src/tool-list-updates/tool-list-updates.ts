import type { AgentDefinitionChangeSignal } from "../agent-definition/services/agent-definition-change-signal.js";
import type { AgentDefinitionService } from "../agent-definition/services/agent-definition-service.js";
import type { ExtensionAgentKitSource } from "../extensions/agent-kits/extension-agent-kits.js";
import type { ConfiguredMcpToolChangeSignal } from "../mcp-server-management/services/configured-mcp-tool-change-signal.js";
import { SeenToolNamesStore } from "./providers/seen-tool-names-store.js";
import { ToolListUpdateService } from "./services/tool-list-update-service.js";

/** The tool list update subsystem of one `AgentRunManager`. */
export type ToolListUpdates = Readonly<{
  /** The input-preface port and the run lifecycle observer for the run manager. */
  service: ToolListUpdateService;
  close(): Promise<void>;
}>;

/**
 * Builds the subsystem: on every agent definition change and every change of configured MCP tools or of an extension's
 * Agent Kit, each tracked run is given the tools of its own definition (re-read by ID) as available now, and told what
 * changed.
 */
export const createToolListUpdates = (input: Readonly<{
  agentDefinitionService: Pick<AgentDefinitionService, "getAgentDefinitionById">;
  definitionChanges: Pick<AgentDefinitionChangeSignal, "subscribe">;
  /** The host's configured MCP tools: `NO_CONFIGURED_MCP_TOOL_CHANGES` on a host that registers none. */
  configuredMcpTools: Pick<ConfiguredMcpToolChangeSignal, "isSettled" | "subscribe">;
  /** The host's extension Agent Kits: what a ticked extension gives changes with them. */
  extensionAgentKits: Pick<ExtensionAgentKitSource, "subscribe">;
  seenToolNamesRetryDelaysMs?: readonly number[];
}>): ToolListUpdates => {
  const service = new ToolListUpdateService({
    agentDefinitionService: input.agentDefinitionService,
    store: new SeenToolNamesStore(),
    configuredMcpTools: input.configuredMcpTools,
    seenToolNamesRetryDelaysMs: input.seenToolNamesRetryDelaysMs,
  });
  const unsubscribeDefinitions = input.definitionChanges.subscribe(() => { void service.onDefinitionsChanged(); });
  const unsubscribeConfiguredTools = input.configuredMcpTools.subscribe(() => { void service.onAvailableToolsChanged(); });
  const unsubscribeAgentKits = input.extensionAgentKits.subscribe(() => { void service.onAvailableToolsChanged(); });
  let closing: Promise<void> | null = null;
  return Object.freeze({
    service,
    close: () => {
      // No new passes, then the service waits for passes and record writes in progress.
      closing ??= (async () => {
        unsubscribeDefinitions();
        unsubscribeConfiguredTools();
        unsubscribeAgentKits();
        await service.close();
      })();
      return closing;
    },
  });
};
