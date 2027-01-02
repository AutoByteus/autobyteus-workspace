import fs from "node:fs/promises";
import { existsSync } from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { once } from "node:events";
import { randomUUID } from "node:crypto";
import { createServer, type Server } from "node:http";
import { spawn, type ChildProcess } from "node:child_process";
import WebSocket from "ws";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { sendE2eSendMessageCommand } from "../helpers/websocket-command-helpers.js";
import { builtServerLaunchEnvironment } from "../helpers/built-server-launch-credential.js";

// Which runs were started in the Agent Builder (autobyteus-927: REQ-010, REQ-014, AC-008; DS-102, DS-103), on the BUILT
// server: `dist/app.js` as a child process on a synthesized data root with a private HOME. Only the model is scripted: a
// test-owned HTTP endpoint answers LM Studio's model list and chat completions for the native runtime.
//   AB-E2E-001 runs started with `builderPage` (an agent through `prepareAgentRun`, as the page starts it, and
//              a Team through `createAgentTeamRun` with its title) are recorded in
//              `agent-builder/agent_builder_runs.json` and carry the mark in both history reads; runs started in a normal
//              chat are not recorded and carry no mark.
//   AB-E2E-002 the history's limit of newest runs per agent and folder counts ordinary runs only: every run of the Agent
//              Builder stays listed.
//   AB-E2E-003 "Archive all" of an agent's folder group archives its ordinary runs and leaves the Agent Builder's.
//   AB-E2E-004 after a restart both pages retain their marks (1083) and a conversation goes on; a deleted one leaves both reads.
//   AB-E2E-005 a record the server can't read is moved aside at the start: the conversations are listed as ordinary runs,
//              nothing is lost, and new ones are recorded again.
// Prerequisite: pnpm -C autobyteus-server-ts build (current dist). Run:
//   env -i PATH="$PATH" HOME="$(cd "$(mktemp -d)" && pwd -P)" TMPDIR="$TMPDIR" \
//     pnpm -C autobyteus-server-ts exec vitest run tests/e2e/agent-builder --no-watch

const ENABLED = existsSync(path.resolve("dist/app.js"));
const NATIVE = "autobyteus";
const NATIVE_KEY = "ab-native";

type Json = Record<string, any>;
type Frame = { type: string; payload: Json };
type Kind = "agent" | "agent_team";
type Recorded = { kind: Kind; runId: string };
type Listed = { kind: Kind; runId: string; builderPage: string | null; summary: string };

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const until = async (check: () => boolean | Promise<boolean>, label: string, ms = 60_000) => {
  const deadline = Date.now() + ms;
  while (Date.now() < deadline) { if (await check()) return; await wait(100); }
  throw new Error(`Timed out: ${label}`);
};
const freePort = () => new Promise<number>((resolve, reject) => {
  const server = net.createServer(); server.once("error", reject);
  server.listen(0, "127.0.0.1", () => { const { port } = server.address() as net.AddressInfo; server.close(() => resolve(port)); });
});

