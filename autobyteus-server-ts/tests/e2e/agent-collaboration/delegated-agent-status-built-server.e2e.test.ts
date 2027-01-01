// What a delegator reads with `get_agent_status` about a delegated agent or member, on the BUILT server.
// Why its last turn failed (autobyteus-998: REQ-001, REQ-002, REQ-005, REQ-006; AC-001 … AC-006, AC-009; UC-001 … UC-005).
// Every answer also names where each agent's memory is (autobyteus-379: its AC-001, AC-002, AC-007 and UC-004): an
// expected answer holds exactly the places that are there. A run whose only turn failed has no journal yet; every agent
// that has finished a turn has all three (asserted in 005, and for single cases in 001, 006, 010 and 011).
//
// The node is `dist/app.js` as a child process on its own data root, private HOME and database. Nothing real is called:
// - delegator, native runtime: a test-owned HTTP endpoint answers LM Studio's model list and chat completions;
//   `NATIVE_CALL:{…}` in the last user message makes the model call that tool, so the test reads the tool result and the
//   tool list exactly as the model got them; `NATIVE_REFUSE` in it (and no call) makes the endpoint answer 429;
// - delegator, MCP: `tests/fixtures/agy-failure-cli.mjs` calls and lists the agent tools over the run's real MCP session;
// - workers: `tests/fixtures/codex-usage-limit-app-server.mjs`; its state file makes the next turn answer (`ok`), fail at
//   the usage limit (`limit`) or fail with a server error (`error`).
// Delegations, user messages, Stop, the failure card's Continue, a model change, server restarts and the idle shutdown
// are the product's own; the idle grace is set to its 60 s minimum through the server setting.
//   DSR-E2E-001 a live team with two failed members: each reads `error` with its own reason, the member that worked and
//               the team none (AC-004, AC-007); the description the native delegator's model gets (AC-009).
//   DSR-E2E-002 the same team stopped by a user, then the server restarted: `stopped` with the same reasons, the same
//               answer after the restart, and reading starts and writes nothing (AC-002, AC-003).
//   DSR-E2E-003 delegated agents that failed at the limit, one stopped by a user, one still live at a restart (AC-001, AC-003).
//   DSR-E2E-004 after a restart only the coordinator is started: the team reads `running`, then `idle`; the failed
//               members stay `stopped` with their reasons (AC-005).
//   DSR-E2E-005 failed members and an agent that work again (user's Continue, delegator's message): no old reason when
//               idle, stopped, or after a restart (AC-006, REQ-005).
//   DSR-E2E-006 the delegator moves a stopped failed agent to another runtime: the reason stays until it works again.
//   DSR-E2E-007 a retried turn stopped before it answers, by a user and by a restart: no old reason (REQ-005).
//   DSR-E2E-008 a failed team and agent that shut down by themselves after idling: `stopped` with the reasons (REQ-001).
//   DSR-E2E-009 the MCP delegator: the listed description, and the reason while live and once stopped (AC-009, AC-004, AC-001).
//   DSR-E2E-010 a delegated agent on the native runtime, refused by its model provider, then a server restart: the reason is
//               the message of the failure the app shows for that turn (AC-001, AC-003, REQ-002).
//   DSR-E2E-011 a delegated agent still in its first turn has no journal path, and gets it once a stop ended the turn
//               (autobyteus-379 UC-004).
//   DSR-E2E-012 a delegated Team of an installed package whose agents are its own (team-local): each member's three paths
//               are the ones of its own definition, as it was told them itself (autobyteus-379 UC-002, UC-003).
// Prerequisite: `pnpm -C autobyteus-server-ts build` (current dist); without `dist/app.js` the file is skipped. No
// credentials. About 3 minutes. Linux and macOS. Run (in autobyteus-server-ts):
//   env -i PATH="$PATH" HOME="$(cd "$(mktemp -d)" && pwd -P)" TMPDIR="$TMPDIR" \
//     pnpm exec vitest run tests/e2e/agent-collaboration/delegated-agent-status-built-server.e2e.test.ts --no-watch
// Optional: DELEGATED_STATUS_E2E_EVIDENCE_DIR=<dir> keeps a JSON receipt (every status answer a delegator got).
import { createHash, randomUUID } from "node:crypto";
import { once } from "node:events";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import fs from "node:fs/promises";
import { createServer, type Server } from "node:http";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { spawn, type ChildProcess } from "node:child_process";
import WebSocket from "ws";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { historyEntriesOfFrames } from "../../helpers/history-entries.js";
import { builtServerLaunchEnvironment } from "../helpers/built-server-launch-credential.js";
import { sendE2eSendMessageCommand } from "../helpers/websocket-command-helpers.js";

const ENABLED = existsSync(path.resolve("dist/app.js")) && process.platform !== "win32";
const EVIDENCE_DIR = process.env.DELEGATED_STATUS_E2E_EVIDENCE_DIR?.trim() || "";
const CODEX_FAKE = path.resolve("tests/fixtures/codex-usage-limit-app-server.mjs");
const AGY_FAKE = path.resolve("tests/fixtures/agy-failure-cli.mjs");
const NATIVE = "autobyteus";
const NATIVE_KEY = "dsr-native";
const CODEX = { runtime: "codex_app_server", model: "gpt-e2e" };
const AGY_LAUNCH = { runtimeKind: "antigravity_cli", llmModelIdentifier: "gemini-3.8-flash-low" };
/** The messages the scripted Codex sends for a used-up limit and for a server error: the reason must be exactly these. */
const LIMIT_MESSAGE = "You've hit your usage limit. Try again later.";
const SERVER_ERROR_MESSAGE = "Model service unavailable.";
/** What the stand-in provider of the native runtime answers, with status 429, to a refused call. */
const REFUSAL_MESSAGE = "The usage limit of this model has been reached.";
const DESCRIPTION = "Read the status (running, idle, error or stopped) of a local agent or team you delegated, including each team member. " +
  "A reason says that its last turn failed, and why; one that stopped normally has none. Starts nothing. " +
  "waiting_for_user says that it has asked the user for something, and what, and waits for the answer: its work is not finished. " +
  "Only the user can answer it, in that agent's chat; you may remind the user. " +
  "Also gives where each agent's memory is, to read or pass on: episodic_catalog (the list of all its runs), " +
  "semantic_memory_folder (what it has learned) and work_journal_folder (what it did in this run). " +
  "A path is left out when nothing is there yet.";
const GRACE_KEY = "AUTOBYTEUS_TASK_EXECUTION_IDLE_SHUTDOWN_GRACE_MS";

type Json = Record<string, any>;
type Frame = { type: string; payload: Json };
type Target = { target_agent_run_id: string } | { target_team_run_id: string };
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const until = async <T>(probe: () => T | undefined | null | false | Promise<T | undefined | null | false>, label: string, ms = 60_000): Promise<T> => {
  const deadline = Date.now() + ms;
  let last: unknown;
  while (Date.now() < deadline) {
    const value = await probe();
    if (value !== undefined && value !== null && value !== false) return value as T;
    last = value;
    await wait(150);
  }
  throw new Error(`Timed out after ${ms} ms waiting for ${label} (last: ${JSON.stringify(last)})`);
};
const freePort = () => new Promise<number>((resolve, reject) => {
  const server = net.createServer(); server.once("error", reject);
  server.listen(0, "127.0.0.1", () => { const { port } = server.address() as net.AddressInfo; server.close(() => resolve(port)); });
});
const textOf = (content: unknown): string => typeof content === "string" ? content
  : Array.isArray(content) ? content.map((part: Json) => part?.text ?? "").join("") : JSON.stringify(content ?? "");
