import type { DelegationIndex } from "../../agent-collaboration/delegation/delegation-index.js";
import type { AgentRunHistoryCatalogService } from "./agent-run-history-catalog-service.js";
import { RunLastActivityReader } from "./run-last-activity-reader.js";
import type { TeamRunHistoryCatalogService } from "./team-run-history-catalog-service.js";

/** An app run's run-history facts for Agent activity (autobyteus-732, record E). */
export type ApplicationRunRow = Readonly<{
  /** The agent's or team's name. */
  name: string;
  /** What it was asked: its history summary. */
  request: string;
  lastActivityAt: string;
}>;

export interface ApplicationRunRows {
  agentRun(runId: string): Promise<ApplicationRunRow | null>;
  teamRun(teamRunId: string): Promise<ApplicationRunRow | null>;
}

/**
 * The run-history rows of the applications' runs (autobyteus-732, record E), over the process's history catalogs that
 * recorded them: name and request from the catalogs; the last activity by the history lists' own rule
 * (`RunLastActivityReader`). Built by the process run supervisor; the application platform reads it (autobyteus-80).
 */
export const createApplicationRunRows = (input: Readonly<{
  memoryDir: string;
  tree: Pick<DelegationIndex, "subtreeOf">;
  agentCatalog: Pick<AgentRunHistoryCatalogService, "getCatalogRow">;
  teamCatalog: Pick<TeamRunHistoryCatalogService, "getCatalogRow">;
}>): ApplicationRunRows => {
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
