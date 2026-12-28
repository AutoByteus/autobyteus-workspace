import { promises as fs } from "node:fs";
import { AgentMemoryLayout } from "../../agent-memory/store/agent-memory-layout.js";
import type { RunAgent, RunParts } from "../../agent-collaboration/delegation/run-parts.js";
import type { ConfiguredPlacement, OrgPlacements, RunFilesReader } from "../../agent-collaboration/delegation/collaboration-tree.js";
import type { RunOwnMember, RunOwnTree } from "../../agent-collaboration/delegation/run-tree-view.js";
import type { RootExecutionIdentity } from "../../agent-collaboration/execution/domain/root-execution-identity.js";
import type { CatalogDefinitionRef } from "../../agent-collaboration/collaborators/catalog-address-map.js";
import type { RunDelegatedFrom } from "../../agent-collaboration/execution/task/task-execution-resource-port.js";
import type { DelegatedFrom } from "./agent-run-metadata-types.js";
import { TeamRunExecutionTreeStore } from "./team-run-execution-tree-store.js";
import { AgentRunMetadataStore } from "./agent-run-metadata-store.js";
import { AgentOrgContainerStore } from "./agent-org-container-store.js";
import type { AgentOrgContainerFile } from "../../agent-org-execution/domain/agent-org-container-file.js";
import { teamUnitMembersInOrg } from "../../agent-org-execution/container/org-execution-tree-composition.js";
import { ContainedTeamAddressSpace } from "../../agent-team-execution/container/contained-team-address-space.js";

/**
 * A delegated run's own record of its delegation, from its own file (SR-072 F-24, contract §3, U11): its `delegatedFrom`,
 * its own address when stored (an agent run's, written at the delegation; a team run keeps none), its definition, and its
 * entry agent (an agent run itself; a team run's coordinator).
 */
export type RunOwnDelegationRecord = Readonly<{ delegatedFrom: RunDelegatedFrom; address: string | null; definition: CatalogDefinitionRef; entryAgentRunId: string }>;
/** A live root's facts for `list_running_agents`, from its own file (autobyteus-492 REQ-002); a Team's are its coordinator's. */
export type RunListingFacts =
  | Readonly<{ kind: "agent"; startedByPerson: boolean; definitionId: string; startedAt: string | null; workspace: string | null }>
  | Readonly<{ kind: "agent_team"; startedByPerson: boolean; definitionId: string; definitionName: string; startedAt: string | null;
      workspace: string | null; coordinatorAgentRunId: string }>;
/** A local delegation with its delegator recorded; `null` for a run a peer started or an old run that never recorded it. */
const localDelegation = (from: DelegatedFrom | undefined): RunDelegatedFrom | null => from && from.nodeId === undefined && from.delegatorAgentRunId
  ? { delegatingRun: { rootSubjectKind: from.delegatingRun.kind, rootRunId: from.delegatingRun.runId }, delegatorAgentRunId: from.delegatorAgentRunId } : null;

/** An agent the Org's tree rows show, with the unit root that holds it (autobyteus-83 SR-013): its own run, or its Team unit's. */
export type OrgUnitAgent = Readonly<{ agentRunId: string; unitRoot: RootExecutionIdentity }>;
type OrgOwnTree = Extract<RunOwnTree, { kind: "agent_org" }>;

type MemberNode = Readonly<{ address?: string; agentRunId?: string; agentDefinitionId?: string; coordinatorAddress?: string; members?: readonly MemberNode[];
  launchConfiguration?: Readonly<{ workspaceRootPath?: string | null }> }>;
const foldersOfMembers = (members: readonly MemberNode[]): string[] => members.flatMap((member) => member.members
  ? foldersOfMembers(member.members)
  : member.launchConfiguration?.workspaceRootPath ? [member.launchConfiguration.workspaceRootPath] : []);
const agentsOfMembers = (members: readonly MemberNode[]): RunAgent[] => members.flatMap((member) => member.agentRunId
  ? [{ agentRunId: member.agentRunId, address: member.address ?? null, agentDefinitionId: member.agentDefinitionId ?? null }]
  : agentsOfMembers(member.members ?? []));