const filesUnder = (dir: string): string[] => {
  let names: string[] = [];
  try { names = readdirSync(dir); } catch { return []; }
  return names.flatMap((name) => {
    const full = path.join(dir, name);
    const entry = statSync(full, { throwIfNoEntry: false });
    return entry?.isDirectory() ? filesUnder(full) : entry ? [full] : [];
  });
};
const segment = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
const byName = (answer: Json): Json => Object.fromEntries((answer.members as Json[]).map((member) => [member.name, member]));

/** A stand-in for LM Studio: model list on GET, a streamed chat completion on POST; it records every request body. */
const startFakeLmStudio = async () => {
  const requests: Json[] = [];
  const server: Server = createServer(async (req, res) => {
    if (req.method === "GET") {
      res.setHeader("content-type", "application/json");
      res.end(JSON.stringify({ models: [{ key: NATIVE_KEY, max_context_length: 131072, loaded_instances: [{ config: { context_length: 131072 } }] }] }));
      return;
    }
    let raw = "";
    for await (const chunk of req) raw += chunk;
    const body = JSON.parse(raw) as Json;
    requests.push(body);
    const last = (body.messages as Json[]).at(-1) ?? {};
    const call = last.role === "user" ? /NATIVE_CALL:(\{.*\})/s.exec(textOf(last.content)) : null;
    if (!call && last.role === "user" && textOf(last.content).includes("NATIVE_REFUSE")) {
      // `x-should-retry: false` keeps the client from its own retries, so the case does not wait for their back-off.
      res.writeHead(429, { "content-type": "application/json", "x-should-retry": "false" });
      res.end(JSON.stringify({ error: { message: REFUSAL_MESSAGE, type: "usage_limit_reached" } }));
      return;
    }
    const base = { id: `dsr-${requests.length}`, object: "chat.completion.chunk", created: 1, model: body.model };
    const choices = call
      ? [{ index: 0, delta: { role: "assistant", content: null, tool_calls: [{ index: 0, id: `call_${randomUUID().slice(0, 8)}`, type: "function",
          function: { name: JSON.parse(call[1]!).name, arguments: JSON.stringify(JSON.parse(call[1]!).arguments) } }] }, finish_reason: null },
        { index: 0, delta: {}, finish_reason: "tool_calls" }]
      : [{ index: 0, delta: { role: "assistant", content: "OK" }, finish_reason: null }, { index: 0, delta: {}, finish_reason: "stop" }];
    res.writeHead(200, { "content-type": "text/event-stream" });
    for (const choice of choices) res.write(`data: ${JSON.stringify({ ...base, choices: [choice] })}\n\n`);
    res.end("data: [DONE]\n\n");
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const origin = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
  return { origin, requests, close: () => { server.closeAllConnections(); return new Promise<void>((resolve) => server.close(() => resolve())); } };
};
type FakeModel = Awaited<ReturnType<typeof startFakeLmStudio>>;

/** The built node on its own data root, port and database. */
class Node {
  child: ChildProcess | null = null;
  logs = "";
  port = 0;
  private sockets: WebSocket[] = [];
  constructor(readonly root: string, private readonly lm: FakeModel) {}
  get memory() { return path.join(this.root, "memory"); }
  get url() { return `http://127.0.0.1:${this.port}`; }
  get codexLog() { return path.join(this.root, "codex-turns.jsonl"); }
  /** The scripted Codex's state for its next turns; `reported: false` keeps its limits read at 10 %, so launches stay open. */
  setCodex(mode: "ok" | "limit" | "error"): Promise<void> {
    return fs.writeFile(path.join(this.root, "codex-state.json"), JSON.stringify({ mode, reported: false }));
  }
  codexTurns(): Json[] {
    return existsSync(this.codexLog) ? readFileSync(this.codexLog, "utf8").split("\n").filter(Boolean).map((line) => JSON.parse(line) as Json) : [];
  }
  async start(): Promise<void> {
    if (!this.port) this.port = await freePort();
    await fs.mkdir(path.join(this.root, "home"), { recursive: true });
    await fs.writeFile(path.join(this.root, ".env"), `APP_ENV=test\nAUTOBYTEUS_SERVER_HOST=${this.url}\n`);
    const env = Object.fromEntries(["PATH", "USER", "LANG", "LC_ALL", "TMPDIR", "SHELL", "TERM"].flatMap((key) => process.env[key] === undefined ? [] : [[key, process.env[key]]]));
    Object.assign(env, { HOME: path.join(this.root, "home"), AUTOBYTEUS_AGENT_PACKAGE_ROOTS: "", LMSTUDIO_HOSTS: this.lm.origin,
      CODEX_APP_SERVER_COMMAND: CODEX_FAKE, CODEX_FAKE_STATE: path.join(this.root, "codex-state.json"), CODEX_FAKE_LOG: this.codexLog,
      CODEX_FAKE_MODEL: CODEX.model, ANTIGRAVITY_CLI_COMMAND: AGY_FAKE, AGY_FAKE_CASE: "linked_skills" });
    this.logs = "";
    this.child = spawn(process.execPath, [path.resolve("dist/app.js"), "--data-dir", this.root, "--host", "127.0.0.1", "--port", String(this.port)],
      { env: { ...env, ...builtServerLaunchEnvironment() }, stdio: ["ignore", "pipe", "pipe"] });
    this.child.stdout!.on("data", (data: Buffer) => { this.logs += data.toString(); });
    this.child.stderr!.on("data", (data: Buffer) => { this.logs += data.toString(); });
    await until(async () => {
      if (this.child!.exitCode !== null) throw new Error(`server exited: ${this.logs.slice(-3000)}`);
      return (await fetch(`${this.url}/rest/health`).then((response) => response.ok, () => false));
    }, "the server is ready", 120_000);
    await this.gql("mutation($p: String!, $r: String) { reloadProviderModelCatalog(providerId: $p, runtimeKind: $r) { llmModels { modelIdentifier } } }", { p: "LMSTUDIO", r: NATIVE });
  }
  async stop(): Promise<void> {
    for (const socket of this.sockets.splice(0)) socket.terminate();
    if (!this.child || this.child.exitCode !== null || this.child.signalCode !== null) return;
    const exited = once(this.child, "exit");
    this.child.kill("SIGTERM");
    const force = setTimeout(() => this.child?.kill("SIGKILL"), 20_000);
    try { await exited; } finally { clearTimeout(force); }
  }
  async restart(): Promise<void> { await this.stop(); await this.start(); }
  async gql<T = any>(query: string, variables?: Record<string, unknown>): Promise<T> {
    const response = await fetch(`${this.url}/graphql`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ query, variables }) });
    const body = await response.json() as { data?: T; errors?: unknown[] };
    if (!response.ok || !body.data || body.errors?.length) throw new Error(JSON.stringify(body.errors ?? body));
    return body.data;
  }
  /** A stream (`/ws/agent/<id>` or `/ws/agent-team/<id>`), every frame kept. */
  async open(route: string): Promise<{ frames: Frame[]; socket: WebSocket }> {
    const frames: Frame[] = [];
    const socket = new WebSocket(`ws://127.0.0.1:${this.port}/ws/${route}`);
    this.sockets.push(socket);
    socket.on("message", (raw: unknown) => { try { const parsed = JSON.parse(String(raw)) as Frame; if (typeof parsed.type === "string") frames.push(parsed); } catch { /* not JSON */ } });
    await new Promise<void>((resolve, reject) => { socket.once("open", () => resolve()); socket.once("error", reject); });
    await until(() => frames.some((frame) => frame.type === "CONNECTED" || frame.type === "TEAM_EXECUTION_VIEW_SNAPSHOT"), `${route} connected`);
    return { frames, socket };
  }
}

