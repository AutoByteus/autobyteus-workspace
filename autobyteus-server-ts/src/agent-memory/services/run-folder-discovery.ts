import { AgentOrgContainerStore } from "../../run-history/store/agent-org-container-store.js";
import fs from "node:fs/promises";
import path from "node:path";
import { RAW_TRACES_ACTIVE_MEMORY_FILE_NAME } from "autobyteus-ts/memory/store/memory-file-names.js";
import { RAW_TRACES_MANIFEST_FILE_NAME } from "autobyteus-ts/memory/store/raw-trace-archive-manifest.js";
import { getAgentTeamAddressBasename, type AgentTeamAddress } from "../../agent-collaboration/domain/agent-team-address.js";
import {
  createAgentOrgRootExecutionIdentity,
  createAgentRootExecutionIdentity,
  createRootExecutionIdentity,
  createTeamRootExecutionIdentity,
  type RootExecutionIdentity,
  type RootSubjectKind,
} from "../../agent-collaboration/execution/domain/root-execution-identity.js";
import { AgentOrgExecutionTreeLocationService } from "../../agent-org-execution/services/agent-org-execution-tree-location-service.js";
import { AgentOrgRunPackageCatalog } from "../../run-history/services/agent-org-run-package-catalog.js";
import { AgentRunHistoryCatalogService } from "../../run-history/services/agent-run-history-catalog-service.js";
import { TeamRunPackageCatalog } from "../../run-history/services/team-run-package-catalog.js";
import {
  createStoredTeamRunExecutionTreeLocationService,
  type TeamRunExecutionTreeLocationService,
} from "../../run-history/services/team-run-execution-tree-location-service.js";
import { openRawTraceRuntimeKind } from "../../run-history/store/agent-run-pending-runtime-switch.js";
import { AgentRunMetadataStore } from "../../run-history/store/agent-run-metadata-store.js";
import type { RuntimeKind } from "../../runtime-management/runtime-kind-enum.js";
import type { DiscoveredRun, RunAttribution } from "../domain/discovered-run.js";
import { AgentMemoryLayout } from "../store/agent-memory-layout.js";
import { memoryHomesOf, runKindOfFolder, type MemoryHomes } from "../store/memory-homes.js";

type TeamLocations = Pick<TeamRunExecutionTreeLocationService, "listAgents">;
type OrgLocations = Pick<AgentOrgExecutionTreeLocationService, "listAgents">;
type AgentCatalog = Pick<AgentRunHistoryCatalogService, "listCatalogRows">;
type AgentMetadata = Pick<AgentRunMetadataStore, "readMetadataState">;
type TeamPackages = Pick<TeamRunPackageCatalog, "getDiagnostics">;
type OrgPackages = Pick<AgentOrgRunPackageCatalog, "listDiagnostics">;

export type RunFolderDiscoveryDependencies = Readonly<{
  teamLocations?: TeamLocations;
  orgLocations?: OrgLocations;
  agentCatalog?: AgentCatalog;
  agentMetadata?: AgentMetadata;
  /** Why a team root's tree was not admitted (its member folders are then `unreadable`). */
  teamPackages?: TeamPackages;
  /** Why an org root's tree was not admitted. */
  orgPackages?: OrgPackages;
}>;

/** The record a member folder of each root family is attributed by. */
const TEAM_TREE_RECORD = "team_run_execution_tree.json";
const ORG_TREE_RECORD = "agent_org_run_execution_tree.json";
const RUN_METADATA_RECORD = "run_metadata.json";
/** The readiness index files a failed scan of every root as this one team root id. */
const WHOLE_SCAN_ROOT_ID = "*";

type Unreadable = Extract<RunAttribution, { kind: "unreadable" }>;

/** A folder's own name as a readable name: `solution_designer_8a1f…` → `solution designer`. */
const nameFromFolder = (folderName: string): string =>
  folderName.replace(/_[0-9a-f]{8,}$/i, "").replace(/_/g, " ").trim() || folderName;

const addressName = (address: string): string => getAgentTeamAddressBasename(address as AgentTeamAddress) ?? address;
const optional = (value: string | null | undefined): string | null => (typeof value === "string" && value.trim() ? value.trim() : null);

/** A member's attribution from its configured placement: a placement names its definition. */
const attributionOf = (agentDefinitionId: string | null | undefined): RunAttribution => {
  const id = optional(agentDefinitionId);
  return id === null ? { kind: "unattributed" } : { kind: "attributed", agentDefinitionId: id };
};

