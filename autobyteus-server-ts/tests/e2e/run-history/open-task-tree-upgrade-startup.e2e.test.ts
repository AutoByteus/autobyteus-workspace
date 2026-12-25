import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { createHash, randomUUID } from "node:crypto";
import { spawnSync } from "node:child_process";
import { afterAll, describe, expect, it } from "vitest";
import { segment, type Rec } from "../helpers/collaboration-root-harness.js";
import {
  PROJECT_TOOLS, createRoot, killBuiltStudios, managerOf, managerTab, restoreRoot, startBuiltStudio, terminateRoot, treeRunIds, until,
  type BuiltStudio, type Kind, type Root,
} from "../helpers/built-studio-roots.js";

// autobyteus-469 (a top run's tree is built from its open Tasks; no stored list of local delegated runs) through the BUILT
// Studio server (`dist/app.js`), real HTTP/GraphQL/WebSocket, scripted MCP tools and real server restarts. Only the external
// AGY CLI is scripted (`tests/fixtures/agy-failure-cli.mjs`, `linked_skills`): `CALL_TOOL:{...}` makes an agent call the real
// tool; `AGY_FAKE_REPLY_USAGE` makes every reply record token usage. No provider inference.
// One data root holds a standalone Agent run, an Agent Team run and an Agent Org run. Each Manager delegates three Tasks:
// one is closed (its run leaves the tree), one stays open, and one later loses its Task record (as a run delegated before
// Task records existed). Then the tree files get the entries an older build stored (hand-built, released key sets; shapes as
// inventoried in tickets/.../evidence/unlink-cases-2026-11-10.txt; never user data): links to the three runs, a link and a full
// record whose runs have no own file, an older Org link in a configured Team's list, and (Agent) a link to a run on another node.
// - OT-1 (AC-001, AC-006, AC-011, AC-012): a closure removes the run from the tree and the run never appears in the tree file;
//   the Manager's Team tab keeps its message to the closed run, named from the run's own file; the Agent run's token total
//   and the Memory page keep the closed run.
// - OT-2 (AC-008, AC-009, AC-010, AC-005, AC-012): a server start admits the Team and Org runs; the trees hold the open runs
//   only; reading writes nothing; loading and using the runs reads no file of a closed run (its own file is unreadable
//   meanwhile); the first save stores no delegated run; own files are byte-identical; the run without a Task record is in no
//   tree, its folder unchanged, and listed on the Memory page; the token total no longer counts it (DEC-008). After the
//   restart the Team tab still names the closed run (AC-011). autobyteus-461: the older build's hand-built tree entries this
//   case wrote before are removed and converted by 461's migration (API-E03), so they are no longer written here.
// - OT-3 (AC-005): a Task record that cannot be read hides its run with a warning naming the Task; after the file is restored
//   and the server restarts, the run (of a temporary Task left open) is back.
// Prerequisite: `pnpm -C autobyteus-server-ts build` for the current worktree (a stale dist is not proof).
// Run: env -i PATH="$PATH" HOME="$(cd "$(mktemp -d)" && pwd -P)" TMPDIR="$TMPDIR" RUN_AGY_FAILURE_E2E=1 \
//   ANTIGRAVITY_CLI_COMMAND=$PWD/autobyteus-server-ts/tests/fixtures/agy-failure-cli.mjs \
//   pnpm -C autobyteus-server-ts exec vitest run tests/e2e/run-history/open-task-tree-upgrade-startup.e2e.test.ts --no-watch
const cli = process.env.ANTIGRAVITY_CLI_COMMAND ?? "";
const enabled = process.env.RUN_AGY_FAILURE_E2E === "1" && spawnSync(cli, ["--version"], { stdio: "ignore" }).status === 0;
const suite = enabled ? describe : describe.skip;
// The POSIX mode-bit block of OT-2's read check: root ignores it and Windows has none.
const modeBitsBlock = process.platform !== "win32" && process.getuid?.() !== 0;

