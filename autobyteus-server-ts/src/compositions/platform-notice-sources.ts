import type { AgentDefinitionChangeSignal } from "../agent-definition/services/agent-definition-change-signal.js";
import type { AgentDefinitionService } from "../agent-definition/services/agent-definition-service.js";
import type { AgentRunPlatformNoticeSource } from "../agent-execution/domain/agent-run-platform-notices.js";
import { createBackgroundTaskNotices } from "../background-task-notices/background-task-notices.js";
import type { IntegrationRunAccess } from "../credential-proxy/integration-run-access.js";
import type { ExtensionAgentKitSource } from "../extensions/agent-kits/extension-agent-kits.js";
import { createSkillUpdateNotices } from "../skill-update-notices/skill-update-notices.js";
import { createToolListUpdates } from "../tool-list-updates/tool-list-updates.js";
import type { ConfiguredMcpToolChangeSignal } from "../mcp-server-management/services/configured-mcp-tool-change-signal.js";
import { TeamChangeNoticeSource } from "../agent-team-execution/membership/team-change-notice-source.js";

/** The platform notice subsystems both hosts run: tool list updates, skill, background task and team change notices. */
export type PlatformNoticeSources = Readonly<{
  /** The notice sources in the order their notices precede the input. */
  sources: readonly AgentRunPlatformNoticeSource[];
  /** Where team members' notices of a membership change wait (the team run manager records them, DS-006). */
  teamChangeNotices: TeamChangeNoticeSource;
  /**
   * Stops them first at shutdown: tool list updates (no new passes, so no run is changed while runs stop), skill
   * notices (watcher, then service) and background task notices, so none go out while runs stop.
   */
  close(): Promise<void>;
  /** Process shutdown only, before the close: the skill folder watcher ends without closing its OS watches. */
  stopFileWatchesForProcessExit(): void;
}>;

export const createPlatformNoticeSources = (input: Readonly<{
  agentDefinitionService: Pick<AgentDefinitionService, "getAgentDefinitionById">;
  definitionChanges: Pick<AgentDefinitionChangeSignal, "subscribe">;
  /** The host's configured MCP tools, whose changes reach running agents through tool list updates. */
  configuredMcpTools: Pick<ConfiguredMcpToolChangeSignal, "isSettled" | "subscribe">;
  /** The host's integration access for the skill notices' "access starts at restart" sentence (`null`: none on this host). */
  integrationRunAccess: Pick<IntegrationRunAccess, "integrationsStartingOnRestart"> | null;
  /** The host's extension Agent Kits, whose changes reach running agents' tools and skills. */
  extensionAgentKits: Pick<ExtensionAgentKitSource, "subscribe">;
}>): PlatformNoticeSources => {
  const skillUpdateNotices = createSkillUpdateNotices({
    agentDefinitionService: input.agentDefinitionService,
    definitionChanges: input.definitionChanges,
    integrationRunAccess: input.integrationRunAccess,
    extensionAgentKits: input.extensionAgentKits,
  });
  const toolListUpdates = createToolListUpdates({
    agentDefinitionService: input.agentDefinitionService,
    definitionChanges: input.definitionChanges,
    configuredMcpTools: input.configuredMcpTools,
    extensionAgentKits: input.extensionAgentKits,
  });
  const backgroundTaskNotices = createBackgroundTaskNotices();
  const teamChangeNotices = new TeamChangeNoticeSource();
  return Object.freeze({
    sources: Object.freeze([toolListUpdates.service, skillUpdateNotices.service, backgroundTaskNotices.service, teamChangeNotices]),
    teamChangeNotices,
    close: async () => {
      try { await toolListUpdates.close(); } catch (error) { console.warn("TOOL_LIST_UPDATES_CLOSE_FAILED", error); }
      try { await skillUpdateNotices.close(); } catch (error) { console.warn("SKILL_UPDATE_NOTICES_CLOSE_FAILED", error); }
      backgroundTaskNotices.close();
    },
    stopFileWatchesForProcessExit: () => skillUpdateNotices.watcher.stopForProcessExit(),
  });
};