const membersOf = (members: readonly MemberNode[]): RunOwnMember[] =>
  members.flatMap((member) => member.agentRunId && member.address ? [{ address: member.address, agentRunId: member.agentRunId,
    ...(member.agentDefinitionId ? { definitionId: member.agentDefinitionId } : {}) }] : []);

/**
 * A run's parts from its own file only (469 D-11): an agent run's own agent with its stored address (stored once it
 * collaborates, contract §3.3); a team run's members and coordinator address; an org run's direct agents, its mounted
 * teams' members and each mounted team's coordinator (contract §2.6, V-14, AR-014). `null` when the run's own file is
 * absent; an unreadable file rejects. The `DelegationIndex` reads each run once and is the one owner of what it says.
 * An org run's placements (its definition, its direct agents' addresses, its handoffs) are read at each use by
 * the run's collaboration tree (SR-058, SR-060); a team's or org's configured placement at an address too (SR-059).
 */
export class RunOwnAgentsReader implements RunFilesReader {
  private readonly layout: AgentMemoryLayout;

  constructor(memoryRoot: string, private readonly stores = {
    team: new TeamRunExecutionTreeStore(), agents: new AgentRunMetadataStore(memoryRoot),
  }) {
    this.layout = new AgentMemoryLayout(memoryRoot);
  }

  /** Whether the run's own directory is stored (SR-067: the startup build skips a deleted run); nothing is read. */
  async isStored(run: RootExecutionIdentity): Promise<boolean> {
    const dir = run.rootSubjectKind === "agent" ? this.layout.getStandaloneRunDirPath(run.rootRunId)
      : run.rootSubjectKind === "agent_team" ? this.layout.getTeamDirPath({ rootTeamRunId: run.rootRunId, ancestorTeamRunIds: [] })
      : this.layout.getOrgDirPath(run.rootRunId);
    return fs.access(dir).then(() => true, (error: NodeJS.ErrnoException) => {
      if (error.code === "ENOENT") return false;
      throw error;
    });
  }

  async partsOf(run: RootExecutionIdentity): Promise<RunParts | null> {
    switch (run.rootSubjectKind) {
      case "agent": {
        const metadata = await this.stores.agents.readMetadata(run.rootRunId);
        if (!metadata) return null;
        return { agents: [{ agentRunId: run.rootRunId, address: metadata.address ?? null, agentDefinitionId: metadata.agentDefinitionId }],
          formerAgents: [], coordinatorAddress: null, mountedTeams: [] };
      }
      case "agent_team": {
        const tree = await this.stores.team.read(this.layout.getTeamDirPath({ rootTeamRunId: run.rootRunId, ancestorTeamRunIds: [] }), run.rootRunId);
        return tree ? { agents: agentsOfMembers(tree.rootTeam.members as readonly MemberNode[]),
          formerAgents: agentsOfMembers((tree.rootTeam.formerMembers ?? []) as readonly MemberNode[]), coordinatorAddress: tree.rootTeam.coordinatorAddress,
          mountedTeams: [] } : null;
      }
      case "agent_org": {
        // An Org container hosts no agent: its units' agents are their own runs' (a unit run is never delegated).
        return await this.containerOf(run.rootRunId) ? { agents: [], formerAgents: [], coordinatorAddress: null, mountedTeams: [] } : null;
      }
    }
  }

  /**
   * The folders a run's agents work in, from its own files (autobyteus-834): an Agent's own, every member's of a Team, and
   * those of an Org's units. A file that is absent or cannot be read gives none.
   */
  async foldersOf(run: RootExecutionIdentity): Promise<readonly string[]> {
    try {
      if (run.rootSubjectKind === "agent") {
        const folder = (await this.stores.agents.readMetadata(run.rootRunId))?.workspaceRootPath;
        return folder ? [folder] : [];
      }
      if (run.rootSubjectKind === "agent_team") {
        const tree = await this.stores.team.read(this.layout.getTeamDirPath({ rootTeamRunId: run.rootRunId, ancestorTeamRunIds: [] }), run.rootRunId);
        return tree ? foldersOfMembers(tree.rootTeam.members as readonly MemberNode[]) : [];
      }
      const units = (await this.containerOf(run.rootRunId))?.rootOrg.units ?? [];
      return (await Promise.all(units.map((unit) => this.foldersOf({ rootSubjectKind: unit.kind, rootRunId: unit.runId })))).flat();
    } catch (error) {
      console.warn(`The folders of run '${run.rootSubjectKind}:${run.rootRunId}' cannot be read: ${error instanceof Error ? error.message : String(error)}`);
      return [];
    }
  }