/** A stand-in for LM Studio: model list on GET, a streamed answer "OK" on every chat completion. */
const startFakeModel = async () => {
  const server: Server = createServer(async (req, res) => {
    if (req.method === "GET") {
      res.setHeader("content-type", "application/json");
      res.end(JSON.stringify({ models: [{ key: NATIVE_KEY, max_context_length: 32768, loaded_instances: [{ config: { context_length: 32768 } }] }] }));
      return;
    }
    let raw = "";
    for await (const chunk of req) raw += chunk;
    const base = { id: `ab-${randomUUID()}`, object: "chat.completion.chunk", created: 1, model: (JSON.parse(raw) as Json).model };
    res.writeHead(200, { "content-type": "text/event-stream" });
    for (const choice of [{ index: 0, delta: { role: "assistant", content: "OK" }, finish_reason: null }, { index: 0, delta: {}, finish_reason: "stop" }]) {
      res.write(`data: ${JSON.stringify({ ...base, choices: [choice] })}\n\n`);
    }
    res.end("data: [DONE]\n\n");
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const origin = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
  return { origin, close: () => { server.closeAllConnections(); return new Promise<void>((resolve) => server.close(() => resolve())); } };
};
type FakeModel = Awaited<ReturnType<typeof startFakeModel>>;

/** One built node on its own data root, port and database. */
class Node {
  child: ChildProcess | null = null;
  logs = "";
  port = 0;
  constructor(readonly root: string, private readonly lm: FakeModel) {}
  get url() { return `http://127.0.0.1:${this.port}`; }
  get recordFolder() { return path.join(this.root, "agent-builder"); }
  get recordFile() { return path.join(this.recordFolder, "agent_builder_runs.json"); }
  async start(): Promise<void> {
    if (!this.port) this.port = await freePort();
    await fs.mkdir(path.join(this.root, "home"), { recursive: true });
    await fs.writeFile(path.join(this.root, ".env"), `APP_ENV=test\nAUTOBYTEUS_SERVER_HOST=${this.url}\n`);
    const env = Object.fromEntries(["PATH", "USER", "LANG", "LC_ALL", "TMPDIR", "SHELL", "TERM"].flatMap((key) => process.env[key] === undefined ? [] : [[key, process.env[key]]]));
    Object.assign(env, { HOME: path.join(this.root, "home"), AUTOBYTEUS_AGENT_PACKAGE_ROOTS: "", LMSTUDIO_HOSTS: this.lm.origin });
    this.logs = "";
    this.child = spawn(process.execPath, [path.resolve("dist/app.js"), "--data-dir", this.root, "--host", "127.0.0.1", "--port", String(this.port)],
      { env: { ...env, ...builtServerLaunchEnvironment() }, stdio: ["ignore", "pipe", "pipe"] });
    this.child.stdout!.on("data", (data: Buffer) => { this.logs += data.toString(); });
    this.child.stderr!.on("data", (data: Buffer) => { this.logs += data.toString(); });
    await until(async () => {
      if (this.child!.exitCode !== null) throw new Error(`the node exited: ${this.logs.slice(-3000)}`);
      return fetch(`${this.url}/rest/health`).then((response) => response.ok, () => false);
    }, "node ready", 120_000);
    await this.gql("mutation($p: String!, $r: String) { reloadProviderModelCatalog(providerId: $p, runtimeKind: $r) { llmModels { modelIdentifier } } }", { p: "LMSTUDIO", r: NATIVE });
  }
  async stop(): Promise<void> {
    if (!this.child || this.child.exitCode !== null) return;
    const exited = once(this.child, "exit");
    this.child.kill("SIGTERM");
    const force = setTimeout(() => this.child?.kill("SIGKILL"), 15_000);
    try { await exited; } finally { clearTimeout(force); }
  }
  async gql<T = any>(query: string, variables?: Record<string, unknown>): Promise<T> {
    const response = await fetch(`${this.url}/graphql`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ query, variables }) });
    const body = await response.json() as { data?: T; errors?: unknown[] };
    if (!response.ok || !body.data || body.errors?.length) throw new Error(JSON.stringify(body.errors ?? body));
    return body.data;
  }
  /** A run's stream, connected, with every frame kept. */
  private async open(route: string): Promise<{ socket: WebSocket; frames: Frame[] }> {
    const frames: Frame[] = [];
    const socket = new WebSocket(`ws://127.0.0.1:${this.port}/ws/${route}`);
    socket.on("message", (raw: unknown) => { try { const frame = JSON.parse(String(raw)) as Frame; if (typeof frame.type === "string") frames.push(frame); } catch { /* not JSON */ } });
    await new Promise<void>((resolve, reject) => { socket.once("open", () => resolve()); socket.once("error", reject); });
    await until(() => frames.some((frame) => frame.type === "CONNECTED"), `${route} CONNECTED`);
    return { socket, frames };
  }
  /**
   * One turn: sends the message on the run's stream and waits until the turn ends. A Team member's own turn frames come on
   * that member's stream (`teamRunId`), while the message goes to the Team's.
   */
  async turn(agentRunId: string, content: string, teamRunId?: string): Promise<void> {
    const root = await this.open(teamRunId ? `agent-team/${teamRunId}` : `agent/${agentRunId}`);
    const own = teamRunId ? await this.open(`agent/${agentRunId}?root_kind=agent_team&root_run_id=${teamRunId}`) : root;
    try {
      const mark = own.frames.length;
      sendE2eSendMessageCommand(root.socket, { agent_run_id: agentRunId, content });
      const ended = () => own.frames.slice(mark).some((frame) => ["TURN_COMPLETED", "TURN_FAILED", "ERROR"].includes(frame.type));
      await until(ended, `turn: ${content}`, 120_000);
      expect(own.frames.slice(mark).filter((frame) => frame.type === "TURN_FAILED" || frame.type === "ERROR")).toEqual([]);
    } finally {
      root.socket.terminate();
      own.socket.terminate();
    }
  }
}

