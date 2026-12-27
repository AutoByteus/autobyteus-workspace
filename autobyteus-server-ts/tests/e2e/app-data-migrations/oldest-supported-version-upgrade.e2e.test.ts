import fs from "node:fs/promises";
import { readFileSync, readdirSync, statSync } from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { once } from "node:events";
import { randomUUID } from "node:crypto";
import { createServer, type Server } from "node:http";
import { DatabaseSync } from "node:sqlite";
import { spawn, type ChildProcess } from "node:child_process";
import WebSocket from "ws";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { serverDatabasePath } from "../../../src/config/server-database-location.js";
import { builtServerLaunchEnvironment } from "../helpers/built-server-launch-credential.js";
import { pairNodes } from "../helpers/pair-nodes.js";
import { builtFileSetting } from "../helpers/released-build-gate.js";
import { buildE2eClientCommandIds } from "../helpers/websocket-command-helpers.js";
import { historyEntriesOfFrames, type HistoryFrame } from "../../helpers/history-entries.js";

/**
 * The oldest version that updates directly (autobyteus-204 AC-003, AC-006; API/E2E). v1.5.14 is that version: the
 * migrations it shipped are gone from this build, so nothing may need them for data a v1.5.14 server wrote.
 *
 * The RELEASED v1.5.14 server writes the data through its own API, with the model scripted (a test-owned stand-in that
 * serves both LM Studio and an OpenAI-compatible custom provider). Node "alpha" is the node that updates: a standalone
 * run, a run on a custom provider, a Team run, an Org run, delegated runs (to an agent, to a Team, from the Org, and to
 * the peer), a Project with a Task, token usage, a paired peer "beta", and Memory Sync in both directions (alpha as a
 * source of beta, and as the hub of beta). Both nodes stop; this build then starts on the same data folders.
 *
 *   UP-001 every migration this build lists SUCCEEDED; the removed migrations' ledger rows are kept and not listed;
 *          the node IDs, runs, delegated runs, Project and Task, custom provider, token usage, peer and Memory Sync
 *          setup are as before, answered from the first requests after start.
 *   UP-002 work goes on in the old runs, and the model gets the old conversation back.
 *   UP-003 the two updated nodes pair again, delegate, and sync both ways.
 *   UP-004 Settings cannot run a removed migration: two removed rows the released build wrote are set to
 *          SUCCEEDED_WITH_WARNINGS and FAILED before the update; neither is listed, a retry is refused as unknown, the
 *          rows stay as they were.
 *   UP-005 a second start changes nothing.
 *
 * Gated: OLDEST_SUPPORTED_BASE_APP=<the v1.5.14 build's autobyteus-server-ts/dist/app.js> (built from its own export
 * of the tag), and a current build of this checkout (pnpm -C autobyteus-server-ts build). Run:
 *   env -i PATH="$PATH" HOME="$(cd "$(mktemp -d)" && pwd -P)" TMPDIR="$TMPDIR" OLDEST_SUPPORTED_BASE_APP=<path> \
 *     pnpm -C autobyteus-server-ts exec vitest run tests/e2e/app-data-migrations/oldest-supported-version-upgrade.e2e.test.ts --no-watch
 * Optional: OLDEST_SUPPORTED_EVIDENCE_DIR=<dir> keeps a JSON receipt; OLDEST_SUPPORTED_KEEP=1 keeps the data folders.
 */
const BASE_APP = builtFileSetting(process.env.OLDEST_SUPPORTED_BASE_APP);
const THIS_APP = builtFileSetting(path.resolve("dist/app.js"));
const EVIDENCE_DIR = process.env.OLDEST_SUPPORTED_EVIDENCE_DIR?.trim() || "";
const NATIVE = "autobyteus";
const LOCAL_KEY = "api204-local";
const GATEWAY_MODEL = "api204-gateway-model";
const GATEWAY_KEY = "api204-made-up-key";
/** Two of the migrations v1.5.14 shipped, set to the two states that offered a retry or a warning (AC-006). */
const WARNED_ID = "20260814_team_run_execution_tree_v1";

type Json = Record<string, any>;
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const until = async (check: () => boolean | Promise<boolean>, label: string, ms = 90_000) => {
  const deadline = Date.now() + ms;
  while (Date.now() < deadline) { if (await check()) return; await wait(150); }
  throw new Error(`Timed out: ${label}`);
};
const freePort = () => new Promise<number>((resolve, reject) => {
  const server = net.createServer(); server.once("error", reject);
  server.listen(0, "127.0.0.1", () => { const { port } = server.address() as net.AddressInfo; server.close(() => resolve(port)); });
});
const filesUnder = (dir: string): string[] => {
  let names: string[] = [];
  try { names = readdirSync(dir); } catch { return []; }
  return names.flatMap((name) => { const full = path.join(dir, name); return statSync(full).isDirectory() ? filesUnder(full) : [full]; });
};
const traceFilesHolding = (memoryDir: string, text: string) => filesUnder(memoryDir)
  .filter((file) => /raw_traces.*\.jsonl$/.test(file) && !file.includes(`${path.sep}imports${path.sep}`) && readFileSync(file, "utf8").includes(text));
const textOf = (content: unknown): string => typeof content === "string" ? content
  : Array.isArray(content) ? content.map((part: Json) => part?.text ?? "").join("") : JSON.stringify(content ?? "");