/** Folders never walked into: a run's own journal and the memory of another node's imports. */
const SKIPPED_FOLDERS = new Set(["work_journal", "imports"]);

/** The root kinds, as their run families are read. */
const ROOT_KINDS: readonly RootSubjectKind[] = ["agent", "agent_team", "agent_org"];

/**
 * Every run folder of this node's memory homes — agent runs (delegated or not: autobyteus-461), team and org members,
 * and folders no record attributes — with its names, workspace, runtime, agent definition and start as recorded, and
 * the root it belongs to. Attribution reuses the owners of each record (location services, metadata, catalogs); this
 * never parses a tree. Memory search and the episodic catalog both read runs from here, so they attribute alike.
 * A run folder is a folder with raw traces; its run key is its path in its home (`MemoryHomes.runKeyOf`). Imported memory
 * (`memory/imports/`) is not part of the layout. Read-only.
 */
export class RunFolderDiscovery {
  private readonly homes: MemoryHomes;
  private readonly layout: AgentMemoryLayout;
  private readonly deps: Required<RunFolderDiscoveryDependencies>;
  /** `(root, record, reason)` already logged by this instance: each is logged once in its lifetime. */
  private readonly loggedUnreadable = new Set<string>();

  constructor(memoryDir: string, deps: RunFolderDiscoveryDependencies = {}) {
    const platformDir = path.resolve(memoryDir);
    this.homes = memoryHomesOf(platformDir);
    this.layout = new AgentMemoryLayout(platformDir);
    this.deps = {
      teamLocations: deps.teamLocations ?? createStoredTeamRunExecutionTreeLocationService(platformDir),
      orgLocations: deps.orgLocations ?? new AgentOrgExecutionTreeLocationService({ memoryDir: platformDir }),
      agentCatalog: deps.agentCatalog ?? new AgentRunHistoryCatalogService(platformDir),
      agentMetadata: deps.agentMetadata ?? new AgentRunMetadataStore(platformDir),
      teamPackages: deps.teamPackages ?? new TeamRunPackageCatalog(platformDir),
      orgPackages: deps.orgPackages ?? new AgentOrgRunPackageCatalog(platformDir),
    };
  }

  /** Every run folder of the node, sorted by run key. */
  findRuns(): Promise<DiscoveredRun[]> {
    return this.discover(null);
  }

  /** The run folders of one root (its own folder and everything under it), sorted by run key. */
  findRunsOfRoot(root: RootExecutionIdentity): Promise<DiscoveredRun[]> {
    return this.discover(root);
  }

  /**
   * The root the full pass (`findRuns()`) reports a run folder under, so that `findRunsOfRoot(rootOf(folder))` gives the
   * folder exactly the record the full pass gives it (autobyteus-703 REQ-004): an Org's unit run (a direct agent in
   * `agents/`, a Team unit's member in `agent_teams/`) is its Org's member when its own record names the Org
   * (`containedIn`), that Org is admitted and its tree lists the run, as the full pass takes Org members first; any
   * other folder belongs to its family root (its family and first segment). Null for a folder outside the three families.
   */
  async rootOf(memoryDir: string): Promise<RootExecutionIdentity | null> {
    const family = this.familyRootOf(memoryDir);
    if (!family || family.rootSubjectKind === "agent_org") return family;
    try {
      const orgRunId = await this.containingOrgOf(family);
      if (!orgRunId) return family;
      const folder = path.resolve(memoryDir);
      const listed = await this.deps.orgLocations.listAgents({ rootRunId: orgRunId });
      return listed.some((agent) => path.resolve(agent.memoryDir) === folder) ? createAgentOrgRootExecutionIdentity(orgRunId) : family;
    } catch {
      // A record that cannot be read leaves the folder to its family root, as the full pass's guarded sources do.
      return family;
    }
  }

  /** The Org a unit run's own record names: an agent run's `containedIn`, or its Team tree's for a Team unit's member. */
  private async containingOrgOf(family: RootExecutionIdentity): Promise<string | null> {
    if (family.rootSubjectKind === "agent") {
      const state = await this.deps.agentMetadata.readMetadataState(family.rootRunId);
      return state.kind === "present" ? optional(state.metadata.containedIn?.orgRunId) : null;
    }
    const [member] = await this.deps.teamLocations.listAgents({ rootTeamRunId: family.rootRunId });
    return optional(member?.tree.containedIn?.orgRunId);
  }