const HISTORY_GROUPS = `workspaceRootPath
  agentDefinitions { agentDefinitionId runs { runId summary builderPage } }
  teamDefinitions { teamDefinitionId runs { teamRunId summary builderPage } }`;
const rowsOf = (groups: Json[]): Listed[] => groups.flatMap((group) => [
  ...(group.agentDefinitions as Json[]).flatMap((definition) => (definition.runs as Json[])
    .map((run) => ({ kind: "agent" as const, runId: run.runId as string, builderPage: run.builderPage as string | null, summary: run.summary as string }))),
  ...(group.teamDefinitions as Json[]).flatMap((definition) => (definition.runs as Json[])
    .map((run) => ({ kind: "agent_team" as const, runId: run.teamRunId as string, builderPage: run.builderPage as string | null, summary: run.summary as string }))),
]);

describe.runIf(ENABLED)("runs started in the Agent Builder, on a built node (autobyteus-927)", () => {
  let base = "";
  let folder = "";
  let workspaceId = "";
  let lm: FakeModel;
  let node: Node;
  let model = "";
  let appRun = "";

  const native = () => ({ llmModelIdentifier: model, llmConfig: null, autoExecuteTools: true, runtimeKind: NATIVE });
  const newAgent = async (name: string) => (await node.gql<{ createAgentDefinition: { id: string } }>(
    "mutation($input: CreateAgentDefinitionInput!) { createAgentDefinition(input: $input) { id } }",
    { input: { name: `${name} ${randomUUID().slice(0, 6)}`, role: "assistant", description: `${name} (Agent Builder E2E)`, instructions: "Answer briefly.", toolNames: [] } })).createAgentDefinition.id;
  const newTeam = async (lead: string, helper: string) => {
    const name = `AB Crew ${randomUUID().slice(0, 6)}`;
    return (await node.gql<{ createAgentTeamDefinition: { id: string } }>(
      "mutation($input: CreateAgentTeamDefinitionInput!) { createAgentTeamDefinition(input: $input) { id } }",
      { input: { name, description: name, instructions: "Answer briefly.", coordinatorMemberName: "lead",
        nodes: [{ memberName: "lead", ref: lead, refScope: "SHARED" }, { memberName: "helper", ref: helper, refScope: "SHARED" }] } })).createAgentTeamDefinition.id;
  };
  /** An agent's conversation as the composer starts it: prepare the run, then send its first message. */
  const agentConversation = async (agentDefinitionId: string, message: string, builderPage?: "AGENT_BUILDER" | "APP_BUILDER") => {
    const prepared = (await node.gql<{ prepareAgentRun: { success: boolean; message: string; runId: string } }>(
      "mutation($input: CreateAgentRunInput!) { prepareAgentRun(input: $input) { success message runId } }",
      { input: { agentDefinitionId, workspaceRootPath: folder, ...native(), builderPage } })).prepareAgentRun;
    expect(prepared.success, prepared.message).toBe(true);
    await node.turn(prepared.runId, message);
    return prepared.runId;
  };
  const teamConversation = async (team: { teamDefinitionId: string; lead: string; helper: string }, message: string, inAgentBuilder: boolean, title?: string) => {
    const scope = { ...native(), workspaceRootPath: folder };
    const created = (await node.gql<{ createAgentTeamRun: { success: boolean; message: string; teamRunId: string } }>(
      "mutation($input: CreateAgentTeamRunInput!) { createAgentTeamRun(input: $input) { success message teamRunId } }",
      { input: { teamDefinitionId: team.teamDefinitionId, teamConfigs: [{ teamAddress: "/", ...scope }],
        memberConfigs: [{ memberAddress: "/lead", agentDefinitionId: team.lead, ...scope }, { memberAddress: "/helper", agentDefinitionId: team.helper, ...scope }],
        ...(inAgentBuilder ? { builderPage: "AGENT_BUILDER" } : {}), ...(title ? { initialSummary: title } : {}) } })).createAgentTeamRun;
    expect(created.success, created.message).toBe(true);
    const tree = JSON.parse(await fs.readFile(path.join(node.root, "memory", "agent_teams", created.teamRunId, "team_run_execution_tree.json"), "utf8")) as { rootTeam: { members: Json[] } };
    const lead = tree.rootTeam.members.find((member) => member.address === "/lead")?.agentRunId as string | undefined;
    expect(lead, "the coordinator's run id").toBeTruthy();
    await node.turn(lead!, message, created.teamRunId);
    return created.teamRunId;
  };

  const allFolders = async (limitPerAgent: number | null = 6) => rowsOf((await node.gql<{ listWorkspaceRunHistory: Json[] }>(
    `query($limitPerAgent: Int) { listWorkspaceRunHistory(limitPerAgent: $limitPerAgent) { ${HISTORY_GROUPS} } }`, { limitPerAgent })).listWorkspaceRunHistory);
  const oneFolder = async (limitPerAgent: number | null = 6) => rowsOf([(await node.gql<{ workspaceRunHistory: Json }>(
    `query($workspaceId: String!, $limitPerAgent: Int) { workspaceRunHistory(workspaceId: $workspaceId, limitPerAgent: $limitPerAgent) { ${HISTORY_GROUPS} } }`,
    { workspaceId, limitPerAgent })).workspaceRunHistory]);
  const marksOf = (rows: Listed[], ids: string[]) => Object.fromEntries(ids.map((id) => [id, rows.find((row) => row.runId === id)?.builderPage]));
  const record = async () => (JSON.parse(await fs.readFile(node.recordFile, "utf8")) as { runs: Recorded[] }).runs;

  // The runs the earlier cases leave for the later ones.
  let builderAgentRun = "";
  let builderTeamRun = "";
  let chatAgentRun = "";
  let chatTeamRun = "";
  let builderAgent = "";

  beforeAll(async () => {
    base = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), "agent-builder-runs-")));
    folder = path.join(base, "workspace");
    await fs.mkdir(folder, { recursive: true });
    lm = await startFakeModel();
    node = new Node(path.join(base, "node"), lm);
    await node.start();
    const models = (await node.gql<{ providerModelCatalogSnapshots: Array<{ llmModels: Array<{ modelIdentifier: string }> }> }>(
      "query($r: String) { providerModelCatalogSnapshots(runtimeKind: $r) { llmModels { modelIdentifier } } }", { r: NATIVE }))
      .providerModelCatalogSnapshots.flatMap((snapshot) => snapshot.llmModels.map((entry) => entry.modelIdentifier));
    model = models.find((id) => id.startsWith(`${NATIVE_KEY}:`)) ?? "";
    expect(model, models.join(", ")).not.toBe("");
    workspaceId = (await node.gql<{ createWorkspace: { workspaceId: string } }>(
      "mutation($input: CreateWorkspaceInput!) { createWorkspace(input: $input) { workspaceId } }", { input: { rootPath: folder } })).createWorkspace.workspaceId;
  }, 240_000);

  afterAll(async () => {
    await node?.stop();
    if (lm) await lm.close();
    if (base) await fs.rm(base, { recursive: true, force: true });
  }, 120_000);

  it("AB-E2E-001: the server records the runs started in the Agent Builder and marks them in both history reads", async () => {
    builderAgent = await newAgent("AB Builder");
    const lead = await newAgent("AB Lead");
    const helper = await newAgent("AB Helper");
    const team = { teamDefinitionId: await newTeam(lead, helper), lead, helper };
    expect(existsSync(node.recordFile), "a node without such a run has no record").toBe(false);

    chatAgentRun = await agentConversation(builderAgent, "a normal chat with the builder");
    expect(existsSync(node.recordFile), "a normal chat is not recorded").toBe(false);
    builderAgentRun = await agentConversation(builderAgent, "I want an agent that sorts my notes", "AGENT_BUILDER");
    builderTeamRun = await teamConversation(team, "the whole order for the builder team", true, "Improve Note Sorter");
    chatTeamRun = await teamConversation(team, "a normal chat with the team", false);

    expect(await record()).toEqual([{ kind: "agent", runId: builderAgentRun }, { kind: "agent_team", runId: builderTeamRun }]);
    const ids = [chatAgentRun, builderAgentRun, builderTeamRun, chatTeamRun];
    const expected = { [chatAgentRun]: null, [builderAgentRun]: "AGENT_BUILDER", [builderTeamRun]: "AGENT_BUILDER", [chatTeamRun]: null };
    const all = await allFolders();
    expect(marksOf(all, ids)).toEqual(expected);
    expect(marksOf(await oneFolder(), ids)).toEqual(expected);
    // The title the page gives stands; without one the first message is the title.
    expect(all.find((row) => row.runId === builderTeamRun)?.summary).toBe("Improve Note Sorter");
    // A normal chat's title is written after its first message is taken in, so it is waited for.
    await until(async () => (await allFolders()).find((row) => row.runId === chatTeamRun)?.summary === "a normal chat with the team", "the chat's title");
  }, 300_000);

  it("AB-E2E-002: the limit of newest runs counts ordinary runs only, so no run of the Agent Builder drops out", async () => {
    const newer: string[] = [];
    for (let index = 1; index <= 7; index += 1) newer.push(await agentConversation(builderAgent, `normal chat ${index}`));
    // Newest first: chats 7..1, then the Agent Builder's run, then the first chat. Six places for ordinary runs.
    const expected = [...newer.slice(1), builderAgentRun].sort();
    for (const rows of [await allFolders(), await oneFolder()]) {
      expect(rows.filter((row) => row.kind === "agent").map((row) => row.runId).sort()).toEqual(expected);
    }
    expect((await allFolders(null)).filter((row) => row.kind === "agent").map((row) => row.runId).sort())
      .toEqual([chatAgentRun, builderAgentRun, ...newer].sort());
  }, 300_000);

  it("AB-E2E-003: \"Archive all\" of a folder's agent archives its ordinary runs and leaves the Agent Builder's", async () => {
    const agentRuns = (await allFolders(null)).filter((row) => row.kind === "agent").map((row) => row.runId);
    for (const agentRunId of agentRuns) {
      const stopped = (await node.gql<{ terminateAgentRun: { success: boolean; message: string } }>(
        "mutation($agentRunId: String!) { terminateAgentRun(agentRunId: $agentRunId) { success message } }", { agentRunId })).terminateAgentRun;
      expect(stopped.success, stopped.message).toBe(true);
    }
    const archived = (await node.gql<{ archiveStoredAgentRunGroup: { archivedRunIds: string[]; activeRunIds: string[]; failedRunIds: string[] } }>(
      "mutation($workspaceRootPath: String!, $agentDefinitionId: String!) { archiveStoredAgentRunGroup(workspaceRootPath: $workspaceRootPath, agentDefinitionId: $agentDefinitionId) { archivedRunIds activeRunIds failedRunIds } }",
      { workspaceRootPath: folder, agentDefinitionId: builderAgent })).archiveStoredAgentRunGroup;
    expect([archived.activeRunIds, archived.failedRunIds]).toEqual([[], []]);
    expect([...archived.archivedRunIds].sort()).toEqual(agentRuns.filter((id) => id !== builderAgentRun).sort());
    expect((await allFolders(null)).filter((row) => row.kind === "agent").map((row) => row.runId)).toEqual([builderAgentRun]);
  }, 300_000);

  it("AB-E2E-004: after a restart both pages retain their marks (1083) and a conversation goes on; a deleted one leaves both reads", async () => {
    appRun = await agentConversation(await newAgent("App Studio"), "a library app", "APP_BUILDER");
    await node.stop();
    const appFile = path.join(node.root, "app-builder", "app_builder_runs.json");
    expect(JSON.parse(await fs.readFile(appFile, "utf8")).runs).toEqual([{ kind: "agent", runId: appRun }]);
    await node.start();
    const ids = [builderAgentRun, builderTeamRun, chatTeamRun, appRun];
    const expected = {
      [builderAgentRun]: "AGENT_BUILDER", [builderTeamRun]: "AGENT_BUILDER", [chatTeamRun]: null, [appRun]: "APP_BUILDER",
    };
    expect(marksOf(await allFolders(), ids)).toEqual(expected);
    expect(marksOf(await oneFolder(), ids)).toEqual(expected);
    await node.turn(builderAgentRun, "go on after the restart");
    expect(marksOf(await allFolders(), [builderAgentRun])).toEqual({ [builderAgentRun]: "AGENT_BUILDER" });

    const stopped = (await node.gql<{ terminateAgentRun: { success: boolean; message: string } }>(
      "mutation($agentRunId: String!) { terminateAgentRun(agentRunId: $agentRunId) { success message } }", { agentRunId: builderAgentRun })).terminateAgentRun;
    expect(stopped.success, stopped.message).toBe(true);
    const deleted = (await node.gql<{ deleteStoredRun: { success: boolean; message: string } }>(
      "mutation($runId: String!) { deleteStoredRun(runId: $runId) { success message } }", { runId: builderAgentRun })).deleteStoredRun;
    expect(deleted.success, deleted.message).toBe(true);
    for (const rows of [await allFolders(null), await oneFolder(null)]) expect(rows.map((row) => row.runId)).not.toContain(builderAgentRun);
    // The record is only appended: the entry of a deleted run stays and matches nothing.
    expect((await record()).map((run) => run.runId)).toEqual([builderAgentRun, builderTeamRun]);
  }, 300_000);

  it("AB-E2E-005: a record that can't be read is moved aside; its conversations are ordinary runs and new ones are recorded", async () => {
    await node.stop();
    await fs.writeFile(node.recordFile, "{ not this file");
    await node.start();
    expect(marksOf(await allFolders(), [builderTeamRun, appRun])).toEqual({ [builderTeamRun]: null, [appRun]: "APP_BUILDER" });
    const aside = (await fs.readdir(node.recordFolder)).filter((name) => /^agent_builder_runs\.unreadable-.+\.json$/.test(name));
    expect(aside).toHaveLength(1);
    expect(await fs.readFile(path.join(node.recordFolder, aside[0]!), "utf8")).toBe("{ not this file");
    expect(node.logs).toContain("can't be read");
    const after = await agentConversation(builderAgent, "start again", "AGENT_BUILDER");
    expect(await record()).toEqual([{ kind: "agent", runId: after }]);
    expect(marksOf(await allFolders(), [after])).toEqual({ [after]: "AGENT_BUILDER" });
  }, 300_000);
});