  /** The Org run's container file; `null` when absent or stored as a released Org tree (org-teams-follow-definition). */
  private containerOf(orgRunId: string): Promise<AgentOrgContainerFile | null> {
    return new AgentOrgContainerStore().readIfContainer(this.layout.getOrgDirPath(orgRunId), orgRunId);
  }

  /**
   * An Org container's parts as its tree shows them: each unit at its Org address, a Team unit's members at `P/x`; then
   * each unit leaving the Org (removed while working, REQ-009), tagged leaving, unless a current unit took its address.
   */
  private async containerTreeOf(file: AgentOrgContainerFile): Promise<OrgOwnTree> {
    const parts: OrgOwnTree["parts"][number][] = [];
    const current = new Set(file.rootOrg.units.map((unit) => unit.address as string));
    const leaving = file.rootOrg.formerUnits.filter((unit) => unit.leaving && !current.has(unit.address));
    for (const unit of [...file.rootOrg.units, ...leaving]) {
      const tag = unit.leaving ? { leaving: true as const } : {};
      // Each unit's definition from the container file itself (ARCH-REV-002 N-6); a Team unit's members' from its team file.
      const definition = unit.definitionId ? { definitionId: unit.definitionId } : {};
      if (unit.kind === "agent") { parts.push({ kind: "agent", address: unit.address, agentRunId: unit.runId, ...tag, ...definition }); continue; }
      const tree = await this.stores.team.read(this.layout.getTeamDirPath({ rootTeamRunId: unit.runId, ancestorTeamRunIds: [] }), unit.runId).catch(() => null);
      if (!tree) { console.warn(`Org unit ${unit.address} (Team run '${unit.runId}') has no row: its file cannot be read.`); continue; }
      const space = ContainedTeamAddressSpace.of({ orgRunId: file.rootOrg.orgRunId, address: unit.address })!;
      parts.push({ kind: "team", address: unit.address, teamRunId: unit.runId, coordinatorAddress: space.toOrg(tree.rootTeam.coordinatorAddress),
        // Its members as the Org shows them (the one owner): current, then still leaving (rows decide by the unit's liveness).
        members: teamUnitMembersInOrg(tree, space, true).map((member) => Object.freeze({ address: member.address as string, agentRunId: member.agentRunId,
          ...(member.leaving ? { leaving: true as const } : {}), ...(member.agentDefinitionId ? { definitionId: member.agentDefinitionId } : {}) })), ...tag, ...definition });
    }
    return { kind: "agent_org", orgRunId: file.rootOrg.orgRunId, parts, container: true };
  }