const byKey = <T extends Json>(rows: T[], key: string) => [...rows].sort((a, b) => String(a[key]).localeCompare(String(b[key])));

type ModelRequest = Readonly<{ model: string; authorization: string; messages: Json[] }>;

/**
 * The model: LM Studio's and an OpenAI-compatible provider's model lists, and chat completions. `NATIVE_CALL:{…}` calls
 * that tool; a turn is answered `ACK <marker>` (the newest `API204-…` in the newest user message), and a tool result
 * `CALLED <marker>`.
 */
const startModel = async () => {
  const requests: ModelRequest[] = [];
  const server: Server = createServer(async (req, res) => {
    if (req.method === "GET") {
      res.setHeader("content-type", "application/json");
      res.end(JSON.stringify({
        models: [{ key: LOCAL_KEY, max_context_length: 32768, loaded_instances: [{ config: { context_length: 32768 } }] }],
        object: "list", data: [{ id: GATEWAY_MODEL, object: "model", context_window: 32768 }],
      }));
      return;
    }
    let raw = "";
    for await (const chunk of req) raw += chunk;
    const body = JSON.parse(raw) as Json;
    const messages = (body.messages ?? []) as Json[];
    requests.push({ model: String(body.model), authorization: String(req.headers.authorization ?? ""), messages });
    const last = messages.at(-1) ?? {};
    const lastUser = textOf(messages.filter((message) => message.role === "user").at(-1)?.content);
    const marker = lastUser.match(/API204-[A-Z0-9-]+/g)?.at(-1) ?? "NONE";
    const call = last.role === "user" ? /NATIVE_CALL:(\{.*\})/s.exec(textOf(last.content)) : null;
    const base = { id: `api204-${requests.length}`, object: "chat.completion.chunk", created: 1, model: body.model };
    const choices = call
      ? [{ index: 0, delta: { role: "assistant", content: null, tool_calls: [{ index: 0, id: `call_${randomUUID().slice(0, 8)}`, type: "function",
          function: { name: JSON.parse(call[1]!).name, arguments: JSON.stringify(JSON.parse(call[1]!).arguments) } }] }, finish_reason: null },
        { index: 0, delta: {}, finish_reason: "tool_calls" }]
      : [{ index: 0, delta: { role: "assistant", content: `${last.role === "tool" ? "CALLED" : "ACK"} ${marker}` }, finish_reason: null },
        { index: 0, delta: {}, finish_reason: "stop" }];
    res.writeHead(200, { "content-type": "text/event-stream" });
    for (const choice of choices) res.write(`data: ${JSON.stringify({ ...base, choices: [choice] })}\n\n`);
    res.write(`data: ${JSON.stringify({ ...base, choices: [], usage: { prompt_tokens: 100, completion_tokens: 7, total_tokens: 107 } })}\n\n`);
    res.end("data: [DONE]\n\n");
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const origin = `http://127.0.0.1:${(server.address() as net.AddressInfo).port}`;
  return { origin, requests, close: () => { server.closeAllConnections(); return new Promise<void>((resolve) => server.close(() => resolve())); } };
};
type Model = Awaited<ReturnType<typeof startModel>>;

/** One node: a build's `dist/app.js` on a data folder, on the same port across restarts (peers keep its address). */
class Node {
  child: ChildProcess | null = null;
  logs = "";
  port = 0;
  constructor(readonly label: string, readonly root: string, private readonly model: Model, public app: string) {}
  get memory() { return path.join(this.root, "memory"); }
  get url() { return `http://127.0.0.1:${this.port}`; }
  async start(): Promise<void> {
    await this.stop();
    if (!this.port) this.port = await freePort();
    await fs.mkdir(path.join(this.root, "home"), { recursive: true });
    await fs.writeFile(path.join(this.root, ".env"), `APP_ENV=test\nAUTOBYTEUS_SERVER_HOST=${this.url}\n`);
    const env = Object.fromEntries(["PATH", "USER", "LANG", "LC_ALL", "TMPDIR", "SHELL", "TERM"]
      .flatMap((key) => process.env[key] === undefined ? [] : [[key, process.env[key]]]));
    Object.assign(env, { HOME: path.join(this.root, "home"), AUTOBYTEUS_AGENT_PACKAGE_ROOTS: "", LMSTUDIO_HOSTS: this.model.origin });
    this.logs = "";
    this.child = spawn(process.execPath, [this.app, "--data-dir", this.root, "--host", "127.0.0.1", "--port", String(this.port)],
      { cwd: path.dirname(path.dirname(this.app)), env: { ...env, ...builtServerLaunchEnvironment() }, stdio: ["ignore", "pipe", "pipe"] });
    this.child.stdout!.on("data", (data: Buffer) => { this.logs += data.toString(); });
    this.child.stderr!.on("data", (data: Buffer) => { this.logs += data.toString(); });
    await until(async () => {
      if (this.child!.exitCode !== null) throw new Error(`${this.label} exited: ${this.logs.slice(-4000)}`);
      return fetch(`${this.url}/rest/health`).then((response) => response.ok, () => false);
    }, `${this.label} ready`, 180_000);
  }
  async stop(): Promise<void> {
    if (!this.child || this.child.exitCode !== null) return;
    const exited = once(this.child, "exit");
    this.child.kill("SIGTERM");
    const force = setTimeout(() => this.child?.kill("SIGKILL"), 20_000);
    try { await exited; } finally { clearTimeout(force); }
  }
  async answer(query: string, variables?: Record<string, unknown>): Promise<Json> {
    const response = await fetch(`${this.url}/graphql`, {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ query, variables }),
    });
    return await response.json() as Json;
  }
  gql = async (query: string, variables?: Record<string, unknown>): Promise<Json> => {
    const body = await this.answer(query, variables);
    if (!body.data || body.errors?.length) throw new Error(`${this.label}: ${JSON.stringify(body.errors ?? body)} <- ${query.slice(0, 160)}`);
    return body.data;
  };
  async nodeId(): Promise<string> {
    return ((await (await fetch(`${this.url}/rest/remote-access/status`)).json()) as { nodeId: string }).nodeId;
  }
  rows<T = Json>(sql: string, ...values: string[]): T[] {
    const database = new DatabaseSync(serverDatabasePath(this.root, "test"));
    try { return database.prepare(sql).all(...values) as T[]; } finally { database.close(); }
  }
  ledger() { return this.rows("SELECT * FROM app_data_migration_records ORDER BY migration_id"); }
}