const KINDS: Kind[] = ["agent", "team", "org"];
const USAGE = { input_tokens: 100, output_tokens: 7, thinking_tokens: 0, cache_read_tokens: 0, total_tokens: 107 };
const sha = async (file: string) => createHash("sha256").update(await fs.readFile(file)).digest("hex");
const readJson = async (file: string): Promise<Rec> => JSON.parse(await fs.readFile(file, "utf8"));
/** Every file under a folder, by relative path → hash. */
const fingerprint = async (dir: string): Promise<Record<string, string>> => {
  const out: Record<string, string> = {};
  for (const entry of await fs.readdir(dir, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile()) continue;
    const full = path.join(entry.parentPath, entry.name);
    out[path.relative(dir, full)] = await sha(full);
  }
  return out;
};

// ---- the built Studio server and its roots (tests/e2e/helpers/built-studio-roots.ts) ---------------------------------------
type Server = BuiltStudio;
const startServer = (root: string) => startBuiltStudio(root, { ANTIGRAVITY_CLI_COMMAND: cli, AGY_FAKE_CASE: "linked_skills", AGY_FAKE_REPLY_USAGE: JSON.stringify(USAGE) });
const restore = restoreRoot;
const terminate = terminateRoot;
type Defs = { manager: string; worker: string; helper: string; researcher: string; team: string; org: string; names: Record<string, string> };
const addressOf = (kind: Kind, member: "worker" | "helper" | "researcher", defs: Defs) => kind === "org" ? `/${member}` : `/${segment(defs.names[member]!)}`;

const createDefinitions = async (s: Server): Promise<Defs> => {
  const tag = randomUUID().slice(0, 6);
  const names = { manager: `OT Manager ${tag}`, worker: `OT Writer ${tag}`, helper: `OT Checker ${tag}`, researcher: `OT Researcher ${tag}`,
    squad: `OT Review Team ${tag}`, team: `OT Delivery Team ${tag}`, org: `OT Delivery Org ${tag}` };
  const agent = async (name: string, toolNames: string[]) => (await s.gql(`mutation($input:CreateAgentDefinitionInput!){createAgentDefinition(input:$input){id}}`,
    { input: { name, role: "assistant", description: name, instructions: "Follow the request.", toolNames } })).createAgentDefinition.id as string;
  const team = async (name: string, coordinatorMemberName: string, nodes: Rec[]) => (await s.gql(`mutation($input:CreateAgentTeamDefinitionInput!){createAgentTeamDefinition(input:$input){id}}`,
    { input: { name, description: name, instructions: "Deliver.", coordinatorMemberName, nodes } })).createAgentTeamDefinition.id as string;
  const manager = await agent(names.manager, PROJECT_TOOLS);
  const worker = await agent(names.worker, []);
  const helper = await agent(names.helper, []);
  const researcher = await agent(names.researcher, []);
  const squad = await team(names.squad, "reviewer", [{ memberName: "reviewer", ref: worker, refScope: "SHARED" }, { memberName: "editor", ref: helper, refScope: "SHARED" }]);
  const teamId = await team(names.team, "manager", [{ memberName: "manager", ref: manager, refScope: "SHARED" }]);
  const org = (await s.gql(`mutation($input:CreateAgentOrgDefinitionInput!){createAgentOrgDefinition(input:$input){id}}`,
    { input: { name: names.org, description: names.org, instructions: "Deliver.", handoffs: [], members: [
      { memberName: "manager", ref: manager, refType: "AGENT", refScope: "SHARED" },
      { memberName: "worker", ref: worker, refType: "AGENT", refScope: "SHARED" },
      { memberName: "helper", ref: helper, refType: "AGENT", refScope: "SHARED" },
      { memberName: "researcher", ref: researcher, refType: "AGENT", refScope: "SHARED" },
      { memberName: "squad", ref: squad, refType: "AGENT_TEAM", refScope: "SHARED" }] } })).createAgentOrgDefinition.id as string;
  return { manager, worker, helper, researcher, team: teamId, org, names };
};
type RunTokens = { grossInputTokens: number; outputTokens: number };
const sumOf = (figures: RunTokens): number => figures.grossInputTokens + figures.outputTokens;
/** What the agent and every run it delegated used, as its page shows it. */
const runTokens = async (s: Server, runId: string): Promise<number> => sumOf((await s.gql(
  `query($r:String!){getAgentRunTokenUsageSummary(runId:$r){grossInputTokens outputTokens}}`, { r: runId })).getAgentRunTokenUsageSummary);
