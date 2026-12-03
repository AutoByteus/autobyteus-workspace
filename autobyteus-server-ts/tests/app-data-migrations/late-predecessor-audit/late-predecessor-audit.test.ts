import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { createHash } from "node:crypto";
import { afterEach, describe, expect, it, vi } from "vitest";
import type {
  AppDataMigrationDefinition,
  AppDataMigrationRecordRepositoryLike,
  AppDataMigrationRecordSnapshot,
} from "../../../src/app-data-migrations/domain/app-data-migration-types.js";
import { RAW_TRACES_ACTIVE_MEMORY_FILE_NAME } from "autobyteus-ts/memory/store/memory-file-names.js";
import { AgentMemoryLayout } from "../../../src/agent-memory/store/agent-memory-layout.js";
import { AgentOrgExecutionIndex } from "../../../src/agent-org-execution/services/agent-org-execution-index.js";
import { AgentOrgRunHistoryIndexStore } from "../../../src/run-history/store/agent-org-run-history-index-store.js";
import { TeamRunHistoryIndexStore } from "../../../src/run-history/store/team-run-history-index-store.js";
import { getStandaloneRootDirPath, getStandaloneRootTreePath } from "../../../src/app-data-migrations/frozen/server/standalone-agent-run-root/persistence/standalone-root-tree-path.js";
import { getTeamRunExecutionTreePath } from "../../../src/app-data-migrations/frozen/server/run-history/store/team-run-execution-tree-path.js";
import { getAgentOrgRunExecutionTreePath } from "../../../src/app-data-migrations/frozen/server/run-history/store/agent-org-run-execution-tree-path.js";
import { emptyStandaloneRootTree, toTreeBefore461, writeReleasedTreeFile } from "../../fixtures/before-461-tree-fixtures.js";
import { testAgentNode, testExecutionTree } from "../../fixtures/current-team-run-fixtures.js";
import { testAgentOrgExecutionTree, testOrgAgentNode, testOrgTeamNode } from "../../fixtures/current-agent-org-run-fixtures.js";
import { toReleasedTeamRunExecutionTreeV2 } from "../../fixtures/released-run-tree-fixtures.js";
import { writeReleasedDataRoot } from "../../fixtures/app-data-migrations/released-task-agent-layout-fixtures.js";
import {
  agentFile, configuredAgent, launch as copyLaunch, link, releasedAgentOwnFile, releasedTeamOwnTree, slotLaunch, teamFile, writeHub, writeTeamRun,
} from "../../fixtures/app-data-migrations/released-delegated-copy-own-file-fixtures.js";
import { agentCollaborator, sourcelessCopy, T1, teamCollaborator, type Json } from "../collaborators-to-delegated-runs-v1/released-collaborator-fixtures.js";

/**
 * autobyteus-708 R2-c (AR-004): the late-predecessor audit. A released migration P can run after a later S when P is
 * FAILED and retried at a later start (an interrupted one now resumes first, R2-a). Each P is run on its own input in two
 * starts of the real registry, on a hand-built data root (TESTING.md):
 *   in order: every migration once, in registered order;
 *   late:     P fails its first attempt, every later migration runs, then P runs at the next start.
 * Every migration that waits for P (directly or through another) is held with it and runs late too. The late run must
 * leave the same run data as the in-order run; where it does not, the difference is named and decided in `OUTCOMES`
 * (repaired and where, inert residue, or lost and routed). Every other migration is recorded as done, as on an install
 * that has it.
 */

class Ledger implements AppDataMigrationRecordRepositoryLike {
  records = new Map<string, AppDataMigrationRecordSnapshot>();
  async getRecord(migrationId: string) { return this.records.get(migrationId) ?? null; }
  async listRecords() { return [...this.records.values()]; }
  async markRunning(input: { migrationId: string; displayName: string; startedAt: Date }) {
    const record: AppDataMigrationRecordSnapshot = { migrationId: input.migrationId, displayName: input.displayName, status: "RUNNING",
      attempts: (this.records.get(input.migrationId)?.attempts ?? 0) + 1, startedAt: input.startedAt, completedAt: null, summary: null, errorMessage: null, logPath: null };
    this.records.set(input.migrationId, record);
    return record;
  }
  async complete(input: { migrationId: string; displayName: string; status: "SUCCEEDED" | "FAILED" | "SUCCEEDED_WITH_WARNINGS"; completedAt: Date;
    summary: string; errorMessage: string | null; logPath: string | null }) {
    const previous = this.records.get(input.migrationId);
    const record: AppDataMigrationRecordSnapshot = { ...input, attempts: previous?.attempts ?? 1, startedAt: previous?.startedAt ?? null };
    this.records.set(input.migrationId, record);
    return record;
  }
  async markFailed(input: { migrationId: string; displayName: string; completedAt: Date; summary: string; errorMessage: string; logPath: string | null }) {
    return this.complete({ ...input, status: "FAILED" });
  }
}

const ledger = { current: new Ledger() };
vi.mock("../../../src/app-data-migrations/repositories/app-data-migration-record-repository.js", () => ({
  AppDataMigrationRecordRepository: class {},
  getAppDataMigrationRecordRepository: () => ledger.current,
}));