  /**
   * The run's own parts as its tree shows them (autobyteus-461 SR-084, `RunTreeView`): an agent run's own agent; a team
   * run's members, then its former members marked `leaving` (SR-010: `teamMemberRowsOf` decides their rows), and its
   * coordinator; an org run's direct agents and mounted teams with their members. `null` when absent.
   */
  async ownTreeOf(run: RootExecutionIdentity): Promise<RunOwnTree | null> {
    switch (run.rootSubjectKind) {
      case "agent": {
        const metadata = await this.stores.agents.readMetadata(run.rootRunId);
        return metadata ? { kind: "agent", agentRunId: run.rootRunId, address: metadata.address ?? null,
          ...(metadata.agentDefinitionId ? { definitionId: metadata.agentDefinitionId } : {}) } : null;
      }
      case "agent_team": {
        const tree = await this.stores.team.read(this.layout.getTeamDirPath({ rootTeamRunId: run.rootRunId, ancestorTeamRunIds: [] }), run.rootRunId);
        return tree ? { kind: "agent_team", teamRunId: run.rootRunId, coordinatorAddress: tree.rootTeam.coordinatorAddress,
          ...(tree.rootTeam.teamDefinitionId ? { definitionId: tree.rootTeam.teamDefinitionId } : {}),
          members: [...membersOf(tree.rootTeam.members as readonly MemberNode[]),
            ...membersOf((tree.rootTeam.formerMembers ?? []).filter((member) => member.leaving) as readonly MemberNode[])
              .map((member) => Object.freeze({ ...member, leaving: true as const }))] } : null;
      }
      case "agent_org": {
        const container = await this.containerOf(run.rootRunId);
        return container ? this.containerTreeOf(container) : null;
      }
    }
  }

  /**
   * The agents an Org's rows show, from the same parts its tree rows come from (`containerTreeOf`, leaving units as the rows
   * show them), each with its unit root: a direct agent in its own run, a Team unit's member in its Team run (autobyteus-83
   * SR-013: the run status feed's offline list of an Org). Not the delegation census (`partsOf`: an Org container hosts no
   * agent there, each unit's agents belong to their own runs). `[]` for an Org that is not a container.
   */
  async orgUnitAgentsOf(orgRunId: string): Promise<readonly OrgUnitAgent[]> {
    const container = await this.containerOf(orgRunId);
    if (!container) return [];
    return (await this.containerTreeOf(container)).parts.flatMap((part): OrgUnitAgent[] => part.kind === "agent"
      ? [{ agentRunId: part.agentRunId, unitRoot: { rootSubjectKind: "agent", rootRunId: part.agentRunId } }]
      : part.members.map((member) => ({ agentRunId: member.agentRunId, unitRoot: { rootSubjectKind: "agent_team", rootRunId: part.teamRunId } })));
  }

  /** The run's own record of its delegation (SR-072 F-24); `null` when its file is absent or it records no local delegator. */
  async delegationOf(run: RootExecutionIdentity): Promise<RunOwnDelegationRecord | null> {
    if (run.rootSubjectKind === "agent") {
      const metadata = await this.stores.agents.readMetadata(run.rootRunId);
      const delegatedFrom = localDelegation(metadata?.delegatedFrom);
      return metadata && delegatedFrom ? { delegatedFrom, address: metadata.address ?? null,
        definition: { kind: "agent", definitionId: metadata.agentDefinitionId }, entryAgentRunId: run.rootRunId } : null;
    }
    if (run.rootSubjectKind !== "agent_team") return null;
    const tree = await this.stores.team.read(this.layout.getTeamDirPath({ rootTeamRunId: run.rootRunId, ancestorTeamRunIds: [] }), run.rootRunId);
    const delegatedFrom = localDelegation(tree?.delegatedFrom);
    const coordinator = tree?.rootTeam.members.find((member) => member.address === tree.rootTeam.coordinatorAddress);
    return tree && delegatedFrom && coordinator && "agentRunId" in coordinator && coordinator.agentRunId ? { delegatedFrom, address: null,
      definition: { kind: "agent_team", definitionId: tree.rootTeam.teamDefinitionId }, entryAgentRunId: coordinator.agentRunId } : null;
  }