/** What the run itself used, as the run list shows it. */
const ownTokens = async (s: Server, runId: string): Promise<number> => {
  const { rows } = (await s.gql(`query($from:String!,$to:String!){tokenUsageTaskStatisticsInPeriod(startDate:$from,endDate:$to){
    rows{runId figures{grossInputTokens outputTokens}}}}`, { from: "2026-01-01", to: "2099-12-31" })).tokenUsageTaskStatisticsInPeriod;
  const row = (rows as { runId: string | null; figures: RunTokens }[]).find((candidate) => candidate.runId === runId);
  return row ? sumOf(row.figures) : 0;
};
const memoryRunsOf = async (s: Server, agentDefinitionId: string) => ((await s.gql(`query($selector:AgentWithMemorySelectorInput!){listAgentEpisodes(selector:$selector,page:1,pageSize:100){entries{runId}}}`,
  { selector: { attribution: "DEFINITION", agentDefinitionId } })).listAgentEpisodes.entries as Rec[]).map((entry) => entry.runId as string);


// ---- files on disk ----------------------------------------------------------------------------------------------------------
const treeFile = (memory: string, root: Root) => root.kind === "agent" ? path.join(memory, "agents", root.rootId, "collaboration", "collaboration_tree.json")
  : root.kind === "team" ? path.join(memory, "agent_teams", root.rootId, "team_run_execution_tree.json")
    : path.join(memory, "agent_orgs", root.rootId, "agent_org_run_execution_tree.json");
/** Every stored local delegated-run entry (no `nodeId`) in any `taskExecutions` list of a tree file. */
const localEntries = (value: unknown): Rec[] => {
  const out: Rec[] = [];
  const visit = (v: unknown) => {
    if (Array.isArray(v)) { v.forEach(visit); return; }
    if (!v || typeof v !== "object") return;
    for (const [key, inner] of Object.entries(v as Rec)) {
      if (key === "taskExecutions" && Array.isArray(inner)) out.push(...inner.filter((entry: Rec) => !("nodeId" in entry)));
      visit(inner);
    }
  };
  visit(value);
  return out;
};
const ownFile = (memory: string, agentRunId: string) => path.join(memory, "agents", agentRunId, "run_metadata.json");
const findFiles = async (dir: string, name: string): Promise<string[]> => (await fs.readdir(dir, { recursive: true, withFileTypes: true }))
  .filter((entry) => entry.isFile() && entry.name === name).map((entry) => path.join(entry.parentPath, entry.name));
/** The Task record file of a Task (project or ad-hoc), found by its Task ID. */
const taskRecordFile = async (root: string, taskId: string) => {
  const found = (await findFiles(root, "agent_run_resources.json")).filter((file) => path.basename(path.dirname(file)) === taskId);
  expect(found, `Task record of ${taskId}`).toHaveLength(1);
  return found[0]!;
};