type World = Readonly<{ appData: string; memory: string }>;
const roots: string[] = [];
afterEach(async () => {
  vi.restoreAllMocks();
  await Promise.all(roots.splice(0).map((root) => fs.rm(root, { recursive: true, force: true })));
});

/** Every file under `memory/` by its path, with ISO times and epoch milliseconds a migration stamps masked. */
const snapshot = async (memory: string): Promise<Record<string, string>> => {
  const files: Record<string, string> = {};
  const visit = async (relative: string): Promise<void> => {
    const absolute = path.join(memory, relative);
    const stat = await fs.stat(absolute).catch(() => null);
    if (!stat) return;
    if (stat.isDirectory()) { for (const name of (await fs.readdir(absolute)).sort()) await visit(path.join(relative, name)); return; }
    const text = (await fs.readFile(absolute, "utf8")).split(path.dirname(memory)).join("<root>")
      .replace(/\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z/g, "<time>").replace(/\b1[78]\d{11}\b/g, "<ms>");
    files[relative.replace(/\d{13}/g, "<ms>")] = createHash("sha256").update(text).digest("hex").slice(0, 16);
  };
  await visit("");
  return files;
};

/**
 * One start sequence of the real registry on a fresh data root holding `write`'s input. Only `active` migrations run;
 * every other one is recorded as done. `late` fails its first attempt and runs at the next start.
 */
/**
 * A fresh data root, removed after the test, with the app's config pointed at it. The registry reads the config when it
 * lists its migrations, so every use starts here: a config left on a removed root would create its folders again.
 */
const freshDataRoot = async (): Promise<World> => {
  const appData = await fs.mkdtemp(path.join(os.tmpdir(), "late-predecessor-audit-"));
  roots.push(appData);
  await fs.writeFile(path.join(appData, ".env"), "APP_ENV=test\nAUTOBYTEUS_SERVER_HOST=http://127.0.0.1:8000\n");
  const { appConfigProvider } = await import("../../../src/config/app-config-provider.js");
  appConfigProvider.resetForTests();
  appConfigProvider.initialize({ appDataDir: appData }).initialize();
  return { appData, memory: path.join(appData, "memory") };
};

const run = async (write: (world: World) => Promise<void>, active: ReadonlySet<string>, late: string | null) => {
  vi.spyOn(console, "info").mockImplementation(() => undefined);
  vi.spyOn(console, "warn").mockImplementation(() => undefined);
  const world = await freshDataRoot();
  await write(world);
  ledger.current = new Ledger();
  const { AppDataMigrationRegistry } = await import("../../../src/app-data-migrations/app-data-migration-registry.js");
  const { AppDataMigrationRunner } = await import("../../../src/app-data-migrations/app-data-migration-runner.js");
  const definitions = new AppDataMigrationRegistry().listDefinitions();
  for (const definition of definitions.filter(({ id }) => !active.has(id))) {
    await ledger.current.markRunning({ migrationId: definition.id, displayName: definition.displayName, startedAt: new Date() });
    await ledger.current.complete({ migrationId: definition.id, displayName: definition.displayName, status: "SUCCEEDED", completedAt: new Date(),
      summary: "done before", errorMessage: null, logPath: null });
  }
  let failedOnce = false;
  const wrapped: AppDataMigrationDefinition[] = definitions.map((definition) => definition.id !== late ? definition : Object.assign(
    Object.create(Object.getPrototypeOf(definition) as object) as AppDataMigrationDefinition, definition, {
      execute: async () => {
        if (!failedOnce) { failedOnce = true; throw new Error("late-predecessor audit: this attempt fails"); }
        return definition.execute();
      },
    }));
  const runner = new AppDataMigrationRunner(new AppDataMigrationRegistry(wrapped), ledger.current, { logsDir: path.join(world.appData, "logs") });
  await runner.runPending();
  if (late) await runner.runPending();
  const records = Object.fromEntries((await ledger.current.listRecords()).filter((record) => active.has(record.migrationId))
    .map((record) => [record.migrationId, `${record.status}: ${record.summary ?? ""}`]));
  const failures: Record<string, string> = {};
  for (const record of await ledger.current.listRecords()) {
    if (active.has(record.migrationId) && record.status === "FAILED" && record.logPath) failures[record.migrationId] = await fs.readFile(record.logPath, "utf8").catch(() => "<no log>");
  }
  return { files: await snapshot(world.memory), records, failures, world };
};

/** The difference between two snapshots: files only in one, and files whose bytes differ. */
const difference = (inOrder: Record<string, string>, late: Record<string, string>) => {
  const paths = [...new Set([...Object.keys(inOrder), ...Object.keys(late)])].sort();
  return paths.filter((file) => inOrder[file] !== late[file]).map((file) =>
    `${file}: ${inOrder[file] === undefined ? "only late" : late[file] === undefined ? "only in order" : "differs"}`);
};


const put = async (file: string, value: unknown) => {
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, typeof value === "string" ? value : JSON.stringify(value));
};

