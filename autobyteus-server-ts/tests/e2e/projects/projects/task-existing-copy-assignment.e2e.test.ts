import "reflect-metadata";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { spawnSync } from "node:child_process";
import type { FastifyInstance } from "fastify";
import WebSocket from "ws";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { appConfigProvider } from "../../../../src/config/app-config-provider.js";
import { delegatedConversation } from "../../helpers/own-run-reads.js";
import { startStudioE2eRuntimeServer } from "../../helpers/studio-runtime-test-server.js";
import { sendE2eSendMessageCommand } from "../../helpers/websocket-command-helpers.js";
import { until } from "../../helpers/agy-runtime-error-fixture.js";
import { flattenE2eConfiguredAgentExecutions } from "../../helpers/team-run-metadata-helpers.js";
import { ProjectChangeMessageSchema } from "../../../../src/projects/changes/project-change-messages.js";
import { addedRowKeysPerChange, delegatedRunsTree, hasTreeSnapshot, isRunRowKey, removedRowKeysPerChange, treeSnapshotRunsOf } from "../../helpers/run-tree-delegated.js";

import { historyEntriesOfFrames } from "../../../helpers/history-entries.js";
// Follow-up Tasks to an existing copy (delegate-to-existing-copy AC-001..AC-010, AC-012, AC-013, AC-018, QR-001, QR-002)
// through the real Studio HTTP/WebSocket server, scoped MCP, Project/Task services, roots, exact delivery, publishers
// and the AGY runtime, for the standalone Agent, Agent Team and Agent Org roots. Only the external AGY CLI is scripted:
// a message containing `CALL_TOOL:{...}` makes that agent call the actual agent tool and reply `CALLED:<tool result>`;
// `CALL_TOOLS:[...]` makes it issue several calls at once (parallel tool calls in one turn) and reply `CALLED_ALL:[...]`.
// No provider inference. Every Task status change is the Manager's own update_task.
// A real backend restart around the assignment (AC-011), damaged Task data (only detected at load) and the rendered
// tree and board (REQ-008) are covered by `test:e2e:task-closure-tree` BR-012..BR-016.
const cli = process.env.ANTIGRAVITY_CLI_COMMAND ?? "";
const enabled = process.env.RUN_AGY_FAILURE_E2E === "1"
  && spawnSync(cli, ["--version"], { stdio: "ignore" }).status === 0;
const liveClaude = enabled && process.env.RUN_CLAUDE_E2E === "1"
  && spawnSync("claude", ["--version"], { stdio: "ignore" }).status === 0;
const suite = enabled ? describe : describe.skip;

type Frame = { type: string; payload: Record<string, any> };
type Kind = "agent" | "team" | "org";
type TaskNode = Record<string, any> & { startedAt: string };
const PROJECT_TOOLS = ["list_projects", "list_project_tasks", "get_project_task", "create_project", "update_project", "create_task", "update_task"];
const ROOT_FIELDS = "kind recipientAddress ingressAgentRunId teamRunId delegatingRun { kind runId } start startError { code message } closed status";

/**
 * The run a root's /manager delegates as: the root's own run for a standalone Agent or a Team (its members are parts of it);
 * for an Org, /manager's own unit run (Collaboration Model CM-3: "a delegation's delegating run is the unit run";
 * autobyteus-685 B-1).
 */
const delegatingRunOf = (kind: Kind, root: { rootId: string; managerRunId: string }) =>
  kind === "org" ? { kind: "agent", runId: root.managerRunId } : { kind: kind === "agent" ? "agent" : "agent_team", runId: root.rootId };
const segment = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
const keyOf = (ref: Record<string, any>) => ref.teamRunId ?? ref.team_run_id ? `team:${ref.teamRunId ?? ref.team_run_id}` : `agent:${ref.agentRunId ?? ref.agent_run_id}`;
const keys = (refs: readonly Record<string, any>[]) => refs.map(keyOf).sort();
const callTool = (name: string, args: object) => `CALL_TOOL:${JSON.stringify({ name, arguments: args })}`;
const callTools = (calls: Array<{ name: string; arguments: object; delayMs?: number }>) => `CALL_TOOLS:${JSON.stringify(calls)}`;
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const taskNodes = (tree: unknown): TaskNode[] => {
  const found: TaskNode[] = [];
  const visit = (value: unknown) => {
    if (Array.isArray(value)) { value.forEach(visit); return; }
    if (!value || typeof value !== "object") return;
    const record = value as Record<string, any>;
    const startedAt = record.startedAt ?? record.started_at;
    const agentRunId = record.agentRunId ?? record.agent_run_id;
    const teamRunId = record.teamRunId ?? record.team_run_id;
    if (typeof startedAt === "string" && (agentRunId || teamRunId)) {
      found.push({ ...(teamRunId ? { teamRunId } : { agentRunId }), address: record.address, startedAt,
        delegatorAgentRunId: record.delegatorAgentRunId ?? record.delegator_agent_run_id,
        members: (record.members ?? []).map((member: any) => ({ address: member.address,
          agentRunId: member.agentRunId ?? member.agent_run_id })).filter((member: any) => member.agentRunId) });
    }
    Object.values(record).forEach(visit);
  };
  visit(tree);
  return found;
};
/** Every string of a conversation that carries a scripted tool reply with the given prefix, in order. */
const repliesWith = (conversation: unknown, prefix: string): string[] => (Array.isArray(conversation) ? conversation : []).flatMap((entry) => {
  const strings: string[] = [];
  const visit = (value: unknown) => {
    if (typeof value === "string") { if (value.includes(prefix)) strings.push(value); return; }
    if (Array.isArray(value)) { value.forEach(visit); return; }
    if (value && typeof value === "object") Object.values(value).forEach(visit);
  };
  visit(entry);
  return strings.length ? [strings[0]!.slice(strings[0]!.indexOf(prefix) + prefix.length)] : [];
});
/** The structured tool result of one MCP call result (`structuredContent`, else its JSON text content). */
const resultOf = (raw: Record<string, any>): Record<string, any> => {
  if (raw.structuredContent && typeof raw.structuredContent === "object") return raw.structuredContent;
  const text = raw.content?.find?.((part: any) => part.type === "text")?.text;
  try { return JSON.parse(text); } catch { return { text: text ?? JSON.stringify(raw) }; }
};
/** Run IDs of the live scripted AGY processes (each AGY run works in `<memory>/…/<agentRunId>/agy-project`). */
const liveAgyRunIds = (): string[] => spawnSync("pgrep", ["-f", "agy-failure-cli"], { encoding: "utf8" }).stdout.trim().split("\n")
  .filter(Boolean).map((pid) => spawnSync("lsof", ["-a", "-d", "cwd", "-p", pid, "-Fn"], { encoding: "utf8" }).stdout)
  .map((out) => /([^/\n]+)\/agy-project\s*$/m.exec(out)?.[1] ?? "").filter(Boolean);
const processLive = (agentRunId: string) => liveAgyRunIds().includes(agentRunId);
const exactKeys = (value: Record<string, any>) => Object.keys(value).sort();