describe.runIf(ENABLED)("get_agent_status says why a delegated agent's last turn failed and where its memory is, on the built server (autobyteus-998, autobyteus-379)", () => {
  let base = "";
  let lm: FakeModel;
  let node: Node;
  let model = "";
  let calls = 0;
  const names: Record<string, string> = {};
  const ids: Record<string, string> = {};
  const receipt: Json = {};
  const record = (caseId: string, label: string, value: unknown) => { ((receipt[caseId] ??= []) as Json[]).push({ label, value }); };
  const workspace = () => path.join(base, "workspace");

  // --- where a run's memory is ----------------------------------------------------------------------------------------

  type Places = { episodic_catalog: string; semantic_memory_folder: string; work_journal_folder: string };
  /** The three places of a run as the answer must name them: `runFolder` is the run's own folder below the memory home. */
  const placesOf = (definition: "worker" | "writer" | "scribe" | "checker", ...runFolder: string[]): Places => {
    const folder = encodeURIComponent(ids[definition]!);
    return { episodic_catalog: path.join(node.memory, "episodic", folder, "catalog.md"),
      semantic_memory_folder: path.join(node.memory, "semantic", folder),
      work_journal_folder: path.join(node.memory, ...runFolder, "work_journal") };
  };
  const memberPlaces = (teamRunId: string, agentRunId: string) => placesOf("worker", "agent_teams", teamRunId, agentRunId);
  const agentPlaces = (agentRunId: string) => placesOf("writer", "agents", agentRunId);
  /** The places that are there now: an answer names exactly these. */
  const there = (places: Places): Json => Object.fromEntries(Object.entries(places).filter(([, entry]) => existsSync(entry)));
  /**
   * Waits for a run's places: a catalog comes some seconds after a journal of its definition changed, a journal after a
   * turn that was completed or interrupted. `journal: false` for a run that has had no such turn.
   */
  const written = (places: Places, { journal = true } = {}) => until(() => Object.entries(places)
    .every(([name, entry]) => (!journal && name === "work_journal_folder") || existsSync(entry)),
    `the memory places ${JSON.stringify(places)}`, 60_000);
  /** Each path opens: the journal is this run's own, and the catalog lists it. */
  const opens = async (places: Places, agentRunId: string) => {
    expect(readdirSync(places.work_journal_folder), "the journal folder").toContain("work_journal_active.md");
    expect(readFileSync(path.join(places.work_journal_folder, "work_journal_active.md"), "utf8").split("\n")[0]).toBe(`# Work Journal — run ${agentRunId}`);
    expect(statSync(places.semantic_memory_folder).isDirectory(), "the semantic memory folder").toBe(true);
    await until(() => readFileSync(places.episodic_catalog, "utf8").includes(`- Journal: \`${places.work_journal_folder}\``),
      `the catalog lists ${agentRunId}`, 60_000);
  };
  const agentAnswer = (agentRunId: string, state: Json) =>
    ({ target_agent_run_id: agentRunId, name: expect.any(String), ...state, ...there(agentPlaces(agentRunId)) });

  // --- definitions and the two delegators -----------------------------------------------------------------------------

  const agentDefinition = async (key: string, toolNames: string[]) => {
    names[key] = `DSR ${key} ${randomUUID().slice(0, 6)}`;
    ids[key] = (await node.gql(`mutation($input: CreateAgentDefinitionInput!) { createAgentDefinition(input: $input) { id } }`,
      { input: { name: names[key], role: "assistant", description: `${key} (delegated failure reason E2E)`, instructions: "Follow the request.", toolNames } })).createAgentDefinition.id;
  };
  const teamDefinition = async (key: string, members: string[]) => {
    names[key] = `DSR ${key} ${randomUUID().slice(0, 6)}`;
    ids[key] = (await node.gql(`mutation($input: CreateAgentTeamDefinitionInput!) { createAgentTeamDefinition(input: $input) { id } }`,
      { input: { name: names[key], description: `${key} (delegated failure reason E2E)`, instructions: "Work together.", coordinatorMemberName: members[0],
        nodes: members.map((memberName) => ({ memberName, ref: ids.worker, refScope: "SHARED" })) } })).createAgentTeamDefinition.id;
  };
  const createRun = async (agentDefinitionId: string, launch: Json) => {
    const created = (await node.gql(`mutation($input: CreateAgentRunInput!) { createAgentRun(input: $input) { success message runId } }`,
      { input: { agentDefinitionId, workspaceRootPath: workspace(), llmConfig: null, autoExecuteTools: true, ...launch } })).createAgentRun;
    expect(created.success, created.message).toBe(true);
    return created.runId as string;
  };

  /** A native delegator: each call is one of its turns, and the answer is the tool result text its model read. */
  const delegator = async () => {
    const runId = await createRun(ids.manager!, { runtimeKind: NATIVE, llmModelIdentifier: model });
    let stream = await node.open(`agent/${runId}`);
    const callText = async (name: string, args: Json): Promise<string> => {
      if (stream.socket.readyState !== WebSocket.OPEN) stream = await node.open(`agent/${runId}`);
      const mark = `[call ${++calls}]`;
      const from = stream.frames.length;
      sendE2eSendMessageCommand(stream.socket, { agent_run_id: runId, content: `${mark} NATIVE_CALL:${JSON.stringify({ name, arguments: args })}` });
      const result = await until(() => lm.requests.find((request) => {
        const messages = request.messages as Json[];
        return messages.at(-1)?.role === "tool" && textOf([...messages].reverse().find((message) => message.role === "user")?.content).includes(mark);
      }), `the result of ${name} ${mark}`, 90_000);
      await until(() => stream.frames.slice(from).some((frame) => frame.type === "TURN_COMPLETED"), `the delegator's turn ${mark} ended`);
      return textOf((result.messages as Json[]).at(-1)!.content);
    };
    const call = async (name: string, args: Json): Promise<Json> => {
      const content = await callText(name, args);
      try { return JSON.parse(content) as Json; } catch { throw new Error(`${name} answered: ${content}`); }
    };
    const status = (target: Target) => call("get_agent_status", target);
    /** The status once it shows what the case waits for (a turn's end and its records are written after the call returns). */
    const statusWhen = async (target: Target, ready: (answer: Json) => boolean, label: string) => {
      let answer: Json = {};
      await until(async () => { answer = await status(target); return ready(answer); }, label, 45_000)
        .catch((error) => { throw new Error(`${String(error)}; the last answer: ${JSON.stringify(answer)}`); });
      return answer;
    };
    const send = async (targetRunId: string, content: string) => {
      expect(await call("send_message_to", { target_agent_run_id: targetRunId, content }), "send_message_to").toMatchObject({ accepted: true });
    };
    return { runId, call, callText, status, statusWhen, send };
  };
  type Delegator = Awaited<ReturnType<typeof delegator>>;

  // --- what a user does in the app ------------------------------------------------------------------------------------

  /** A user's message to a team member on the team's stream, until that member's turn ended as expected. */
  const userWrites = async (teamRunId: string, agentRunId: string, content: string, ends: "idle" | "error") => {
    const stream = await node.open(`agent-team/${teamRunId}`);
    const from = stream.frames.length;
    const statuses = () => stream.frames.slice(from).filter((frame) => frame.type === "AGENT_STATUS" && frame.payload.agent_run_id === agentRunId)
      .map((frame) => frame.payload.status as string);
    sendE2eSendMessageCommand(stream.socket, { agent_run_id: agentRunId, content });
    await until(() => statuses().includes("running") && statuses().at(-1) === ends, `${agentRunId} ends ${ends}`);
    stream.socket.terminate();
  };
  /** The failure card's Continue on a team member. */
  const userContinues = async (teamRunId: string, agentRunId: string) => {
    const frames = (await node.gql(`query($id: String!, $root: AgentRunHistoryRoot) { page: agentRunHistoryPage(agentRunId: $id, root: $root) { frames } }`,
      { id: agentRunId, root: { kind: "agent_team", runId: teamRunId } })).page.frames as Frame[];
    const turnId = frames.filter((frame) => frame.type === "TURN_FAILED").at(-1)!.payload.turn_id as string;
    const stream = await node.open(`agent-team/${teamRunId}`);
    stream.socket.send(JSON.stringify({ type: "CONTINUE_TURN", payload: { agent_run_id: agentRunId, turn_id: turnId, switch_to: null } }));
    const answer = await until(() => stream.frames.find((frame) => frame.type === "CONTINUE_TURN_RESULT")?.payload, "the Continue's answer");
    expect(answer.outcome, JSON.stringify(answer)).toBe("accepted");
    stream.socket.terminate();
  };
  const isLive = async (target: Target): Promise<boolean> => "target_team_run_id" in target
    ? Boolean((await node.gql(`query($id: String!) { getTeamRunResumeConfig(teamRunId: $id) { isActive } }`, { id: target.target_team_run_id })).getTeamRunResumeConfig.isActive)
    : Boolean((await node.gql(`query($id: String!) { getAgentRunResumeConfig(runId: $id) { isActive } }`, { id: target.target_agent_run_id })).getAgentRunResumeConfig.isActive);
  const userStops = async (target: Target) => {
    const result = "target_team_run_id" in target
      ? (await node.gql(`mutation($id: String!) { terminateAgentTeamRun(teamRunId: $id) { success message } }`, { id: target.target_team_run_id })).terminateAgentTeamRun
      : (await node.gql(`mutation($id: String!) { terminateAgentRun(agentRunId: $id) { success message } }`, { id: target.target_agent_run_id })).terminateAgentRun;
    expect(result.success, result.message).toBe(true);
    await until(async () => !(await isLive(target)), "the run is stopped");
  };

  // --- delegations ----------------------------------------------------------------------------------------------------

  const delegate = async (from: Delegator, key: string, description: string): Promise<Json> => {
    const result = await from.call("delegate_task", { recipient_address: `/${segment(names[key]!)}`, description, runtime_model: CODEX });
    expect(result.delegated, JSON.stringify(result)).toBe(true);
    return result;
  };
  /** A delegated agent whose first turn, its Task, fails at the usage limit. */
  const failedAgent = async (from: Delegator) => {
    await node.setCodex("limit");
    const agentRunId = (await delegate(from, "writer", "Draft the release notes.")).target_agent_run_id as string;
    const target = { target_agent_run_id: agentRunId };
    await from.statusWhen(target, (answer) => answer.status === "error" && Boolean(answer.reason), "the agent failed");
    await written(agentPlaces(agentRunId), { journal: false });
    const live = await from.status(target);
    await node.setCodex("ok");
    return { agentRunId, target, live };
  };
  /** A delegated team: the coordinator worked; one member failed at the limit, another with a server error. */
  const crewWithTwoFailedMembers = async (from: Delegator) => {
    await node.setCodex("ok");
    const teamRunId = (await delegate(from, "crew", "Review the release notes.")).target_team_run_id as string;
    const target = { target_team_run_id: teamRunId };
    const started = byName(await from.statusWhen(target, (answer) => byName(answer).lead.status === "idle", "the coordinator's turn ended"));
    const lead = started.lead.target_agent_run_id as string;
    const reviewer = started.reviewer.target_agent_run_id as string;
    const tester = started.tester.target_agent_run_id as string;
    await node.setCodex("limit");
    await userWrites(teamRunId, reviewer, "Check the notes.", "error");
    await node.setCodex("error");
    await userWrites(teamRunId, tester, "Run the checks.", "error");
    await node.setCodex("ok");
    await from.statusWhen(target, (answer) => Boolean(byName(answer).reviewer.reason && byName(answer).tester.reason), "both failures are recorded");
    await written(memberPlaces(teamRunId, lead));
    for (const failed of [reviewer, tester]) await written(memberPlaces(teamRunId, failed), { journal: false });
    const live = await from.status(target);
    return { teamRunId, target, lead, reviewer, tester, live };
  };
  /** The exact answer for a crew: no field beyond these, on the team or on a member. */
  const crewAnswer = (crew: { teamRunId: string; lead: string; reviewer: string; tester: string }, team: string,
    lead: Json, reviewer: Json, tester: Json) => {
    const member = (name: string, agentRunId: string, state: Json) =>
      ({ name, target_agent_run_id: agentRunId, ...state, ...there(memberPlaces(crew.teamRunId, agentRunId)) });
    return { target_team_run_id: crew.teamRunId, name: expect.any(String), status: team, members: {
      lead: member("lead", crew.lead, lead), reviewer: member("reviewer", crew.reviewer, reviewer), tester: member("tester", crew.tester, tester) } };
  };
  const keyed = (answer: Json) => ({ ...answer, members: byName(answer) });
  /** The run's stored traces and the worker turns started so far: a read changes neither. */
  const storedState = (teamRunId: string) => ({
    codexTurns: node.codexTurns().length,
    traces: filesUnder(path.join(node.memory, "agent_teams", teamRunId)).filter((file) => /raw_traces.*\.jsonl$/.test(file)).sort()
      .map((file) => `${path.relative(node.memory, file)} ${createHash("sha256").update(readFileSync(file)).digest("hex")}`),
  });
  const idle = { status: "idle" };
  const stopped = { status: "stopped" };
  const errorBecause = (reason: string) => ({ status: "error", reason });
  const stoppedBecause = (reason: string) => ({ status: "stopped", reason });

  beforeAll(async () => {
    base = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), "delegated-failure-reason-")));
    await fs.mkdir(path.join(base, "workspace"), { recursive: true });
    lm = await startFakeLmStudio();
    node = new Node(base, lm);
    await node.setCodex("ok");
    await node.start();
    const models = (await node.gql(`query($r: String) { providerModelCatalogSnapshots(runtimeKind: $r) { llmModels { modelIdentifier } } }`, { r: NATIVE }))
      .providerModelCatalogSnapshots.flatMap((snapshot: Json) => snapshot.llmModels.map((entry: Json) => entry.modelIdentifier as string));
    model = models.find((id: string) => id.startsWith(`${NATIVE_KEY}:`)) ?? "";
    expect(model, models.join(", ")).not.toBe("");
    await agentDefinition("manager", ["get_agent_status", "update_agent_runtime_model", "delegate_task", "send_message_to"]);
    await agentDefinition("worker", []);
    await agentDefinition("writer", []);
    await teamDefinition("crew", ["lead", "reviewer", "tester"]);
    await teamDefinition("duo", ["lead", "helper"]);
    // The writer finishes a turn of its own first, so its catalog is there before any delegated writer fails.
    const own = await createRun(ids.writer!, { runtimeKind: CODEX.runtime, llmModelIdentifier: CODEX.model });
    sendE2eSendMessageCommand((await node.open(`agent/${own}`)).socket, { agent_run_id: own, content: "Draft the outline." });
    await written(agentPlaces(own));
  }, 300_000);

  afterAll(async () => {
    await node?.stop();
    if (lm) await lm.close();
    if (EVIDENCE_DIR) {
      await fs.mkdir(EVIDENCE_DIR, { recursive: true });
      await fs.writeFile(path.join(EVIDENCE_DIR, "delegated-agent-status-built-server.json"), `${JSON.stringify(receipt, null, 2).split(base).join("<data-root>")}\n`);
    }
    if (base) await fs.rm(base, { recursive: true, force: true });
  }, 120_000);

  it("DSR-E2E-001: a live team reads error on each failed member with its own message, and none on the member that worked or on the team (AC-004, AC-007, AC-009)", async () => {
    const manager = await delegator();
    const crew = await crewWithTwoFailedMembers(manager);
    record("DSR-E2E-001", "live", crew.live);
    expect(keyed(crew.live)).toEqual(crewAnswer(crew, "error", idle, errorBecause(LIMIT_MESSAGE), errorBecause(SERVER_ERROR_MESSAGE)));
    expect(byName(crew.live).lead).toMatchObject(memberPlaces(crew.teamRunId, crew.lead));
    await opens(memberPlaces(crew.teamRunId, crew.lead), crew.lead);
    record("DSR-E2E-001", "what each member has on disk", Object.fromEntries((["lead", "reviewer", "tester"] as const).map((name) => {
      const runFolder = path.join(node.memory, "agent_teams", crew.teamRunId, crew[name]);
      return [name, { rawTraces: existsSync(path.join(runFolder, "raw_traces_active.jsonl")), places: Object.keys(there(memberPlaces(crew.teamRunId, crew[name]))) }];
    })));

    // The native runtime keeps this opt-in tool searchable: its requests carry `search_tools`, which names it and returns
    // its definition, the description included, to the model.
    const offered = (lm.requests.at(-1)!.tools ?? []) as Json[];
    expect(offered.find((tool) => tool.function?.name === "search_tools")?.function?.description).toContain("get_agent_status");
    const found = await manager.callText("search_tools", { query: "get_agent_status" });
    record("DSR-E2E-001", "what search_tools gave the native delegator's model", found);
    const definition = found.split("\n").filter((line) => line.startsWith("{")).map((line) => JSON.parse(line) as Json)
      .find((tool) => tool.name === "get_agent_status");
    expect(definition?.description).toBe(DESCRIPTION);
  }, 180_000);

  it("DSR-E2E-002: stopped by a user and after a server restart, the team reads stopped with the same member reasons, and reading starts nothing (AC-002, AC-003)", async () => {
    const manager = await delegator();
    const crew = await crewWithTwoFailedMembers(manager);
    await userStops(crew.target);
    const expected = crewAnswer(crew, "stopped", stopped, stoppedBecause(LIMIT_MESSAGE), stoppedBecause(SERVER_ERROR_MESSAGE));
    const before = storedState(crew.teamRunId);
    expect(before.traces.length, "the members' stored traces are found").toBeGreaterThanOrEqual(3);

    const answer = await manager.status(crew.target);
    record("DSR-E2E-002", "stopped by a user", answer);
    expect(keyed(answer)).toEqual(expected);
    expect(storedState(crew.teamRunId), "the read writes no trace and starts no turn").toEqual(before);
    expect(await isLive(crew.target), "the read starts nothing").toBe(false);

    await node.restart();
    expect(await isLive(crew.target), "nothing of the team came back by itself").toBe(false);
    const after = await manager.status(crew.target);
    record("DSR-E2E-002", "after a server restart", after);
    expect(after).toEqual(answer);
    expect(storedState(crew.teamRunId)).toEqual(before);
    expect(await isLive(crew.target)).toBe(false);
  }, 240_000);

  it("DSR-E2E-003: a delegated agent that failed at the limit reads stopped with that message, whether a user stopped it or a restart did (AC-001, AC-003)", async () => {
    const manager = await delegator();
    const byUser = await failedAgent(manager);
    const byRestart = await failedAgent(manager);
    record("DSR-E2E-003", "live", [byUser.live, byRestart.live]);
    for (const agent of [byUser, byRestart]) {
      expect(agent.live).toEqual(agentAnswer(agent.agentRunId, errorBecause(LIMIT_MESSAGE)));
    }
    await userStops(byUser.target);
    const expected = (agentRunId: string) => agentAnswer(agentRunId, stoppedBecause(LIMIT_MESSAGE));
    const stoppedByUser = await manager.status(byUser.target);
    record("DSR-E2E-003", "stopped by a user", stoppedByUser);
    expect(stoppedByUser).toEqual(expected(byUser.agentRunId));
    expect(await isLive(byRestart.target), "the other one is still live in error").toBe(true);

    await node.restart();
    expect(await isLive(byRestart.target), "a delegated run does not come back by itself").toBe(false);
    const afterRestart = [await manager.status(byUser.target), await manager.status(byRestart.target)];
    record("DSR-E2E-003", "after a server restart", afterRestart);
    expect(afterRestart[0]).toEqual(stoppedByUser);
    expect(afterRestart[1]).toEqual(expected(byRestart.agentRunId));
  }, 240_000);

  it("DSR-E2E-004: a live team with only its coordinator started reads running, then idle, while the failed members stay stopped with their reasons (AC-005)", async () => {
    const manager = await delegator();
    const crew = await crewWithTwoFailedMembers(manager);
    await node.restart();
    expect(await isLive(crew.target)).toBe(false);
    await manager.send(crew.lead, "Carry on with your part. HOLD_TURN:12000");
    const running = await manager.statusWhen(crew.target, (answer) => byName(answer).lead.status === "running", "the coordinator is working");
    record("DSR-E2E-004", "live, the coordinator working", running);
    expect(keyed(running)).toEqual(crewAnswer(crew, "running", { status: "running" }, stoppedBecause(LIMIT_MESSAGE), stoppedBecause(SERVER_ERROR_MESSAGE)));

    const resting = await manager.statusWhen(crew.target, (answer) => byName(answer).lead.status === "idle", "the coordinator finished");
    record("DSR-E2E-004", "live, everyone resting", resting);
    expect(keyed(resting)).toEqual(crewAnswer(crew, "idle", idle, stoppedBecause(LIMIT_MESSAGE), stoppedBecause(SERVER_ERROR_MESSAGE)));
    expect(await isLive(crew.target), "the team is live").toBe(true);
  }, 240_000);

  it("DSR-E2E-005: after they work again (a user's Continue, the delegator's message) no old reason shows: idle, stopped and after a restart (AC-006)", async () => {
    const manager = await delegator();
    const crew = await crewWithTwoFailedMembers(manager);
    const agent = await failedAgent(manager);

    await userContinues(crew.teamRunId, crew.reviewer);
    await manager.statusWhen(crew.target, (answer) => byName(answer).reviewer.status === "idle", "the continued member finished");
    await written(memberPlaces(crew.teamRunId, crew.reviewer));
    const oneBack = await manager.status(crew.target);
    record("DSR-E2E-005", "after the user's Continue on the reviewer", oneBack);
    expect(keyed(oneBack)).toEqual(crewAnswer(crew, "error", idle, idle, errorBecause(SERVER_ERROR_MESSAGE)));

    await manager.send(crew.tester, "Please run the checks again.");
    await manager.send(agent.agentRunId, "Please try again.");
    await manager.statusWhen(crew.target, (answer) => byName(answer).tester.status === "idle", "the messaged member finished");
    await manager.statusWhen(agent.target, (answer) => answer.status === "idle", "the messaged agent finished");
    // Everyone has finished a turn now: each agent has all three places, and each opens (autobyteus-379 AC-001).
    const members = (["lead", "reviewer", "tester"] as const).map((name) => ({ name, agentRunId: crew[name], places: memberPlaces(crew.teamRunId, crew[name]) }));
    for (const member of members) await written(member.places);
    await written(agentPlaces(agent.agentRunId));
    const worked = await manager.status(crew.target);
    const agentWorked = await manager.status(agent.target);
    record("DSR-E2E-005", "all worked again", [worked, agentWorked]);
    expect(keyed(worked)).toEqual(crewAnswer(crew, "idle", idle, idle, idle));
    expect(agentWorked).toEqual(agentAnswer(agent.agentRunId, idle));
    for (const member of members) {
      expect(byName(worked)[member.name], member.name).toMatchObject(member.places);
      await opens(member.places, member.agentRunId);
    }
    expect(agentWorked).toMatchObject(agentPlaces(agent.agentRunId));
    await opens(agentPlaces(agent.agentRunId), agent.agentRunId);

    await userStops(crew.target);
    await userStops(agent.target);
    const stoppedAnswers = [await manager.status(crew.target), await manager.status(agent.target)];
    record("DSR-E2E-005", "stopped", stoppedAnswers);
    expect(keyed(stoppedAnswers[0]!)).toEqual(crewAnswer(crew, "stopped", stopped, stopped, stopped));
    expect(stoppedAnswers[1]).toEqual(agentAnswer(agent.agentRunId, stopped));

    await node.restart();
    const afterRestart = [await manager.status(crew.target), await manager.status(agent.target)];
    record("DSR-E2E-005", "after a server restart", afterRestart);
    expect(afterRestart, "the old failures do not come back").toEqual(stoppedAnswers);
  }, 240_000);

  it("DSR-E2E-006: a stopped failed agent moved to another runtime keeps its reason until it works there (REQ-001, REQ-005)", async () => {
    const manager = await delegator();
    const agent = await failedAgent(manager);
    await userStops(agent.target);
    expect(await manager.call("update_agent_runtime_model", { ...agent.target, runtime_model: { runtime: NATIVE, model } }))
      .toMatchObject({ updated: true });
    const switched = await manager.status(agent.target);
    record("DSR-E2E-006", "stopped, after the model change", switched);
    expect(switched).toEqual(agentAnswer(agent.agentRunId, stoppedBecause(LIMIT_MESSAGE)));

    await manager.send(agent.agentRunId, "Carry on with the notes. CASE:DSR-006");
    await manager.statusWhen(agent.target, (answer) => answer.status === "idle", "the agent finished on the native runtime");
    await written(agentPlaces(agent.agentRunId));
    const worked = await manager.status(agent.target);
    expect(worked).toMatchObject(agentPlaces(agent.agentRunId));
    record("DSR-E2E-006", "worked on the native runtime", worked);
    expect(worked).toEqual(agentAnswer(agent.agentRunId, idle));
    expect(lm.requests.some((request) => textOf((request.messages as Json[]).at(-1)?.content).includes("CASE:DSR-006")), "the native model served it").toBe(true);

    await userStops(agent.target);
    const last = await manager.status(agent.target);
    record("DSR-E2E-006", "stopped again", last);
    expect(last).toEqual(agentAnswer(agent.agentRunId, stopped));
  }, 240_000);

  it("DSR-E2E-007: a retried turn that a user or a server restart stops before it answers shows no old reason (REQ-005)", async () => {
    const manager = await delegator();
    const stoppedMidTurn = await failedAgent(manager);
    const cutByRestart = await failedAgent(manager);
    const plain = (agentRunId: string, status: string) => agentAnswer(agentRunId, { status });
    for (const agent of [stoppedMidTurn, cutByRestart]) {
      await manager.send(agent.agentRunId, "Please try again. HOLD_TURN:600000");
      const working = await manager.statusWhen(agent.target, (answer) => answer.status === "running", "the retry is working");
      record("DSR-E2E-007", "retrying", working);
      expect(working).toEqual(plain(agent.agentRunId, "running"));
    }

    await userStops(stoppedMidTurn.target);
    await written(agentPlaces(stoppedMidTurn.agentRunId));
    const byUser = await manager.status(stoppedMidTurn.target);
    record("DSR-E2E-007", "the retry stopped by a user", byUser);
    expect(byUser).toEqual(plain(stoppedMidTurn.agentRunId, "stopped"));

    await node.restart();
    const afterRestart = [await manager.status(stoppedMidTurn.target), await manager.status(cutByRestart.target)];
    record("DSR-E2E-007", "after a server restart during the other retry", afterRestart);
    expect(afterRestart[0]).toEqual(byUser);
    expect(afterRestart[1]).toEqual(plain(cutByRestart.agentRunId, "stopped"));
  }, 240_000);

  it("DSR-E2E-008: a failed team and a failed agent that shut down by themselves after idling read stopped with their reasons (REQ-001)", async () => {
    await node.gql(`mutation($key: String!, $value: String!) { updateServerSetting(key: $key, value: $value) }`, { key: GRACE_KEY, value: "60000" });
    const manager = await delegator();
    await node.setCodex("limit");
    const teamRunId = (await delegate(manager, "duo", "Review the release notes.")).target_team_run_id as string;
    const team = { target_team_run_id: teamRunId };
    const first = byName(await manager.statusWhen(team, (answer) => Boolean(byName(answer).lead.reason), "the coordinator failed"));
    await node.setCodex("limit");
    await userWrites(teamRunId, first.helper.target_agent_run_id, "Check the notes.", "error");
    await node.setCodex("ok");
    const duoPlaces = (name: "lead" | "helper") => memberPlaces(teamRunId, first[name].target_agent_run_id);
    for (const name of ["lead", "helper"] as const) await written(duoPlaces(name), { journal: false });
    const agent = await failedAgent(manager);
    const failedAt = Date.now();
    record("DSR-E2E-008", "live", [await manager.status(team), agent.live]);

    // Nobody does anything: the server's idle shutdown ends both.
    await until(async () => !(await isLive(team)) && !(await isLive(agent.target)), "the idle shutdown of the team and the agent", 180_000);
    const answers = [await manager.status(team), await manager.status(agent.target)];
    record("DSR-E2E-008", `shut down by themselves ${Math.round((Date.now() - failedAt) / 1000)} s after the last failure`, answers);
    expect(keyed(answers[0]!)).toEqual({ target_team_run_id: teamRunId, name: expect.any(String), status: "stopped", members: {
      lead: { name: "lead", target_agent_run_id: first.lead.target_agent_run_id, ...stoppedBecause(LIMIT_MESSAGE), ...there(duoPlaces("lead")) },
      helper: { name: "helper", target_agent_run_id: first.helper.target_agent_run_id, ...stoppedBecause(LIMIT_MESSAGE), ...there(duoPlaces("helper")) } } });
    expect(answers[1]).toEqual(agentAnswer(agent.agentRunId, stoppedBecause(LIMIT_MESSAGE)));
  }, 300_000);

  it("DSR-E2E-009: a delegator on MCP is offered the same description and reads the reason while live and once stopped (AC-009, AC-004, AC-001)", async () => {
    const runId = await createRun(ids.manager!, AGY_LAUNCH);
    const stream = await node.open(`agent/${runId}`);
    /** The scripted AGY's replies that start with `marker`, from the delegator's stored conversation. */
    const replies = async (marker: string) => {
      const frames = (await node.gql(`query($id: String!) { page: agentRunHistoryPage(agentRunId: $id) { frames } }`, { id: runId })).page.frames as Frame[];
      return historyEntriesOfFrames(frames).flatMap((entry) => typeof entry.content === "string" && entry.content.startsWith(marker) ? [entry.content.slice(marker.length)] : []);
    };
    const ask = async (content: string, marker: string): Promise<any> => {
      const before = (await replies(marker)).length;
      const from = stream.frames.length;
      sendE2eSendMessageCommand(stream.socket, { agent_run_id: runId, content });
      const all = await until(async () => { const found = await replies(marker); return found.length > before ? found : null; }, `the reply ${marker}`, 90_000);
      await until(() => stream.frames.slice(from).some((frame) => frame.type === "TURN_COMPLETED"), "the MCP delegator's turn ended");
      return JSON.parse(all.at(-1)!);
    };
    const call = async (name: string, args: Json): Promise<Json> => {
      const result = await ask(`CALL_TOOL:${JSON.stringify({ name, arguments: args })}`, "CALLED:");
      return result.structuredContent ?? JSON.parse(result.content[0].text);
    };

    const listed = (await ask("LIST_TOOLS", "TOOLS:") as Json[]).find((tool) => tool.name === "get_agent_status");
    record("DSR-E2E-009", "the tool listed over MCP", listed ?? null);
    expect(listed?.description).toBe(DESCRIPTION);

    await node.setCodex("limit");
    const delegated = await call("delegate_task", { recipient_address: `/${segment(names.writer!)}`, description: "Draft the release notes.", runtime_model: CODEX });
    expect(delegated.delegated, JSON.stringify(delegated)).toBe(true);
    const target = { target_agent_run_id: delegated.target_agent_run_id as string };
    await until(async () => { const answer = await call("get_agent_status", target); return answer.status === "error" && Boolean(answer.reason); }, "the agent failed", 45_000);
    await written(agentPlaces(target.target_agent_run_id), { journal: false });
    const live = await call("get_agent_status", target);
    record("DSR-E2E-009", "live, over MCP", live);
    expect(live).toEqual(agentAnswer(target.target_agent_run_id, errorBecause(LIMIT_MESSAGE)));
    await userStops(target);
    const stoppedAnswer = await call("get_agent_status", target);
    record("DSR-E2E-009", "stopped, over MCP", stoppedAnswer);
    expect(stoppedAnswer).toEqual(agentAnswer(target.target_agent_run_id, stoppedBecause(LIMIT_MESSAGE)));
    await node.setCodex("ok");
  }, 240_000);

  it("DSR-E2E-010: a delegated agent on the native runtime, refused by its model provider, reads stopped with that failure's message after a restart (AC-001, AC-003)", async () => {
    const manager = await delegator();
    const delegated = await manager.call("delegate_task", { recipient_address: `/${segment(names.writer!)}`,
      description: "Draft the release notes. NATIVE_REFUSE", runtime_model: { runtime: NATIVE, model } });
    expect(delegated.delegated, JSON.stringify(delegated)).toBe(true);
    const agentRunId = delegated.target_agent_run_id as string;
    const target = { target_agent_run_id: agentRunId };
    await manager.statusWhen(target, (answer) => answer.status === "error" && Boolean(answer.reason), "the native agent failed");
    await written(agentPlaces(agentRunId));
    const live = await manager.status(target);
    // The oracle is what the app shows for the failed turn: the runtime's own message.
    const frames = (await node.gql(`query($id: String!) { page: agentRunHistoryPage(agentRunId: $id) { frames } }`, { id: agentRunId })).page.frames as Frame[];
    const shown = frames.filter((frame) => frame.type === "TURN_FAILED").at(-1)!.payload;
    record("DSR-E2E-010", "the failed turn as the app's history page sends it", shown);
    record("DSR-E2E-010", "live", live);
    expect(shown.message).toContain(REFUSAL_MESSAGE);
    expect(live).toEqual(agentAnswer(agentRunId, errorBecause(shown.message)));
    expect(live).toMatchObject(agentPlaces(agentRunId));

    await node.restart();
    expect(await isLive(target), "a delegated run does not come back by itself").toBe(false);
    const after = await manager.status(target);
    record("DSR-E2E-010", "after a server restart", after);
    expect(after).toEqual(agentAnswer(agentRunId, stoppedBecause(shown.message)));
    expect(await isLive(target), "the read starts nothing").toBe(false);
  }, 240_000);

  it("DSR-E2E-011: a delegated agent in its first turn has no journal path and gets it once the turn has ended (autobyteus-379 UC-004)", async () => {
    await node.setCodex("ok");
    const manager = await delegator();
    const agentRunId = (await delegate(manager, "writer", "Draft the release notes. HOLD_TURN:600000")).target_agent_run_id as string;
    const target = { target_agent_run_id: agentRunId };
    const places = agentPlaces(agentRunId);
    const working = await manager.statusWhen(target, (answer) => answer.status === "running", "the first turn is running");
    record("DSR-E2E-011", "running its first turn", working);
    expect(existsSync(places.work_journal_folder), "no journal yet, and the read made none").toBe(false);
    expect(working).toEqual(agentAnswer(agentRunId, { status: "running" }));
    expect(working).toMatchObject({ episodic_catalog: places.episodic_catalog, semantic_memory_folder: places.semantic_memory_folder });

    await userStops(target);
    await written(places);
    const ended = await manager.status(target);
    record("DSR-E2E-011", "stopped, the turn ended", ended);
    expect(ended).toEqual(agentAnswer(agentRunId, stopped));
    await opens(places, agentRunId);
  }, 240_000);

  it("DSR-E2E-012: each member of a delegated Team of team-local agents gets the paths of its own definition, as it was told them itself (autobyteus-379 UC-002, UC-003)", async () => {
    const unique = randomUUID().slice(0, 6);
    const team = `dsr-local-crew-${unique}`;
    const members = ["scribe", "checker"] as const;
    // A local agent package, as a user installs one: a Team whose two agents live in the Team's own folder.
    const source = path.join(base, "package");
    const teamDir = path.join(source, "agent-teams", team);
    for (const member of members) {
      const dir = path.join(teamDir, "agents", `dsr-${member}-${unique}`);
      await fs.mkdir(dir, { recursive: true });
      await fs.writeFile(path.join(dir, "agent.md"),
        `---\nname: DSR ${member} ${unique}\ndescription: team-local member (delegated memory paths E2E)\nrole: assistant\n---\n\nFollow the request.\n`);
      await fs.writeFile(path.join(dir, "agent-config.json"), `${JSON.stringify({ toolNames: [] })}\n`);
    }
    await fs.writeFile(path.join(teamDir, "team.md"), `---\nname: ${team}\ndescription: team-local crew (delegated memory paths E2E)\n---\n\nWork together.\n`);
    await fs.writeFile(path.join(teamDir, "team-config.json"), JSON.stringify({ coordinatorMemberName: "scribe",
      members: members.map((memberName) => ({ memberName, ref: `dsr-${memberName}-${unique}`, refScope: "team_local" })),
      handoffs: [], avatarUrl: null }));
    await node.gql(`mutation($input: ImportAgentPackageInput!) { importAgentPackage(input: $input) { packageId } }`,
      { input: { sourceKind: "LOCAL_PATH", source } });
    // The definition IDs as the app lists them: a member's memory folders are named after them.
    const listed = (await node.gql(`{ agentDefinitions { id name ownershipScope } }`)).agentDefinitions as Json[];
    for (const member of members) {
      ids[member] = listed.find((entry) => entry.ownershipScope === "TEAM_LOCAL" && entry.name === `DSR ${member} ${unique}`)?.id as string;
      expect(ids[member], `the team-local ${member}`).toBeTruthy();
    }
    record("DSR-E2E-012", "the team-local definitions as the app lists them", { scribe: ids.scribe, checker: ids.checker });

    const manager = await delegator();
    /** One Task for the Team: the coordinator takes it, the other member gets a user's message; both turns end. */
    const work = async (round: number) => {
      const delegated = await manager.call("delegate_task", { recipient_address: `/${segment(team)}`,
        description: `[dsr012 scribe ${round}] Note the release.`, runtime_model: { runtime: NATIVE, model } });
      expect(delegated.delegated, JSON.stringify(delegated)).toBe(true);
      const teamRunId = delegated.target_team_run_id as string;
      const target = { target_team_run_id: teamRunId };
      const started = byName(await manager.statusWhen(target, (answer) => byName(answer).scribe.status === "idle", "the coordinator is idle"));
      const runs = { scribe: started.scribe.target_agent_run_id as string, checker: started.checker.target_agent_run_id as string };
      await userWrites(teamRunId, runs.checker, `[dsr012 checker ${round}] Check the note.`, "idle");
      const places = { scribe: placesOf("scribe", "agent_teams", teamRunId, runs.scribe),
        checker: placesOf("checker", "agent_teams", teamRunId, runs.checker) };
      for (const member of members) await written(places[member]);
      return { teamRunId, target, runs, places };
    };
    /** The memory paths a member was given in its own system instructions, read from what its model received. */
    const toldTo = (mark: string) => {
      const request = lm.requests.find((entry) => {
        const asked = textOf((entry.messages as Json[]).filter((message) => message.role === "user").at(-1)?.content);
        return asked.includes(mark) && !asked.includes("NATIVE_CALL");
      });
      expect(request, `the model request of the turn ${mark}`).toBeTruthy();
      const instructions = textOf((request!.messages as Json[]).find((message) => message.role === "system")?.content);
      return { episodic_catalog: /The system lists them in `([^`]+)`/.exec(instructions)?.[1],
        semantic_memory_folder: /Your semantic memory is the folder `([^`]+)`/.exec(instructions)?.[1] };
    };

    // A first Task gives each definition its catalog, so that the members of the second are told it too.
    await work(1);
    const crew = await work(2);
    const told = { scribe: toldTo("[dsr012 scribe 2]"), checker: toldTo("[dsr012 checker 2]") };
    record("DSR-E2E-012", "what each member's own system instructions named", told);
    for (const member of members) {
      const { episodic_catalog, semantic_memory_folder } = crew.places[member];
      expect(told[member], `what ${member} was told`).toEqual({ episodic_catalog, semantic_memory_folder });
    }
    const expected = (state: string) => ({ target_team_run_id: crew.teamRunId, name: expect.any(String), status: state,
      members: Object.fromEntries(members.map((member) => [member,
        { name: member, target_agent_run_id: crew.runs[member], status: state, ...crew.places[member] }])) });

    const live = await manager.statusWhen(crew.target, (answer) => members.every((member) => byName(answer)[member].status === "idle"), "both members are idle");
    record("DSR-E2E-012", "live", live);
    expect(keyed(live)).toEqual(expected("idle"));
    for (const member of members) await opens(crew.places[member], crew.runs[member]);

    await userStops(crew.target);
    const before = storedState(crew.teamRunId);
    expect(before.traces.length, "the members' stored traces are found").toBeGreaterThanOrEqual(2);
    const answer = await manager.status(crew.target);
    record("DSR-E2E-012", "stopped by a user", answer);
    expect(keyed(answer)).toEqual(expected("stopped"));
    expect(storedState(crew.teamRunId), "the read writes no trace").toEqual(before);
    expect(await isLive(crew.target), "the read starts nothing").toBe(false);
  }, 240_000);
});