/** 20260926's input: a Team package before autobyteus-461 (`taskExecutions`), its member's and its task run's old links. */
const oldMemberLinksWorld = async ({ memory }: World) => {
  const file = "ctx_0123456789ab__image.png";
  const old = (selector: string) => `/rest/team-runs/team/members/${selector}/context-files/${file}`;
  const team = path.join(memory, "agent_teams", "team");
  const tree = toTreeBefore461(testExecutionTree({ rootTeamRunId: "team", children: [testAgentNode("/worker", { agentRunId: "configured" })], coordinatorAddress: "/worker" }));
  await put(path.join(team, "team_run_execution_tree.json"), { ...tree, rootTeam: { ...tree.rootTeam, taskExecutions: [
    { address: "/worker", agentRunId: "task", platformAgentRunId: null, delegatorAgentRunId: "configured", startedAt: "2026-09-01T00:00:00.000Z" }] } });
  await put(path.join(team, "team_communication_messages.json"), { schemaVersion: 1, rootTeamRunId: "team", messages: [] });
  for (const run of ["configured", "task"]) {
    await put(path.join(team, run, "context_files", file), `${run} bytes`);
    await put(path.join(team, run, "raw_traces_active.jsonl"), JSON.stringify({ id: `t-${run}`, trace_type: "user", content: "see", media: { images: [old("%2Fworker")] } }) + "\n");
  }
};

const trace = (content: string) => `${JSON.stringify({ id: `trace-${content}`, trace_type: "user", source_event: "AgentRun.postUserMessage", content, ts: 100 })}\n`;

/** 20260814's input: a Team run as released before its execution tree (`team_run_metadata.json`), a nested Team, members' memory. */
const teamMetadataWorld = async ({ memory }: World) => {
  const agent = (address: string[], runId: string) => ({
    memberKind: "agent", memberRouteKey: address.join("/"), memberPath: address, memberName: address.at(-1), memberRunId: runId,
    runtimeKind: "autobyteus", platformAgentRunId: null, agentDefinitionId: `definition-${runId}`, llmModelIdentifier: "test-model",
    autoExecuteTools: false, skillAccessMode: "PRELOADED_ONLY", llmConfig: null, workspaceRootPath: "/workspace", applicationExecutionContext: null,
    role: null, description: null,
  });
  const root = path.join(memory, "agent_teams", "root-team-run");
  await put(path.join(root, "team_run_metadata.json"), {
    teamRunId: "root-team-run", teamDefinitionId: "root-team-definition", teamDefinitionName: "Root Team", coordinatorMemberRouteKey: "lead",
    createdAt: "2026-08-01T00:00:00.000Z", archivedAt: null, handoffs: [],
    memberTree: [agent(["lead"], "lead-run"), {
      memberKind: "agent_team", memberRouteKey: "review", memberPath: ["review"], memberName: "review", memberRunId: "review-team-run",
      teamRunId: "review-team-run", teamDefinitionId: "review-team-definition", coordinatorMemberRouteKey: "review/reviewer", role: null, description: null,
      memberTree: [agent(["review", "reviewer"], "reviewer-run")],
    }],
  });
  for (const run of ["lead-run", "reviewer-run"]) await put(path.join(root, run, RAW_TRACES_ACTIVE_MEMORY_FILE_NAME), trace(run));
};

/** A Team execution tree V1 (20260814's output) with a nested Team; `nestedMemoryMoved` puts its member's memory where 20260823 moves it. */
const teamTreeV1World = (nestedMemoryMoved: boolean) => async ({ memory }: World) => {
  const launchConfiguration = { runtimeKind: "AUTOBYTEUS", llmModelIdentifier: "test-model", llmConfig: null, autoExecuteTools: true, skillAccessMode: "PRELOADED_ONLY", workspaceRootPath: null };
  const agent = (address: string, agentRunId: string) => ({ address, agentDefinitionId: `definition-${agentRunId}`, role: null, description: null, agentRunId, platformAgentRunId: null, launchConfiguration });
  const tree = { schemaVersion: 1, createdAt: "2026-08-23T00:00:00.000Z", archivedAt: null, applicationBinding: null, handoffs: [], rootTeam: {
    teamDefinitionId: "definition-root", teamDefinitionName: "Layout fixture", teamRunId: "root-run", coordinatorAddress: "/lead",
    members: [agent("/lead", "lead-run"), { address: "/group", teamDefinitionId: "definition-group", role: null, description: null, teamRunId: "group-run",
      coordinatorAddress: "/group/worker", members: [agent("/group/worker", "worker-run")], taskExecutions: [] }],
    taskExecutions: [] } };
  const layout = new AgentMemoryLayout(memory);
  const rootScope = { rootTeamRunId: "root-run", ancestorTeamRunIds: [] };
  const rootDir = layout.getTeamDirPath(rootScope);
  await put(path.join(rootDir, "team_run_execution_tree.json"), tree);
  await put(path.join(rootDir, "task_delegation_records.json"), { schemaVersion: 1, rootTeamRunId: "root-run", records: [] });
  await put(path.join(rootDir, "team_communication_messages.json"), { schemaVersion: 1, rootTeamRunId: "root-run", messages: [] });
  await put(path.join(layout.getTeamAgentRunDirPath(rootScope, "lead-run"), RAW_TRACES_ACTIVE_MEMORY_FILE_NAME), trace("lead-run"));
  const workerScope = nestedMemoryMoved ? { rootTeamRunId: "root-run", ancestorTeamRunIds: ["group-run"] } : rootScope;
  await put(path.join(layout.getTeamAgentRunDirPath(workerScope, "worker-run"), RAW_TRACES_ACTIVE_MEMORY_FILE_NAME), trace("worker-run"));
};