suite("A top run's tree is built from its open Tasks: upgrade, start, load, save and restarts (built server, scripted AGY)", () => {
  let root = "";
  let memory = "";
  let workspace = "";
  let defs!: Defs;
  let server: Server | null = null;
  const roots: Root[] = [];
  /** Per root: its runs of the closed Task (Rc), the open Task (Ro), the Task that loses its record (Rg); later Rn (temporary Task). */
  const runs = new Map<Kind, { taskClosed: string; taskOpen: string; taskGone: string; rc: string; ro: string; rg: string; rn?: string; rnTask?: string }>();
  let tokensBeforeClosure = 0;
  const unblock = async () => { for (const r of runs.values()) await fs.chmod(ownFile(memory, r.rc), 0o644).catch(() => undefined); };

  afterAll(async () => {
    await server?.stop().catch(() => undefined);
    killBuiltStudios();
    if (memory) await unblock();
    if (root) await fs.rm(root, { recursive: true, force: true });
  }, 60_000);

  it("OT-1 a closure removes the run from the tree (never stored in the tree file); token total and Memory page keep it", async () => {
    root = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), "open-task-tree-e2e-")));
    memory = path.join(root, "memory");
    workspace = path.join(root, "workspace");
    for (const dir of ["home", "workspace"]) await fs.mkdir(path.join(root, dir));
    await fs.writeFile(path.join(root, ".env"), "APP_ENV=test\nAUTOBYTEUS_SERVER_HOST=http://127.0.0.1:8000\n");
    server = await startServer(root);
    const s = server;
    defs = await createDefinitions(s);
    const projectId = (await s.gql(`mutation($input:CreateProjectInput!){createProject(input:$input){projectId}}`, { input: { name: `OT Launch ${randomUUID().slice(0, 6)}` } })).createProject.projectId as string;
    const task = async (title: string) => (await s.gql(`mutation($input:CreateProjectTaskInput!){createProjectTask(input:$input){taskId}}`,
      { input: { projectId, title, description: title } })).createProjectTask.taskId as string;

    for (const kind of KINDS) {
      const r = await createRoot(s, kind, defs, workspace);
      roots.push(r);
      const manager = await managerOf(s, r);
      const ids = { taskClosed: await task(`Write the ${kind} release notes.`), taskOpen: await task(`Check the ${kind} facts.`), taskGone: await task(`Research the ${kind} links.`) };
      const delegate = async (member: "worker" | "helper" | "researcher", taskId: string) => {
        const result = await manager.call("delegate_task", { recipient_address: addressOf(kind, member, defs), task_id: taskId });
        expect(result, JSON.stringify(result)).toMatchObject({ delegated: true });
        const runId = result.target_agent_run_id as string;
        await until(async () => (await treeRunIds(s, r)).includes(runId), `${kind}: ${member} in the tree`);
        return runId;
      };
      runs.set(kind, { ...ids, rc: await delegate("worker", ids.taskClosed), ro: await delegate("helper", ids.taskOpen), rg: await delegate("researcher", ids.taskGone) });
      // A Team-tab message from the Manager to the run whose Task closes below (AC-011).
      const asked = await manager.call("send_message_to", { target_agent_run_id: runs.get(kind)!.rc, content: `Status of the ${kind} notes?` });
      expect(asked, JSON.stringify(asked)).toMatchObject({ accepted: true });
      manager.close();
    }
    const agentRoot = roots[0]!;
    const agentRuns = runs.get("agent")!;
    // Each delegated run answered its Task message: its own usage is recorded (AGY_FAKE_REPLY_USAGE).
    for (const id of [agentRoot.managerRunId, agentRuns.rc, agentRuns.ro, agentRuns.rg]) await until(async () => (await ownTokens(s, id)) > 0, `usage of ${id}`);
    const perRun = async (ids: string[]) => (await Promise.all(ids.map((id) => ownTokens(s, id)))).reduce((a, b) => a + b, 0);
    await until(async () => (await runTokens(s, agentRoot.rootId)) === await perRun([agentRoot.managerRunId, agentRuns.rc, agentRuns.ro, agentRuns.rg]),
      "standalone total over the Manager and its three runs");
    tokensBeforeClosure = await runTokens(s, agentRoot.rootId);

    // AC-001: the Manager closes Task A; its run leaves the tree of each kind of top run.
    for (const r of roots) {
      const run = runs.get(r.kind)!;
      const manager = await managerOf(s, r);
      const closed = await manager.call("update_task", { task_id: run.taskClosed, status: "DONE" });
      expect(closed.isError, JSON.stringify(closed)).toBe(false);
      await until(async () => !(await treeRunIds(s, r)).includes(run.rc), `${r.kind}: closed run left the tree`);
      expect(await treeRunIds(s, r), `${r.kind}: the open runs stay`).toEqual(expect.arrayContaining([run.ro, run.rg]));
      manager.close();
      // No local delegated run is stored in the top run's file (CM-8): delegations wrote own files only. Since autobyteus-461 an
      // Agent run has no collaboration tree file at all (contract §6), and each run names its delegating run in its own file.
      const stored = await readJson(treeFile(memory, r)).catch(() => null);
      if (r.kind === "agent") expect(stored, "no standalone collaboration tree file (461 §6)").toBeNull();
      else expect(localEntries(stored), `${r.kind} tree file`).toEqual([]);
      // The delegating run is the sender's own run: the standalone run, the Team run, or for an Org the unit run that holds
      // the Manager, its direct agent (docs/modules/agent_orgs.md "Delegation": a delegation by a unit's agent names the
      // unit run; units own their runs since 20261122_agent_org_units_own_runs_v1; autobyteus-546 A2).
      const delegatingRunId = r.kind === "org" ? r.managerRunId : r.rootId;
      for (const id of [run.rc, run.ro, run.rg]) expect((await readJson(ownFile(memory, id))).delegatedFrom.delegatingRun.runId, `${id} own file`).toBe(delegatingRunId);
    }
    // AC-011 (server): each Manager's Team tab keeps its message to the closed run, named as before the closure.
    for (const r of roots) {
      const run = runs.get(r.kind)!;
      const tab = await managerTab(s, r);
      expect(tab.messages.some((m) => m.receiverAgentRunId === run.rc && String(m.content).includes(`Status of the ${r.kind} notes?`)), `${r.kind}: message kept`).toBe(true);
      expect(tab.counterparts, `${r.kind}: the closed run is named`).toEqual(expect.arrayContaining([{ kind: "past", agentRunId: run.rc, address: addressOf(r.kind, "worker", defs) }]));
    }
    // AC-006: after the closure the standalone run's total still counts the closed run: it is the sum over the Manager and all
    // three runs (the Manager's own closing turn adds its usage; the closed run's usage stays in).
    expect(await ownTokens(s, agentRuns.rc)).toBeGreaterThan(0);
    await until(async () => (await runTokens(s, agentRoot.rootId)) === await perRun([agentRoot.managerRunId, agentRuns.rc, agentRuns.ro, agentRuns.rg]),
      "standalone total after the closure over the Manager and its three runs");
    expect(await runTokens(s, agentRoot.rootId), "token total after the closure").toBeGreaterThan(tokensBeforeClosure);
    expect(await runTokens(s, agentRoot.rootId) - await perRun([agentRoot.managerRunId, agentRuns.ro, agentRuns.rg]), "the closed run's usage is counted")
      .toBe(await ownTokens(s, agentRuns.rc));
    // AC-012: the Memory page keeps listing the closed runs. An agent's episodes come from the episodic catalog, which takes a
    // run in 5 s after its journal's last change (autobyteus-554), so wait for the three runs (up to 60 s, as IA-03 does).
    const closedRuns = KINDS.map((kind) => runs.get(kind)!.rc);
    const workerRuns = await until(async () => {
      const listed = await memoryRunsOf(s, defs.worker);
      return closedRuns.every((runId) => listed.includes(runId)) ? listed : null;
    }, "the closed runs among the worker's episodes", 60_000).catch(async () => memoryRunsOf(s, defs.worker));
    for (const kind of KINDS) expect(workerRuns, `${kind}: closed run on the Memory page`).toContain(runs.get(kind)!.rc);
    for (const r of roots) await terminate(s, r);
    await server.stop();
    server = null;
  }, 600_000);

  it("OT-2 an upgraded data root: admitted at start; trees hold open runs only; a read writes nothing; a load reads no closed run; the first save keeps only what it must", async () => {
    // autobyteus-461: the older build's stored entries this case hand-built into each tree file (links, a full record, an
    // Org link in a configured Team's list, a peer link) are removed and converted by 461's migration, which runs once at the
    // install's upgrade; their conversion is API-E03 (`delegated-runs-own-runs-startup`). Written now, after that migration
    // ran, they would be data no build writes, so this case keeps 469's start, load and save rules on the current data.
    // The run delegated for the third Task loses its Task record: a run delegated before Task records existed (DEC-008).
    for (const r of roots) await fs.rm(await taskRecordFile(root, runs.get(r.kind)!.taskGone));
    const before = await fingerprint(memory);

    // AC-008: a full server start on this data. The Team and Org runs whose trees list local runs are admitted.
    server = await startServer(root);
    const s = server;
    expect((await fetch(`${s.url}/rest/health`)).status).toBe(200);
    const admitted = (await s.gql(`{listCollaborationRootHistory{... on AgentTeamRootHistoryObject{root_run_id} ... on AgentOrgRootHistoryObject{root_run_id}}}`))
      .listCollaborationRootHistory.map((item: Rec) => item.root_run_id);
    expect(admitted).toEqual(expect.arrayContaining([roots[1]!.rootId, roots[2]!.rootId]));
    const agentHistory = JSON.stringify((await s.gql(`{listWorkspaceRunHistory{agentDefinitions{runs{runId}}}}`)).listWorkspaceRunHistory);
    expect(agentHistory, "the standalone run is listed").toContain(roots[0]!.rootId);

    // AC-009 (read): each tree holds its run of the open Task (and the link to the other node) only. The read writes nothing.
    for (const r of roots) {
      const run = runs.get(r.kind)!;
      const ids = await treeRunIds(s, r);
      expect(ids, `${r.kind}: the run of the open Task`).toContain(run.ro);
      for (const gone of [run.rc, run.rg]) expect(ids, `${r.kind}: ${gone}`).not.toContain(gone);
    }
    // autobyteus-493's episodic catalog (`memory/episodic/`) is derived data its start pass rebuilds by design; a refresh the
    // previous server dropped on stop lands in this start (autobyteus-500 CRR-011). It is not the trees' read.
    const notDerived = (fp: Record<string, string>) => Object.fromEntries(Object.entries(fp).filter(([file]) => !file.startsWith(`episodic${path.sep}`)));
    expect(notDerived(await fingerprint(memory)), "reading the trees wrote nothing").toEqual(notDerived(before));

    // AC-010: loading and using the top runs reads no file of a closed run: their own files are unreadable meanwhile.
    if (modeBitsBlock) for (const r of runs.values()) await fs.chmod(ownFile(memory, r.rc), 0o000);
    const logMark = s.output().length;
    for (const r of roots) {
      await restore(s, r);
      const run = runs.get(r.kind)!;
      const manager = await managerOf(s, r);
      // A temporary Task (no Project): the run's first save after the upgrade.
      const result = await manager.call("delegate_task", { recipient_address: addressOf(r.kind, "worker", defs), description: `Draft the ${r.kind} summary.` });
      expect(result, JSON.stringify(result)).toMatchObject({ delegated: true });
      run.rn = result.target_agent_run_id as string;
      await until(async () => (await treeRunIds(s, r)).includes(run.rn!), `${r.kind}: new run in the tree`);
      expect(await treeRunIds(s, r), `${r.kind}: loaded tree`).toEqual(expect.arrayContaining([run.ro, run.rn]));
      for (const gone of [run.rc, run.rg]) expect(await treeRunIds(s, r), `${r.kind}: ${gone} not loaded`).not.toContain(gone);
      manager.close();
    }
    const unreadableLines = (text: string, runId: string) => text.split("\n")
      .filter((line) => line.includes(runId) && /EACCES|permission|cannot be read|could not be read|unreadable|not available/i.test(line));
    const loadLog = s.output().slice(logMark);
    for (const r of runs.values()) expect(unreadableLines(loadLog, r.rc), `no read of closed run ${r.rc}`).toEqual([]);
    const managerMessages = (r: Root) => managerTab(s, r);
    // 469's positive control (the Team tab read a closed run's own file to name it, D-5, and reported it unreadable) no longer
    // applies: since 461 the start's index reads every run's own file once, and the tab names the run from it. Recorded only.
    if (modeBitsBlock) {
      const controlMark = s.output().length;
      await managerMessages(roots[0]!);
      console.log(`OT-2 control: unreadable reads of the closed run after the Team tab: ${unreadableLines(s.output().slice(controlMark), runs.get("agent")!.rc).length}`);
    }
    await unblock();
    // AC-011 (server): each Manager's Team tab keeps its message to the closed run, named from the run's own file.
    for (const r of roots) {
      const run = runs.get(r.kind)!;
      const tab = await managerMessages(r);
      expect(tab.messages.some((m) => m.receiverAgentRunId === run.rc || m.senderAgentRunId === run.rc), `${r.kind}: message with the closed run kept`).toBe(true);
      expect(tab.counterparts, `${r.kind}: the closed run is named`).toEqual(expect.arrayContaining([{ kind: "past", agentRunId: run.rc, address: addressOf(r.kind, "worker", defs) }]));
    }

    // AC-009 (save): the first save stores no local delegated run (461: no stored list; the Agent run has no tree file).
    for (const r of roots) {
      const stored = await readJson(treeFile(memory, r)).catch(() => null);
      expect(localEntries(stored), `${r.kind}: no stored delegated run after the first save`).toEqual([]);
    }
    // Every run's own files are byte-identical; the run without a Task record keeps its whole folder (AC-005, AC-009).
    const after = await fingerprint(memory);
    for (const r of runs.values()) {
      for (const id of [r.rc, r.ro]) expect(after[path.relative(memory, ownFile(memory, id))], `own file of ${id}`).toBe(before[path.relative(memory, ownFile(memory, id))]);
      const folder = `agents${path.sep}${r.rg}${path.sep}`;
      const pick = (fp: Record<string, string>) => Object.fromEntries(Object.entries(fp).filter(([file]) => file.startsWith(folder)));
      expect(pick(after), `folder of ${r.rg}`).toEqual(pick(before));
    }
    // AC-005 / AC-012: the runs without a Task record and the closed runs stay on the Memory page.
    const listed = [...await memoryRunsOf(s, defs.worker), ...await memoryRunsOf(s, defs.researcher)];
    for (const r of runs.values()) expect(listed).toEqual(expect.arrayContaining([r.rc, r.rg]));
    // AC-006 after a restart: the closed run still counts; the run without a Task record no longer does (DEC-008).
    const agentRoot = roots[0]!;
    const agentRuns = runs.get("agent")!;
    await until(async () => (await ownTokens(s, agentRuns.rn!)) > 0, "usage of the new run");
    const expected = (await Promise.all([agentRoot.managerRunId, agentRuns.rc, agentRuns.ro, agentRuns.rn!].map((id) => ownTokens(s, id)))).reduce((a, b) => a + b, 0);
    expect(await runTokens(s, agentRoot.rootId), "token total after the restart").toBe(expected);
    expect(await ownTokens(s, agentRuns.rc), "the closed run's usage is part of it").toBeGreaterThan(0);
    for (const r of roots) await terminate(s, r);
    await server.stop();
    server = null;
  }, 600_000);

  it("OT-3 a Task record that cannot be read hides its run with a warning naming the Task; restored, the run is back", async () => {
    const agentRoot = roots[0]!;
    const agentRuns = runs.get("agent")!;
    // The temporary Task of OT-2 (still open) owns the new run of the standalone root.
    const records = await findFiles(root, "agent_run_resources.json");
    let recordFile = "";
    for (const file of records) if ((await fs.readFile(file, "utf8")).includes(agentRuns.rn!)) recordFile = file;
    expect(recordFile, "the temporary Task's record").toBeTruthy();
    agentRuns.rnTask = path.basename(path.dirname(recordFile));
    const bytes = await fs.readFile(recordFile);
    await fs.writeFile(recordFile, bytes.subarray(0, Math.floor(bytes.length / 2)));

    server = await startServer(root);
    let s = server;
    const warning = await until(() => s.output().split("\n").find((line) => line.includes("TASK_AGENT_RESOURCES_UNAVAILABLE")), "unreadable Task record warning", 30_000);
    expect(s.output(), "the warning names the Task").toContain(agentRuns.rnTask);
    expect(warning).toBeTruthy();
    expect(await treeRunIds(s, agentRoot), "the run of the unreadable Task record is not in the tree").not.toContain(agentRuns.rn);
    for (const r of roots.slice(1)) expect(await treeRunIds(s, r), `${r.kind}: other runs load`).toContain(runs.get(r.kind)!.rn);
    await server.stop();

    await fs.writeFile(recordFile, bytes);
    server = await startServer(root);
    s = server;
    expect(s.output()).not.toContain("TASK_AGENT_RESOURCES_UNAVAILABLE");
    for (const r of roots) expect(await treeRunIds(s, r), `${r.kind}: the run of the temporary Task left open is back`).toContain(runs.get(r.kind)!.rn);
    await server.stop();
    server = null;
  }, 300_000);
});