type Target = Readonly<
  | { kind: "agent"; rootRunId: string; agentRunId: string }
  | { kind: "agent_team" | "agent_org"; rootRunId: string; agentRunId: string }>;

describe.runIf(Boolean(BASE_APP) && Boolean(THIS_APP))("data a v1.5.14 server wrote, on this build (autobyteus-204)", () => {
  let base = "";
  let model: Model;
  let alpha: Node;
  let beta: Node;
  let localModel = "";
  let gatewayModel = "";
  const ids: Json = {};
  const receipt: Json = { baseApp: BASE_APP };
  let before: Json;

  const workspace = () => path.join(base, "workspace");
  const config = (llmModelIdentifier = localModel) =>
    ({ workspaceRootPath: workspace(), llmModelIdentifier, llmConfig: null, autoExecuteTools: true, runtimeKind: NATIVE });

  const localModelsOf = async (node: Node) => {
    await node.gql("mutation($p: String!, $r: String) { reloadProviderModelCatalog(providerId: $p, runtimeKind: $r) { llmModels { modelIdentifier } } }", { p: "LMSTUDIO", r: NATIVE });
    const data = await node.gql("query($r: String) { providerModelCatalogSnapshots(runtimeKind: $r) { llmModels { modelIdentifier } } }", { r: NATIVE });
    const all = data.providerModelCatalogSnapshots.flatMap((snapshot: Json) => snapshot.llmModels.map((entry: Json) => entry.modelIdentifier)) as string[];
    const found = all.find((id) => id.startsWith(`${LOCAL_KEY}:`));
    expect(found, `${node.label}: ${all.join(", ")}`).toBeDefined();
    return found!;
  };
  const agentDefinition = async (node: Node, name: string, toolNames: string[] = []) => (await node.gql(
    "mutation($input: CreateAgentDefinitionInput!) { createAgentDefinition(input: $input) { id } }",
    { input: { name, role: "assistant", description: `${name} (upgrade E2E)`, instructions: "Follow the request.", toolNames,
      defaultLaunchConfig: { runtimeKind: NATIVE, llmModelIdentifier: localModel } } })).createAgentDefinition.id as string;
  const agentRun = async (node: Node, agentDefinitionId: string, llm = localModel): Promise<Target> => {
    const created = (await node.gql("mutation($input: CreateAgentRunInput!) { createAgentRun(input: $input) { success message runId } }",
      { input: { agentDefinitionId, ...config(llm) } })).createAgentRun;
    expect(created.success, created.message).toBe(true);
    return { kind: "agent", rootRunId: created.runId, agentRunId: created.runId };
  };
  /**
   * The person's message on the run's own stream. It ends when the reply (`expected`) is stored in the run's traces.
   * A stopped run is restored by the send itself.
   */
  const say = async (node: Node, target: Target, content: string, expected: string) => {
    const route = target.kind === "agent" ? "agent" : target.kind === "agent_team" ? "agent-team" : "agent-org";
    const frames: Json[] = [];
    const socket = new WebSocket(`ws://127.0.0.1:${node.port}/ws/${route}/${target.rootRunId}`);
    socket.on("message", (raw: unknown) => { try { frames.push(JSON.parse(String(raw)) as Json); } catch { /* not JSON */ } });
    await new Promise<void>((resolve, reject) => { socket.once("open", () => resolve()); socket.once("error", reject); });
    try {
      await until(() => frames.some((frame) => frame.type === "CONNECTED"), `${node.label} ${route} CONNECTED`);
      const payload = target.kind === "agent_org"
        ? { root_subject_kind: "agent_org", root_run_id: target.rootRunId, target_agent_run_id: target.agentRunId, command_id: randomUUID(),
          ...buildE2eClientCommandIds(), context_file_paths: [], image_urls: [], content }
        : { agent_run_id: target.agentRunId, ...buildE2eClientCommandIds(), context_file_paths: [], image_urls: [], content };
      socket.send(JSON.stringify({ type: "SEND_MESSAGE", payload }));
      await until(() => traceFilesHolding(node.memory, expected).length > 0, `${node.label}: "${expected}" stored`, 120_000)
        .catch((error: unknown) => { throw new Error(`${String(error)}\nframes: ${JSON.stringify(frames.slice(-6)).slice(0, 2000)}\nlog: ${node.logs.slice(-3000)}`); });
      await wait(400); // the turn closes after its reply is stored
    } finally {
      socket.terminate();
    }
  };
  const delegate = (recipient: string, marker: string, node?: string) =>
    `NATIVE_CALL:${JSON.stringify({ name: "delegate_task", arguments: { ...(node ? { node } : {}), recipient_address: recipient, description: `Do it. ${marker}` } })}`;
  /** The run that took the delegated work: the folder of the trace holding the marker's reply. */
  const delegatedRunOf = async (node: Node, marker: string) => {
    await until(() => traceFilesHolding(node.memory, `ACK ${marker}`).length > 0, `${node.label}: delegated ${marker}`, 120_000);
    const file = traceFilesHolding(node.memory, `ACK ${marker}`)[0]!;
    return { agentRunId: path.basename(path.dirname(file)), parent: path.basename(path.dirname(path.dirname(file))) };
  };
  const pageTexts = async (node: Node, target: Target) => {
    const page = (await node.gql(
      "query($id: String!, $root: AgentRunHistoryRoot) { agentRunHistoryPage(agentRunId: $id, root: $root) { frames } }",
      { id: target.agentRunId, root: target.kind === "agent" ? null : { kind: target.kind, runId: target.rootRunId } })).agentRunHistoryPage;
    return historyEntriesOfFrames(page.frames as HistoryFrame[]).map((entry) => entry.content ?? "").join("\n");
  };

  /** Everything both builds answer in the same words: the lists a user sees. */
  const listed = async (node: Node) => {
    const history = (await node.gql(`{ listWorkspaceRunHistory(limitPerAgent: 100) { workspaceRootPath
      agentDefinitions { agentName runs { runId summary } } teamDefinitions { teamDefinitionName runs { teamRunId summary } } } }`)).listWorkspaceRunHistory as Json[];
    const roots = (await node.gql(`{ listCollaborationRootHistory {
      ... on AgentOrgRootHistoryObject { root_run_id summary } ... on AgentTeamRootHistoryObject { root_run_id summary } } }`)).listCollaborationRootHistory as Json[];
    const projects = (await node.gql("{ projects { projectId name taskCount } }")).projects as Json[];
    const tasks: Json[] = [];
    for (const project of projects) {
      tasks.push(...(await node.gql("query($p: String!) { projectTasks(projectId: $p) { taskId title description status } }", { p: project.projectId })).projectTasks);
    }
    const catalog = (await node.gql(`{ providerModelCatalogSnapshots(runtimeKind: "${NATIVE}") {
      ownerProvider { id name isCustom baseUrl } llmModels { modelIdentifier } } }`)).providerModelCatalogSnapshots as Json[];
    return {
      agentRuns: byKey(history.flatMap((group) => group.agentDefinitions.flatMap((entry: Json) => entry.runs.map((run: Json) => ({ agent: entry.agentName, ...run })))), "runId"),
      teamRuns: byKey(history.flatMap((group) => group.teamDefinitions.flatMap((entry: Json) => entry.runs.map((run: Json) => ({ team: entry.teamDefinitionName, ...run })))), "teamRunId"),
      roots: byKey(roots, "root_run_id"),
      projects: byKey(projects, "projectId"),
      tasks: byKey(tasks, "taskId"),
      customProviders: byKey(catalog.filter((entry) => entry.ownerProvider.isCustom)
        .map((entry) => ({ ...entry.ownerProvider, models: entry.llmModels.map((llm: Json) => llm.modelIdentifier) })), "id"),
    };
  };
  const memorySyncOf = async (node: Node) => {
    const status = (await node.gql(`{ getMemorySyncStatus { hub { enabled advertisedHubBaseUrl }
      source { enabled memorySyncSourceId displayName hubBaseUrl hubTokenConfigured } imports { memorySyncSourceId displayName }
      sourceState { lastSuccessfulSyncAt trackedFileCount fileFailureCount } } }`)).getMemorySyncStatus;
    const imported = (await node.gql(`query($source: MemoryExplorerSourceInput) { listAgentsWithMemory(source: $source) { total } }`,
      { source: { type: "IMPORTED", memorySyncSourceId: status.imports[0]?.memorySyncSourceId ?? "none" } })).listAgentsWithMemory.total as number;
    return { ...status, importedAgents: imported };
  };
  /**
   * What each run used together with what it delegated, read by each build's own query for that: v1.5.14 asked it of
   * `getStandaloneRunTokenUsageSummary` and `getTeamRunTokenUsageSummary`; this build's per-agent query includes it.
   */
  const tokenUsageOf = async (node: Node, build: "v1.5.14" | "this build") => {
    const query = build === "v1.5.14" ? "getStandaloneRunTokenUsageSummary" : "getAgentRunTokenUsageSummary";
    const runs: Json = {};
    for (const key of ["solo", "custom", "lead"]) {
      runs[key] = (await node.gql(`query($r: String!) { ${query}(runId: $r) { grossInputTokens outputTokens } }`,
        { r: (ids[key] as Target).agentRunId }))[query];
    }
    const teamRunId = (ids.team as Target).rootRunId;
    runs.team = build === "v1.5.14"
      ? (await node.gql("query($r: String!) { getTeamRunTokenUsageSummary(teamRunId: $r) { grossInputTokens outputTokens } }", { r: teamRunId })).getTeamRunTokenUsageSummary
      : (await node.gql("query($r: String!) { getTeamRunTokenUsage(teamRunId: $r) { total { grossInputTokens outputTokens } } }", { r: teamRunId })).getTeamRunTokenUsage.total;
    return runs;
  };
  const delegatedRunsOf = async (node: Node) => {
    const lead = JSON.stringify((await node.gql(`query($r: String!) { runTree(kind: "agent", runId: $r) }`, { r: (ids.lead as Target).rootRunId })).runTree);
    const org = JSON.stringify((await node.gql(`query($r: String!) { runTree(kind: "agent_org", runId: $r) }`, { r: (ids.org as Target).rootRunId })).runTree);
    return {
      delegatedAgentUnderLead: lead.includes(ids.delegatedAgent.agentRunId),
      delegatedTeamUnderLead: lead.includes(ids.delegatedTeam.agentRunId),
      orgDelegatedUnderOrg: org.includes(ids.orgDelegated.agentRunId),
    };
  };

  beforeAll(async () => {
    base = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), "oldest-supported-upgrade-")));
    await fs.mkdir(workspace(), { recursive: true });
    model = await startModel();
    alpha = new Node("alpha", path.join(base, "alpha"), model, BASE_APP);
    beta = new Node("beta", path.join(base, "beta"), model, BASE_APP);
    await alpha.start();
    await beta.start();
    localModel = await localModelsOf(alpha);
    await localModelsOf(beta);

    // A custom provider, and a run on it.
    const provider = (await alpha.gql(
      "mutation($input: CustomProviderInputObject!) { createCustomProvider(input: $input) { provider { id } apiKeyConfigured } }",
      { input: { name: "Api204 Gateway", baseUrl: `${model.origin}/v1`, apiKey: GATEWAY_KEY } })).createCustomProvider;
    expect(provider.apiKeyConfigured).toBe(true);
    ids.providerId = provider.provider.id;
    await alpha.gql("mutation($p: String!, $r: String) { reloadProviderModelCatalog(providerId: $p, runtimeKind: $r) { llmModels { modelIdentifier } } }", { p: ids.providerId, r: NATIVE });
    const catalog = (await alpha.gql(`{ providerModelCatalogSnapshots(runtimeKind: "${NATIVE}") { ownerProvider { id } llmModels { modelIdentifier } } }`)).providerModelCatalogSnapshots as Json[];
    gatewayModel = catalog.find((entry) => entry.ownerProvider.id === ids.providerId)!.llmModels[0].modelIdentifier;
    ids.custom = await agentRun(alpha, await agentDefinition(alpha, "Api Gateway User"), gatewayModel);
    await say(alpha, ids.custom, "Remember this. API204-OLD-CUSTOM", "ACK API204-OLD-CUSTOM");

    // A standalone run.
    ids.solo = await agentRun(alpha, await agentDefinition(alpha, "Api Solo"));
    await say(alpha, ids.solo, "Remember this. API204-OLD-SOLO", "ACK API204-OLD-SOLO");

    // A Team run, started by the person.
    const crewLead = await agentDefinition(alpha, "Api Crew Lead");
    const crew = (await alpha.gql("mutation($input: CreateAgentTeamDefinitionInput!) { createAgentTeamDefinition(input: $input) { id } }",
      { input: { name: "Api Crew", description: "Api Crew", instructions: "Deliver.", coordinatorMemberName: "lead",
        nodes: [{ memberName: "lead", ref: crewLead, refScope: "SHARED" }] } })).createAgentTeamDefinition.id;
    const teamRun = (await alpha.gql("mutation($input: CreateAgentTeamRunInput!) { createAgentTeamRun(input: $input) { success message teamRunId } }",
      { input: { teamDefinitionId: crew, teamConfigs: [{ teamAddress: "/", ...config() }],
        memberConfigs: [{ memberAddress: "/lead", agentDefinitionId: crewLead, ...config() }] } })).createAgentTeamRun;
    expect(teamRun.success, teamRun.message).toBe(true);
    const teamTree = (await alpha.gql("query($id: String!) { getTeamRunResumeConfig(teamRunId: $id) { executionTree } }", { id: teamRun.teamRunId })).getTeamRunResumeConfig.executionTree;
    ids.team = { kind: "agent_team", rootRunId: teamRun.teamRunId, agentRunId: teamTree.root_team.members.find((member: Json) => member.address === "/lead").agent_run_id };
    await say(alpha, ids.team, "Remember this. API204-OLD-TEAM", "ACK API204-OLD-TEAM");

    // Delegated runs: a lead delegates to an agent and to a Team.
    await agentDefinition(alpha, "Api Writer");
    ids.lead = await agentRun(alpha, await agentDefinition(alpha, "Api Lead", ["delegate_task"]));
    await say(alpha, ids.lead, "Remember this. API204-OLD-LEAD", "ACK API204-OLD-LEAD");
    await say(alpha, ids.lead, delegate("/api_writer", "API204-OLD-DELEGATED"), "CALLED API204-OLD-DELEGATED");
    ids.delegatedAgent = await delegatedRunOf(alpha, "API204-OLD-DELEGATED");
    await say(alpha, ids.lead, delegate("/api_crew", "API204-OLD-CREWWORK"), "CALLED API204-OLD-CREWWORK");
    ids.delegatedTeam = await delegatedRunOf(alpha, "API204-OLD-CREWWORK");

    // An Org run, and a run the Org's manager delegates.
    const manager = await agentDefinition(alpha, "Api Manager", ["delegate_task"]);
    const worker = await agentDefinition(alpha, "Api Worker");
    const orgDefinition = (await alpha.gql("mutation($input: CreateAgentOrgDefinitionInput!) { createAgentOrgDefinition(input: $input) { id } }",
      { input: { name: "Api Org", description: "Api Org", instructions: "Deliver.", handoffs: [], members: [
        { memberName: "manager", ref: manager, refType: "AGENT", refScope: "SHARED" },
        { memberName: "worker", ref: worker, refType: "AGENT", refScope: "SHARED" }] } })).createAgentOrgDefinition.id;
    const orgRun = (await alpha.gql("mutation($i: CreateAgentOrgRunInput!) { createAgentOrgRun(input: $i) { success message agentOrgRunId } }",
      { i: { agentOrgDefinitionId: orgDefinition, rootConfiguration: config(), agentOverrides: [], teamOverrides: [] } })).createAgentOrgRun;
    expect(orgRun.success, orgRun.message).toBe(true);
    const orgTree = (await alpha.gql("query($id: String!) { getAgentOrgRunConfig(orgRunId: $id) { executionTree } }", { id: orgRun.agentOrgRunId })).getAgentOrgRunConfig.executionTree;
    ids.org = { kind: "agent_org", rootRunId: orgRun.agentOrgRunId, agentRunId: orgTree.rootOrg.members.find((member: Json) => member.address === "/manager").agentRunId };
    await say(alpha, ids.org, "Remember this. API204-OLD-ORG", "ACK API204-OLD-ORG");
    await say(alpha, ids.org, delegate("/worker", "API204-OLD-ORGWORK"), "CALLED API204-OLD-ORGWORK");
    ids.orgDelegated = await delegatedRunOf(alpha, "API204-OLD-ORGWORK");

    // A Project with a Task.
    const projectId = (await alpha.gql("mutation($input: CreateProjectInput!) { createProject(input: $input) { projectId } }",
      { input: { name: "Api204 Project" } })).createProject.projectId;
    await alpha.gql("mutation($input: CreateProjectTaskInput!) { createProjectTask(input: $input) { taskId } }",
      { input: { projectId, title: "Api204 task", description: "Written by v1.5.14." } });

    // A paired peer, paired as v1.5.14 pairs, and a run delegated to it.
    for (const node of [alpha, beta]) await node.gql("mutation { setRemoteCollaborationEnabled(enabled: true) { enabled } }");
    const invite = (await beta.gql("mutation { createPeerInvite { inviteText } }")).createPeerInvite.inviteText;
    await alpha.gql("mutation($inviteText: String!, $name: String!, $nameOnInviter: String) { acceptPeerInvite(inviteText: $inviteText, name: $name, nameOnInviter: $nameOnInviter) { nodeId } }",
      { inviteText: invite, name: "beta", nameOnInviter: "alpha" });
    await agentDefinition(beta, "Api Analyst");
    await say(alpha, ids.lead, delegate("/api_analyst", "API204-OLD-REMOTE", "beta"), "CALLED API204-OLD-REMOTE");
    ids.remote = await delegatedRunOf(beta, "API204-OLD-REMOTE");

    // Memory Sync both ways: alpha is a source of beta, and the hub of beta.
    for (const [hub, source, sourceId] of [[beta, alpha, "api204-alpha"], [alpha, beta, "api204-beta"]] as const) {
      const token = (await hub.gql("mutation($input: UpdateMemoryHubConfigInput!) { updateMemoryHubConfig(input: $input) { oneTimePlaintextToken } }",
        { input: { enabled: true, advertisedHubBaseUrl: hub.url } })).updateMemoryHubConfig.oneTimePlaintextToken;
      await source.gql("mutation($input: UpdateMemorySyncSourceConfigInput!) { updateMemorySyncSourceConfig(input: $input) { source { enabled } } }",
        { input: { enabled: true, memorySyncSourceId: sourceId, displayName: `Source ${source.label}`, hubBaseUrl: hub.url, hubToken: token, backgroundEnabled: false, batchSize: 25 } });
      const synced = (await source.gql("mutation { startMemorySync { changedFiles committedBatches deferredFiles } }")).startMemorySync;
      expect(synced.committedBatches, JSON.stringify(synced)).toBeGreaterThan(0);
    }
    await wait(2_000);

    // What v1.5.14 itself answers right after a start is what this build is compared with: what a server only loads on
    // request (a provider's model list) is not yet there on either side.
    await Promise.all([alpha.stop(), beta.stop()]);
    await alpha.start();
    await beta.start();

    before = {
      nodeIds: { alpha: await alpha.nodeId(), beta: await beta.nodeId() },
      lists: await listed(alpha),
      tokenUsage: await tokenUsageOf(alpha, "v1.5.14"),
      delegated: await delegatedRunsOf(alpha),
      memorySync: await memorySyncOf(alpha),
      peers: (await alpha.gql("{ peerNodes { nodeId name } }")).peerNodes,
    };
    await Promise.all([alpha.stop(), beta.stop()]);

    // AC-006: the ledger an older install can hold. Only the two statuses are set by the test.
    const removedRows = alpha.ledger().map((row) => String(row.migration_id));
    ids.warned = WARNED_ID;
    ids.failed = removedRows.find((id) => id !== WARNED_ID)!;
    const database = new DatabaseSync(serverDatabasePath(alpha.root, "test"));
    try {
      const update = database.prepare("UPDATE app_data_migration_records SET status = ?, error_message = ? WHERE migration_id = ?");
      expect(Number(update.run("SUCCEEDED_WITH_WARNINGS", null, ids.warned).changes), ids.warned).toBe(1);
      expect(Number(update.run("FAILED", "api204: failed on an older version", ids.failed).changes), ids.failed).toBe(1);
    } finally {
      database.close();
    }
    before.ledger = alpha.ledger();
    receipt.before = before;
    receipt.ids = ids;

    // The update: this build, the same data folders, the same ports.
    alpha.app = THIS_APP;
    beta.app = THIS_APP;
    await alpha.start();
    await beta.start();
  }, 900_000);

  afterAll(async () => {
    await Promise.all([alpha?.stop(), beta?.stop()]);
    if (model) await model.close();
    if (EVIDENCE_DIR) {
      await fs.mkdir(EVIDENCE_DIR, { recursive: true });
      await fs.writeFile(path.join(EVIDENCE_DIR, "oldest-supported-version-upgrade.json"), `${JSON.stringify(receipt, null, 2).split(base).join("<data-root>")}\n`);
    }
    if (!base) return;
    if (process.env.OLDEST_SUPPORTED_KEEP === "1") console.log(`data folders kept at ${base} (alpha port ${alpha?.port}, beta port ${beta?.port})`);
    else await fs.rm(base, { recursive: true, force: true });
  }, 120_000);

  it("UP-001 every listed migration succeeded and everything v1.5.14 stored is listed as before", async () => {
    // The first requests after start go to what used to wait for a removed migration.
    const first = {
      peers: (await alpha.gql("{ peerNodes { nodeId name paired } }")).peerNodes as Json[],
      memorySync: await memorySyncOf(alpha),
      lists: await listed(alpha),
    };
    const nodeIds = { alpha: await alpha.nodeId(), beta: await beta.nodeId() };
    const shown = (await alpha.gql("{ getAppDataMigrations { migrationId status attempts errorMessage canRetry } }")).getAppDataMigrations as Json[];
    const tokenUsage = await tokenUsageOf(alpha, "this build");
    const delegated = await delegatedRunsOf(alpha);
    const histories = {
      solo: await pageTexts(alpha, ids.solo), custom: await pageTexts(alpha, ids.custom), team: await pageTexts(alpha, ids.team),
      org: await pageTexts(alpha, ids.org), lead: await pageTexts(alpha, ids.lead),
      delegatedAgent: await pageTexts(alpha, { kind: "agent", rootRunId: ids.delegatedAgent.agentRunId, agentRunId: ids.delegatedAgent.agentRunId }),
    };
    receipt.after = { nodeIds, first, shown, tokenUsage, delegated, ledger: alpha.ledger() };

    expect(shown.filter((row) => row.status !== "SUCCEEDED"), JSON.stringify(shown)).toEqual([]);
    expect(shown.length).toBeGreaterThan(0);
    const listedIds = new Set(shown.map((row) => row.migrationId));
    const releasedIds = before.ledger.map((row: Json) => row.migration_id as string);
    expect(releasedIds.length).toBeGreaterThan(0);
    expect(releasedIds.filter((id: string) => listedIds.has(id)), "no migration v1.5.14 ran is listed").toEqual([]);
    const after = alpha.ledger();
    expect(after.filter((row) => !listedIds.has(String(row.migration_id))), "the released rows are kept as they were").toEqual(before.ledger);
    expect(after.map((row) => row.migration_id)).toEqual([...releasedIds, ...listedIds].sort());

    expect(nodeIds).toEqual(before.nodeIds);
    expect(first.peers.map(({ nodeId, name }) => ({ nodeId, name }))).toEqual(before.peers);
    expect(first.lists).toEqual(before.lists);
    expect(before.lists.agentRuns.length).toBeGreaterThanOrEqual(3);
    expect(before.lists.teamRuns.length).toBeGreaterThanOrEqual(1);
    expect(before.lists.roots.length).toBeGreaterThanOrEqual(2);
    expect(before.lists.projects).toHaveLength(1);
    expect(before.lists.tasks).toHaveLength(1);
    expect(before.lists.customProviders).toHaveLength(1);
    expect(tokenUsage).toEqual(before.tokenUsage);
    expect(before.tokenUsage.solo.outputTokens).toBeGreaterThan(0);
    expect(delegated).toEqual(before.delegated);
    expect(before.delegated).toEqual({ delegatedAgentUnderLead: true, delegatedTeamUnderLead: true, orgDelegatedUnderOrg: true });
    expect(first.memorySync).toEqual(before.memorySync);
    expect(before.memorySync.importedAgents).toBeGreaterThan(0);
    expect(histories.solo).toContain("ACK API204-OLD-SOLO");
    expect(histories.custom).toContain("ACK API204-OLD-CUSTOM");
    expect(histories.team).toContain("ACK API204-OLD-TEAM");
    expect(histories.org).toContain("ACK API204-OLD-ORG");
    expect(histories.lead).toContain("ACK API204-OLD-LEAD");
    expect(histories.delegatedAgent).toContain("ACK API204-OLD-DELEGATED");
  }, 300_000);

  it("UP-002 work goes on in the old runs, with the old conversation given back to the model", async () => {
    localModel = await localModelsOf(alpha);
    const goOn = async (target: Target, name: string) => {
      const marker = `API204-NEW-${name}`;
      await say(alpha, target, `And now this. ${marker}`, `ACK ${marker}`);
      const request = model.requests.filter((entry) => textOf(entry.messages.filter((m) => m.role === "user").at(-1)?.content).includes(marker)).at(-1)!;
      const sent = request.messages.map((message) => textOf(message.content)).join("\n");
      expect(sent, `${name}: the old turn is in what the model is given`).toContain(`ACK API204-OLD-${name}`);
      const page = await pageTexts(alpha, target);
      expect(page).toContain(`ACK API204-OLD-${name}`);
      expect(page).toContain(`ACK ${marker}`);
      return request;
    };
    await goOn(ids.solo, "SOLO");
    const custom = await goOn(ids.custom, "CUSTOM");
    expect(custom.model).toBe(GATEWAY_MODEL);
    expect(custom.authorization, "the saved key is still used").toBe(`Bearer ${GATEWAY_KEY}`);
    await goOn(ids.team, "TEAM");
    await goOn(ids.org, "ORG");
    await goOn(ids.lead, "LEAD");
    // New delegations from the old runs.
    await say(alpha, ids.lead, delegate("/api_writer", "API204-NEW-DELEGATED"), "CALLED API204-NEW-DELEGATED");
    await delegatedRunOf(alpha, "API204-NEW-DELEGATED");
    await say(alpha, ids.org, delegate("/worker", "API204-NEW-ORGWORK"), "CALLED API204-NEW-ORGWORK");
    await delegatedRunOf(alpha, "API204-NEW-ORGWORK");
  }, 600_000);

  it("UP-003 the updated nodes pair again, delegate and sync both ways", async () => {
    await localModelsOf(beta);
    await pairNodes({ granter: { gql: beta.gql, address: beta.url }, asker: { gql: alpha.gql, address: alpha.url }, granterName: "beta", askerName: "alpha" });
    const peers = (await alpha.gql("{ peerNodes { nodeId name paired } }")).peerNodes as Json[];
    expect(peers).toEqual([{ nodeId: before.nodeIds.beta, name: "beta", paired: true }]);
    await say(alpha, ids.lead, delegate("/api_analyst", "API204-NEW-REMOTE", "beta"), "CALLED API204-NEW-REMOTE");
    await delegatedRunOf(beta, "API204-NEW-REMOTE");
    for (const [hub, source, sourceId] of [[beta, alpha, "api204-alpha"], [alpha, beta, "api204-beta"]] as const) {
      const synced = (await source.gql("mutation { startMemorySync { changedFiles committedBatches deferredFiles } }")).startMemorySync;
      receipt[`sync:${sourceId}`] = synced;
      expect(synced.committedBatches, JSON.stringify(synced)).toBeGreaterThan(0);
      const marker = sourceId === "api204-alpha" ? "API204-NEW-SOLO" : "API204-NEW-REMOTE";
      expect(filesUnder(path.join(hub.memory, "imports", sourceId)).some((file) => readFileSync(file, "utf8").includes(marker)), `${marker} reached ${hub.label}`).toBe(true);
    }
    // A Project and a Task can still be added.
    const projectId = before.lists.projects[0].projectId;
    await alpha.gql("mutation($input: CreateProjectTaskInput!) { createProjectTask(input: $input) { taskId } }",
      { input: { projectId, title: "Api204 new task", description: "Written after the update." } });
    expect((await alpha.gql("query($p: String!) { projectTasks(projectId: $p) { title } }", { p: projectId })).projectTasks).toHaveLength(2);
  }, 600_000);

  it("UP-004 Settings cannot run a removed migration, whatever its old state", async () => {
    for (const migrationId of [ids.warned, ids.failed] as string[]) {
      const row = () => alpha.rows("SELECT * FROM app_data_migration_records WHERE migration_id = ?", migrationId);
      const was = row();
      const answer = await alpha.answer("mutation($id: String!) { runAppDataMigration(migrationId: $id) { success message } }", { id: migrationId });
      receipt[`retry:${migrationId}`] = answer;
      expect(JSON.stringify(answer.errors ?? answer.data)).toContain(`Unknown app data migration '${migrationId}'.`);
      expect(row()).toEqual(was);
    }
    expect(await pageTexts(alpha, ids.team)).toContain("ACK API204-OLD-TEAM");
  }, 120_000);

  it("UP-005 a second start changes nothing", async () => {
    const ledger = alpha.ledger();
    const lists = await listed(alpha);
    await alpha.stop();
    await alpha.start();
    expect(alpha.ledger()).toEqual(ledger);
    expect(await listed(alpha)).toEqual(lists);
  }, 300_000);
});