/** 20260901's input: a released Team V2 package shaped as an organization (a direct agent and a Team), its history row, its memory. */
const orgLikeTeamWorld = async ({ memory }: World) => {
  const runId = "org-run";
  const director = testAgentNode("/director", { agentRunId: `${runId}-director`, workspaceRootPath: "/workspace" });
  const base = testExecutionTree({ children: [director], coordinatorAddress: director.address, rootTeamRunId: runId, rootTeamDefinitionId: "software-org", teamDefinitionName: "Software Org" });
  const directRecord = base.rootTeam.members[0]!;
  const teamAgent = { ...directRecord, address: "/delivery/lead", agentDefinitionId: "delivery-lead", agentRunId: `${runId}-delivery-lead` };
  const tree = toReleasedTeamRunExecutionTreeV2({ ...base, rootTeam: { ...base.rootTeam, members: [directRecord, {
    address: "/delivery", teamDefinitionId: "delivery-team", role: null, description: null, teamRunId: `${runId}-delivery`, coordinatorAddress: "/delivery/lead",
    defaultLaunchConfiguration: teamAgent.launchConfiguration, members: [teamAgent], taskExecutions: [] }] } });
  const layout = new AgentMemoryLayout(memory);
  const rootScope = { rootTeamRunId: runId, ancestorTeamRunIds: [] };
  const dir = layout.getTeamDirPath(rootScope);
  await put(path.join(dir, "team_run_execution_tree.json"), tree);
  await put(path.join(dir, "task_delegation_records.json"), { schemaVersion: 1, rootTeamRunId: runId, records: [] });
  await put(path.join(dir, "team_communication_messages.json"), { schemaVersion: 1, rootTeamRunId: runId, messages: [] });
  await put(path.join(layout.getTeamAgentRunDirPath(rootScope, `${runId}-director`), RAW_TRACES_ACTIVE_MEMORY_FILE_NAME), trace("director"));
  await put(path.join(layout.getTeamAgentRunDirPath({ rootTeamRunId: runId, ancestorTeamRunIds: [`${runId}-delivery`] }, `${runId}-delivery-lead`), RAW_TRACES_ACTIVE_MEMORY_FILE_NAME), trace("delivery lead"));
  await new TeamRunHistoryIndexStore(memory).writeIndex([{ teamRunId: runId, teamDefinitionId: "software-org", teamDefinitionName: "Software Org",
    workspaceRootPath: "/workspace", summary: "Preserved summary", createdAt: "2026-08-15T00:00:00.000Z", archivedAt: null, terminatedAt: "2026-08-16T00:00:00.000Z" }]);
};

/** 20260905's input: an Org run without a history summary, its mounted Team member's first prompt in its trace. */
const orgWithoutSummaryWorld = async ({ memory }: World) => {
  const orgRunId = "org-run";
  const direct = testOrgAgentNode("/director", "direct-run");
  const lead = testOrgAgentNode("/team/lead", "lead-run");
  const worker = testOrgAgentNode("/team/worker", "worker-run");
  const team = testOrgTeamNode({ address: "/team", teamRunId: "team-run", coordinatorAddress: lead.address, members: [lead, worker] });
  const tree = toTreeBefore461(testAgentOrgExecutionTree({ orgRunId, members: [direct, team] }));
  const layout = new AgentMemoryLayout(memory);
  const orgDir = layout.getOrgDirPath(orgRunId);
  await put(getAgentOrgRunExecutionTreePath(orgDir), tree);
  await put(path.join(orgDir, "agent_org_task_delegation_records.json"), { schemaVersion: 1, subjectKind: "agent_org", orgRunId, records: [] });
  await put(path.join(orgDir, "agent_org_communication_messages.json"), { schemaVersion: 1, subjectKind: "agent_org", orgRunId, messages: [] });
  await new AgentOrgRunHistoryIndexStore(memory).writeIndex([{ orgRunId, orgDefinitionId: tree.rootOrg.orgDefinitionId, orgDefinitionName: tree.rootOrg.orgDefinitionName,
    workspaceRootPath: tree.rootOrg.defaultLaunchConfiguration.workspaceRootPath, summary: "", createdAt: tree.createdAt, archivedAt: tree.archivedAt, terminatedAt: null }]);
  const index = new AgentOrgExecutionIndex(tree);
  for (const [agentRunId, content, ts] of [[direct.agentRunId, "Later direct prompt", 200], [worker.agentRunId, "Mounted Team first prompt", 100], [lead.agentRunId, "Latest coordinator prompt", 300]] as const) {
    await put(path.join(layout.getRootedAgentRunDirPath(index.getPhysicalScopeForAgent(agentRunId), agentRunId), RAW_TRACES_ACTIVE_MEMORY_FILE_NAME),
      `${JSON.stringify({ id: `trace-${agentRunId}`, trace_type: "user", source_event: "AgentRun.postUserMessage", content, ts })}\n`);
  }
};