  /** A run folder's family and first segment in its home; null for a folder outside the three families. */
  private familyRootOf(memoryDir: string): RootExecutionIdentity | null {
    const home = this.homes.ofPath(memoryDir);
    if (!home) return null;
    const [family, rootRunId] = path.relative(home.dir, path.resolve(memoryDir)).split(path.sep);
    const kind = family ? runKindOfFolder(family) : null;
    return kind && rootRunId ? createRootExecutionIdentity({ rootSubjectKind: kind, rootRunId }) : null;
  }

  private async discover(scope: RootExecutionIdentity | null): Promise<DiscoveredRun[]> {
    const runFolders = await this.runFolders(scope);
    const runs = new Map<string, DiscoveredRun>();
    const add = (run: DiscoveredRun): void => {
      if (runFolders.has(run.memoryDir) && !runs.has(run.memoryDir)) runs.set(run.memoryDir, run);
    };
    const kind = scope?.rootSubjectKind ?? null;
    // Org members first: an Org container's units' agents are attributed to their Org (org-teams-follow-definition, design
    // R-5: the Memory page shows the Org with its units, as before), never to their unit runs.
    if (!kind || kind === "agent_org") await this.guarded("agent org runs", async () => (await this.orgMembers(scope)).forEach(add));
    if (!kind || kind === "agent_team") await this.guarded("team runs", async () => (await this.teamMembers(scope)).forEach(add));
    if (!kind || kind === "agent") await this.guarded("agent runs", async () => (await this.agentRuns(runFolders, scope)).forEach(add));
    // After the team and org sources: they awaited the readiness index whose diagnostics are read here (N-7).
    const unreadableRoot = this.unreadableRoots(kind);
    for (const memoryDir of runFolders) if (!runs.has(memoryDir)) runs.set(memoryDir, this.folderRun(memoryDir, unreadableRoot));
    const found = [...runs.values()].sort((a, b) => a.runKey.localeCompare(b.runKey));
    this.logUnreadable(found);
    return found;
  }

  /**
   * A run as the folder says it: no record attributes it, or the tree of its team or org root could not be read.
   * Every walked folder lies in a family, so it has a root.
   */
  private folderRun(memoryDir: string, unreadableRoot: (root: RootExecutionIdentity) => Unreadable | null): DiscoveredRun {
    const runId = path.basename(memoryDir);
    const runKey = this.runKeyOf(memoryDir);
    const root = this.familyRootOf(memoryDir)!;
    return {
      runKey, memoryDir, runId, agentName: nameFromFolder(runId), teamName: null, memberName: null, orgName: null,
      workspace: null, runtimeKind: null, subject: { kind: "RUN_FOLDER", runKey },
      root, attribution: unreadableRoot(root) ?? { kind: "unattributed" }, recordedStartAt: null,
    };
  }

  /**
   * Which team and org roots the readiness index left out, and why: their member folders are `unreadable`. A failed
   * scan of every root is filed as the team root `*` only (the index files no org `*`).
   */
  private unreadableRoots(kind: RootSubjectKind | null): (root: RootExecutionIdentity) => Unreadable | null {
    const teams = !kind || kind === "agent_team" ? this.deps.teamPackages.getDiagnostics() : new Map<string, string>();
    const orgs = new Map(!kind || kind === "agent_org"
      ? this.deps.orgPackages.listDiagnostics().map((diagnostic) => [diagnostic.orgRunId, diagnostic.reason] as const) : []);
    return (root) => {
      switch (root.rootSubjectKind) {
        case "agent_team": {
          const reason = teams.get(root.rootRunId) ?? teams.get(WHOLE_SCAN_ROOT_ID);
          return reason === undefined ? null : { kind: "unreadable", record: TEAM_TREE_RECORD, reason };
        }
        case "agent_org": {
          const reason = orgs.get(root.rootRunId);
          return reason === undefined ? null : { kind: "unreadable", record: ORG_TREE_RECORD, reason };
        }
        case "agent":
          return null;
      }
    };
  }

  /** DESIGN.md rule 7: one warning per unreadable record of a root, naming it and how many run folders it leaves out. */
  private logUnreadable(runs: readonly DiscoveredRun[]): void {
    const counts = new Map<string, { root: string; record: string; reason: string; runFolders: number }>();
    for (const run of runs) {
      if (run.attribution.kind !== "unreadable") continue;
      const root = `${run.root.rootSubjectKind}:${run.root.rootRunId}`;
      const { record, reason } = run.attribution;
      const key = JSON.stringify([root, record, reason]);
      const count = counts.get(key) ?? { root, record, reason, runFolders: 0 };
      count.runFolders += 1;
      counts.set(key, count);
    }
    for (const [key, unreadable] of counts) {
      if (this.loggedUnreadable.has(key)) continue;
      this.loggedUnreadable.add(key);
      console.warn("RUN_FOLDER_DISCOVERY_RECORD_UNREADABLE", unreadable);
    }
  }

