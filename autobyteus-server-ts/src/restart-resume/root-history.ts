import type { OrgContainerPort } from "../agent-collaboration/domain/org-container-port.js";
import {
  createAgentRootExecutionIdentity,
  createTeamRootExecutionIdentity,
  rootExecutionIdentityKey,
  type RootExecutionIdentity,
} from "../agent-collaboration/execution/domain/root-execution-identity.js";
import type { AgentOrgRunHistoryCatalogService } from "../run-history/services/agent-org-run-history-catalog-service.js";
import type { AgentRunHistoryCatalogService } from "../run-history/services/agent-run-history-catalog-service.js";
import type { TeamRunHistoryCatalogService } from "../run-history/services/team-run-history-catalog-service.js";

/** A root's stored state, from its history catalog: why a run of that root must not be started again, or `present`. */
export type RootHistoryState = "present" | "terminated" | "archived" | "gone";

type HistoryRow = Readonly<{ terminatedAt?: string | null; archivedAt?: string | null }>;

const stateOfRow = (row: HistoryRow | null): RootHistoryState => {
  if (!row) return "gone";
  if (row.terminatedAt) return "terminated";
  return row.archivedAt ? "archived" : "present";
};

/**
 * The runs as the history has them (autobyteus-448 REQ-005, autobyteus-959): whether a root was stopped on purpose,
 * archived or deleted, and which Agent and Team runs are present, loaded or not. A unit of an Org has no history row of
 * its own: the Org's answers for it.
 */
export class RootHistory {
  constructor(private readonly dependencies: Readonly<{
    /** The process catalogs of Agent and Team runs, taken when asked. */
    agents: () => Pick<AgentRunHistoryCatalogService, "listCatalogRows" | "getCatalogRow">;
    teams: () => Pick<TeamRunHistoryCatalogService, "listCatalogRows" | "getCatalogRow">;
    orgs: Pick<AgentOrgRunHistoryCatalogService, "listCatalogRows" | "getCatalogRow">;
    /** The units of an Org run, from its stored file. */
    containers: Pick<OrgContainerPort, "placementsOf">;
  }>) {}

  async stateOf(root: RootExecutionIdentity): Promise<RootHistoryState> {
    const { agents, teams, orgs } = this.dependencies;
    const catalog = root.rootSubjectKind === "agent" ? agents() : root.rootSubjectKind === "agent_team" ? teams() : orgs;
    return stateOfRow(await catalog.getCatalogRow(root.rootRunId));
  }

  /**
   * Agent and Team runs that are present, and the units of present Orgs: each once, no Org itself. An Org whose file
   * cannot be read is logged and left out.
   */
  async present(): Promise<readonly RootExecutionIdentity[]> {
    const { agents, teams, orgs, containers } = this.dependencies;
    const isPresent = (row: HistoryRow) => stateOfRow(row) === "present";
    const [agentRows, teamRows, orgRows] = await Promise.all([agents().listCatalogRows(), teams().listCatalogRows(), orgs.listCatalogRows()]);
    const found: RootExecutionIdentity[] = [
      ...agentRows.filter(isPresent).map((row) => createAgentRootExecutionIdentity(row.runId)),
      ...teamRows.filter(isPresent).map((row) => createTeamRootExecutionIdentity(row.teamRunId)),
    ];
    for (const org of orgRows.filter(isPresent)) {
      try {
        found.push(...(await containers.placementsOf(org.orgRunId)).map((placement) => placement.run));
      } catch (error) {
        console.warn(`Run history: the units of agent_org '${org.orgRunId}' could not be read: ${String(error)}`);
      }
    }
    return [...new Map(found.map((root) => [rootExecutionIdentityKey(root), root])).values()];
  }
}