/** 20261015's input: an Agent, a Team and an Org root with collaborators (one Team collaborator never started), and their memory. */
const collaboratorsWorld = async ({ memory }: World) => {
  const withCollaborators = async (file: string, containerKey: null | "rootTeam" | "rootOrg", collaborators: Json[], tasks: Json[] = []) => {
    const document = JSON.parse(await fs.readFile(file, "utf8")) as Json;
    const container = (containerKey ? document[containerKey] : document) as Json;
    container["collaborators"] = collaborators;
    if (tasks.length) container["taskExecutions"] = [...(container["taskExecutions"] as Json[]), ...tasks];
    await put(file, document);
  };
  const layout = new AgentMemoryLayout(memory);
  const agentDir = getStandaloneRootDirPath(memory, "agent-host");
  await writeReleasedTreeFile(getStandaloneRootTreePath(agentDir), emptyStandaloneRootTree({ host: { address: "/host" as never, agentRunId: "agent-host", agentDefinitionId: "host-definition" }, createdAt: T1 }));
  await withCollaborators(getStandaloneRootTreePath(agentDir), null, [
    agentCollaborator({ address: "/code_reviewer", runId: "agent-reviewer", definitionId: "reviewer", viaRunId: "agent-host" }),
    teamCollaborator({ address: "/product_team", teamRunId: "agent-product", definitionId: "product", viaRunId: "agent-host" }),
  ], [sourcelessCopy("/code_reviewer", "agent-reviewer-copy", "agent-host")]);
  await put(path.join(agentDir, "agent-reviewer", "raw_traces.jsonl"), "agent reviewer memory\n");
  await put(path.join(agentDir, "agent-reviewer-copy", "raw_traces.jsonl"), "copy memory\n");
  await put(path.join(agentDir, "communication_messages.json"), { schemaVersion: 1, subjectKind: "agent", hostRunId: "agent-host", messages: [] });
  const teamDir = layout.getTeamDirPath({ rootTeamRunId: "team-root", ancestorTeamRunIds: [] });
  await writeReleasedTreeFile(getTeamRunExecutionTreePath(teamDir), toTreeBefore461(testExecutionTree({ rootTeamRunId: "team-root", coordinatorAddress: "/lead", createdAt: T1,
    children: [testAgentNode("/lead", { agentRunId: "team-lead" })] })));
  await withCollaborators(getTeamRunExecutionTreePath(teamDir), "rootTeam", [teamCollaborator({ address: "/qa_team", teamRunId: "team-qa", definitionId: "qa", viaRunId: "team-lead" })]);
  await put(path.join(teamDir, "team-qa-lead", "raw_traces.jsonl"), "qa lead memory\n");
  await put(path.join(teamDir, "team_communication_messages.json"), { schemaVersion: 1, rootTeamRunId: "team-root", messages: [] });
  const orgDir = layout.getOrgDirPath("org-root");
  await writeReleasedTreeFile(getAgentOrgRunExecutionTreePath(orgDir), toTreeBefore461(testAgentOrgExecutionTree({ orgRunId: "org-root", members: [testOrgAgentNode("/director", "org-director")] })));
  await withCollaborators(getAgentOrgRunExecutionTreePath(orgDir), "rootOrg", [
    agentCollaborator({ address: "/designer", runId: "org-designer", definitionId: "designer", viaRunId: "org-director", addedAt: T1 }),
  ], [sourcelessCopy("/designer", "org-designer-copy", "org-director")]);
  await put(path.join(orgDir, "org-designer", "raw_traces.jsonl"), "designer memory\n");
};

/** 20261019's input: delegated copies' own files in their released shapes, from an Agent run and a Team run. */
const delegatedCopiesWorld = async ({ memory }: World) => {
  const hub = { kind: "agent" as const, runId: "hub" };
  const teamRun = { kind: "agent_team" as const, runId: "team-r" };
  await writeHub(memory, "hub", [link("/code_reviewer", { agentRunId: "hub-reviewer" }, "hub"), link("/product_team", { teamRunId: "hub-team-1" }, "hub")]);
  await put(agentFile(memory, "hub-reviewer"), JSON.stringify(releasedAgentOwnFile(memory, "hub-reviewer",
    { coordinating: hub, address: "/code_reviewer", origin: "catalog", agentDefinitionId: "code-reviewer", launch: copyLaunch, delegator: "hub" })));
  await put(teamFile(memory, "hub-team-1"), JSON.stringify(releasedTeamOwnTree("hub-team-1", {
    coordinating: hub, address: "/product_team", origin: "catalog", teamDefinitionId: "product-team", delegator: "hub",
    members: [{ name: "lead" }, { name: "designer" }], launchSource: { origin: "team_default", fallbacks: [] } })));
  await writeTeamRun(memory, "team-r", {
    members: [configuredAgent("/lead", "lead-r", "lead"), configuredAgent("/writer", "writer-r", "writer", slotLaunch({ llmModelIdentifier: "writer-model" }))],
    links: [link("/writer", { agentRunId: "team-writer-copy" }, "lead-r"), link("/reviewer", { agentRunId: "team-catalog-agent" }, "lead-r")],
  });
  await put(agentFile(memory, "team-writer-copy"), JSON.stringify(releasedAgentOwnFile(memory, "team-writer-copy",
    { coordinating: teamRun, address: "/writer", origin: "configured_place", agentDefinitionId: "writer", launch: null, delegator: "lead-r" })));
  await put(agentFile(memory, "team-catalog-agent"), JSON.stringify(releasedAgentOwnFile(memory, "team-catalog-agent",
    { coordinating: teamRun, address: "/reviewer", origin: "catalog", agentDefinitionId: "reviewer", launch: copyLaunch, delegator: "lead-r" })));
  for (const run of ["hub-reviewer", "team-writer-copy", "team-catalog-agent"]) await put(path.join(memory, "agents", run, RAW_TRACES_ACTIVE_MEMORY_FILE_NAME), trace(run));
};