  /** Every discovered folder is in a home, so it has a key. */
  private runKeyOf(memoryDir: string): string {
    return this.homes.runKeyOf(memoryDir)!;
  }

  private async teamMembers(scope: RootExecutionIdentity | null): Promise<DiscoveredRun[]> {
    const located = await this.deps.teamLocations.listAgents(scope ? { rootTeamRunId: scope.rootRunId } : {});
    return located.map((member): DiscoveredRun => {
      const placement = member.configuredPlacement;
      const launch = placement?.launchConfiguration ?? null;
      const runtimeKind = launch ? openRawTraceRuntimeKind({ runtimeKind: launch.runtimeKind, pendingRuntimeSwitch: placement?.pendingRuntimeSwitch }) : null;
      const memoryDir = path.resolve(member.memoryDir);
      return {
        runKey: this.runKeyOf(memoryDir), memoryDir, runId: member.agentRunId, agentName: addressName(member.memberAddress),
        teamName: member.tree.rootTeam.teamDefinitionName,
        memberName: addressName(member.memberAddress), orgName: null,
        workspace: launch?.workspaceRootPath ?? null, runtimeKind,
        subject: { kind: "TEAM_MEMBER", teamRunId: member.rootTeamRunId, agentRunId: member.agentRunId },
        root: createTeamRootExecutionIdentity(member.rootTeamRunId),
        attribution: attributionOf(placement?.agentDefinitionId),
        recordedStartAt: optional(member.startedAt) ?? optional(member.tree.createdAt),
      };
    });
  }

  private async orgMembers(scope: RootExecutionIdentity | null): Promise<DiscoveredRun[]> {
    const located = await this.deps.orgLocations.listAgents(scope ? { rootRunId: scope.rootRunId } : {});
    return located.map((member): DiscoveredRun => {
      const placement = member.configuredPlacement;
      const launch = placement?.launchConfiguration ?? null;
      const runtimeKind = launch ? openRawTraceRuntimeKind({ runtimeKind: launch.runtimeKind, pendingRuntimeSwitch: placement?.pendingRuntimeSwitch }) : null;
      const memberName = member.memberAddress.replace(/^\/+/, "") || member.memberAddress;
      const memoryDir = path.resolve(member.memoryDir);
      return {
        runKey: this.runKeyOf(memoryDir), memoryDir, runId: member.agentRunId, agentName: addressName(member.memberAddress),
        teamName: null, memberName, orgName: member.tree.rootOrg.orgDefinitionName,
        workspace: launch?.workspaceRootPath ?? null, runtimeKind,
        subject: { kind: "ORG_MEMBER", orgRunId: member.rootRunId, agentRunId: member.agentRunId },
        root: createAgentOrgRootExecutionIdentity(member.rootRunId),
        attribution: attributionOf(placement?.agentDefinitionId),
        recordedStartAt: optional(member.startedAt) ?? optional(member.tree.createdAt),
      };
    });
  }

  /** `agents/<runId>` folders of every home: agent runs, delegated or not, named by the run history catalog as recorded. */
  private async agentRuns(runFolders: ReadonlySet<string>, scope: RootExecutionIdentity | null): Promise<DiscoveredRun[]> {
    const rows = new Map((await this.deps.agentCatalog.listCatalogRows()).map((row) => [row.runId, row]));
    const runs: DiscoveredRun[] = [];
    const folders = scope
      ? [{ entry: scope.rootRunId, memoryDir: this.layout.getStandaloneRunDirPath(scope.rootRunId) }]
      : await this.familyFolders("agent");
    for (const { entry, memoryDir } of folders) {
      if (!runFolders.has(memoryDir)) continue;
      const state = await this.deps.agentMetadata.readMetadataState(entry);
      const metadata = state.kind === "present" ? state.metadata : null;
      // A history row exists only for an admitted run, which has present metadata: its names, workspace and creation.
      const row = rows.get(entry) ?? null;
      // The definition comes from the run's metadata alone (present metadata always names it).
      const attribution: RunAttribution = state.kind === "present"
        ? { kind: "attributed", agentDefinitionId: state.metadata.agentDefinitionId.trim() }
        : state.kind === "unreadable" ? { kind: "unreadable", record: RUN_METADATA_RECORD, reason: state.error.message }
        : { kind: "unattributed" };
      // One value for the run and its AGENT subject (the Memory page opens the run by it).
      const definitionId = attribution.kind === "attributed" ? attribution.agentDefinitionId : null;
      // The journal target: the agent runtime that wrote the open raw-trace file (the previous one while a switch is pending).
      const runtimeKind: RuntimeKind | null = metadata ? openRawTraceRuntimeKind(metadata) ?? null : null;
      runs.push({
        runKey: this.runKeyOf(memoryDir), memoryDir, runId: entry,
        agentName: optional(row?.agentName) ?? definitionId ?? nameFromFolder(entry),
        teamName: null, memberName: null, orgName: null,
        workspace: optional(metadata?.workspaceRootPath) ?? optional(row?.workspaceRootPath),
        runtimeKind,
        subject: { kind: "AGENT", runId: entry, agentDefinitionId: definitionId },
        root: createAgentRootExecutionIdentity(entry),
        attribution,
        recordedStartAt: optional(metadata?.startedAt) ?? optional(row?.createdAt),
      });
    }
    return runs;
  }