suite("Follow-up Tasks to an existing copy in every root (real HTTP/WS/scoped MCP, scripted AGY actor)", () => {
  let dataDir = "", workspace = "", app: FastifyInstance | undefined, url!: URL;
  const sockets: WebSocket[] = [];
  const active: Array<{ kind: Kind; rootId: string }> = [];
  const ids = { manager: "", worker: "", helper: "", peer: "", squad: "", team: "", org: "" };
  const names = { worker: "", helper: "", squad: "" };
  const savedEnv = new Map<string, string | undefined>();
  const evidence: Record<string, unknown> = {};
  const feedFrames: any[] = [];

  const graphql = async <T = any>(query: string, variables?: Record<string, unknown>): Promise<T> => {
    const response = await fetch(new URL("/graphql", url), { method: "POST",
      headers: { "content-type": "application/json" }, body: JSON.stringify({ query, variables }) });
    const body = await response.json() as { data?: T; errors?: unknown[] };
    if (!response.ok || !body.data || body.errors?.length) throw new Error(JSON.stringify(body.errors ?? body));
    return body.data;
  };
  /**
   * autobyteus-469 (a top run's tree is built from its open Tasks): a closed run leaves the root's tree once its stop is
   * confirmed, so a fresh snapshot lists it neither in the tree nor among the closed runs. Waits for that.
   */
  const leftTree = async (root: { snapshot: () => Promise<{ tree: unknown }> }, out: string[]) => {
    let last: unknown;
    await until(async () => {
      const s = await root.snapshot();
      const inTree = keys(taskNodes(s.tree));
      last = { inTree };
      return out.every((key) => !inTree.includes(key));
    }, `closed runs left the tree: ${out.join(", ")}`, 30_000).catch((error) => { throw new Error(`${error}: ${JSON.stringify(last)}`); });
  };
  const config = (overrides: Record<string, unknown> = {}) => ({ workspaceRootPath: workspace, llmModelIdentifier: "gemini-3.8-flash-low",
    llmConfig: null, autoExecuteTools: true, runtimeKind: "antigravity_cli", ...overrides });
  const agentDefinition = async (name: string, toolNames: string[]) => (await graphql(
    `mutation($input:CreateAgentDefinitionInput!){createAgentDefinition(input:$input){id}}`,
    { input: { name, role: "assistant", description: `${name} (existing-copy E2E)`, instructions: "Follow the user's request.", toolNames } },
  )).createAgentDefinition.id as string;
  const connect = async (route: string, id: string, ready: (frames: Frame[]) => boolean) => {
    const socket = new WebSocket(`ws://${url.host}/ws/${route}/${id}`);
    sockets.push(socket);
    const frames: Frame[] = [];
    socket.on("message", (raw: unknown) => frames.push(JSON.parse(String(raw))));
    await new Promise<void>((resolve, reject) => { socket.once("open", resolve); socket.once("error", reject); });
    await until(() => ready(frames), `${route} stream ready`);
    return { socket, frames };
  };
  const terminate = async (kind: Kind, rootId: string) => {
    const result = kind === "agent"
      ? (await graphql(`mutation($id:String!){terminateAgentRun(agentRunId:$id){success message}}`, { id: rootId })).terminateAgentRun
      : kind === "team"
        ? (await graphql(`mutation($id:String!){terminateAgentTeamRun(teamRunId:$id){success message}}`, { id: rootId })).terminateAgentTeamRun
        : (await graphql(`mutation($id:String!){terminateAgentOrgRun(agentOrgRunId:$id){success message}}`, { id: rootId })).terminateAgentOrgRun;
    expect(result.success, result.message).toBe(true);
    const index = active.findIndex((run) => run.rootId === rootId);
    if (index >= 0) active.splice(index, 1);
  };
  const createProject = async (label: string) => (await graphql(`mutation($input:CreateProjectInput!){createProject(input:$input){projectId}}`,
    { input: { name: `Existing copy ${label} ${randomUUID().slice(0, 8)}` } })).createProject.projectId as string;
  /** Each created Task's key: agent-facing texts and tool results name Project Tasks by key (REQ-018). */
  const keyOfTask = new Map<string, string>();
  const k = (taskId: string): string => keyOfTask.get(taskId)!;
  const createTask = async (projectId: string, description: string) => {
    const created = (await graphql(`mutation($input:CreateProjectTaskInput!){createProjectTask(input:$input){taskId taskKey}}`, { input: { projectId, title: description.split("\n")[0]!, description } })).createProjectTask;
    keyOfTask.set(created.taskId, created.taskKey);
    return created.taskId as string;
  };
  const tasksOf = async (projectId: string) => (await graphql(`query($id:String!){projectTasks(projectId:$id){taskId status root { ${ROOT_FIELDS} }}}`,
    { id: projectId })).projectTasks as Array<Record<string, any>>;
  const taskOf = async (projectId: string, taskId: string) => (await tasksOf(projectId)).find((task) => task.taskId === taskId)!;
  const taskDir = (projectId: string, taskId: string) => path.join(dataDir, "projects", encodeURIComponent(projectId), "tasks", encodeURIComponent(taskId));
  const resourcesFile = (projectId: string, taskId: string) => path.join(taskDir(projectId, taskId), "agent_run_resources.json");
  /** Every file under a Project's folder with its exact content: "nothing changes" means this map is identical. */
  const projectFiles = async (projectId: string): Promise<Record<string, string>> => {
    const root = path.join(dataDir, "projects", encodeURIComponent(projectId));
    const out: Record<string, string> = {};
    const walk = async (dir: string) => {
      for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) await walk(full); else out[path.relative(root, full)] = await fs.readFile(full, "utf8");
      }
    };
    await walk(root);
    return out;
  };
  /** The persisted entries of one copy in one Task file, in file order. */
  const entriesOf = async (projectId: string, taskId: string, key: string): Promise<Array<Record<string, any>>> => {
    const raw = await fs.readFile(resourcesFile(projectId, taskId), "utf8").catch(() => "");
    if (!raw) return [];
    return (JSON.parse(raw).agentRunResources as any[]).filter((entry) => keyOf(entry.agentRun) === key);
  };
  /** Open entries of one copy across every Task of the Project (QR-001: never more than one). */
  const openEntriesAcross = async (projectId: string, key: string) => {
    const tasksDir = path.join(dataDir, "projects", encodeURIComponent(projectId), "tasks");
    const open: string[] = [];
    for (const taskId of await fs.readdir(tasksDir)) {
      for (const entry of await entriesOf(projectId, decodeURIComponent(taskId), key)) if (entry.closedAt === null) open.push(decodeURIComponent(taskId));
    }
    return open;
  };

  beforeAll(async () => {
    dataDir = await fs.mkdtemp(path.join(os.tmpdir(), "task-existing-copy-e2e-"));
    workspace = path.join(dataDir, "workspace");
    await fs.mkdir(workspace);
    await fs.writeFile(path.join(dataDir, ".env"), "AUTOBYTEUS_SERVER_HOST=http://localhost:8000\nAPP_ENV=test\n");
    for (const key of ["AGY_FAKE_CASE", "AGY_FAKE_ARGV_LOG"]) savedEnv.set(key, process.env[key]);
    process.env["AGY_FAKE_CASE"] = "linked_skills";
    process.env["AGY_FAKE_ARGV_LOG"] = path.join(dataDir, "agy-argv.jsonl");
    appConfigProvider.config.setCustomAppDataDir(dataDir);
    const started = await startStudioE2eRuntimeServer();
    app = started.fastify; url = started.mainUrl;
    const suffix = randomUUID().slice(0, 6);
    names.worker = `EXC Worker ${suffix}`; names.helper = `EXC Helper ${suffix}`; names.squad = `EXC Squad ${suffix}`;
    ids.manager = await agentDefinition(`EXC Manager ${suffix}`, PROJECT_TOOLS);
    ids.worker = await agentDefinition(names.worker, []);
    ids.helper = await agentDefinition(names.helper, []);
    // The Team root's configured teammate (a non-assigner); an outside Agent is delegated by its catalog address instead.
    ids.peer = await agentDefinition(`EXC Peer ${suffix}`, []);
    ids.squad = (await graphql(`mutation($input:CreateAgentTeamDefinitionInput!){createAgentTeamDefinition(input:$input){id}}`,
      { input: { name: names.squad, description: "Task Team", instructions: "Follow requests.", coordinatorMemberName: "lead",
        nodes: [{ memberName: "lead", ref: ids.worker, refScope: "SHARED" }, { memberName: "mate", ref: ids.worker, refScope: "SHARED" }] } },
    )).createAgentTeamDefinition.id;
    ids.team = (await graphql(`mutation($input:CreateAgentTeamDefinitionInput!){createAgentTeamDefinition(input:$input){id}}`,
      { input: { name: `EXC Team ${suffix}`, description: "Team root", instructions: "Follow requests.", coordinatorMemberName: "manager",
        nodes: [{ memberName: "manager", ref: ids.manager, refScope: "SHARED" }, { memberName: "worker", ref: ids.peer, refScope: "SHARED" }] } },
    )).createAgentTeamDefinition.id;
    ids.org = (await graphql(`mutation($input:CreateAgentOrgDefinitionInput!){createAgentOrgDefinition(input:$input){id}}`,
      { input: { name: `EXC Org ${suffix}`, description: "Org root", instructions: "Follow requests.", handoffs: [], members: [
        { memberName: "manager", ref: ids.manager, refType: "AGENT", refScope: "SHARED" },
        { memberName: "worker", ref: ids.worker, refType: "AGENT", refScope: "SHARED" },
        { memberName: "helper", ref: ids.helper, refType: "AGENT", refScope: "SHARED" },
        { memberName: "squad", ref: ids.squad, refType: "AGENT_TEAM", refScope: "SHARED" }] } },
    )).createAgentOrgDefinition.id;
    // The per-node Projects feed (the live board): every frame of the run must match the strict server schema.
    const feed = new WebSocket(`ws://${url.host}/ws/projects`);
    sockets.push(feed);
    feed.on("message", (raw: unknown) => feedFrames.push(JSON.parse(String(raw))));
    await new Promise<void>((resolve, reject) => { feed.once("open", resolve); feed.once("error", reject); });
    await until(() => feedFrames.some((f) => f.type === "connected"), "projects feed connected");
  }, 120000);

  afterAll(async () => {
    const errors: string[] = [];
    const invalidFeedFrames = feedFrames.filter((frame) => !ProjectChangeMessageSchema.safeParse(frame).success);
    for (const socket of sockets) socket.terminate();
    for (const run of [...active]) await terminate(run.kind, run.rootId).catch((error) => errors.push(String(error)));
    if (app) await app.close();
    const leftover = liveAgyRunIds().filter((runId) => JSON.stringify(evidence).includes(runId));
    if (dataDir) await fs.rm(dataDir, { recursive: true, force: true });
    for (const [key, value] of savedEnv) { if (value === undefined) delete process.env[key]; else process.env[key] = value; }
    const dir = process.env["TASK_EXISTING_COPY_E2E_EVIDENCE_DIR"];
    if (dir) {
      await fs.mkdir(dir, { recursive: true });
      await fs.writeFile(path.join(dir, "task-existing-copy-assignment.json"), `${JSON.stringify({ ...evidence,
        feed: { frames: feedFrames.length, invalid: invalidFeedFrames.length },
        cleanup: { dataRemoved: await fs.access(dataDir).then(() => false, () => true), serverClosed: !app?.server.listening,
          remainingRoots: active.length, leftoverProcesses: leftover, errors } }, null, 2)}\n`);
    }
    expect(errors, "owned cleanup").toEqual([]);
    expect(invalidFeedFrames, JSON.stringify(invalidFeedFrames).slice(0, 2000)).toEqual([]);
  }, 120000);

  /** A root of one kind with the Manager, its channels and readers of its view. */
  const startRoot = async (kind: Kind, memberOverrides: Record<string, Record<string, unknown>> = {}, orgAgentOverrides: unknown[] = []) => {
    let rootId: string, managerRunId: string;
    const members: Record<string, string> = {};
    if (kind === "agent") {
      const created = (await graphql(`mutation($input:CreateAgentRunInput!){createAgentRun(input:$input){success message runId}}`,
        { input: { agentDefinitionId: ids.manager, ...config() } })).createAgentRun;
      expect(created.success, created.message).toBe(true);
      rootId = managerRunId = created.runId;
    } else if (kind === "team") {
      const created = (await graphql(`mutation($input:CreateAgentTeamRunInput!){createAgentTeamRun(input:$input){success message teamRunId}}`,
        { input: { teamDefinitionId: ids.team, teamConfigs: [{ teamAddress: "/", ...config() }], memberConfigs: ["manager", "worker"]
          .map((member) => ({ memberAddress: `/${member}`, agentDefinitionId: member === "worker" ? ids.peer : (ids as any)[member], ...config(memberOverrides[`/${member}`]) })) } })).createAgentTeamRun;
      expect(created.success, created.message).toBe(true);
      rootId = created.teamRunId;
      const tree = (await graphql(`query($id:String!){getTeamRunResumeConfig(teamRunId:$id){executionTree}}`, { id: rootId })).getTeamRunResumeConfig.executionTree;
      for (const member of flattenE2eConfiguredAgentExecutions(tree)) members[member.memberAddress] = member.agentRunId;
      managerRunId = members["/manager"]!;
    } else {
      const created = (await graphql(`mutation($input:CreateAgentOrgRunInput!){createAgentOrgRun(input:$input){success message agentOrgRunId}}`,
        { input: { agentOrgDefinitionId: ids.org, rootConfiguration: config(), agentOverrides: orgAgentOverrides, teamOverrides: [] } })).createAgentOrgRun;
      expect(created.success, created.message).toBe(true);
      rootId = created.agentOrgRunId;
      const tree = (await graphql(`query($id:String!){getAgentOrgRunConfig(orgRunId:$id){executionTree}}`, { id: rootId })).getAgentOrgRunConfig.executionTree;
      for (const member of tree.rootOrg.members as any[]) if (member.agentRunId) members[member.address] = member.agentRunId;
      managerRunId = members["/manager"]!;
    }
    active.push({ kind, rootId });
    expect(managerRunId).toBeTruthy();

    const viewRoute = kind === "agent" ? "agent-collaboration" : kind === "team" ? "agent-team" : "agent-org";
    const isSnapshot = (frame: Frame) => frame.type === (kind === "team" ? "TEAM_EXECUTION_VIEW_SNAPSHOT" : "ROOT_EXECUTION_VIEW_SNAPSHOT");
    const inputChannel = kind === "agent" ? await connect("agent", rootId, (frames) => frames.some((f) => f.type === "CONNECTED")) : null;
    // autobyteus-461 SR-084: the view's tree follows its own snapshot as RUN_TREE_SNAPSHOT.
    const openView = () => connect(viewRoute, rootId, (frames) => frames.some(isSnapshot) && hasTreeSnapshot(frames));
    // One long-lived view socket collects every live frame of the root (closures and reopenings); snapshots use their own.
    const live = await openView();
    const sendTo = (agentRunId: string, content: string) => {
      if (kind === "org") live.socket.send(JSON.stringify({ type: "SEND_MESSAGE", payload: {
        root_subject_kind: "agent_org", root_run_id: rootId, target_agent_run_id: agentRunId,
        command_id: randomUUID(), message_id: randomUUID(), dedupe_key: randomUUID(), content, context_file_paths: [], image_urls: [] } }));
      else sendE2eSendMessageCommand(kind === "agent" ? inputChannel!.socket : live.socket, { agent_run_id: agentRunId, content });
    };
    const snapshot = async () => {
      const view = await openView();
      view.socket.close();
      // The delegated runs in the view's tree snapshot (SR-084; no closed list: a closed Task's stopped runs leave the tree).
      return { tree: treeSnapshotRunsOf(view.frames) };
    };
    // autobyteus-461 SR-084: the root's delegated runs at every depth, from its tree (its view carries its own parts only).
    const liveTree = async () => delegatedRunsTree(graphql, kind, rootId);
    const conversationOf = async (agentRunId: string, address: string) => {
      // A run this root (or one of its runs) delegated to is read by its own run (autobyteus-461 rule 2).
      const ownRead = await delegatedConversation(graphql, path.join(dataDir, "memory"), rootId, agentRunId);
      if (ownRead) return ownRead;
      if (kind === "agent" && agentRunId === rootId) return historyEntriesOfFrames((await graphql(`query($id:String!){getRunProjection: agentRunHistoryPage(agentRunId: $id) { conversation: frames }}`,
        { id: agentRunId })).getRunProjection?.conversation ?? []);
      // An agent root has no other agent of its own: the runs it delegated to are read by their own run (above).
      if (kind === "agent") throw new Error(`agent root ${rootId}: ${agentRunId} is neither the root nor a run it delegated to`);
      if (kind === "team") return historyEntriesOfFrames((await graphql(`query($id:String!,$a:String!){getTeamMemberRunProjection: agentRunHistoryPage(agentRunId: $a, root: { kind: "agent_team", runId: $id }) { conversation: frames }}`,
        { id: rootId, a: agentRunId })).getTeamMemberRunProjection?.conversation ?? []);
      return historyEntriesOfFrames((await graphql(`query($id:String!,$a:String!){getAgentOrgMemberRunProjection: agentRunHistoryPage(agentRunId: $a, root: { kind: "agent_org", runId: $id }) { conversation: frames }}`,
        { id: rootId, a: agentRunId, m: address })).getAgentOrgMemberRunProjection?.conversation ?? []);
    };
    /** Sends one scripted message to an agent of the root and returns its next reply with the prefix, parsed. */
    const agentReply = async (agentRunId: string, address: string, content: string, prefix: string) => {
      const before = repliesWith(await conversationOf(agentRunId, address), prefix).length;
      sendTo(agentRunId, content);
      let results: string[] = [];
      await until(async () => { results = repliesWith(await conversationOf(agentRunId, address), prefix); return results.length > before; },
        `${prefix} reply of ${address} for ${content.slice(0, 120)}`, 90_000);
      return JSON.parse(results[before]!);
    };
    const agentCalls = async (agentRunId: string, address: string, content: string) => resultOf(await agentReply(agentRunId, address, content, "CALLED:"));
    const managerAddress = kind === "agent" ? "/" : "/manager";
    const managerCalls = (content: string) => agentCalls(managerRunId, managerAddress, content);
    /** One Manager turn with parallel tool calls: the results in call order. */
    const managerCallsAtOnce = async (calls: Array<{ name: string; arguments: object; delayMs?: number }>) =>
      ((await agentReply(managerRunId, managerAddress, callTools(calls), "CALLED_ALL:")) as Record<string, any>[]).map(resultOf);
    const waitForNodes = async (label: string, predicate: (nodes: TaskNode[]) => boolean) => {
      let nodes: TaskNode[] = [];
      await until(async () => { nodes = taskNodes(await liveTree()); return predicate(nodes); }, label, 60_000)
        .catch((error) => { throw new Error(`${error.message}; nodes=${JSON.stringify(nodes).slice(0, 2000)}`); });
      return nodes;
    };
    // autobyteus-461 SR-084: closures and reopenings as the open view sees them, in its tree changes. A closed Task's copy leaves
    // the tree (its row removed); a reopened one comes back (its row added again). Row keys are `agent:<id>` / `team:<id>`.
    /** Keys of the copies whose rows the tree changes since a mark removed. */
    const closedSince = (from: number) => removedRowKeysPerChange(live.frames.slice(from)).flat().filter(isRunRowKey).sort();
    /** Per tree change since a mark, the copies that came back (added again after an earlier removal on this view). */
    const reopenedSince = (from: number) => live.frames.slice(from).flatMap((frame, offset) => {
      const added = addedRowKeysPerChange([frame]).flat().filter(isRunRowKey);
      const removedBefore = new Set(removedRowKeysPerChange(live.frames.slice(0, from + offset)).flat());
      const back = added.filter((key) => removedBefore.has(key)).sort();
      return back.length ? [back] : [];
    });
    const mark = () => live.frames.length;
    const close = () => { live.socket.close(); inputChannel?.socket.close(); };
    return { kind, rootId, managerRunId, members, managerAddress, sendTo, snapshot, liveTree, conversationOf, agentCalls, managerCalls,
      managerCallsAtOnce, waitForNodes, closedSince, reopenedSince, mark, close };
  };
  type Root = Awaited<ReturnType<typeof startRoot>>;

  /** The launches of one agent run since a mark of the AGY argv log: whether each resumed a saved conversation. */
  const launchesOf = async (agentRunId: string, from: number) => (await fs.readFile(process.env["AGY_FAKE_ARGV_LOG"]!, "utf8")).trim().split("\n")
    .slice(from).map((line) => JSON.parse(line) as { argv: string[]; cwd: string })
    .filter((entry) => entry.cwd.endsWith(`/${agentRunId}/agy-project`))
    .map((entry) => ({ resumed: entry.argv.includes("--conversation"), conversation: entry.argv.includes("--conversation") ? entry.argv[entry.argv.indexOf("--conversation") + 1] : null }));
  const argvMark = async () => (await fs.readFile(process.env["AGY_FAKE_ARGV_LOG"]!, "utf8").catch(() => "")).trim().split("\n").filter(Boolean).length;
  const feedMark = () => feedFrames.length;
  const feedRootOf = (taskId: string, from: number) => feedFrames.slice(from).filter((f) => f.type === "task_upserted" && f.task.taskId === taskId).map((f) => f.task.root);

  /** A Team copy: its IDs, its coordinator's address and its members, as the root's tree shows them. */
  const teamCopyOf = async (root: Root, teamRunId: string) => {
    const node = (await root.waitForNodes("Team copy in the tree", (nodes) => nodes.some((n) => n.teamRunId === teamRunId))).find((n) => n.teamRunId === teamRunId)!;
    return node;
  };

  /**
   * One root kind, the whole feature: explicit IDs (AC-001), a second Task while the first is open (task-agent-several-tasks AC-001, AC-003, AC-004; it replaces the removed busy refusal), the AC-008 identity refusals, a
   * non-assigner (AC-007, QR-002), AC-009 Task refusals, the Team copy given Task B by its team run ID (AC-002) and the
   * Agent copy given Task D by its agent run ID (AC-003), repeated DONE/CANCELLED of the earlier Task never stopping it
   * (AC-004), DONE of the new Task stopping it (AC-005), the reopen hint (AC-010), the A → B → A return (AC-018), the
   * assignment views (AC-013) and the team-run-ID message refusal (AC-012).
   */
  const rootScenario = async (kind: Kind) => {
    const record: Record<string, unknown> = {};
    const projectId = await createProject(kind);
    const squadAddress = kind === "org" ? "/squad" : `/${segment(names.squad)}`;
    // A Team-root member is not delegable by its own Team (collaboration-model-contract): the Team root delegates by catalog address, as the Agent root does; an Org keeps its sibling units.
    const workerAddress = kind !== "org" ? `/${segment(names.worker)}` : "/worker";
    const helperAddress = kind !== "org" ? `/${segment(names.helper)}` : "/helper";
    const taskA = await createTask(projectId, "Review the release checklist.");
    const taskB = await createTask(projectId, "Clean up the checklist wording you proposed.");
    // Task C's worker sub-delegates to the helper (sub-work of Task C).
    const taskC = await createTask(projectId, callTool("delegate_task", { recipient_address: helperAddress, description: "Reply OK." }));
    const taskD = await createTask(projectId, "Follow up on the notes you drafted.");
    // task-agent-several-tasks: a further Task for the Team copy while Task A is still open.
    const taskE = await createTask(projectId, "Prepare the release announcement.");
    const root = await startRoot(kind);
    const filesNow = () => projectFiles(projectId);

    // AC-001: explicit IDs at the wire for a Team copy and an Agent copy.
    const delegatedA = await root.managerCalls(callTool("delegate_task", { recipient_address: squadAddress, task_id: taskA }));
    expect(exactKeys(delegatedA), JSON.stringify(delegatedA)).toEqual(["delegated", "launches", "target_kind", "target_team_coordinator_agent_run_id", "target_team_run_id"]);
    expect(delegatedA.launches).toEqual(expect.arrayContaining(["lead", "mate"].map(name =>
      expect.objectContaining({ name, runtime: "antigravity_cli", model: config().llmModelIdentifier }))));
    expect(delegatedA).toMatchObject({ delegated: true, target_kind: "team" });
    const team = delegatedA.target_team_run_id as string;
    const coordinator = delegatedA.target_team_coordinator_agent_run_id as string;
    const teamKey = `team:${team}`;
    const teamNode = await teamCopyOf(root, team);
    const coordinatorAddress = teamNode.members.find((member: any) => member.agentRunId === coordinator)!.address as string;
    const mate = teamNode.members.find((member: any) => member.agentRunId !== coordinator)!.agentRunId as string;
    const teamMembers = teamNode.members.map((member: any) => member.agentRunId).sort();
    const delegatedC = await root.managerCalls(callTool("delegate_task", { recipient_address: workerAddress, task_id: taskC }));
    expect(exactKeys(delegatedC), JSON.stringify(delegatedC)).toEqual(["delegated", "launches", "target_agent_run_id", "target_kind"]);
    expect(delegatedC.launches).toMatchObject([{ runtime: "antigravity_cli", model: config().llmModelIdentifier }]);
    expect(delegatedC).toMatchObject({ delegated: true, target_kind: "agent" });
    const worker = delegatedC.target_agent_run_id as string;
    const cNodes = await root.waitForNodes("Task C worker and its sub-work", (nodes) => nodes.some((n) => n.agentRunId === worker)
      && nodes.some((n) => n.agentRunId && n.agentRunId !== worker && n.delegatorAgentRunId === worker));
    const workerNode = cNodes.find((n) => n.agentRunId === worker)!;
    const subWork = cNodes.find((n) => n.agentRunId && n.delegatorAgentRunId === worker)!.agentRunId as string;
    record.delegations = { delegatedA, delegatedC, coordinatorAddress, mate, subWork };

    // Earlier conversation of both copies, to be continued by the new Tasks.
    await root.managerCalls(callTool("send_message_to", { target_agent_run_id: coordinator, content: `Checklist notes. Marker PRE-A-${kind}.` }));
    await until(async () => JSON.stringify(await root.conversationOf(coordinator, coordinatorAddress)).includes(`PRE-A-${kind}`), "coordinator got the Task A message", 60_000);
    await root.managerCalls(callTool("send_message_to", { target_agent_run_id: worker, content: `Draft notes. Marker PRE-C-${kind}.` }));
    await until(async () => JSON.stringify(await root.conversationOf(worker, workerNode.address)).includes(`PRE-C-${kind}`), "worker got the Task C message", 60_000);

    // task-agent-several-tasks AC-001 (replaces the removed "still works on" refusal): while Task A is open (IN_PROGRESS), Task E
    // goes to the same Team copy by its team run ID. The coordinator receives E naming A as still open; both Tasks show the copy.
    let files = await filesNow();
    let from = root.mark();
    await root.managerCalls(callTool("update_task", { task_id: taskA, status: "IN_PROGRESS" }));
    const assignedE = await root.managerCalls(callTool("delegate_task", { target_team_run_id: team, task_id: taskE }));
    expect(assignedE).toEqual({ delegated: true, target_kind: "team", target_team_run_id: team, target_team_coordinator_agent_run_id: coordinator });
    let eConversation = "";
    await until(async () => (eConversation = JSON.stringify(await root.conversationOf(coordinator, coordinatorAddress))).includes(`New Task assigned to you: ${k(taskE)}`),
      "coordinator received Task E", 60_000);
    expect(eConversation).toContain(`New Task assigned to you: ${k(taskE)}. Your Task ${k(taskA)} is still open; name the Task key in each report.`);
    expect(eConversation).toContain("Prepare the release announcement.");
    for (const taskId of [taskA, taskE]) {
      await until(async () => (await taskOf(projectId, taskId)).root?.closed === false, `${k(taskId)} root is the live copy`, 30_000);
      expect((await taskOf(projectId, taskId)).root).toMatchObject({ kind: "team", teamRunId: team, ingressAgentRunId: coordinator, closed: false });
    }
    expect((await openEntriesAcross(projectId, teamKey)).sort()).toEqual([taskA, taskE].sort());
    expect(processLive(coordinator)).toBe(true);
    // AC-001 alternate: E is already open on this copy: refused, nothing changes.
    files = await filesNow();
    const alreadyE = await root.managerCalls(callTool("delegate_task", { target_team_run_id: team, task_id: taskE }));
    expect(alreadyE).toMatchObject({ delegated: false });
    expect(alreadyE.message).toMatch(/already works on this Task/);
    expect(await filesNow()).toEqual(files);
    // AC-003: E DONE leaves the copy running (no closure, process live) and it still takes Task A's messages.
    from = root.mark();
    await root.managerCalls(callTool("update_task", { task_id: taskE, status: "DONE" }));
    await sleep(2_000);
    expect(root.closedSince(from)).not.toContain(teamKey);
    expect(processLive(coordinator)).toBe(true);
    const duringA = await root.managerCalls(callTool("send_message_to", { target_agent_run_id: coordinator, content: `Still on A? Marker STILL-A-${kind}.` }));
    expect(duringA).toMatchObject({ accepted: true });
    await until(async () => JSON.stringify(await root.conversationOf(coordinator, coordinatorAddress)).includes(`STILL-A-${kind}`), "coordinator got the Task A message after E DONE", 60_000);
    expect((await entriesOf(projectId, taskE, teamKey))[0]!.closedAt).toEqual(expect.any(String));
    expect(await openEntriesAcross(projectId, teamKey)).toEqual([taskA]);
    record.severalTasks = { assignedE, alreadyE, duringA, eMessage: `New Task assigned to you: ${k(taskE)}. Your Task ${k(taskA)} is still open; name the Task key in each report.` };

    // AC-004: Task A DONE, the copy's last open Task: the Team copy closes once and its coordinator process stops.
    from = root.mark();
    await root.managerCalls(callTool("update_task", { task_id: taskA, status: "DONE" }));
    await until(() => root.closedSince(from).includes(teamKey), "closure of the Team copy at Task A DONE", 60_000);
    await until(() => !processLive(coordinator), "coordinator process stopped at Task A DONE", 30_000);
    await sleep(2_000);
    expect(root.closedSince(from).filter((key) => key === teamKey)).toHaveLength(1);
    const aEntryAtDone = await entriesOf(projectId, taskA, teamKey);
    expect(aEntryAtDone).toHaveLength(1);
    expect(aEntryAtDone[0]!.closedAt).toEqual(expect.any(String));

    // AC-008: identities that are not this kind of copy, or not a copy of this run: specific refusals; nothing changes.
    files = await filesNow(); from = root.mark();
    const idRefusals = {
      coordinatorAsAgent: await root.managerCalls(callTool("delegate_task", { target_agent_run_id: coordinator, task_id: taskB })),
      memberAsAgent: await root.managerCalls(callTool("delegate_task", { target_agent_run_id: mate, task_id: taskB })),
      teamRunAsAgent: await root.managerCalls(callTool("delegate_task", { target_agent_run_id: team, task_id: taskB })),
      agentAsTeam: await root.managerCalls(callTool("delegate_task", { target_team_run_id: worker, task_id: taskB })),
      subWork: await root.managerCalls(callTool("delegate_task", { target_agent_run_id: subWork, task_id: taskB })),
      unknown: await root.managerCalls(callTool("delegate_task", { target_team_run_id: `team_${randomUUID()}`, task_id: taskB })),
      bothIds: await root.managerCalls(callTool("delegate_task", { target_team_run_id: team, target_agent_run_id: coordinator, task_id: taskB })),
      withAddress: await root.managerCalls(callTool("delegate_task", { target_team_run_id: team, recipient_address: squadAddress, task_id: taskB })),
      noTaskId: await root.managerCalls(callTool("delegate_task", { target_team_run_id: team, description: "Do B." })),
    };
    expect(idRefusals.coordinatorAsAgent).toEqual({ delegated: false,
      message: `${coordinator} is the coordinator of task agent team ${team}; use target_team_run_id "${team}".` });
    // autobyteus-469 DEC-006: the Team copy left the tree at Task A DONE, and its Task record names only its coordinator,
    // so a member's run ID is not one of this run's task agents.
    expect(idRefusals.memberAsAgent).toEqual({ delegated: false, message: `${mate} is not one of your task agents. `
      + "Use a run id that delegate_task returned to you, or delegate to a new task agent with recipient_address." });
    expect(idRefusals.teamRunAsAgent).toEqual({ delegated: false, message: `${team} is a task agent team's run id; use target_team_run_id "${team}".` });
    expect(idRefusals.agentAsTeam).toEqual({ delegated: false, message: `${worker} is a task agent's run id; use target_agent_run_id "${worker}".` });
    expect(idRefusals.subWork).toMatchObject({ delegated: false });
    expect(idRefusals.subWork.message).toMatch(/works on part of another agent's Task, so you can't give it a Task/);
    expect(idRefusals.unknown).toMatchObject({ delegated: false });
    expect(idRefusals.unknown.message).toMatch(/is not one of your task agents/);
    for (const invalid of [idRefusals.bothIds, idRefusals.withAddress, idRefusals.noTaskId]) {
      expect(invalid.delegated ?? false, JSON.stringify(invalid)).toBe(false);
      expect(JSON.stringify(invalid)).not.toMatch(/target_team_coordinator_agent_run_id/);
    }
    expect(await filesNow()).toEqual(files);
    expect(root.reopenedSince(from)).toEqual([]);
    expect(processLive(coordinator)).toBe(false);
    record.idRefusals = idRefusals;

    // AC-007 / QR-002: a sender that did not make the copy's most recent assignment cannot give it a new Task. In a Team
    // or Org root a configured teammate; in a standalone Agent root the other senders are Task copies (refused as owned).
    let nonAssigner: Record<string, any>;
    if (kind === "agent") {
      // A copy whose own work is that call (its delegated description), as a Task copy would issue it.
      const probe = await root.managerCalls(callTool("delegate_task", { recipient_address: workerAddress,
        description: callTool("delegate_task", { target_team_run_id: team, task_id: taskB }) }));
      const probeNode = (await root.waitForNodes("non-assigner copy", (nodes) => nodes.some((n) => n.agentRunId === probe.target_agent_run_id)))
        .find((n) => n.agentRunId === probe.target_agent_run_id)!;
      let results: string[] = [];
      await until(async () => { results = repliesWith(await root.conversationOf(probeNode.agentRunId, probeNode.address), "CALLED:"); return results.length >= 1; },
        "non-assigner copy's delegate result", 60_000);
      nonAssigner = resultOf(JSON.parse(results[0]!));
      expect(nonAssigner).toEqual({ delegated: false, message: "You are a task agent, so you can't use task_id. Delegate with a description instead; that work is part of your Task." });
    } else {
      const teammate = kind === "team" ? "/worker" : "/helper";
      nonAssigner = await root.agentCalls(root.members[teammate]!, teammate, callTool("delegate_task", { target_team_run_id: team, task_id: taskB }));
      // A Team's members are parts of one run, so a teammate of the assigner is told only the assigner can. An Org's units are
      // runs of their own and the delegating run is the unit run (Collaboration Model CM-3; § 1 "Assigner"), so the copy is not
      // one of /helper's run's task agents at all (autobyteus-685 B-1).
      expect(nonAssigner).toEqual(kind === "team"
        ? { delegated: false, message: "Only the agent that gave this task agent its most recent Task can give it a new one. "
          + `Delegate Task ${k(taskB)} to a new task agent with recipient_address instead.` }
        : { delegated: false, message: `${team} is not one of your task agents. Use a run id that delegate_task returned to you, or delegate to a new task agent with recipient_address.` });
    }
    expect(await filesNow()).toEqual(files);
    expect(root.reopenedSince(from)).toEqual([]);
    record.nonAssigner = nonAssigner;

    // AC-009: Task B DONE, then CANCELLED, and an unknown Task: refused; nothing changes.
    await root.managerCalls(callTool("update_task", { task_id: taskB, status: "DONE" }));
    files = await filesNow();
    const bDone = await root.managerCalls(callTool("delegate_task", { target_team_run_id: team, task_id: taskB }));
    await root.managerCalls(callTool("update_task", { task_id: taskB, status: "CANCELLED" }));
    files = await filesNow();
    const bCancelled = await root.managerCalls(callTool("delegate_task", { target_team_run_id: team, task_id: taskB }));
    const unknownTask = await root.managerCalls(callTool("delegate_task", { target_team_run_id: team, task_id: `project_task_${randomUUID()}` }));
    expect(bDone).toMatchObject({ delegated: false });
    expect(bDone.message).toMatch(/DONE/);
    expect(bCancelled).toMatchObject({ delegated: false });
    expect(bCancelled.message).toMatch(/CANCELLED/);
    expect(unknownTask).toMatchObject({ delegated: false });
    expect(unknownTask.message).toMatch(/must identify exactly one current node-local Task \(found 0\)/);
    expect(await filesNow()).toEqual(files);
    expect(root.reopenedSince(from)).toEqual([]);
    await root.managerCalls(callTool("update_task", { task_id: taskB, status: "TODO" }));
    record.taskRefusals = { bDone, bCancelled, unknownTask };

    // AC-002: Task B given to the Team copy by its team run ID: same IDs back; the copy is reopened, restored with its
    // saved conversation and receives B from the Manager; B's root is the copy; Task A and its file are untouched.
    const aFileAtDone = await fs.readFile(resourcesFile(projectId, taskA), "utf8");
    const aTaskAtDone = await fs.readFile(path.join(taskDir(projectId, taskA), "task.json"), "utf8");
    from = root.mark();
    let argvFrom = await argvMark();
    let feedFrom = feedMark();
    const assignedB = await root.managerCalls(callTool("delegate_task", { target_team_run_id: team, task_id: taskB }));
    expect(assignedB).toEqual({ delegated: true, target_kind: "team", target_team_run_id: team, target_team_coordinator_agent_run_id: coordinator });
    expect(root.reopenedSince(from)).toEqual([[teamKey]]);
    let coordinatorConversation = "";
    await until(async () => { coordinatorConversation = JSON.stringify(await root.conversationOf(coordinator, coordinatorAddress));
      return coordinatorConversation.includes(`New Task assigned to you: ${k(taskB)}`)
        && coordinatorConversation.lastIndexOf("OK") > coordinatorConversation.indexOf(`New Task assigned to you: ${k(taskB)}`); },
    "coordinator answered Task B", 60_000);
    expect(coordinatorConversation.indexOf(`PRE-A-${kind}`)).toBeGreaterThan(-1);
    expect(coordinatorConversation.indexOf(`PRE-A-${kind}`)).toBeLessThan(coordinatorConversation.indexOf(`New Task assigned to you: ${k(taskB)}`));
    expect(coordinatorConversation).toContain("Clean up the checklist wording you proposed.");
    const resumedB = await launchesOf(coordinator, argvFrom);
    expect(resumedB, JSON.stringify(resumedB)).toEqual([{ resumed: true, conversation: expect.any(String) }]);
    expect(processLive(coordinator)).toBe(true);
    const afterB = await root.snapshot();
    const teamAfterB = taskNodes(afterB.tree).filter((n) => n.teamRunId === team);
    expect(teamAfterB).toHaveLength(1);
    expect(teamAfterB[0]!.members.map((member: any) => member.agentRunId).sort()).toEqual(teamMembers);
    // The board (GraphQL snapshot and the live feed): B's root is the copy, live; A stays DONE with that copy closed.
    let bTask: Record<string, any> = {};
    await until(async () => { bTask = await taskOf(projectId, taskB); return bTask.root?.start === "started" && ["idle", "running"].includes(bTask.root?.status); },
      "Task B root live", 30_000);
    expect(bTask.root).toMatchObject({ kind: "team", teamRunId: team, ingressAgentRunId: coordinator, recipientAddress: squadAddress, closed: false, startError: null });
    const aTask = await taskOf(projectId, taskA);
    expect(aTask.status).toBe("DONE");
    expect(aTask.root).toMatchObject({ kind: "team", teamRunId: team, closed: true, status: "offline" });
    await until(() => feedRootOf(taskB, feedFrom).some((r) => r?.teamRunId === team && r?.closed === false && ["idle", "running"].includes(r?.status)),
      "feed: Task B root is the live copy", 30_000);
    expect(await fs.readFile(resourcesFile(projectId, taskA), "utf8")).toBe(aFileAtDone);
    expect(await fs.readFile(path.join(taskDir(projectId, taskA), "task.json"), "utf8")).toBe(aTaskAtDone);
    const bEntries = await entriesOf(projectId, taskB, teamKey);
    // The stored entry names its delegator one hop (contract §3.1).
    expect(bEntries).toEqual([expect.objectContaining({ role: "assigned", delegatedFrom: { delegatingRun: delegatingRunOf(kind, root), delegatorAgentRunId: root.managerRunId }, recipientAddress: squadAddress,
      start: "started", closedAt: null, agentRun: { kind: "team", teamRunId: team, coordinatorAgentRunId: coordinator } })]);
    record.assignedB = { assignedB, resumedB, bRoot: bTask.root, aRoot: aTask.root };

    // AC-012 (same-root sender): a team run ID is not a send_message_to target; the message names the coordinator.
    const toTeamRun = await root.managerCalls(callTool("send_message_to", { target_agent_run_id: team, content: "Hello team?" }));
    expect(toTeamRun).toMatchObject({ accepted: false, code: "TARGET_IS_TEAM_RUN",
      message: `${team} is a task agent team's run id, and send_message_to talks with agents. To talk with the team, use its coordinator's run id: ${coordinator}.` });
    const toCoordinator = await root.managerCalls(callTool("send_message_to", { target_agent_run_id: coordinator, content: "B status?" }));
    expect(toCoordinator).toMatchObject({ accepted: true, target_agent_run_id: coordinator });
    expect(toCoordinator.message).not.toMatch(/reactivated/);
    record.messaging = { toTeamRun, toCoordinator };

    // AC-004: DONE, CANCELLED and DONE again of Task A never stop or hide the copy that now works on Task B.
    const coordinatorLaunchesBefore = (await launchesOf(coordinator, 0)).length;
    const repeated: unknown[] = [];
    for (const status of ["DONE", "CANCELLED", "DONE"] as const) {
      from = root.mark();
      const ack = await root.managerCalls(callTool("update_task", { task_id: taskA, status }));
      expect(ack).toMatchObject({ task: { taskId: k(taskA), status } });
      await sleep(2_000);
      expect(root.closedSince(from), `closure frames after Task A ${status}`).not.toContain(teamKey);
      expect(processLive(coordinator), `coordinator process after Task A ${status}`).toBe(true);
      expect(keys(taskNodes((await root.snapshot()).tree)), `the Team copy stays in the tree after Task A ${status}`).toContain(teamKey);
      expect(await fs.readFile(resourcesFile(projectId, taskA), "utf8")).toBe(aFileAtDone);
      repeated.push({ status, ack, closedKeys: root.closedSince(from) });
    }
    expect((await launchesOf(coordinator, 0)).length).toBe(coordinatorLaunchesBefore);
    const stillOpen = await root.managerCalls(callTool("send_message_to", { target_agent_run_id: coordinator, content: "Still on B? Marker STILL-B." }));
    expect(stillOpen).toMatchObject({ accepted: true });
    expect(stillOpen.message).not.toMatch(/reactivated/);
    expect((await taskOf(projectId, taskB)).root).toMatchObject({ teamRunId: team, closed: false });
    record.repeatedCloseOfA = repeated;

    // AC-013: list_project_tasks names every copy for what it is (open assignments only, autobyteus-260 REQ-007);
    // get_project_task lists Task A's copy under closedAssignments (REQ-014).
    const listed = await root.managerCalls(callTool("list_project_tasks", { project_id: projectId }));
    const fullTask = async (taskId: string) => root.managerCalls(callTool("get_project_task", { project_id: projectId, task_id: k(taskId) }));
    // list_project_tasks names each Task by its key.
    const listedTask = (taskId: string) => (listed.tasks as any[]).find((task) => task.taskId === k(taskId));
    const teamView = { kind: "team", teamRunId: team, teamCoordinatorAgentRunId: coordinator, assignedBy: root.managerRunId, outcome: "accepted" };
    const workerView = { kind: "agent", agentRunId: worker, assignedBy: root.managerRunId, outcome: "accepted" };
    for (const task of listed.tasks as any[]) expect(task).not.toHaveProperty("closedAssignments");
    expect(listedTask(taskA)).not.toHaveProperty("assignments");
    expect(listedTask(taskB)).toMatchObject({ assignments: [teamView] });
    expect(listedTask(taskC)).toMatchObject({ assignments: [workerView] });
    const fullA = await fullTask(taskA), fullB = await fullTask(taskB);
    expect(fullA).toMatchObject({ taskId: k(taskA), closedAssignments: [teamView] });
    expect(fullA).not.toHaveProperty("assignments");
    expect(fullB).toMatchObject({ assignments: [teamView] });
    expect(fullB).not.toHaveProperty("closedAssignments");
    for (const view of [...fullA.closedAssignments, ...listedTask(taskB).assignments]) expect(exactKeys(view)).toEqual(exactKeys(teamView));
    expect(exactKeys(listedTask(taskC).assignments[0])).toEqual(exactKeys(workerView));
    expect(JSON.stringify(listed)).not.toMatch(/targetAgentRunId/);
    record.listed = { a: listedTask(taskA), b: listedTask(taskB), c: listedTask(taskC) };

    // AC-005: DONE of Task B closes and stops the copy as for any DONE.
    from = root.mark();
    await root.managerCalls(callTool("update_task", { task_id: taskB, status: "DONE" }));
    await until(() => root.closedSince(from).includes(teamKey), "closure of the Team copy at Task B DONE", 60_000);
    await until(() => !processLive(coordinator), "coordinator process stopped at Task B DONE", 30_000);
    await leftTree(root, [teamKey]);
    const bFileAtDone = await fs.readFile(resourcesFile(projectId, taskB), "utf8");

    // AC-010: the Manager reopens Task A and messages the coordinator: refused; the hint names Task B and the next step.
    await root.managerCalls(callTool("update_task", { task_id: taskA, status: "IN_PROGRESS" }));
    files = await filesNow(); from = root.mark();
    const reopenHint = await root.managerCalls(callTool("send_message_to", { target_agent_run_id: coordinator, content: "Back to A?" }));
    expect(reopenHint).toMatchObject({ accepted: false });
    expect(reopenHint.message).toContain(`This task agent's current Task is ${k(taskB)} (DONE); setting Task ${k(taskA)} to TODO or IN_PROGRESS does not reach it. `
      + `To have this task agent continue Task ${k(taskA)}, call delegate_task with target_team_run_id "${team}" and task_id "${k(taskA)}".`);
    // AC-009: the copy's most recent assignment is already Task B: use reopen + message instead.
    await root.managerCalls(callTool("update_task", { task_id: taskB, status: "TODO" }));
    files = await filesNow();
    const alreadyB = await root.managerCalls(callTool("delegate_task", { target_team_run_id: team, task_id: taskB }));
    expect(alreadyB).toEqual({ delegated: false, message: `This task agent already has Task ${k(taskB)}. To continue it, `
      + `set Task ${k(taskB)} to TODO or IN_PROGRESS, then message the task agent's run id (for a task agent team, its coordinator's run id).` });
    expect(await filesNow()).toEqual(files);
    expect(root.reopenedSince(from)).toEqual([]);
    expect(processLive(coordinator)).toBe(false);
    await root.managerCalls(callTool("update_task", { task_id: taskB, status: "DONE" }));
    await sleep(1_000);
    expect(await fs.readFile(resourcesFile(projectId, taskB), "utf8")).toBe(bFileAtDone);
    record.returnRefusals = { reopenHint, alreadyB };

    // AC-018: A → B → A. Task A (reopened) given back to the copy: a second period entry is appended to A's file, the
    // earlier one kept exactly; the copy resumes its conversation; A's root is the copy; B stays DONE.
    from = root.mark(); argvFrom = await argvMark(); feedFrom = feedMark();
    const backToA = await root.managerCalls(callTool("delegate_task", { target_team_run_id: team, task_id: taskA }));
    expect(backToA).toEqual({ delegated: true, target_kind: "team", target_team_run_id: team, target_team_coordinator_agent_run_id: coordinator });
    expect(root.reopenedSince(from)).toEqual([[teamKey]]);
    await until(async () => { coordinatorConversation = JSON.stringify(await root.conversationOf(coordinator, coordinatorAddress));
      return coordinatorConversation.includes(`New Task assigned to you: ${k(taskA)}`); }, "coordinator received Task A again", 60_000);
    expect(coordinatorConversation.indexOf(`New Task assigned to you: ${k(taskB)}`)).toBeLessThan(coordinatorConversation.indexOf(`New Task assigned to you: ${k(taskA)}`));
    expect(coordinatorConversation).toContain("STILL-B");
    expect(await launchesOf(coordinator, argvFrom)).toEqual([{ resumed: true, conversation: resumedB[0]!.conversation }]);
    const aEntries = await entriesOf(projectId, taskA, teamKey);
    expect(aEntries).toHaveLength(2);
    expect(aEntries[0]).toEqual(aEntryAtDone[0]);
    expect(aEntries[1]).toMatchObject({ role: "assigned", delegatedFrom: { delegatingRun: delegatingRunOf(kind, root), delegatorAgentRunId: root.managerRunId }, recipientAddress: squadAddress, start: "started", closedAt: null });
    expect(Date.parse(aEntries[1]!.linkedAt)).toBeGreaterThan(Date.parse(aEntries[0]!.closedAt));
    expect(await fs.readFile(resourcesFile(projectId, taskB), "utf8")).toBe(bFileAtDone);
    await until(async () => (await taskOf(projectId, taskA)).root?.closed === false, "Task A root is the copy again", 30_000);
    expect((await taskOf(projectId, taskA)).root).toMatchObject({ kind: "team", teamRunId: team, closed: false });
    expect(await taskOf(projectId, taskB)).toMatchObject({ status: "DONE", root: { teamRunId: team, closed: true, status: "offline" } });
    const listedAgain = await root.managerCalls(callTool("list_project_tasks", { project_id: projectId }));
    const aListed = (listedAgain.tasks as any[]).find((task) => task.taskId === k(taskA));
    expect(aListed).toMatchObject({ assignments: [teamView] });
    expect(await fullTask(taskA)).toMatchObject({ assignments: [teamView], closedAssignments: [teamView] });
    expect(await openEntriesAcross(projectId, teamKey)).toEqual([taskA]);
    record.backToA = { backToA, aEntries };

    // AC-003: the Agent copy. Task C DONE closes the worker and its sub-work; Task D given to the worker by its agent run
    // ID reopens only the worker (the sub-work stays closed) and continues its conversation.
    from = root.mark();
    await root.managerCalls(callTool("update_task", { task_id: taskC, status: "DONE" }));
    await until(() => root.closedSince(from).includes(`agent:${worker}`), "closure of the worker at Task C DONE", 60_000);
    await until(() => !processLive(worker), "worker process stopped at Task C DONE", 30_000);
    from = root.mark(); argvFrom = await argvMark();
    const assignedD = await root.managerCalls(callTool("delegate_task", { target_agent_run_id: worker, task_id: taskD }));
    expect(assignedD).toEqual({ delegated: true, target_kind: "agent", target_agent_run_id: worker });
    expect(root.reopenedSince(from)).toEqual([[`agent:${worker}`]]);
    let workerConversation = "";
    await until(async () => { workerConversation = JSON.stringify(await root.conversationOf(worker, workerNode.address));
      return workerConversation.includes(`New Task assigned to you: ${k(taskD)}`); }, "worker received Task D", 60_000);
    expect(workerConversation.indexOf(`PRE-C-${kind}`)).toBeLessThan(workerConversation.indexOf(`New Task assigned to you: ${k(taskD)}`));
    expect(await launchesOf(worker, argvFrom)).toEqual([{ resumed: true, conversation: expect.any(String) }]);
    const afterD = await root.snapshot();
    // autobyteus-469: the worker is in the tree again; its closed sub-work stays out of it.
    expect(keys(taskNodes(afterD.tree))).toContain(`agent:${worker}`);
    expect(keys(taskNodes(afterD.tree))).not.toContain(`agent:${subWork}`);
    await until(async () => (await taskOf(projectId, taskD)).root?.start === "started", "Task D root started", 30_000);
    expect((await taskOf(projectId, taskD)).root).toMatchObject({ kind: "agent", ingressAgentRunId: worker, teamRunId: null, closed: false });
    // AC-004 for the Agent copy: Task C DONE again does not stop it; AC-005 with CANCELLED: Task D CANCELLED does.
    from = root.mark();
    await root.managerCalls(callTool("update_task", { task_id: taskC, status: "DONE" }));
    await sleep(2_000);
    expect(root.closedSince(from)).not.toContain(`agent:${worker}`);
    expect(processLive(worker)).toBe(true);
    from = root.mark();
    await root.managerCalls(callTool("update_task", { task_id: taskD, status: "CANCELLED" }));
    await until(() => root.closedSince(from).includes(`agent:${worker}`), "closure of the worker at Task D CANCELLED", 60_000);
    await until(() => !processLive(worker), "worker process stopped at Task D CANCELLED", 30_000);
    record.agentCopy = { assignedD, worker };

    root.close();
    await terminate(kind, root.rootId);
    evidence[kind] = { ...record, rootId: root.rootId, managerRunId: root.managerRunId, projectId, taskA, taskB, taskC, taskD, team, coordinator };
  };

  it("EXC-778 rejects invalid choices without changing saved Tasks, then starts and assigns once", async () => {
    const projectId = await createProject("choice");
    const first = await createTask(projectId, "Review the notes.");
    const second = await createTask(projectId, "Finish the notes.");
    const root = await startRoot("agent");
    const work = { recipient_address: `/${segment(names.squad)}`, task_id: first };
    const choice = { runtime: "antigravity_cli", model: config().llmModelIdentifier };
    const lead = { name: "lead", ...choice };
    const call = (args: object) => root.managerCalls(callTool("delegate_task", args));
    const refuse = async (args: object, text: RegExp) => {
      const files = await projectFiles(projectId);
      const runs = taskNodes(await root.liveTree()).map(keyOf);
      const refusal = await call(args);
      console.log("saved Task refusal:", JSON.stringify(refusal));
      expect(refusal).toMatchObject({ delegated: false, message: expect.stringMatching(text) });
      expect(await projectFiles(projectId)).toEqual(files);
      expect(taskNodes(await root.liveTree()).map(keyOf)).toEqual(runs);
    };
    try {
      await refuse({ ...work, runtime_model: { members: [lead, lead] } }, /lead.*twice/);
      await refuse({ ...work, runtime_model: { members: [{ ...lead, name: "ghost" }] } }, /ghost.*lead/);
      await refuse({ ...work, recipient_address: `/${segment(names.worker)}`, runtime_model: { members: [lead] } }, /only to a team/);
      await refuse({ ...work, runtime_model: { members: [lead, { ...choice, name: "mate", model: "wrong" }] } },
        /members\[mate\]\.model:.*Usable models/);
      const started = await call({ ...work, runtime_model: { members: [lead] } });
      expect(started).toMatchObject({ delegated: true, target_kind: "team", launches: expect.arrayContaining([
        expect.objectContaining({ name: "lead", chosen_by: "delegator" }),
        expect.objectContaining({ name: "mate", chosen_by: "inherited" }),
      ]) });
      const assign = { target_team_run_id: started.target_team_run_id, task_id: second };
      await refuse({ ...assign, runtime_model: choice }, /assign without runtime_model/);
      const assigned = await call(assign);
      console.log("saved Task start and assignment:", JSON.stringify({ started, assigned }));
      expect(assigned).toEqual({ delegated: true, target_kind: "team", target_team_run_id: started.target_team_run_id,
        target_team_coordinator_agent_run_id: started.target_team_coordinator_agent_run_id });
      expect(taskNodes(await root.liveTree())).toHaveLength(1);
    } finally {
      root.close();
      await terminate("agent", root.rootId);
    }
  }, 180_000);

  it("EXC-E2E-001 standalone Agent root: explicit IDs, every refusal, Team copy A → B → A, Agent copy C → D, repeated closes of the earlier Task, views", async () => {
    await rootScenario("agent");
  }, 420000);

  it("EXC-E2E-002 Agent Team root: the same journey through the Team stream; a teammate is not the assigner", async () => {
    await rootScenario("team");
  }, 420000);

  it("EXC-E2E-003 Agent Org root: the same journey through the Org stream; an Org member is not the assigner", async () => {
    await rootScenario("org");
  }, 420000);

  it("EXC-E2E-004 QR-001: DONE of the copy's Task and its next assignment as parallel tool calls in one Manager turn, both orders", async () => {
    const projectId = await createProject("race");
    const root = await startRoot("team");
    const squadAddress = `/${segment(names.squad)}`;
    const rounds: unknown[] = [];
    for (const copyKind of ["team", "agent"] as const) {
      let current = await createTask(projectId, `Race ${copyKind} start.`);
      const first = await root.managerCalls(callTool("delegate_task", { recipient_address: copyKind === "team" ? squadAddress : `/${segment(names.worker)}`, task_id: current }));
      expect(first.delegated, JSON.stringify(first)).toBe(true);
      const idField = copyKind === "team" ? "target_team_run_id" : "target_agent_run_id";
      const copyId = first[idField] as string;
      const ingress = (copyKind === "team" ? first.target_team_coordinator_agent_run_id : first.target_agent_run_id) as string;
      const key = copyKind === "team" ? `team:${copyId}` : `agent:${copyId}`;
      const node = copyKind === "team" ? await teamCopyOf(root, copyId)
        : (await root.waitForNodes("agent copy", (nodes) => nodes.some((n) => n.agentRunId === copyId))).find((n) => n.agentRunId === copyId)!;
      const ingressAddress = copyKind === "team" ? node.members.find((m: any) => m.agentRunId === ingress)!.address as string : node.address as string;
      // Delays put the assignment after the DONE (positive) or the DONE after the assignment (negative), in ms. The
      // assignment lands right behind the DONE's commit and release at a few ms (dense offsets there). Under the several-Tasks
      // rule it is accepted in both orders, and the copy is never stopped while the next Task is open (QR-001).
      for (const offset of [0, 5, 7, 9, 11, 13, 15, 30, 60, 120, -20, -60]) {
        const next = await createTask(projectId, `Race ${copyKind} follow-up ${offset}.`);
        const [done, assigned] = await root.managerCallsAtOnce([
          { name: "update_task", arguments: { task_id: current, status: "DONE" }, delayMs: offset < 0 ? -offset : 0 },
          { name: "delegate_task", arguments: { [idField]: copyId, task_id: next }, delayMs: offset > 0 ? offset : 0 },
        ]);
        expect(done, JSON.stringify(done)).toMatchObject({ task: { taskId: k(current), status: "DONE" } });
        await sleep(2_500); // Let a release requested by the DONE settle before checking that it did not stop a moved copy.
        const open = await openEntriesAcross(projectId, key);
        expect(open.length, `open entries of ${key}: ${JSON.stringify(open)}`).toBeLessThanOrEqual(1);
        let outcome: string;
        if (assigned.delegated === true) {
          // The copy now works on the next Task: open there only, live, listed, and it received the work.
          expect(open).toEqual([next]);
          expect(processLive(ingress), `${key} must not be stopped while assigned ${next} (offset ${offset})`).toBe(true);
          expect(keys(taskNodes((await root.snapshot()).tree)), `${key} is in the tree while assigned ${next}`).toContain(key);
          await until(async () => JSON.stringify(await root.conversationOf(ingress, ingressAddress)).includes(`New Task assigned to you: ${k(next)}`),
            "the copy received the next Task", 60_000);
          await sleep(1_500);
          expect(processLive(ingress), `${key} still live after the next Task arrived (offset ${offset})`).toBe(true);
          // Which landed first: the given-Task message names the earlier Task as still open only when the assignment came first.
          outcome = JSON.stringify(await root.conversationOf(ingress, ingressAddress)).includes(`New Task assigned to you: ${k(next)}. Your Task ${k(current)} is still open`)
            ? "assigned-while-open" : "assigned-after-close";
          current = next;
        } else {
          // task-agent-several-tasks: the assignment is never refused because the earlier Task is still open.
          throw new Error(`assignment refused (offset ${offset}): ${JSON.stringify(assigned)}`);
        }
        rounds.push({ copyKind, offset, outcome, assigned });
      }
    }
    const outcomes = new Set(rounds.map((round: any) => round.outcome));
    root.close();
    await terminate("team", root.rootId);
    evidence.race = { projectId, rounds, outcomes: [...outcomes] };
  }, 600000);

  it("EXC-E2E-005 cross-root sender: a team run ID message names the coordinator; another root's copy is not assignable", async () => {
    const projectId = await createProject("cross-root");
    const taskA = await createTask(projectId, "Cross-root A.");
    const taskB = await createTask(projectId, "Cross-root B.");
    const owner = await startRoot("team");
    const other = await startRoot("agent");
    const delegated = await owner.managerCalls(callTool("delegate_task", { recipient_address: `/${segment(names.squad)}`, task_id: taskA }));
    const team = delegated.target_team_run_id as string;
    const coordinator = delegated.target_team_coordinator_agent_run_id as string;
    await owner.managerCalls(callTool("update_task", { task_id: taskA, status: "DONE" }));
    const files = await projectFiles(projectId);
    // AC-012 from another root's agent: the directory finds the Team copy in its active root and names the coordinator.
    const toTeamRun = await other.managerCalls(callTool("send_message_to", { target_agent_run_id: team, content: "Hello from another root." }));
    expect(toTeamRun).toMatchObject({ accepted: false, code: "TARGET_IS_TEAM_RUN",
      message: `${team} is a task agent team's run id, and send_message_to talks with agents. To talk with the team, use its coordinator's run id: ${coordinator}.` });
    // AC-008: a copy hosted by another root is not a copy of the sender's run (base's text, SR-071; CR-461-049).
    const crossAssign = await other.managerCalls(callTool("delegate_task", { target_team_run_id: team, task_id: taskB }));
    expect(crossAssign).toEqual({ delegated: false, message: `${team} is not one of your task agents. Use a run id that delegate_task returned to you, `
      + "or delegate to a new task agent with recipient_address." });
    expect(await projectFiles(projectId)).toEqual(files);
    // R-12 (SR-071, base): a team run's ID names its coordinator whether the team runs or not. Stop the delegator and
    // the team copy (each by its own Stop, rule 2), then send to the stopped team's run ID.
    owner.close();
    await terminate("team", owner.rootId);
    // The copy may already be stopped by its own idle shutdown; either way it is stopped after this.
    await graphql(`mutation($id:String!){terminateAgentTeamRun(teamRunId:$id){success message}}`, { id: team });
    const inactive = await other.managerCalls(callTool("send_message_to", { target_agent_run_id: team, content: "Anyone?" }));
    expect(inactive).toMatchObject({ accepted: false, code: "TARGET_IS_TEAM_RUN",
      message: `${team} is a task agent team's run id, and send_message_to talks with agents. To talk with the team, use its coordinator's run id: ${coordinator}.` });
    other.close();
    await terminate("agent", other.rootId);
    evidence.crossRoot = { team, coordinator, toTeamRun, crossAssign, inactive };
  }, 300000);

  // EXC-E2E-006 (AC-009: a copy that never started is refused as never started) lost its only trigger here: it needed a
  // configured teammate placement with an unavailable model, and a Team member can no longer be delegated to
  // (collaboration-model-contract), while an Org refuses an unavailable model at run creation. The refusal is covered by
  // tests/unit/agent-collaboration/root-task-existing-copy-assignment.test.ts and tests/unit/projects/task-execution-existing-copy-assignment.test.ts.
  it.skip("EXC-E2E-006 AC-009: a copy that never started (a real start failure) is refused as never started — no real-use trigger remains; unit-covered", () => undefined);

  it("EXC-E2E-007 AC-009: a copy whose saved conversation is gone is refused before any change", async () => {
    const projectId = await createProject("lost-conversation");
    const root = await startRoot("org");
    // A copy whose saved conversation is gone while it is stopped (its traces removed; its own file stays, autobyteus-469
    // DEC-011: a copy whose own file is gone is outside the supported states): refused before the commit.
    const taskH = await createTask(projectId, "Helper work.");
    const taskI = await createTask(projectId, "Follow-up for a copy whose conversation is gone.");
    const helper = (await root.managerCalls(callTool("delegate_task", { recipient_address: "/helper", task_id: taskH }))).target_agent_run_id as string;
    await root.waitForNodes("helper copy", (nodes) => nodes.some((n) => n.agentRunId === helper));
    await root.managerCalls(callTool("update_task", { task_id: taskH, status: "DONE" }));
    await until(() => !processLive(helper), "helper stopped at DONE", 30_000);
    const memoryDirs = spawnSync("find", [path.join(dataDir, "memory"), "-type", "d", "-name", helper], { encoding: "utf8" }).stdout.trim().split("\n").filter(Boolean);
    expect(memoryDirs.length, "the helper's memory folder").toBeGreaterThan(0);
    for (const dir of memoryDirs) {
      for (const entry of await fs.readdir(dir)) if (entry !== "run_metadata.json") await fs.rm(path.join(dir, entry), { recursive: true, force: true });
    }
    expect(memoryDirs.some((dir) => spawnSync("test", ["-f", path.join(dir, "run_metadata.json")]).status === 0), "the helper's own file stays").toBe(true);
    const files = await projectFiles(projectId);
    const from = root.mark();
    const lost = await root.managerCalls(callTool("delegate_task", { target_agent_run_id: helper, task_id: taskI }));
    expect(lost).toMatchObject({ delegated: false });
    expect(lost.message).toMatch(/cannot be restored: it has no saved conversation to continue\. Start a new delegation/);
    expect(await projectFiles(projectId)).toEqual(files);
    expect(root.reopenedSince(from)).toEqual([]);
    expect(processLive(helper)).toBe(false);
    root.close();
    await terminate("org", root.rootId);
    evidence.lostConversation = { helper, memoryDirs: memoryDirs.length, lost };
  }, 300000);

  // task-keys-and-dependencies: delegate_task names a Project Task by its key (any letter case) or long ID, in both
  // modes; only the long ID travels inward (run resources under the stored Task folder); texts name keys, or
  // "a deleted Task"; dependencies never stop delegation; Temp tasks keep their IDs and take no dependencies.
  it("TKD-AGY-001 Agent root: delegate_task by key in any case (recipient_address and target_agent_run_id) and by long ID, blocked Tasks delegated, 'a deleted Task', Temp tasks (task-keys AC-019, 022, 023, 027; REQ-019, 020)", async () => {
    const projectId = await createProject("keys");
    const root = await startRoot("agent");
    const workerAddress = `/${segment(names.worker)}`, helperAddress = `/${segment(names.helper)}`;
    const taskA = await createTask(projectId, "Draft the schema.");
    const taskB = await createTask(projectId, "Build the API on the schema.");
    const taskC = await createTask(projectId, "Write the release notes.");
    const taskD = await createTask(projectId, "Review the API.");
    expect(k(taskA)).toMatch(/^existing-copy-keys-[0-9a-f]{8}-1$/);
    const keyed = (await graphql(`query($id:String!){projectTasks(projectId:$id){taskId taskKey dependsOnTaskIds}}`, { id: projectId })).projectTasks as any[];
    const dependsOf = async (taskId: string) => ((await graphql(`query($id:String!){projectTasks(projectId:$id){taskId dependsOnTaskIds}}`, { id: projectId }))
      .projectTasks as any[]).find((t) => t.taskId === taskId)?.dependsOnTaskIds;
    expect(keyed).toHaveLength(4);
    const record: Record<string, unknown> = {};

    // B and D depend on A (set by the Manager's tools, by key in upper case): both are blocked while A is TODO.
    const depB = await root.managerCalls(callTool("update_task", { task_id: k(taskB).toUpperCase(), depends_on: [k(taskA).toUpperCase()] }));
    expect(depB).toEqual({ task: { projectId, taskId: k(taskB), title: "Build the API on the schema.", status: "TODO", dependsOn: [k(taskA)] } });
    const depD = await root.managerCalls(callTool("update_task", { task_id: taskD, depends_on: [taskA] }));
    expect(depD).toEqual({ task: { projectId, taskId: k(taskD), title: "Review the API.", status: "TODO", dependsOn: [k(taskA)] } });
    expect(await dependsOf(taskB)).toEqual([taskA]);

    // AC-022 / AC-027: the blocked Task B is delegated with recipient_address and its key in upper case.
    const delegatedB = await root.managerCalls(callTool("delegate_task", { recipient_address: workerAddress, task_id: k(taskB).toUpperCase() }));
    expect(delegatedB).toMatchObject({ delegated: true, target_kind: "agent" });
    const worker = delegatedB.target_agent_run_id as string;
    await root.waitForNodes("Task B worker", (nodes) => nodes.some((n) => n.agentRunId === worker));
    // Only the stored long ID travels inward: the assignment is recorded in Task B's own folder.
    expect((await entriesOf(projectId, taskB, `agent:${worker}`)).map((e) => [e.role, e.closedAt])).toEqual([["assigned", null]]);
    expect((await taskOf(projectId, taskB)).root).toMatchObject({ kind: "agent", ingressAgentRunId: worker });
    // C by its long ID to a second copy (old notes keep working).
    const delegatedC = await root.managerCalls(callTool("delegate_task", { recipient_address: helperAddress, task_id: taskC }));
    expect(delegatedC).toMatchObject({ delegated: true, target_kind: "agent" });
    const helper = delegatedC.target_agent_run_id as string;
    await root.waitForNodes("Task C helper", (nodes) => nodes.some((n) => n.agentRunId === helper));
    record.delegated = { delegatedB, delegatedC, depB, depD };

    // list_project_tasks: keys and dependencies by key; the assignments name the copies.
    const listed = await root.managerCalls(callTool("list_project_tasks", { project_id: projectId }));
    const byKey = Object.fromEntries((listed.tasks as any[]).map((t) => [t.taskId, t]));
    expect(Object.keys(byKey).sort()).toEqual([taskA, taskB, taskC, taskD].map(k).sort());
    expect(byKey[k(taskB)]).toMatchObject({ dependsOn: [k(taskA)], assignments: [{ kind: "agent", agentRunId: worker }] });
    expect(byKey[k(taskC)]).toMatchObject({ assignments: [{ kind: "agent", agentRunId: helper }] });
    expect(byKey[k(taskC)]).not.toHaveProperty("dependsOn");
    expect(JSON.stringify(listed.tasks.map(({ contextFiles: _files, ...task }: any) => task))).not.toMatch(/project_task_/);

    // AC-023 alternate, under task-agent-several-tasks: the user deletes Task B while its copy works on it; another Task for that
    // copy is accepted, and the message leaves the deleted Task out (no long ID; FU-001 keeps the deleted Task's entry open).
    expect((await graphql(`mutation($i:DeleteProjectTaskInput!){deleteProjectTask(input:$i)}`, { i: { projectId, taskId: taskB } })).deleteProjectTask).toBe(true);
    const taskE = await createTask(projectId, "Follow up on the deleted Task's notes.");
    const afterDeleted = await root.managerCalls(callTool("delegate_task", { target_agent_run_id: worker, task_id: k(taskE) }));
    expect(afterDeleted).toEqual({ delegated: true, target_kind: "agent", target_agent_run_id: worker });
    let workerConversation = "";
    const workerAddressInTree = (await root.waitForNodes("Task B worker", (nodes) => nodes.some((n) => n.agentRunId === worker))).find((n) => n.agentRunId === worker)!.address as string;
    await until(async () => (workerConversation = JSON.stringify(await root.conversationOf(worker, workerAddressInTree))).includes(`New Task assigned to you: ${k(taskE)}.`),
      "worker received Task E", 60_000);
    expect(workerConversation).toContain(`New Task assigned to you: ${k(taskE)}. Your previous Task is closed; this is the work to do now.`);
    expect(workerConversation).not.toMatch(/project_task_/);
    let files = await projectFiles(projectId);
    // The deleted Task's key resolves to nothing now.
    const gone = await root.managerCalls(callTool("update_task", { task_id: k(taskB), status: "DONE" }));
    expect(JSON.stringify(gone)).toContain("TASK_NOT_FOUND");

    // AC-022 (target_agent_run_id mode) / AC-027 under task-agent-several-tasks: the blocked Task D goes to the helper by its key
    // in upper case while the helper's Task C is still open; the message names D's key and names C as still open, by key.
    const assignedD = await root.managerCalls(callTool("delegate_task", { target_agent_run_id: helper, task_id: k(taskD).toUpperCase() }));
    expect(assignedD).toEqual({ delegated: true, target_kind: "agent", target_agent_run_id: helper });
    let helperConversation = "";
    await until(async () => { helperConversation = JSON.stringify(await root.conversationOf(helper, helperAddress)); return helperConversation.includes(`New Task assigned to you: ${k(taskD)}.`); },
      "helper received Task D by key", 60_000);
    expect(helperConversation).toContain(`New Task assigned to you: ${k(taskD)}. Your Task ${k(taskC)} is still open; name the Task key in each report.`);
    expect(helperConversation).not.toContain(`New Task assigned to you: ${taskD}`);
    // C DONE by key in mixed case: the helper keeps running with D.
    const doneC = await root.managerCalls(callTool("update_task", { task_id: k(taskC).replace(/^e/, "E"), status: "DONE" }));
    expect(doneC).toEqual({ task: { projectId, taskId: k(taskC), title: "Write the release notes.", status: "DONE" } });
    await sleep(2_000);
    expect(processLive(helper)).toBe(true);
    expect((await entriesOf(projectId, taskD, `agent:${helper}`)).map((e) => [e.role, e.closedAt])).toEqual([["assigned", null]]);
    expect((await taskOf(projectId, taskA)).status).toBe("TODO");
    // An unknown key is refused exactly as an unknown long ID is (the existing TASK_NOT_FOUND, which the delegate_task
    // tool reports as TASK_DELEGATION_ERROR with the "found 0" text, unchanged from the base).
    const notFound = (reference: string) => ({ error: { code: "TASK_DELEGATION_ERROR", message: `Task '${reference}' must identify exactly one current node-local Task (found 0).` } });
    const unknown = await root.managerCalls(callTool("delegate_task", { recipient_address: workerAddress, task_id: `${k(taskA)}0` }));
    expect(unknown).toEqual(notFound(`${k(taskA)}0`));
    const unknownId = `project_task_${randomUUID()}`;
    expect(await root.managerCalls(callTool("delegate_task", { recipient_address: workerAddress, task_id: unknownId }))).toEqual(notFound(unknownId));
    // CR-461-059 (base): by run ID an unknown Task is `{ delegated: false, message }`; the error shape is the recipient path's only.
    const unknownByRunId = await root.managerCalls(callTool("delegate_task", { target_agent_run_id: worker, task_id: unknownId }));
    expect(unknownByRunId).toEqual({ delegated: false, message: `Task '${unknownId}' must identify exactly one current node-local Task (found 0).` });
    record.texts = { afterDeleted, assignedD, unknown };

    // Temp tasks (REQ-005, REQ-019, REQ-020, DEC-012): a description-only delegation creates one with its own ID.
    const temp = await root.managerCalls(callTool("delegate_task", { recipient_address: helperAddress, description: "Reply OK." }));
    expect(temp).toMatchObject({ delegated: true, task_id: expect.stringMatching(/^ad_hoc_task_/) });
    const tempId = temp.task_id as string;
    const tempDone = await root.managerCalls(callTool("update_task", { task_id: tempId, status: "DONE" }));
    expect(tempDone).toEqual({ task: { taskId: tempId, status: "DONE" } }); // a Task with no Project has no projectId (REQ-001)
    const tempDeps = await root.managerCalls(callTool("update_task", { task_id: tempId, depends_on: [k(taskA)] }));
    expect(JSON.stringify(tempDeps)).toContain("TASK_DEPENDENCY_INVALID");
    files = await projectFiles(projectId);
    const onTemp = await root.managerCalls(callTool("create_task", { project_id: projectId, title: "Never created.", description: "Never created.", depends_on: [tempId] }));
    expect(JSON.stringify(onTemp)).toContain("TASK_DEPENDENCY_INVALID");
    expect(await projectFiles(projectId)).toEqual(files);
    const tempDelegated = await root.managerCalls(callTool("delegate_task", { recipient_address: workerAddress, task_id: tempId }));
    expect(tempDelegated).toEqual(notFound(tempId));
    record.temp = { temp, tempDone, tempDeps, onTemp, tempDelegated };
    evidence.taskKeys = record;
    root.close();
    await terminate("agent", root.rootId);
  }, 300000);

  (liveClaude ? it : it.skip)("EXC-E2E-008 real model (Claude Agent SDK) copy: after Task A is DONE, its follow-up Task B recalls Task A's conversation (AC-002)", async () => {
    const projectId = await createProject("live");
    const codeword = `HERON-${Math.floor(1000 + Math.random() * 9000)}`;
    const taskA = await createTask(projectId, `Remember this codeword for later: ${codeword}. Do not use any tools. Reply with only the word READY.`);
    const taskB = await createTask(projectId, "Which codeword did I give you in your previous Task? Do not use any tools. Reply with only the codeword.");
    // The scripted Manager drives the tools; the Org's /worker member (the copy) runs on a real Claude model.
    const root = await startRoot("org", {}, [{ address: "/worker", configuration: {
      workspaceRootPath: workspace, llmModelIdentifier: "haiku", llmConfig: null, autoExecuteTools: true, runtimeKind: "claude_agent_sdk" } }]);
    const delegated = await root.managerCalls(callTool("delegate_task", { recipient_address: "/worker", task_id: taskA }));
    expect(delegated).toMatchObject({ delegated: true, target_kind: "agent" });
    const worker = delegated.target_agent_run_id as string;
    const node = (await root.waitForNodes("live worker", (nodes) => nodes.some((n) => n.agentRunId === worker))).find((n) => n.agentRunId === worker)!;
    await until(async () => /READY/.test(JSON.stringify(await root.conversationOf(worker, node.address))), "live worker answered READY", 180_000);
    await root.managerCalls(callTool("update_task", { task_id: taskA, status: "DONE" }));
    const assigned = await root.managerCalls(callTool("delegate_task", { target_agent_run_id: worker, task_id: taskB }));
    expect(assigned).toEqual({ delegated: true, target_kind: "agent", target_agent_run_id: worker });
    let conversation = "";
    await until(async () => { conversation = JSON.stringify(await root.conversationOf(worker, node.address));
      const asked = conversation.indexOf(`New Task assigned to you: ${k(taskB)}`);
      return asked >= 0 && conversation.lastIndexOf(codeword) > asked; }, "live copy recalled Task A's codeword in Task B", 180_000);
    expect((await taskOf(projectId, taskA)).status).toBe("DONE");
    root.close();
    await terminate("org", root.rootId);
    // The scripted AGY actor only answers "OK" or "CALLED:…": READY and the recalled codeword come from the real model.
    evidence.liveClaude = { worker, codeword, assigned, recalled: true,
      replyAfterAssignment: conversation.slice(conversation.indexOf(`New Task assigned to you: ${k(taskB)}`)).slice(0, 600) };
  }, 420000);
});