/**
 * 20261017's input (the released data root before it), with the Org-route link the v1.5.12 web stored for each Org run the
 * user messaged (K5, DEL-O05): the Org's agent and its Team unit's lead, and their delegated runs.
 */
const ORG_LINK_FILE = "ctx_0123456789ab__image.png";
const ORG_LINK_RUNS: Readonly<Record<string, string>> = { "director-o": "agent_orgs/org-o/director-o", "eng-lead-o": "agent_orgs/org-o/eng-o/eng-lead-o",
  "c5-analyst": "agent_orgs/org-o/c5-analyst", "c6-helper": "agent_orgs/org-o/eng-o/c6-helper" };
const orgRouteLink = (run: string) => `/rest/agent-org-runs/org-o/agent-runs/${run}/context-files/${ORG_LINK_FILE}`;
const releasedWithOrgLinksWorld = async ({ memory }: World) => {
  await writeReleasedDataRoot(memory);
  for (const [run, folder] of Object.entries(ORG_LINK_RUNS)) {
    await put(path.join(memory, folder, "context_files", ORG_LINK_FILE), `bytes of ${run}`);
    await fs.appendFile(path.join(memory, folder, RAW_TRACES_ACTIVE_MEMORY_FILE_NAME), JSON.stringify({ id: `${run}-link`, trace_type: "user", content: "see",
      media: { images: [orgRouteLink(run)] } }) + "\n");
  }
};

/** The repair this round adds: it runs in every pair, as it would after them. */
const REPAIR = "20261203_old_team_member_attachment_links_v1";

/** The reshaping migrations S (AR-004), in registered order, each with the follow-ups that share its definition and output. */
const FAMILIES: Readonly<Record<string, (id: string) => boolean>> = {
  "20261015_collaborators_to_delegated_runs_v1": (id) => id === "20261015_collaborators_to_delegated_runs_v1",
  "20261017_task_agent_own_run_v1": (id) => id === "20261017_task_agent_own_run_v1",
  "20261019_delegated_copy_own_file_complete_v1": (id) => id === "20261019_delegated_copy_own_file_complete_v1",
  "20261111_delegated_runs_own_runs_v1": (id) => id === "20261111_delegated_runs_own_runs_v1" || id.startsWith("20261114_"),
  "20261119_delegated_run_own_attachment_links": (id) => id.startsWith("20261119_"),
  "20261122_agent_org_units_own_runs_v1": (id) => id.startsWith("20261122_"),
};

/** The families whose main migrations are the repair's prerequisites: they place the run folders it reads. */
const PLACERS = ["20261017_task_agent_own_run_v1", "20261111_delegated_runs_own_runs_v1", "20261122_agent_org_units_own_runs_v1"];

const registered = async () => {
  await freshDataRoot();
  const { AppDataMigrationRegistry } = await import("../../../src/app-data-migrations/app-data-migration-registry.js");
  return new AppDataMigrationRegistry().listDefinitions();
};

/** P and every migration that waits for it, directly or through another: while P has not succeeded they are held, and run late with it. */
const heldWith = (definitions: readonly AppDataMigrationDefinition[], predecessor: string): Set<string> => {
  const held = new Set([predecessor]);
  for (let grew = true; grew;) {
    grew = false;
    for (const definition of definitions) {
      if (!held.has(definition.id) && (definition.prerequisiteMigrationIds ?? []).some((id) => held.has(id))) { held.add(definition.id); grew = true; }
    }
  }
  return held;
};

/** P late after family S: in order (P, then S) against late (S with P failed, then P), the repair after both. */
const auditPair = async (predecessor: string, family: string) => {
  const definitions = await registered();
  const ids = definitions.map(({ id }) => id);
  // The repair waits for the migrations that place run folders (its prerequisites); they run as on a real upgrade.
  const placers = ids.filter((id) => PLACERS.some((placer) => FAMILIES[placer]!(id)) && ids.indexOf(id) > ids.indexOf(predecessor));
  const active = new Set([...heldWith(definitions, predecessor), ...ids.filter(FAMILIES[family]!), ...placers, REPAIR]);
  const inOrder = await run(PREDECESSORS[predecessor]!, active, null);
  const late = await run(PREDECESSORS[predecessor]!, active, predecessor);
  return { inOrder, late, difference: difference(inOrder.files, late.files) };
};