  /** An Org container's unit run folders; `null` for a released Org run (its members are in its own folder). */
  private async containerUnitFolders(orgRunId: string): Promise<string[] | null> {
    const file = await new AgentOrgContainerStore().readIfContainer(this.layout.getOrgDirPath(orgRunId), orgRunId).catch(() => null);
    return file ? [...file.rootOrg.units, ...file.rootOrg.formerUnits].map((unit) => unit.kind === "agent"
      ? this.layout.getStandaloneRunDirPath(unit.runId) : this.layout.getTeamDirPath({ rootTeamRunId: unit.runId, ancestorTeamRunIds: [] })) : null;
  }

  /** Every folder with raw traces under the family roots of every home, or under one root's folder (absolute, resolved). */
  private async runFolders(scope: RootExecutionIdentity | null): Promise<Set<string>> {
    const found = new Set<string>();
    const walk = async (dir: string, depth: number): Promise<void> => {
      const entries = await fs.readdir(dir, { withFileTypes: true }).catch(() => []);
      if (entries.some((entry) => entry.isFile() && (entry.name === RAW_TRACES_ACTIVE_MEMORY_FILE_NAME || entry.name === RAW_TRACES_MANIFEST_FILE_NAME))) {
        found.add(path.resolve(dir));
      }
      if (depth >= 8) return;
      for (const entry of entries) {
        if (entry.isDirectory() && !SKIPPED_FOLDERS.has(entry.name)) await walk(path.join(dir, entry.name), depth + 1);
      }
    };
    if (scope) {
      // An Org container's agents are in its unit runs' folders.
      const units = scope.rootSubjectKind === "agent_org" ? await this.containerUnitFolders(scope.rootRunId) : null;
      for (const folder of units ?? [this.rootFolder(scope)]) await walk(folder, 1);
      return found;
    }
    for (const kind of ROOT_KINDS) {
      for (const { memoryDir } of await this.familyFolders(kind)) await walk(memoryDir, 1);
    }
    return found;
  }

  /** The root run folders of one family, from every memory home. */
  private async familyFolders(kind: RootSubjectKind): Promise<Array<{ entry: string; memoryDir: string }>> {
    const listed = await Promise.all(this.layout.runRootDirPaths(kind).map(async (root) =>
      (await this.subfolders(root)).map((entry) => ({ entry, memoryDir: path.join(root, entry) }))));
    return listed.flat();
  }

  private rootFolder(root: RootExecutionIdentity): string {
    switch (root.rootSubjectKind) {
      case "agent": return this.layout.getStandaloneRunDirPath(root.rootRunId);
      case "agent_team": return this.layout.getTeamDirPath({ rootTeamRunId: root.rootRunId, ancestorTeamRunIds: [] });
      case "agent_org": return this.layout.getOrgDirPath(root.rootRunId);
    }
  }

  private async subfolders(dir: string): Promise<string[]> {
    const entries = await fs.readdir(dir, { withFileTypes: true }).catch(() => []);
    return entries.filter((entry) => entry.isDirectory()).map((entry) => entry.name).sort();
  }

  /** One record family that cannot be read leaves its runs to the folder rule; discovery still finds them. */
  private async guarded(label: string, work: () => Promise<void>): Promise<void> {
    try {
      await work();
    } catch (error) {
      console.warn("RUN_FOLDER_DISCOVERY_SOURCE_FAILED", { source: label, error: error instanceof Error ? error.message : String(error) });
    }
  }
}
