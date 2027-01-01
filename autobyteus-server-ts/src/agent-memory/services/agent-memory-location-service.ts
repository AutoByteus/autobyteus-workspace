import fs from "node:fs/promises";
import path from "node:path";
import { assertAgentTeamAddress } from "../../agent-collaboration/domain/agent-team-address.js";
import { episodicCatalogOfRun } from "../../agent-episodic-catalog/services/run-episodic-catalog.js";
import { WORK_JOURNAL_DIR_NAME } from "../../agent-work-journal/store/work-journal-store.js";
import { appConfigProvider } from "../../config/app-config-provider.js";
import {
  AgentOrgExecutionTreeLocationService,
  type LocatedAgentOrgAgentExecution,
} from "../../agent-org-execution/services/agent-org-execution-tree-location-service.js";
import {
  createStoredTeamRunExecutionTreeLocationService,
  TeamRunExecutionTreeLocationService,
  type LocatedTeamAgentExecution,
} from "../../run-history/services/team-run-execution-tree-location-service.js";
import type {
  AgentMemoryPaths,
  AgentOrgMemberAgentMemoryLocation,
  StandaloneAgentMemoryLocation,
  TeamMemberAgentMemoryLocation,
} from "../domain/agent-memory-location.js";
import { AgentMemoryLayout } from "../store/agent-memory-layout.js";
import { memoryHomesOf, type MemoryHomes } from "../store/memory-homes.js";

const optional = (value: string | null | undefined): string | null =>
  typeof value === "string" && value.trim() ? value.trim() : null;
const required = (value: string, fieldName: string): string => {
  const normalized = value.trim();
  if (!normalized) throw new Error(`${fieldName} is required.`);
  return normalized;
};

type OrgLocations = Pick<AgentOrgExecutionTreeLocationService, "findAgent" | "listAgents">;

/** Resolves current Team and AgentOrg member memory locations from the authoritative execution trees. */
export class AgentMemoryLocationService {
  private readonly homes: MemoryHomes;
  private readonly layout: AgentMemoryLayout;
  private readonly locations: TeamRunExecutionTreeLocationService;
  private readonly orgLocations: OrgLocations;

  constructor(input: {
    layout?: AgentMemoryLayout;
    locationService?: TeamRunExecutionTreeLocationService;
    orgLocationService?: OrgLocations;
    memoryDir?: string;
  } = {}) {
    const memoryDir = input.memoryDir ?? appConfigProvider.config.getMemoryDir();
    this.homes = memoryHomesOf(memoryDir);
    this.layout = input.layout ?? new AgentMemoryLayout(memoryDir);
    this.locations = input.locationService ?? createStoredTeamRunExecutionTreeLocationService(memoryDir);
    this.orgLocations = input.orgLocationService ?? new AgentOrgExecutionTreeLocationService({ memoryDir });
  }

  getStandaloneLocation(input: { agentRunId: string }): StandaloneAgentMemoryLocation {
    const agentRunId = required(input.agentRunId, "agentRunId");
    return {
      kind: "standalone",
      agentRunId,
      memoryDir: this.layout.getStandaloneRunDirPath(agentRunId),
    };
  }

  /**
   * Where an agent of a root keeps its memory, and so its failed turns (autobyteus-83): a standalone run's own folder, a Team
   * member's or an Org agent's by its stored tree. `null` when the root does not hold it.
   */
  async resolveRootAgentMemoryDir(root: Readonly<{ kind: "agent" | "agent_team" | "agent_org"; runId: string }>, agentRunId: string): Promise<string | null> {
    if (root.kind === "agent") return this.getStandaloneLocation({ agentRunId }).memoryDir;
    const located = root.kind === "agent_team"
      ? await this.resolveTeamMemberLocation({ teamRunId: root.runId, agentRunId })
      : await this.resolveAgentOrgMemberLocation({ orgRunId: root.runId, agentRunId });
    return located?.memoryDir ?? null;
  }

  /** The same for every agent of a root, in one read of its stored tree (the run status feed asks it once per held run). */
  async listRootAgentMemoryDirs(root: Readonly<{ kind: "agent" | "agent_team" | "agent_org"; runId: string }>): Promise<ReadonlyMap<string, string>> {
    if (root.kind === "agent") return new Map([[root.runId, this.getStandaloneLocation({ agentRunId: root.runId }).memoryDir]]);
    const located = root.kind === "agent_team"
      ? await this.listTeamRunAgents(root.runId)
      : await this.orgLocations.listAgents({ rootRunId: root.runId });
    return new Map(located.map((agent) => [agent.agentRunId, agent.memoryDir]));
  }

  /** The members of a Team run, former ones included, in one read of its stored tree. */
  async listTeamMemberLocations(teamRunId: string): Promise<readonly TeamMemberAgentMemoryLocation[]> {
    return (await this.listTeamRunAgents(required(teamRunId, "teamRunId"))).map(toMemoryLocation);
  }