/** The candidate predecessors P (AR-004) and the input each converts. */
const PREDECESSORS: Readonly<Record<string, (world: World) => Promise<void>>> = {
  "20260814_team_run_execution_tree_v1": teamMetadataWorld,
  "20260823_repair_team_agent_memory_layout": teamTreeV1World(false),
  "20260824_team_run_execution_tree_v2": teamTreeV1World(true),
  "20260901_agent_org_flat_team_families_v1": orgLikeTeamWorld,
  "20260905_agent_org_history_first_message_summary_v1": orgWithoutSummaryWorld,
  "20260926_team_context_file_execution_locators_v1": oldMemberLinksWorld,
  "20261015_collaborators_to_delegated_runs_v1": collaboratorsWorld,
  "20261017_task_agent_own_run_v1": releasedWithOrgLinksWorld,
  "20261019_delegated_copy_own_file_complete_v1": delegatedCopiesWorld,
};

/**
 * The decided outcome of P run late, the same for every family S (the repair's prerequisites run in every pair):
 * - fine: the late run leaves the same data as the in-order run.
 * - repaired: this round's repair converts what P leaves, run late or in order, to the same data.
 * - residue: the late run leaves fields and files today's server does not read.
 * - lost (DI-R2-1, routed to the Solution Designer): `20261111_delegated_runs_own_runs_v1` has no prerequisite and, while P
 *   is FAILED, rewrites the Team and Org trees still in P's input shape without their `taskExecutions`; P's frozen reader
 *   (or its held dependent's) then rejects them at every later start, and the run is not converted.
 */
type Outcome =
  | Readonly<{ kind: "fine" }>
  | Readonly<{ kind: "repaired"; where: string }>
  | Readonly<{ kind: "residue" }>
  | Readonly<{ kind: "lost"; failing: string; reason: string }>;
const OUTCOMES: Readonly<Record<string, Outcome>> = {
  "20260814_team_run_execution_tree_v1": { kind: "fine" },
  "20260823_repair_team_agent_memory_layout": { kind: "lost", failing: "20260824_team_run_execution_tree_v2", reason: "could not be transformed deterministically" },
  "20260824_team_run_execution_tree_v2": { kind: "lost", failing: "20260824_team_run_execution_tree_v2", reason: "could not be transformed deterministically" },
  "20260901_agent_org_flat_team_families_v1": { kind: "lost", failing: "20260901_agent_org_flat_team_families_v1", reason: "rootTeam has unsupported or missing field(s)" },
  "20260905_agent_org_history_first_message_summary_v1": { kind: "lost", failing: "20260905_agent_org_history_first_message_summary_v1", reason: "rootOrg is missing required field(s): taskExecutions" },
  "20260926_team_context_file_execution_locators_v1": { kind: "repaired", where: REPAIR },
  "20261015_collaborators_to_delegated_runs_v1": { kind: "fine" },
  "20261017_task_agent_own_run_v1": { kind: "residue" },
  "20261019_delegated_copy_own_file_complete_v1": { kind: "fine" },
};

/** The pair table (AR-004): each P × each family S registered after it, without the pairs where S waits for P. */
const PAIRS = Object.keys(PREDECESSORS).flatMap((predecessor) => Object.keys(FAMILIES)
  .filter((family) => family.slice(0, 8) > predecessor.slice(0, 8)).map((family) => [predecessor, family] as const));

const failed = (records: Record<string, string>) => Object.keys(records).filter((id) => records[id]!.startsWith("FAILED"));
const read = (memory: string, file: string) => fs.readFile(path.join(memory, file), "utf8");
const withoutTaskExecutions = (value: unknown): unknown => Array.isArray(value) ? value.map(withoutTaskExecutions)
  : value && typeof value === "object" ? Object.fromEntries(Object.entries(value).filter(([key]) => key !== "taskExecutions").map(([key, v]) => [key, withoutTaskExecutions(v)])) : value;