  /**
   * What `list_running_agents` reads of a run's own file (autobyteus-492): whether a person started it (no `delegatedFrom`,
   * neither a local delegation nor a peer's), its definition, its start time and its workspace (an Agent's own; a Team's
   * coordinator's launch), and a Team's coordinator. `null` for an Org run or when the file is absent.
   */
  async listingFactsOf(run: RootExecutionIdentity): Promise<RunListingFacts | null> {
    if (run.rootSubjectKind === "agent") {
      const metadata = await this.stores.agents.readMetadata(run.rootRunId);
      // A unit of an Org container (`containedIn`) is not a run a person started: its Org is (org-teams-follow-definition).
      return metadata ? { kind: "agent", startedByPerson: !metadata.delegatedFrom && !metadata.containedIn, definitionId: metadata.agentDefinitionId,
        startedAt: metadata.startedAt ?? null, workspace: metadata.workspaceRootPath || null } : null;
    }
    if (run.rootSubjectKind !== "agent_team") return null;
    const tree = await this.stores.team.read(this.layout.getTeamDirPath({ rootTeamRunId: run.rootRunId, ancestorTeamRunIds: [] }), run.rootRunId);
    const coordinator = tree?.rootTeam.members.find((member) => member.address === tree.rootTeam.coordinatorAddress);
    return tree && coordinator?.agentRunId ? { kind: "agent_team", startedByPerson: !tree.delegatedFrom && !tree.containedIn, definitionId: tree.rootTeam.teamDefinitionId,
      definitionName: tree.rootTeam.teamDefinitionName, startedAt: tree.createdAt, workspace: coordinator.launchConfiguration.workspaceRootPath || null,
      coordinatorAgentRunId: coordinator.agentRunId } : null;
  }

  /**
   * The delegation of the run an agent is in, by the agent's run ID, from the runs' own files (CR-461-058, -065): its own
   * agent run's, else that of the team run it is a member of (the coordinator or any other member). For a run no Task
   * names any more, so the tree cannot say. `null` when neither file names a local delegator.
   */
  async delegationOfAgent(agentRunId: string): Promise<RunOwnDelegationRecord | null> {
    const own = await this.delegationOf({ rootSubjectKind: "agent", rootRunId: agentRunId });
    if (own) return own;
    const team = await this.teamRunOfMember(agentRunId);
    return team ? this.delegationOf(team) : null;
  }

  /** The stored team run with this member, read from each team run's own file; one that cannot be read is skipped, named. */
  private async teamRunOfMember(agentRunId: string): Promise<RootExecutionIdentity | null> {
    const listed = await Promise.all(this.layout.runRootDirPaths("agent_team").map((root) =>
      fs.readdir(root, { withFileTypes: true }).catch((error: NodeJS.ErrnoException) => {
        if (error.code === "ENOENT") return [];
        throw error;
      })));
    for (const entry of listed.flat()) {
      if (!entry.isDirectory()) continue;
      const tree = await this.stores.team.read(this.layout.getTeamDirPath({ rootTeamRunId: entry.name, ancestorTeamRunIds: [] }), entry.name)
        .catch((error: unknown) => { console.warn(`Team run '${entry.name}' is skipped: its file cannot be read: ${error instanceof Error ? error.message : String(error)}`); return null; });
      // A former member (removed from the definition) is still of this run: its history is here.
      if (tree && agentsOfMembers([...tree.rootTeam.members, ...tree.rootTeam.formerMembers ?? []] as readonly MemberNode[])
        .some((agent) => agent.agentRunId === agentRunId)) {
        return { rootSubjectKind: "agent_team", rootRunId: entry.name };
      }
    }
    return null;
  }

  async orgPlacementsOf(orgRunId: string): Promise<OrgPlacements | null> {
    // A container: its direct agents (agent units) and its Org rules (an older entry naming the Org, contract E6).
    const container = await this.containerOf(orgRunId);
    if (container) return { orgDefinitionId: container.rootOrg.orgDefinitionId, handoffs: container.handoffs,
      agentAddresses: container.rootOrg.units.flatMap((unit) => unit.kind === "agent" ? [unit.address] : []) };
    return null;
  }

  async configuredPlacementOf(run: RootExecutionIdentity, address: string): Promise<ConfiguredPlacement | null> {
    if (run.rootSubjectKind === "agent_team") {
      const tree = await this.stores.team.read(this.layout.getTeamDirPath({ rootTeamRunId: run.rootRunId, ancestorTeamRunIds: [] }), run.rootRunId);
      const node = tree?.rootTeam.members.find((member) => member.address === address);
      return node ? { node, handoffs: tree!.handoffs } : null;
    }
    // An Org container answers no placement itself: a unit run's step 2 asks the container directory.
    return null;
  }
}
