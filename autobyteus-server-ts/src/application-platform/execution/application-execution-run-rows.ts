import type { DelegationIndex } from "../../agent-collaboration/delegation/delegation-index.js";
import type { AgentRunHistoryCatalogService } from "../../run-history/services/agent-run-history-catalog-service.js";
import { RunLastActivityReader } from "../../run-history/services/run-last-activity-reader.js";
import type { TeamRunHistoryCatalogService } from "../../run-history/services/team-run-history-catalog-service.js";
import type { ApplicationExecutionRunRows } from "./application-execution-scope-contracts.js";

/**
 * This scope's run-history rows (autobyteus-732, record E): name and request from the history catalogs that recorded
 * the app's runs; the last activity by the history lists' own rule (`RunLastActivityReader`).
 */
export const createApplicationExecutionRunRows = (input: Readonly<{
  memoryDir: string;
  tree: Pick<DelegationIndex, "subtreeOf">;
  agentCatalog: Pick<AgentRunHistoryCatalogService, "getCatalogRow">;
  teamCatalog: Pick<TeamRunHistoryCatalogService, "getCatalogRow">;
}>): ApplicationExecutionRunRows => {
  const lastActivity = new RunLastActivityReader({ memoryDir: input.memoryDir, tree: input.tree });
  return Object.freeze({
    agentRun: async (runId: string) => {
      const row = await input.agentCatalog.getCatalogRow(runId);
      return row ? Object.freeze({
        name: row.agentName,
        request: row.summary,
        lastActivityAt: await lastActivity.forAgentRun({ runId: row.runId, createdAt: row.createdAt, hasCollaboration: row.hasCollaboration }),
      }) : null;
    },
    teamRun: async (teamRunId: string) => {
      const row = await input.teamCatalog.getCatalogRow(teamRunId);
      return row ? Object.freeze({
        name: row.teamDefinitionName,
        request: row.summary,
        lastActivityAt: await lastActivity.forTeamRun({ teamRunId: row.teamRunId, createdAt: row.createdAt }),
      }) : null;
    },
  });
};