describe("late-predecessor audit (autobyteus-708 R2-c, AR-004)", () => {
  it("the pair table is every candidate P with every family S registered after it; no S waits for its P", async () => {
    const definitions = await registered();
    const at = (id: string) => definitions.findIndex((definition) => definition.id === id);
    expect(PAIRS).toHaveLength(48);
    for (const [predecessor, family] of PAIRS) {
      expect(at(predecessor)).toBeLessThan(at(family));
      expect(heldWith(definitions, predecessor).has(family)).toBe(false);
    }
    // A pair left out is an S registered before its P.
    for (const predecessor of Object.keys(PREDECESSORS)) for (const family of Object.keys(FAMILIES)) {
      if (!PAIRS.some(([p, s]) => p === predecessor && s === family)) expect(at(family)).toBeLessThanOrEqual(at(predecessor));
    }
  });

  it.each(PAIRS)("%s late after %s", async (predecessor, family) => {
    const { inOrder, late, difference: changed } = await auditPair(predecessor, family);
    const outcome = OUTCOMES[predecessor]!;
    expect(failed(inOrder.records)).toEqual([]);
    if (outcome.kind === "fine") {
      expect(changed).toEqual([]);
      expect(failed(late.records)).toEqual([]);
    } else if (outcome.kind === "repaired") {
      // Late, 20260926 skips today's trees and the repair converts the task run's old link (K2). In order, 20260926 gives
      // it the Team-route form, `20261017` moves the task to a run of its own, and the repair converts that form (K4).
      // Both end with the run's own link, and the data is the same.
      expect(failed(late.records)).toEqual([]);
      expect(late.records[predecessor]).toMatch(/^SUCCEEDED_WITH_WARNINGS/);
      // Late, it converts the configured member's old link too (K1), which 20260926 converted in order.
      expect(late.records[outcome.where]).toMatch(/^SUCCEEDED: Scanned 2; migrated 2;/);
      expect(inOrder.records[outcome.where]).toMatch(/^SUCCEEDED: Scanned 2; migrated 1;/);
      expect(changed).toEqual([]);
      for (const memory of [inOrder.world.memory, late.world.memory]) {
        const taskTrace = await read(memory, "agents/task/raw_traces_active.jsonl");
        expect(taskTrace).toContain("/rest/runs/task/context-files/ctx_0123456789ab__image.png");
        expect(taskTrace).not.toContain("/rest/team-runs/");
      }
    } else if (outcome.kind === "residue") {
      // Late, the trees keep their task lists and the hub its collaboration tree; today's readers read neither, and the
      // server writes the hub's own address again when it restores the run. Every own run is the same.
      expect(failed(late.records)).toEqual([]);
      expect(changed).toEqual([
        "agent_orgs/org-o/agent_org_run_execution_tree.json: differs",
        "agent_teams/team-r/team_run_execution_tree.json: differs",
        "agents/hub/collaboration/collaboration_tree.json: only late",
        "agents/hub/run_metadata.json: differs",
      ]);
      for (const file of ["agent_orgs/org-o/agent_org_run_execution_tree.json", "agent_teams/team-r/team_run_execution_tree.json"]) {
        expect(withoutTaskExecutions(JSON.parse(await read(late.world.memory, file)))).toEqual(JSON.parse(await read(inOrder.world.memory, file)));
      }
      const hub = async (memory: string) => { const { address: _address, memoryDir: _dir, ...rest } = JSON.parse(await read(memory, "agents/hub/run_metadata.json")); return rest; };
      expect(await hub(late.world.memory)).toEqual(await hub(inOrder.world.memory));
      expect(JSON.parse(await read(late.world.memory, "agents/hub/run_metadata.json")).address).toBeUndefined();
      // K5, either way, by the run's own metadata (SR-007): a delegated run (`delegatedFrom`, no `containedIn`) holds its
      // own-run link; any other run keeps its Org-route link. Here `20261111` and `20261122` leave this Org in place (the
      // message-log conversion they wait for is recorded as done, not run), so its runs keep their earlier metadata; the
      // E2E case runs the whole path and proves both kinds.
      for (const memory of [inOrder.world.memory, late.world.memory]) {
        for (const run of ["c5-analyst", "c6-helper"]) {
          const metadata = JSON.parse(await read(memory, `agents/${run}/run_metadata.json`)) as Record<string, unknown>;
          const trace = await read(memory, `agents/${run}/raw_traces_active.jsonl`);
          if (metadata["delegatedFrom"] && !metadata["containedIn"]) {
            expect(trace).toContain(`"/rest/runs/${run}/context-files/${ORG_LINK_FILE}"`);
            expect(trace).not.toContain("/rest/agent-org-runs/");
          } else expect(trace).toContain(orgRouteLink(run));
        }
        for (const run of ["director-o", "eng-lead-o"]) expect(await read(memory, `${ORG_LINK_RUNS[run]}/raw_traces_active.jsonl`)).toContain(orgRouteLink(run));
      }
    } else {
      expect(changed).not.toEqual([]);
      expect(failed(late.records)).toContain(outcome.failing);
      expect(late.failures[outcome.failing]).toContain(outcome.reason);
    }
  }, 120_000);

  it("DI-R2-1: 20261111_delegated_runs_own_runs_v1 alone, run while P is FAILED, leaves each lost P unable to convert", async () => {
    const definitions = await registered();
    for (const [predecessor, outcome] of Object.entries(OUTCOMES)) {
      if (outcome.kind !== "lost") continue;
      const held = heldWith(definitions, predecessor);
      const without = await run(PREDECESSORS[predecessor]!, held, predecessor);
      expect(failed(without.records)).toEqual([]);
      const late = await run(PREDECESSORS[predecessor]!, new Set([...held, "20261111_delegated_runs_own_runs_v1"]), predecessor);
      expect(failed(late.records)).toEqual([outcome.failing]);
      expect(late.failures[outcome.failing]).toContain(outcome.reason);
    }
  }, 300_000);
});