  /**
   * Where an agent's memory is for one of its runs, in the run's own memory home (autobyteus-379). Creates nothing.
   * A place that can't be checked is null and logged, and never hides the others.
   */
  async memoryPathsOf(run: Readonly<{ agentDefinitionId: string; memoryDir: string }>): Promise<AgentMemoryPaths> {
    const [episodicCatalog, semanticMemoryFolder, workJournalFolder] = await Promise.all([
      episodicCatalogOfRun(run, this.homes),
      folderIfThere(run.agentDefinitionId, "semantic_memory_folder",
        () => this.homes.ofPath(run.memoryDir)?.agentSemanticDir(run.agentDefinitionId)),
      folderIfThere(run.agentDefinitionId, "work_journal_folder", () => path.join(run.memoryDir, WORK_JOURNAL_DIR_NAME)),
    ]);
    return { episodicCatalog, semanticMemoryFolder, workJournalFolder };
  }

  async resolveTeamMemberLocation(input: {
    teamRunId: string;
    memberAddress?: string | null;
    agentRunId?: string | null;
  }): Promise<TeamMemberAgentMemoryLocation | null> {
    const teamRunId = required(input.teamRunId, "teamRunId");
    const agentRunId = optional(input.agentRunId);
    const memberAddress = optional(input.memberAddress);
    const candidates = await this.listTeamRunAgents(teamRunId);
    const matches = candidates.filter((item) =>
      (!agentRunId || item.agentRunId === agentRunId) &&
      (!memberAddress || item.memberAddress === assertAgentTeamAddress(memberAddress)));
    if (matches.length === 1) return toMemoryLocation(matches[0]!);
    return null;
  }

  async resolveAgentOrgMemberLocation(input: {
    orgRunId: string;
    agentRunId: string;
  }): Promise<AgentOrgMemberAgentMemoryLocation | null> {
    const orgRunId = required(input.orgRunId, "orgRunId");
    const agentRunId = required(input.agentRunId, "agentRunId");
    const located = await this.orgLocations.findAgent({ rootRunId: orgRunId, agentRunId });
    return located ? toOrgMemoryLocation(located) : null;
  }

  /**
   * Root-first lookup: an active or admitted root team run reads only its own tree. Any other team run ID
   * may name a team inside some root (an organization's team or a task agent team), so it is matched against
   * every root's agents.
   */
  private async listTeamRunAgents(teamRunId: string): Promise<LocatedTeamAgentExecution[]> {
    if ((await this.locations.listRootTeamRunIds()).includes(teamRunId)) {
      return this.locations.listAgents({ rootTeamRunId: teamRunId });
    }
    return (await this.locations.listAgents()).filter((item) => this.matchesTeam(item, teamRunId));
  }

  private matchesTeam(location: LocatedTeamAgentExecution, teamRunId: string): boolean {
    return location.rootTeamRunId === teamRunId ||
      location.containingTeamRunId === teamRunId ||
      location.ancestorTeamRunIds.includes(teamRunId);
  }
}

/** The folder when it is there; null when it is not, and null with a warning when it can't be checked. */
const folderIfThere = async (
  definitionId: string,
  place: "semantic_memory_folder" | "work_journal_folder",
  pathOf: () => string | undefined,
): Promise<string | null> => {
  try {
    const folder = pathOf();
    if (!folder) return null;
    if (!(await fs.stat(folder)).isDirectory()) throw new Error(`Not a folder: ${folder}`);
    return folder;
  } catch (error) {
    if ((error as NodeJS.ErrnoException)?.code !== "ENOENT") {
      console.warn("AGENT_MEMORY_PATH_NOT_TOLD", { definitionId, place, reason: error instanceof Error ? error.message : String(error) });
    }
    return null;
  }
};

const toMemoryLocation = (located: LocatedTeamAgentExecution): TeamMemberAgentMemoryLocation => ({
  kind: "team_member",
  rootTeamRunId: located.rootTeamRunId,
  ancestorTeamRunIds: located.ancestorTeamRunIds,
  memberAddress: located.memberAddress,
  agentRunId: located.agentRunId,
  configuredPlacement: located.configuredPlacement,
  memoryDir: located.memoryDir,
});

const toOrgMemoryLocation = (located: LocatedAgentOrgAgentExecution): AgentOrgMemberAgentMemoryLocation => ({
  kind: "agent_org_member",
  orgRunId: located.rootRunId,
  ancestorTeamRunIds: located.ancestorTeamRunIds,
  memberAddress: located.memberAddress,
  agentRunId: located.agentRunId,
  configuredPlacement: located.configuredPlacement,
  memoryDir: located.memoryDir,
});

