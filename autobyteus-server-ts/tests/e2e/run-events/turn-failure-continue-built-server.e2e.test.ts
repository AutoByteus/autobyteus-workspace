/**
 * A failed turn and the user's Continue (autobyteus-83), on the BUILT server (`dist/app.js` as its own process on a test-owned data
 * root), driven through GraphQL and the agent, Team and Org WebSockets as the desktop and phone apps do. Nothing real is called:
 * - Codex: `tests/fixtures/codex-usage-limit-app-server.mjs` (CODEX_APP_SERVER_COMMAND), a whole scripted app-server. While its
 *   state file says `limit` every turn fails with the three terminal errors Codex sends for a used-up limit; `ok` answers.
 * - AutoByteus: an LM Studio-compatible scripted model that records what each agent's model received; it can also answer
 *   with an HTTP 500 (a provider failure), once or until told otherwise.
 * Model Routing stays OFF (its default), so a failed turn is left for the user: status Error and one failure card.
 *
 *   TFC-01  a Team member, the Team running: one failure, Error on the Team's status frames, Continue accepted once, the failed
 *           request not replayed, a second Continue is `already_continued`; a member that never failed has no card (QR-003).
 *   TFC-02  the Team stopped, then the server restarted, then Continue on a member that has not started since (PRB-002,
 *           AC-012 b, AC-013); a Continue on a turn that never failed is `not_continuable`; the lists show the Error first.
 *   TFC-03  the same, "Switch and continue" to the scripted AutoByteus model: hand-over and continue sentence in one turn on the
 *           new runtime, the Team tree holds the new launch, the rows are the marker then the continue row with its `preface`.
 *   TFC-04  an Org: a direct agent unit and a Team unit's member, Continue and Switch and continue after the Org was stopped and the server restarted.
 *   TFC-05  two clients Continue on the same failure (AC-008): one continue turn, the other `already_continued`; the continue fails
 *           again: a new card, the old card's Continue is `not_continuable`.
 *   TFC-06  Continue and Switch and continue raced from two clients, in both orders (AC-015, QR-002): exactly one continue turn.
 *   TFC-07  a typed message after a failure (AC-009): it runs, the status leaves Error, the old turn is `not_continuable`.
 *   TFC-08  a refused switch (nothing usable named): `switch_refused` with the node's reason, nothing changed; a second pick on the same
 *           failure succeeds.
 *   TFC-09  a native AutoByteus run: a tool call, then a provider failure; one card after reload and after restart; Continue's
 *           request holds the failed input once, the earlier tool call and its result, and the continue sentence.
 *   TFC-10  ARCH-REV-009's residual: a turn stopped before it wrote any record (and so none of its failure): is the status the same
 *           on the run's live ending frame and on the not-live lists?
 *   TFC-11  QR-001: a key-looking string in a provider's error is stored and shown redacted.
 *   TFC-13  a Settings switch (`updateStoppedTeamRunSelections`) of a stopped Team's failed member, then a typed message: the hand-over
 *           reaches the new runtime before the text and rides the stored row as its `preface` (AC-016 b).
 *   TFC-16  Model Routing on: a live Org's direct agent unit reaches its usage limit and the node switches it (autobyteus-646 DEC-003, turned on for Org
 *           agent units by SR-015: the unit's standing comes from its Org); the unit continues on AutoByteus, the Org's tree holds the new launch.
 *   TFC-17  an archived Org's direct agent unit: Switch and continue is refused ("the run was archived") and nothing starts.
 *   TFC-18  DEC-021: a live Org with one unit working and another failed reads `running` in the run-status feed (the Org row's fold), `error` once
 *           nothing is working.
 *
 *   TFC-14  live, gated separately: a real Claude Agent SDK run (test vault) whose first turn fails because the node is not signed in; the node
 *           is restarted signed in (the vault's Anthropic key, read by the node), and Continue makes the real Claude answer the kept input.
 *
 *   TFC-15  a measurement, gated separately: a stopped Team of many members whose latest turns failed, each with a long raw trace; the web's
 *           history list read (with and without the failure flag) and the run-status snapshot are timed before and after the traces grow.
 *
 * Gate: RUN_TURN_FAILURE_CONTINUE_E2E=1 (TFC-15 also RUN_TURN_FAILURE_CONTINUE_LARGE_TEAM=1; TFC-14 also RUN_TURN_FAILURE_CONTINUE_LIVE_CLAUDE=1 and AUTOBYTEUS_TEST_VAULT=~/.autobyteus-test/vault). Prerequisite: `pnpm -C autobyteus-server-ts build` for this worktree. No credentials.
 * Linux and macOS. Run (in autobyteus-server-ts):
 *   env -i PATH="$PATH" HOME="$(cd "$(mktemp -d)" && pwd -P)" TMPDIR="$TMPDIR" USER="$USER" RUN_TURN_FAILURE_CONTINUE_E2E=1 \
 *     pnpm exec vitest run tests/e2e/run-events/turn-failure-continue-built-server.e2e.test.ts --no-watch
 * Optional: TURN_FAILURE_CONTINUE_E2E_EVIDENCE_DIR keeps a JSON receipt of the run (what each case saw).
 */
import { once } from "node:events";
import { spawn, type ChildProcess } from "node:child_process";
import { randomUUID } from "node:crypto";
import fs from "node:fs/promises";
import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import os from "node:os";
import path from "node:path";
import WebSocket from "ws";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { builtServerLaunchEnvironment } from "../helpers/built-server-launch-credential.js";
import { sendE2eSendMessageCommand } from "../helpers/websocket-command-helpers.js";
import { readOrgRunTree } from "../helpers/org-run-tree.js";
import { historyEntriesOfFrames } from "../../helpers/history-entries.js";
import { capturedTestVaultSetting } from "../../../../test-support/test-vault/test-vault-selection.js";

const ENABLED = process.env.RUN_TURN_FAILURE_CONTINUE_E2E === "1" && process.platform !== "win32";
/** TFC-14: a real Claude Agent SDK run; its key comes only from the test vault (`provider.anthropic.api-key`), read by the node itself. */
const LIVE_VAULT = capturedTestVaultSetting();
const LIVE_CLAUDE = ENABLED && process.env.RUN_TURN_FAILURE_CONTINUE_LIVE_CLAUDE === "1" && Boolean(LIVE_VAULT);
/** TFC-15: a measurement (many members, long traces); gated separately. */
const LARGE_TEAM = ENABLED && process.env.RUN_TURN_FAILURE_CONTINUE_LARGE_TEAM === "1";
const SERVER_DIR = path.resolve(__dirname, "../../..");
const CODEX_FAKE = path.join(SERVER_DIR, "tests", "fixtures", "codex-usage-limit-app-server.mjs");
const EVIDENCE_DIR = process.env.TURN_FAILURE_CONTINUE_E2E_EVIDENCE_DIR?.trim() || null;
const MODEL_KEY = "turn-failure-fixture";
const CODEX_MODEL = "gpt-e2e";
const CODEX = "codex_app_server";
const RESET_AT = new Date(Math.ceil((Date.now() + 3 * 3_600_000) / 60_000) * 60_000).toISOString();
/** The continue notice's sentence (REQ-005) and the sender its row carries. */
const CONTINUE = "Continue the task where it was left off.";
const CONTINUE_SENDER = "system.failed_turn_continue";
const HAND_OVER_PREFACE = /^\[System: runtime hand-over\]/;

type Json = Record<string, any>;
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const until = async <T>(probe: () => T | undefined | null | false | Promise<T | undefined | null | false>, label: string, ms = 60_000): Promise<T> => {
  const deadline = Date.now() + ms;
  let last: unknown;
  while (Date.now() < deadline) {
    try { const value = await probe(); if (value !== undefined && value !== null && value !== false) return value as T; } catch (error) { last = error; }
    await wait(150);
  }
  throw new Error(`Timed out after ${ms} ms waiting for ${label}${last ? ` (${String(last)})` : ""}`);
};
const jsonLines = async (file: string): Promise<Json[]> => (await fs.readFile(file, "utf8").catch(() => "")).split("\n").filter(Boolean).map((line) => JSON.parse(line) as Json);
const textOf = (content: unknown): string => typeof content === "string" ? content
  : Array.isArray(content) ? content.map((part) => typeof part?.text === "string" ? part.text : "").join("\n") : JSON.stringify(content ?? "");

// --- the scripted AutoByteus model: each request is kept with its messages -------------------------------------------

type ModelRequest = { at: number; lastUser: string; all: string; toolResults: string[] };
type Reply = { toolCalls?: Array<{ name: string; args: Json }>; text?: string; delayMs?: number; httpError?: { status: number; body: string } };

class ScriptedModel {
  readonly requests: ModelRequest[] = [];
  /** Replies by a tag the request's messages contain (`CASE:<tag>`), in order; otherwise "OK.". */
  private readonly scripts = new Map<string, Array<(request: ModelRequest) => Reply>>();
  private server: Server | null = null;
  origin = "";
  /** While true, the model list is not served: the node's AutoByteus LM Studio provider is left out (not usable). */
  down = false;
  /** While set, every request of a run (the provider's answer) is this HTTP error: a provider failure the agent cannot get past. */
  failProvider: { status: number; body: string } | null = null;
  script(tag: string, steps: Array<(request: ModelRequest) => Reply>): void { this.scripts.set(tag, [...steps]); }
  of(text: string): ModelRequest[] { return this.requests.filter((request) => request.all.includes(text)); }
  async listen(): Promise<void> {
    this.server = createServer((req, res) => void this.handle(req, res));
    await new Promise<void>((resolve) => this.server!.listen(0, "127.0.0.1", resolve));
    const address = this.server.address();
    this.origin = `http://127.0.0.1:${typeof address === "object" && address ? address.port : 0}`;
  }
  async close(): Promise<void> { this.server?.closeAllConnections(); await new Promise<void>((resolve) => this.server ? this.server.close(() => resolve()) : resolve()); }
  private async handle(req: IncomingMessage, res: ServerResponse): Promise<void> {
    if (req.method === "GET") {
      if (this.down) { res.writeHead(503); res.end(); return; }
      res.setHeader("content-type", "application/json");
      res.end(JSON.stringify({ models: [{ key: MODEL_KEY, max_context_length: 65536, loaded_instances: [{ config: { context_length: 65536 } }] }] }));
      return;
    }
    let raw = "";
    for await (const chunk of req) raw += chunk;
    const body = JSON.parse(raw) as Json;
    const messages = (Array.isArray(body.messages) ? body.messages : []) as Json[];
    const lastAssistant = messages.map((message) => message.role).lastIndexOf("assistant");
    const request: ModelRequest = {
      at: Date.now(), all: messages.map((message) => textOf(message.content)).join("\n"),
      lastUser: textOf([...messages].reverse().find((message) => message.role === "user")?.content ?? ""),
      toolResults: messages.slice(lastAssistant + 1).filter((message) => message.role === "tool").map((message) => textOf(message.content)),
    };
    const hasTools = Array.isArray(body.tools) && body.tools.length > 0;
    if (hasTools) this.requests.push(request);
    const tag = request.all.match(/CASE:([A-Z0-9-]+)/)?.[1];
    const step = hasTools && tag && !this.failProvider ? this.scripts.get(tag)?.shift() : undefined;
    const reply: Reply = this.failProvider && hasTools ? { httpError: this.failProvider } : step ? step(request) : { text: "OK." };
    if (reply.delayMs) await new Promise((resolve) => setTimeout(resolve, reply.delayMs));
    if (reply.httpError) { res.writeHead(reply.httpError.status, { "content-type": "application/json" }); res.end(reply.httpError.body); return; }
    const toolCalls = reply.toolCalls?.map((call, index) => ({ index, id: `call-${randomUUID().slice(0, 12)}`, type: "function",
      function: { name: call.name, arguments: JSON.stringify(call.args) } }));
    const delta = toolCalls?.length ? { role: "assistant", tool_calls: toolCalls } : { role: "assistant", content: reply.text ?? "OK." };
    const chunk = (value: Json, finish: string | null) => ({ id: `fixture-${this.requests.length}`, object: "chat.completion.chunk", created: 1,
      model: MODEL_KEY, choices: [{ index: 0, delta: value, finish_reason: finish }] });
    res.writeHead(200, { "content-type": "text/event-stream" });
    res.end(`data: ${JSON.stringify(chunk(delta, null))}\n\ndata: ${JSON.stringify(chunk({}, toolCalls?.length ? "tool_calls" : "stop"))}\n\ndata: [DONE]\n\n`);
  }
}

// --- the node ---------------------------------------------------------------------------------------------------------

type Session = Readonly<{ url: string; gql: <T = any>(query: string, variables?: Json) => Promise<T>; child: ChildProcess; output: () => string }>;
const children: ChildProcess[] = [];

class TestNode {
  constructor(readonly root: string, private env: Record<string, string>) {}
  /** Adds environment for the node's next start (a live case that signs in after its first failure). */
  useEnv(extra: Record<string, string>): void { this.env = { ...this.env, ...extra }; }
  static async create(env: Record<string, string>): Promise<TestNode> {
    const root = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), "turn-failure-e2e-")));
    for (const dir of ["home", "db", "workspace"]) await fs.mkdir(path.join(root, dir));
    await fs.writeFile(path.join(root, ".env"), `AUTOBYTEUS_SERVER_HOST=http://127.0.0.1:8000\nAPP_ENV=test\nLMSTUDIO_HOSTS=${env.LMSTUDIO_HOSTS ?? ""}\n`);
    return new TestNode(root, env);
  }
  get workspace(): string { return path.join(this.root, "workspace"); }
  get memory(): string { return path.join(this.root, "memory"); }
  get codexState(): string { return path.join(this.root, "codex-state.json"); }
  get codexLog(): string { return path.join(this.root, "codex-turns.jsonl"); }
  metadata(runId: string): Promise<Json> { return fs.readFile(path.join(this.memory, "agents", runId, "run_metadata.json"), "utf8").then((text) => JSON.parse(text) as Json); }
  teamTree(teamRunId: string): Promise<Json> {
    return fs.readFile(path.join(this.memory, "agent_teams", teamRunId, "team_run_execution_tree.json"), "utf8").then((text) => JSON.parse(text) as Json);
  }
  setCodex(mode: "ok" | "limit"): Promise<void> { return fs.writeFile(this.codexState, JSON.stringify({ mode })); }

  async start(): Promise<Session> {
    const env: NodeJS.ProcessEnv = Object.fromEntries(["PATH", "USER", "LANG", "TMPDIR", "SHELL"].flatMap((key) => process.env[key] === undefined ? [] : [[key, process.env[key]]]));
    Object.assign(env, { HOME: path.join(this.root, "home"), CODEX_APP_SERVER_COMMAND: CODEX_FAKE, CODEX_FAKE_STATE: this.codexState, CODEX_FAKE_LOG: this.codexLog,
      CODEX_FAKE_MODEL: CODEX_MODEL, CODEX_FAKE_RESET_AT: RESET_AT, ...this.env, ...builtServerLaunchEnvironment() });
    const child = spawn(process.execPath, [path.join(SERVER_DIR, "dist", "app.js"), "--data-dir", this.root, "--host", "127.0.0.1", "--port", "0"],
      { cwd: SERVER_DIR, env, stdio: ["ignore", "pipe", "pipe"] });
    children.push(child);
    let output = "";
    child.stdout!.on("data", (chunk) => { output += String(chunk); });
    child.stderr!.on("data", (chunk) => { output += String(chunk); });
    for (const deadline = Date.now() + 180_000; !output.includes("Server listening on 127.0.0.1:0"); await wait(100)) {
      if (child.exitCode !== null || child.signalCode !== null) throw new Error(`server exited: ${output.slice(-2000)}`);
      if (Date.now() > deadline) throw new Error(`server not ready in 180 s: ${output.slice(-2000)}`);
    }
    let url = "";
    for (const [, candidate] of output.matchAll(/Server listening at (http:\/\/127\.0\.0\.1:\d+)/g)) {
      const probe = await fetch(`${candidate}/graphql`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ query: "{__typename}" }) });
      if (probe.ok) { url = candidate!; break; }
    }
    if (!url) throw new Error(`no listener serves GraphQL: ${output.slice(-2000)}`);
    const gql = async <T = any>(query: string, variables: Json = {}): Promise<T> => {
      const response = await fetch(`${url}/graphql`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ query, variables }) });
      const body = await response.json() as { data?: T; errors?: unknown[] };
      if (!response.ok || !body.data || body.errors?.length) throw new Error(JSON.stringify(body.errors ?? body));
      return body.data;
    };
    return Object.freeze({ url, gql, child, output: () => output });
  }

  async stop(session: Session): Promise<void> {
    if (session.child.exitCode !== null || session.child.signalCode !== null) return;
    const exited = once(session.child, "exit");
    session.child.kill("SIGTERM");
    const force = setTimeout(() => session.child.kill("SIGKILL"), 20_000);
    try { await exited; } finally { clearTimeout(force); }
  }
}

// --- one client's connection --------------------------------------------------------------------------------------------

type Frame = { type: string; payload: Json };
type Connection = Readonly<{ frames: Frame[]; raw: (message: Json) => void; close: () => void }>;
/** One WebSocket as a client holds it: every frame kept, in order. `path` is the stream's path with its query. */
const connect = async (session: Session, streamPath: string): Promise<Connection> => {
  const socket = new WebSocket(`${session.url.replace(/^http/, "ws")}${streamPath}`);
  const frames: Frame[] = [];
  socket.on("message", (raw: unknown) => { try { frames.push(JSON.parse(String(raw)) as Frame); } catch { /* ignore */ } });
  await new Promise<void>((resolve, reject) => { socket.once("open", () => resolve()); socket.once("error", reject); });
  await until(() => frames.some((frame) => frame.type === "CONNECTED" || frame.type === "TEAM_EXECUTION_VIEW_SNAPSHOT"), `stream ${streamPath}`, 60_000);
  return { frames, raw: (message) => socket.send(JSON.stringify(message)), close: () => socket.terminate() };
};

/**
 * The three streams a failed turn is shown and continued on, as one shape: where the member's own frames (TURN_FAILED, its rows)
 * arrive, where the root's status frames arrive, and the Continue command and its answer on each.
 */
type Root = Readonly<{
  kind: "agent" | "agent_team" | "agent_org";
  /** The root run's ID (the Team's, the Org's, or the agent's own). */
  runId: string;
}>;
type Surface = Readonly<{
  root: Root;
  /** The stream that carries the root's commands and status frames. */
  rootPath: string;
  /** The member's own stream: its TURN_FAILED and rows. */
  ownPath: (agentRunId: string) => string;
  send: (conn: Connection, agentRunId: string, content: string) => void;
  /** Sends a Continue (its answer is the next `CONTINUE_TURN_RESULT` on this connection). */
  cont: (conn: Connection, agentRunId: string, turnId: string, switchTo: { runtime_kind: string; llm_model_identifier: string } | null) => void;
  /** The status frames of one member on the root stream, in order. */
  statuses: (conn: Connection, agentRunId: string) => Json[];
}>;
const agentSurface = (runId: string): Surface => ({
  root: { kind: "agent", runId }, rootPath: `/ws/agent/${runId}`, ownPath: () => `/ws/agent/${runId}`,
  send: (conn, id, content) => conn.raw({ type: "SEND_MESSAGE", payload: { agent_run_id: id, content, context_file_paths: [], image_urls: [], message_id: `e2e-${randomUUID()}`, dedupe_key: `agent_run_input:e2e:${randomUUID()}` } }),
  cont: (conn, _id, turnId, switchTo) => { conn.raw({ type: "CONTINUE_TURN", payload: { turn_id: turnId, switch_to: switchTo } }); },
  statuses: (conn) => conn.frames.filter((frame) => frame.type === "AGENT_STATUS").map((frame) => frame.payload),
});
const teamSurface = (teamRunId: string): Surface => ({
  root: { kind: "agent_team", runId: teamRunId }, rootPath: `/ws/agent-team/${teamRunId}`,
  ownPath: (id) => `/ws/agent/${id}?root_kind=agent_team&root_run_id=${teamRunId}`,
  send: (conn, id, content) => conn.raw({ type: "SEND_MESSAGE", payload: { agent_run_id: id, content, context_file_paths: [], image_urls: [], message_id: `e2e-${randomUUID()}`, dedupe_key: `agent_run_input:e2e:${randomUUID()}` } }),
  cont: (conn, id, turnId, switchTo) => { conn.raw({ type: "CONTINUE_TURN", payload: { agent_run_id: id, turn_id: turnId, switch_to: switchTo } }); },
  statuses: (conn, id) => conn.frames.filter((frame) => frame.type === "AGENT_STATUS" && frame.payload.agent_run_id === id).map((frame) => frame.payload),
});
const orgSurface = (orgRunId: string): Surface => ({
  root: { kind: "agent_org", runId: orgRunId }, rootPath: `/ws/agent-org/${orgRunId}`,
  ownPath: (id) => `/ws/agent/${id}?root_kind=agent_org&root_run_id=${orgRunId}`,
  send: (conn, id, content) => { const messageId = `e2e-${randomUUID()}`; conn.raw({ type: "SEND_MESSAGE", payload: { root_subject_kind: "agent_org", root_run_id: orgRunId, target_agent_run_id: id,
    command_id: messageId, content, context_file_paths: [], image_urls: [], message_id: messageId, dedupe_key: `agent_run_input:e2e:${messageId}` } }); },
  cont: (conn, id, turnId, switchTo) => { conn.raw({ type: "CONTINUE_TURN", payload: { root_subject_kind: "agent_org", root_run_id: orgRunId,
    target_agent_run_id: id, command_id: `e2e-${randomUUID()}`, turn_id: turnId, switch_to: switchTo } }); },
  statuses: (conn, id) => conn.frames.flatMap((frame) => {
    const event = frame.type === "ROOT_EXECUTION_EVENT" ? frame.payload.event as Json | undefined : undefined;
    return event?.kind === "agent_presentation" && event.agent_run_id === id && event.message?.type === "AGENT_STATUS" ? [event.message.payload as Json] : [];
  }),
});

const failedFrames = (conn: Connection) => conn.frames.filter((frame) => frame.type === "TURN_FAILED").map((frame) => frame.payload);
/** The answers to this client's Continues, in order. */
const answers = (conn: Connection) => conn.frames.filter((frame) => frame.type === "CONTINUE_TURN_RESULT").map((frame) => frame.payload);
type SwitchTo = { runtime_kind: string; llm_model_identifier: string; llm_config?: Json | null } | null;
/** One Continue as a client sends it: sent now, and its answer awaited (the call returns at once with the promise of the answer). */
const ask = (surface: Surface, conn: Connection, agentRunId: string, turnId: string, switchTo: SwitchTo, ms = 90_000): Promise<Json> => {
  const before = answers(conn).length;
  surface.cont(conn, agentRunId, turnId, switchTo);
  return until(() => answers(conn)[before], `the answer to the Continue of ${agentRunId} turn ${turnId}`, ms);
};

describe.skipIf(!ENABLED)("A failed turn and the user's Continue (built server, scripted Codex and AutoByteus)", () => {
  const model = new ScriptedModel();
  const evidence: Record<string, unknown> = {};
  let node!: TestNode;
  let session!: Session;
  let autobyteusModel = "";
  const sockets: Connection[] = [];
  const open = async (streamPath: string): Promise<Connection> => { const conn = await connect(session, streamPath); sockets.push(conn); return conn; };

  const definition = async (label: string, toolNames: string[] = []) => (await session.gql(
    `mutation($input:CreateAgentDefinitionInput!){createAgentDefinition(input:$input){id}}`,
    { input: { name: `${label}-${randomUUID().slice(0, 6)}`, role: label, description: `${label} (turn failure E2E)`, instructions: "Answer briefly.", toolNames, skillNames: [] } })).createAgentDefinition.id as string;
  const codexLaunch = () => ({ runtimeKind: CODEX, llmModelIdentifier: CODEX_MODEL, llmConfig: null, autoExecuteTools: true, workspaceRootPath: node.workspace });
  // 771: the card is keyed by the execution root, member and failed turn, including after restart.
  const proposal = async (root: Root, agentRunId: string, turnId: string) => {
    const view = (await session.gql(`query($root:RunRootInput!,$id:String!,$turn:String!){
      switchProposal(root:$root,agentRunId:$id,turnId:$turn){status proposal{runtimeKind llmModelIdentifier}}
    }`, { root, id: agentRunId, turn: turnId })).switchProposal;
    expect(view.status).toBe("READY");
    return view.proposal as { runtimeKind: string; llmModelIdentifier: string } | null;
  };
  const pickerReading = async (root: Root, agentRunId: string, turnId: string) => {
    const runtimes = (await session.gql(`{availableAgentRuntimes}`)).availableAgentRuntimes as Json;
    const suggestion = await proposal(root, agentRunId, turnId);
    expect(suggestion, "the node suggests the scripted AutoByteus model").toEqual({ runtimeKind: "autobyteus", llmModelIdentifier: autobyteusModel });
    return { runtimes, pick: { runtime_kind: suggestion!.runtimeKind, llm_model_identifier: suggestion!.llmModelIdentifier } };
  };

  /** A Team of two Codex members; `lead` is the coordinator. */
  const team = async () => {
    const lead = await definition("lead");
    const helper = await definition("helper");
    const teamDefinitionId = (await session.gql(`mutation($input:CreateAgentTeamDefinitionInput!){createAgentTeamDefinition(input:$input){id}}`,
      { input: { name: `turn-failure-team-${randomUUID().slice(0, 6)}`, description: "turn failure E2E team", instructions: "Answer briefly.",
        coordinatorMemberName: "lead", nodes: [{ memberName: "lead", ref: lead, refScope: "SHARED" }, { memberName: "helper", ref: helper, refScope: "SHARED" }] } }))
      .createAgentTeamDefinition.id as string;
    const created = (await session.gql(`mutation($input:CreateAgentTeamRunInput!){createAgentTeamRun(input:$input){success message teamRunId}}`,
      { input: { teamDefinitionId, teamConfigs: [{ teamAddress: "/", ...codexLaunch() }], memberConfigs: [
        { memberAddress: "/lead", agentDefinitionId: lead, ...codexLaunch() }, { memberAddress: "/helper", agentDefinitionId: helper, ...codexLaunch() }] } })).createAgentTeamRun;
    expect(created.success, created.message).toBe(true);
    const teamRunId = created.teamRunId as string;
    const members = (await node.teamTree(teamRunId)).rootTeam.members as Json[];
    const idOf = (address: string) => members.find((member) => member.address === address)!.agentRunId as string;
    return { teamRunId, lead: idOf("/lead"), helper: idOf("/helper"), leadDefinition: lead, surface: teamSurface(teamRunId) };
  };
  const codexTurnsOf = async (text: string) => (await jsonLines(node.codexLog)).filter((turn) => turn.text.includes(text));
  /** The conversation rows a member's stored history shows, for any root. */
  const rowsOf = async (agentRunId: string, root: Root | null) => historyEntriesOfFrames((await session.gql(
    `query($id:String!,$root:AgentRunHistoryRoot){page: agentRunHistoryPage(agentRunId:$id, root:$root){frames}}`,
    { id: agentRunId, root: root && root.kind !== "agent" ? { kind: root.kind, runId: root.runId } : null })).page.frames ?? []);
  const historyFramesOf = async (agentRunId: string, root: Root | null) => (await session.gql(
    `query($id:String!,$root:AgentRunHistoryRoot){page: agentRunHistoryPage(agentRunId:$id, root:$root){frames}}`,
    { id: agentRunId, root: root && root.kind !== "agent" ? { kind: root.kind, runId: root.runId } : null })).page.frames as Frame[];
  /** The run lists a client reads for runs that are not live (the desktop's history, the phone's list): per workspace, agent and Team runs. */
  const workspaceRuns = async () => (await session.gql(`{listWorkspaceRunHistory{agentDefinitions{runs{runId status lastTurnFailed isActive}}
    teamDefinitions{runs{teamRunId members{agentRunId memberAddress status lastTurnFailed}}}}}`)).listWorkspaceRunHistory as Json[];
  const teamListing = async (teamRunId: string) => (await workspaceRuns()).flatMap((workspace) => workspace.teamDefinitions as Json[])
    .flatMap((definition) => definition.runs as Json[]).find((run) => run.teamRunId === teamRunId);
  const agentListing = async (runId: string) => (await workspaceRuns()).flatMap((workspace) => workspace.agentDefinitions as Json[])
    .flatMap((definition) => definition.runs as Json[]).find((run) => run.runId === runId);
  const lastStatus = (conn: Connection, surface: Surface, agentRunId: string) => surface.statuses(conn, agentRunId).at(-1);
  const restart = async () => { await node.stop(session); session = await node.start(); };
  /** The node's last log lines that name a word (a failed click's cause is logged, never sent to the client). */
  const serverLogAbout = (word: string): string => session.output().split("\n").filter((line) => line.includes(word)).slice(-3).join(" | ");
  /** The node's run-status stream, as every client's run rows follow it: subscribed to one run; its snapshot answers at once. */
  const openRunStatus = async (...runs: Array<{ kind: "agent" | "agent_team" | "agent_org"; runId: string }>): Promise<Connection> => {
    const socket = new WebSocket(`${session.url.replace(/^http/, "ws")}/ws/run-status`);
    const frames: Frame[] = [];
    socket.on("message", (raw: unknown) => { try { frames.push(JSON.parse(String(raw)) as Frame); } catch { /* ignore */ } });
    await new Promise<void>((resolve, reject) => { socket.once("open", () => resolve()); socket.once("error", reject); });
    socket.send(JSON.stringify({ type: "SUBSCRIBE", payload: { runs } }));
    await until(() => frames.some((frame) => frame.type === "RUN_STATUS_SNAPSHOT"), `the run-status snapshot of ${runs.map((run) => run.runId).join(", ")}`, 30_000);
    const conn: Connection = { frames, raw: (message) => socket.send(JSON.stringify(message)), close: () => socket.terminate() };
    sockets.push(conn);
    return conn;
  };
  /** The Codex turns that are continue turns, among the ones this case started (the node's log holds every case's turns). */
  let codexBase = 0;
  beforeEach(async () => { codexBase = (await jsonLines(node.codexLog)).length; });
  const continueTurnsOnCodexList = async () => (await jsonLines(node.codexLog)).slice(codexBase).filter((turn) => turn.text.includes(CONTINUE));
  const continueTurnsOnCodex = async () => (await continueTurnsOnCodexList()).length;
  const continueTurnsOnAutobyteus = (runId: string) => model.requests.filter((entry) => entry.lastUser.includes(CONTINUE) && entry.all.includes(runId)).length;

  beforeAll(async () => {
    await fs.access(path.join(SERVER_DIR, "dist", "app.js"));
    await model.listen();
    node = await TestNode.create({ LMSTUDIO_HOSTS: model.origin });
    await node.setCodex("ok");
    session = await node.start();
    const models = (await session.gql(`mutation{reloadProviderModelCatalog(providerId:"LMSTUDIO",runtimeKind:"autobyteus"){llmModels{modelIdentifier}}}`))
      .reloadProviderModelCatalog.llmModels.map((entry: Json) => entry.modelIdentifier as string);
    autobyteusModel = models.find((id: string) => id.startsWith(MODEL_KEY)) ?? "";
    expect(autobyteusModel, models.join(", ")).toBeTruthy();
    // Without a configured router Model Routing is effectively off: a failed turn is the user's to continue, not switched on its own.
    expect((await session.gql(`{modelRoutingStatus}`)).modelRoutingStatus).toMatchObject({ enabled: false });
  }, 240_000);

  afterAll(async () => {
    if (EVIDENCE_DIR) {
      await fs.mkdir(EVIDENCE_DIR, { recursive: true });
      await fs.writeFile(path.join(EVIDENCE_DIR, "turn-failure-continue-built-server.json"), `${JSON.stringify({ resetAt: RESET_AT, ...evidence,
        codexTurns: await jsonLines(node.codexLog) }, null, 2)}\n`);
    }
    for (const conn of sockets) conn.close();
    if (session) await node.stop(session).catch(() => undefined);
    for (const child of children) if (child.exitCode === null && child.signalCode === null) child.kill("SIGKILL");
    await model.close();
    if (node) await fs.rm(node.root, { recursive: true, force: true });
  }, 60_000);

  it("TFC-01 a Team member, the Team running: one failure, Error on the status frames, Continue accepted once without replaying the failed request; a second is already_continued; a member that never failed has no card", async () => {
    const { teamRunId, lead, helper, surface } = await team();
    const root = await open(surface.rootPath);
    const leadOwn = await open(surface.ownPath(lead));
    const helperOwn = await open(surface.ownPath(helper));
    // An ordinary run (QR-003): the helper answers; nothing fails, nothing is in Error.
    await node.setCodex("ok");
    surface.send(root, helper, "CASE:TFC-01 Say hello.");
    await until(() => surface.statuses(root, helper).some((status) => status.status === "running") && lastStatus(root, surface, helper)?.status === "idle", "the helper's ordinary turn ended", 60_000);
    expect(failedFrames(helperOwn), "no failure card for a turn that did not fail").toEqual([]);
    expect(surface.statuses(root, helper).some((status) => status.status === "error" || status.last_turn_failed === true), "never Error").toBe(false);

    // The lead's turn fails once.
    await node.setCodex("limit");
    surface.send(root, lead, "CASE:TFC-01 Book the flight.");
    const failures = await until(() => failedFrames(leadOwn).length ? failedFrames(leadOwn) : null, "the lead's TURN_FAILED", 60_000);
    await wait(1_500);
    expect(failedFrames(leadOwn), "one failure for the turn's three terminal errors").toHaveLength(1);
    const failed = failures[0]!;
    expect(failed).toMatchObject({ error_kind: "usage_limit", runtime_kind: CODEX, llm_model_identifier: CODEX_MODEL });
    expect(typeof failed.turn_id).toBe("string");
    const errored = await until(() => surface.statuses(root, lead).find((status) => status.status === "error" && status.last_turn_failed === true), "the lead's Error status on the Team's frames");
    expect(errored).toBeTruthy();
    expect(surface.statuses(root, helper).some((status) => status.status === "error" || status.last_turn_failed === true), "the other member is not in Error").toBe(false);
    expect((await codexTurnsOf("CASE:TFC-01 Book the flight.")), "one Codex turn").toHaveLength(1);

    // Continue: the limit has reset; one continue turn, the failed request not sent again.
    await node.setCodex("ok");
    const second = await open(surface.rootPath);
    const accepted = await ask(surface, root, lead, failed.turn_id, null);
    expect(accepted.outcome, JSON.stringify(accepted)).toBe("accepted");
    const continueTurn = await until(async () => (await continueTurnsOnCodexList())[0], "the continue turn on Codex", 60_000);
    expect(continueTurn.text, "the failed request is not sent again").not.toContain("CASE:TFC-01 Book the flight.");
    await until(() => { const status = lastStatus(root, surface, lead); return status?.status === "idle" && status.last_turn_failed === false; }, "the lead's status leaves Error", 60_000);
    // Another client, the same failure: refused, nothing runs.
    const refused = await ask(surface, second, lead, failed.turn_id, null);
    expect(refused.outcome, JSON.stringify(refused)).toBe("already_continued");
    await wait(1_000);
    expect(await continueTurnsOnCodex(), "exactly one continue turn").toBe(1);
    // A turn that never failed (or does not exist) is not continuable.
    expect((await ask(surface, second, helper, "no-such-turn", null)).outcome).toBe("not_continuable");
    // One card in the stored history; the continue notice is a row of its own, from the platform.
    const frames = await historyFramesOf(lead, surface.root);
    expect(frames.filter((frame) => frame.type === "TURN_FAILED"), "one card after reload").toHaveLength(1);
    const rows = await rowsOf(lead, surface.root);
    expect(rows.filter((row) => row.kind === "system_task_notification" && row.senderId === CONTINUE_SENDER && row.content === CONTINUE), "one continue row").toHaveLength(1);
    evidence["TFC-01"] = { teamRunId, lead, failed, errored, continueTurn: continueTurn.text, secondOutcome: refused };
  }, 240_000);

  /** A Team whose lead failed once with the limit and which was then stopped and its server restarted (PRB-002): the setup of TFC-02 and TFC-03. */
  const stoppedAndRestarted = async (tag: string) => {
    const made = await team();
    await node.setCodex("limit");
    const root = await open(made.surface.rootPath);
    const leadOwn = await open(made.surface.ownPath(made.lead));
    made.surface.send(root, made.lead, `CASE:${tag} Book the flight.`);
    const failed = await until(() => failedFrames(leadOwn)[0], "the lead's TURN_FAILED", 60_000);
    await wait(1_000);
    root.close(); leadOwn.close();
    expect((await session.gql(`mutation($id:String!){terminateAgentTeamRun(teamRunId:$id){success}}`, { id: made.teamRunId })).terminateAgentTeamRun.success).toBe(true);
    const listedStopped = await until(async () => { const run = await teamListing(made.teamRunId); return run?.members.find((member: Json) => member.agentRunId === made.lead)?.lastTurnFailed ? run : null; },
      "the stopped Team's list shows the lead's failure", 30_000);
    await restart();
    const listedRestarted = await teamListing(made.teamRunId);
    return { ...made, failed, listedStopped: listedStopped as Json, listedRestarted: listedRestarted as Json, codexTurnsBefore: (await jsonLines(node.codexLog)).length };
  };

  it("TFC-02 the Team stopped, the server restarted: the lists keep the member in Error; Continue on a member that has not started since restarts it and continues once (PRB-002, AC-012 b, AC-013)", async () => {
    const { teamRunId, lead, helper, surface, failed, listedStopped, listedRestarted } = await stoppedAndRestarted("TFC-02");
    for (const [label, listed] of [["stopped", listedStopped], ["restarted", listedRestarted]] as const) {
      const members = listed.members as Json[];
      expect(members.find((member) => member.agentRunId === lead), `${label}: the lead is in Error`).toMatchObject({ lastTurnFailed: true });
      expect(members.find((member) => member.agentRunId === helper), `${label}: the helper never failed`).toMatchObject({ lastTurnFailed: false });
    }
    // The node's run-status stream, which every client's run rows follow, shows the same: the lead offline with its failure open.
    const runStatus = await openRunStatus({ kind: "agent_team", runId: teamRunId });
    const teamRow = runStatus.frames.find((frame) => frame.type === "RUN_STATUS_SNAPSHOT")!.payload.runs.find((run: Json) => run.runId === teamRunId) as Json;
    evidence["TFC-02-run-status"] = { teamRow };
    expect((teamRow.agents as Json[]).find((agent) => agent.agentRunId === lead), "the run-status stream, lead").toMatchObject({ status: "offline", lastTurnFailed: true });
    expect((teamRow.agents as Json[]).find((agent) => agent.agentRunId === helper), "the run-status stream, helper").toMatchObject({ status: "offline", lastTurnFailed: false });
    expect(teamRow, "the Team's row shows the open failure").toMatchObject({ lastTurnFailed: true });
    runStatus.close();
    // The Team is not running: the Continue restores it, and the member that has not started since goes on.
    await node.setCodex("ok");
    const root = await open(surface.rootPath);
    expect((await ask(surface, root, helper, "no-such-turn", null)).outcome, "a member that never failed").toBe("not_continuable");
    const accepted = await ask(surface, root, lead, failed.turn_id, null);
    expect(accepted.outcome, JSON.stringify(accepted)).toBe("accepted");
    const continueTurn = await until(async () => (await continueTurnsOnCodexList()).find((turn) => turn.mode === "ok"), "the continue turn on Codex", 90_000);
    expect(continueTurn.text).not.toContain("CASE:TFC-02 Book the flight.");
    expect((await ask(surface, root, lead, failed.turn_id, null)).outcome, "the same failure again").toBe("already_continued");
    const after = await until(async () => { const run = await teamListing(teamRunId); const entry = run?.members.find((member: Json) => member.agentRunId === lead); return entry && !entry.lastTurnFailed ? run : null; },
      "the lead leaves Error in the list", 60_000);
    expect(await continueTurnsOnCodex(), "one continue turn").toBe(1);
    evidence["TFC-02"] = { teamRunId, lead, helper, listedStopped: listedStopped.members, listedRestarted: listedRestarted.members, continueTurn: continueTurn.text, after: after.members };
  }, 300_000);

  it("TFC-03 the Team stopped, the server restarted, Switch and continue to AutoByteus: one turn on the new runtime with the hand-over and the continue sentence; the Team tree holds the new launch; marker row then continue row with its preface (AC-012 b, AC-013, AC-016 a)", async () => {
    const { teamRunId, lead, leadDefinition, surface, failed, codexTurnsBefore: codexBefore } = await stoppedAndRestarted("TFC-03");
    await node.setCodex("ok");
    const { runtimes, pick } = await pickerReading(surface.root, lead, failed.turn_id);
    const root = await open(surface.rootPath);
    const accepted = await ask(surface, root, lead, failed.turn_id, pick, 120_000);
    expect(accepted.outcome, JSON.stringify(accepted)).toBe("accepted");
    const request = await until(() => model.requests.find((entry) => entry.lastUser.includes(CONTINUE) && entry.all.includes(lead)), "the continue turn reached AutoByteus", 90_000);
    expect(request.lastUser, "the hand-over and the continue sentence are one message").toMatch(/^\[System: runtime hand-over\][\s\S]*\n\nContinue the task where it was left off\.$/);
    const journalFile = /read (\/\S+\/work_journal\/work_journal_\d+\.md) completely/.exec(request.all)?.[1];
    expect(journalFile, "the hand-over names the previous agent's journal").toBeTruthy();
    expect(await fs.readFile(journalFile!, "utf8"), "the hand-over carries the failed input").toContain("CASE:TFC-03 Book the flight.");
    expect((await jsonLines(node.codexLog)).length, "Codex gets no new turn").toBe(codexBefore);
    const switched = ((await node.teamTree(teamRunId)).rootTeam.members as Json[]).find((member) => member.agentRunId === lead)!;
    expect(switched.launchConfiguration, "the Team tree holds the member's new launch").toMatchObject({ runtimeKind: "autobyteus", llmModelIdentifier: autobyteusModel });
    const rows = await until(async () => {
      const all = await rowsOf(lead, surface.root);
      return all.some((row) => row.kind === "system_task_notification" && row.senderId === CONTINUE_SENDER) ? all : null;
    }, "the continue row", 60_000);
    const afterInput = rows.slice(rows.findIndex((row) => row.content === "CASE:TFC-03 Book the flight.") + 1).filter((row) => row.role !== "assistant");
    expect(afterInput.map((row) => [row.kind, row.senderId ?? null]), "the marker (no automatic-switch cause) and then the continue row").toEqual([
      ["system_task_notification", "system.runtime_handover"], ["system_task_notification", CONTINUE_SENDER]]);
    expect(String(afterInput[0]!.content), "the marker names the switch, not a usage-limit cause").not.toMatch(/usage limit/i);
    expect(String(afterInput[1]!.preface), "the continue row's preface is the hand-over").toMatch(HAND_OVER_PREFACE);
    expect(afterInput[0]!.preface, "the marker has none").toBeUndefined();
    expect(rows.filter((row) => row.role === "user" && String(row.content).includes(CONTINUE)), "never a user row").toEqual([]);
    // The card keeps no action: the same failure is settled for another Continue or Switch.
    expect((await ask(surface, root, lead, failed.turn_id, null)).outcome, "the same failure again").toBe("already_continued");
    evidence["TFC-03"] = { teamRunId, lead, picker: runtimes, pick, continueRequest: request.lastUser, launch: switched.launchConfiguration, marker: afterInput[0]!.content, rows: afterInput.map((row) => [row.kind, row.senderId, String(row.content).split("\n")[0]]) };
  }, 300_000);

  it("TFC-13 the Team stopped and restarted, a Settings switch of the failed lead to AutoByteus, then a typed message: the new runtime reads the hand-over before the text, the stored row carries it as its `preface`, no other row does (AC-016 b, REQ-011)", async () => {
    const { teamRunId, lead, surface, codexTurnsBefore: codexBefore } = await stoppedAndRestarted("TFC-13");
    await node.setCodex("ok");
    // The Settings form lists the node's models before a person can pick one (`availableAgentRuntimes`); after a server restart the AutoByteus catalog
    // loads with that read, and a save before it is answered MODEL_UNAVAILABLE ("Refresh the model list and choose again"). Read it as the form does.
    await until(async () => JSON.stringify((await session.gql(`{availableAgentRuntimes}`)).availableAgentRuntimes).includes(autobyteusModel), "the node lists the scripted AutoByteus model", 60_000);
    // The Settings save of a stopped Team's member (the phone's and the desktop's ⋮ → Settings → Save): runtime and model of `/lead`.
    const saved = (await session.gql(`mutation($input:UpdateStoppedTeamRunSelectionsInput!){updateStoppedTeamRunSelections(input:$input){success outcome message isActive fieldErrors{path message}}}`,
      { input: { teamRunId, selectionPatches: [{ scopeKind: "CONFIGURED_AGENT", scopeAddress: "/lead", runtimeKind: "autobyteus", llmModelIdentifier: autobyteusModel, llmConfig: null }] } })).updateStoppedTeamRunSelections;
    expect(saved, JSON.stringify(saved)).toMatchObject({ success: true });
    const switched = ((await node.teamTree(teamRunId)).rootTeam.members as Json[]).find((member) => member.agentRunId === lead)!;
    expect(switched.launchConfiguration, "the Team tree holds the member's new launch").toMatchObject({ runtimeKind: "autobyteus", llmModelIdentifier: autobyteusModel });
    const root = await open(surface.rootPath);
    const typed = "CASE:TFC-13 Now plan the trip instead.";
    surface.send(root, lead, typed);
    const request = await until(() => model.requests.find((entry) => entry.lastUser.includes("Now plan the trip instead.") && entry.all.includes(lead)), "the typed message reached AutoByteus", 120_000);
    expect(request.lastUser, "the hand-over comes first, then the typed text").toMatch(/^\[System: runtime hand-over\][\s\S]*\n\nCASE:TFC-13 Now plan the trip instead\.$/);
    const rows = await until(async () => {
      const all = await rowsOf(lead, surface.root);
      return all.some((row) => row.role === "user" && row.content === typed) ? all : null;
    }, "the typed message's row", 60_000);
    const withPreface = rows.filter((row) => row.preface !== undefined);
    expect(withPreface.map((row) => [row.role, row.content]), "only the typed message's row carries the hand-over").toEqual([["user", typed]]);
    expect(String(withPreface[0]!.preface), "its preface is the hand-over").toMatch(HAND_OVER_PREFACE);
    expect(rows.find((row) => row.content === "CASE:TFC-13 Book the flight.")?.preface, "the failed input's row has none").toBeUndefined();
    expect((await jsonLines(node.codexLog)).length, "Codex gets no new turn").toBe(codexBefore);
    evidence["TFC-13"] = { teamRunId, lead, saved, launch: switched.launchConfiguration, request: request.lastUser.slice(0, 200), preface: String(withPreface[0]!.preface).slice(0, 160), rows: rows.map((row) => [row.role, row.kind ?? null, String(row.content).split("\n")[0]]) };
  }, 300_000);

  // --- an Org -------------------------------------------------------------------------------------------------------------

  /** An Org with a direct agent unit (`worker`) and a Team unit (`squad`: `reviewer`, `editor`), every member on Codex. */
  const org = async () => {
    const worker = await definition("worker");
    const reviewer = await definition("reviewer");
    const editor = await definition("editor");
    const squad = (await session.gql(`mutation($input:CreateAgentTeamDefinitionInput!){createAgentTeamDefinition(input:$input){id}}`,
      { input: { name: `turn-failure-squad-${randomUUID().slice(0, 6)}`, description: "turn failure E2E squad", instructions: "Answer briefly.", coordinatorMemberName: "reviewer",
        nodes: [{ memberName: "reviewer", ref: reviewer, refScope: "SHARED" }, { memberName: "editor", ref: editor, refScope: "SHARED" }] } })).createAgentTeamDefinition.id as string;
    const orgDefinitionId = (await session.gql(`mutation($input:CreateAgentOrgDefinitionInput!){createAgentOrgDefinition(input:$input){id}}`,
      { input: { name: `turn-failure-org-${randomUUID().slice(0, 6)}`, description: "turn failure E2E org", instructions: "Answer briefly.", handoffs: [], members: [
        { memberName: "worker", ref: worker, refType: "AGENT", refScope: "SHARED" }, { memberName: "squad", ref: squad, refType: "AGENT_TEAM", refScope: "SHARED" }] } }))
      .createAgentOrgDefinition.id as string;
    const created = (await session.gql(`mutation($input:CreateAgentOrgRunInput!){createAgentOrgRun(input:$input){success message agentOrgRunId}}`,
      { input: { agentOrgDefinitionId: orgDefinitionId, rootConfiguration: codexLaunch(), agentOverrides: [], teamOverrides: [] } })).createAgentOrgRun;
    expect(created.success, created.message).toBe(true);
    const orgRunId = created.agentOrgRunId as string;
    const tree = await readOrgRunTree(session.gql, node.memory, orgRunId);
    const agents = (tree.rootOrg.members as Json[]).flatMap((member) => "agentRunId" in member ? [member] : member.members as Json[]);
    const idOf = (name: string) => agents.find((agent) => String(agent.address).split("/").pop() === name)!.agentRunId as string;
    return { orgRunId, worker: idOf("worker"), reviewer: idOf("reviewer"), editor: idOf("editor"), workerDefinition: worker, reviewerDefinition: reviewer, surface: orgSurface(orgRunId),
      addresses: agents.map((agent) => agent.address as string), tree };
  };

  /** An Org whose direct agent and Team unit's member each failed once on the limit, then stopped (the Org's Stop). */
  const failedOrg = async (tag: string, stop = true) => {
    const made = await org();
    const { orgRunId, worker, reviewer, editor, surface } = made;
    await node.setCodex("limit");
    const root = await open(surface.rootPath);
    const workerOwn = await open(surface.ownPath(worker));
    const reviewerOwn = await open(surface.ownPath(reviewer));
    surface.send(root, worker, `CASE:${tag} Worker, book the flight.`);
    surface.send(root, reviewer, `CASE:${tag} Reviewer, check the contract.`);
    const workerFailed = await until(() => failedFrames(workerOwn)[0], "the direct agent's TURN_FAILED", 60_000);
    const reviewerFailed = await until(() => failedFrames(reviewerOwn)[0], "the Team unit member's TURN_FAILED", 60_000);
    await wait(1_000);
    expect([failedFrames(workerOwn).length, failedFrames(reviewerOwn).length], "one failure each").toEqual([1, 1]);
    expect(surface.statuses(root, worker).at(-1), "the Org's status frame for the direct agent").toMatchObject({ status: "error", last_turn_failed: true });
    expect(surface.statuses(root, reviewer).at(-1), "and for the Team unit's member").toMatchObject({ status: "error", last_turn_failed: true });
    expect(surface.statuses(root, editor).some((status) => status.last_turn_failed === true), "the member that did not fail is not in Error").toBe(false);
    root.close(); workerOwn.close(); reviewerOwn.close();
    if (stop) expect((await session.gql(`mutation($id:String!){terminateAgentOrgRun(agentOrgRunId:$id){success}}`, { id: orgRunId })).terminateAgentOrgRun.success).toBe(true);
    return { ...made, workerFailed, reviewerFailed };
  };

  /**
   * A stopped Org's unit is continued by the user's click (PRB-002, AC-012 b, AC-013): the Org restores, and the unit that has not
   * started since (a direct agent unit, or a Team unit's member) goes on. Each case is its own Org: stopped, then (TFC-04, TFC-04e)
   * the server restarted. As in use, the user has the Org's view open and the failed member's conversation shown (its own stream).
   */
  const stoppedOrgCases = [
    { id: "TFC-04", restartServer: true, unit: "worker" as const, action: "continue" },
    { id: "TFC-04e", restartServer: true, unit: "reviewer" as const, action: "switch" },
    { id: "TFC-04d", restartServer: false, unit: "worker" as const, action: "continue" },
    { id: "TFC-04f", restartServer: false, unit: "reviewer" as const, action: "switch" },
    // the other two cells of the unit-kind x action matrix (a direct unit is a standalone root, a Team unit's member a Team root)
    { id: "TFC-04h", restartServer: false, unit: "worker" as const, action: "switch" },
    { id: "TFC-04i", restartServer: false, unit: "reviewer" as const, action: "continue" },
    // the same cell with the Org running (the direct unit's in-place switch needs the unit's own run record)
    { id: "TFC-04k", restartServer: false, unit: "worker" as const, action: "switch", stopOrg: false },
  ];
  for (const { id, restartServer, unit, action, stopOrg } of stoppedOrgCases as ReadonlyArray<{ id: string; restartServer: boolean; unit: "worker" | "reviewer"; action: string; stopOrg?: boolean }>) {
    const what = `${unit === "worker" ? "a direct agent unit" : "a Team unit's member"}: ${action === "continue" ? "Continue" : "Switch and continue"}`;
    it(`${id} an Org ${stopOrg === false ? "running" : `stopped${restartServer ? " and its server restarted" : " (the server not restarted)"}`}, ${what}`, async () => {
      const made = await failedOrg(id.toUpperCase(), stopOrg !== false);
      const { orgRunId, surface } = made;
      if (restartServer) await restart();
      await node.setCodex("ok");
      const view = await open(surface.rootPath);
      const memberId = made[unit];
      const failed = unit === "worker" ? made.workerFailed : made.reviewerFailed;
      const memberView = await open(surface.ownPath(memberId));
      await until(() => memberView.frames.some((frame) => frame.type === "AGENT_STREAM_SNAPSHOT") ? true : null, "the member's snapshot", 30_000);
      expect((await ask(surface, view, made.editor, "no-such-turn", null)).outcome, "a member that never failed").toBe("not_continuable");
      if (action === "continue") {
        const accepted = await ask(surface, view, memberId, failed.turn_id, null, 120_000);
        expect(accepted.outcome, `${JSON.stringify(accepted)} :: the node's log: ${serverLogAbout("CONTINUE_TURN")}`).toBe("accepted");
        const turn = await until(async () => (await continueTurnsOnCodexList()).find((entry) => entry.mode === "ok"), "the continue turn on Codex", 90_000);
        expect(turn.text, "the failed request is not sent again").not.toContain(`CASE:${id.toUpperCase()} ${unit === "worker" ? "Worker" : "Reviewer"}`);
        expect((await ask(surface, view, memberId, failed.turn_id, null)).outcome, "the same failure again").toBe("already_continued");
        evidence[id] = { orgRunId, continueTurn: turn.text };
      } else {
        const { runtimes, pick } = await pickerReading(surface.root, memberId, failed.turn_id);
        const accepted = await ask(surface, view, memberId, failed.turn_id, pick, 120_000);
        // What the refusal can be read against: the unit's own record on disk (the in-place switch needs it and the standalone catalog row).
        const unitRecord = await node.metadata(memberId).then((record) => JSON.stringify({ runtimeKind: record.runtimeKind, llmModelIdentifier: record.llmModelIdentifier,
          containedIn: record.containedIn ?? null, pendingRuntimeSwitch: record.pendingRuntimeSwitch ?? null }), () => "no run_metadata.json");
        const listedAsStandalone = (await workspaceRuns()).flatMap((workspace) => workspace.agentDefinitions as Json[]).flatMap((definition) => definition.runs as Json[]).some((run) => run.runId === memberId);
        expect(accepted.outcome, `${JSON.stringify(accepted)} :: the unit's record: ${unitRecord}; listed as a standalone run: ${listedAsStandalone} :: the node's log: ${serverLogAbout("CONTINUE_TURN")}`).toBe("accepted");
        const request = await until(() => model.requests.find((entry) => entry.lastUser.includes(CONTINUE) && entry.all.includes(memberId)), "the continue turn reached AutoByteus", 90_000);
        expect(request.lastUser).toMatch(/^\[System: runtime hand-over\][\s\S]*\n\nContinue the task where it was left off\.$/);
        const storedTree = await readOrgRunTree(session.gql, node.memory, orgRunId);
        const node2 = (storedTree.rootOrg.members as Json[]).flatMap((member) => "agentRunId" in member ? [member] : member.members as Json[]).find((agent) => agent.agentRunId === memberId)!;
        expect(node2.launchConfiguration ?? node2, "the Org's tree holds the member's new launch").toMatchObject({ runtimeKind: "autobyteus", llmModelIdentifier: autobyteusModel });
        expect(await continueTurnsOnCodex(), "Codex got no continue turn").toBe(0);
        const rows = await rowsOf(memberId, surface.root);
        expect(String(rows.find((row) => row.kind === "system_task_notification" && row.senderId === CONTINUE_SENDER)?.preface), "the continue row carries the hand-over").toMatch(HAND_OVER_PREFACE);
        evidence[id] = { orgRunId, picker: runtimes, pick, switchedRequest: request.lastUser };
      }
    }, 360_000);
  }

  it("TFC-04g control: a typed message to the same stopped Org's units starts them (the Org restores and the unit takes the input), so only Continue is left out", async () => {
    const made = await failedOrg("TFC-04G", true);
    const { surface, worker, reviewer } = made;
    await node.setCodex("ok");
    const view = await open(surface.rootPath);
    surface.send(view, worker, "CASE:TFC-04G Worker, I will say it myself.");
    const turn = await until(async () => (await jsonLines(node.codexLog)).find((entry) => entry.text.includes("CASE:TFC-04G Worker, I will say it myself.")), "the typed message ran on the direct unit", 90_000);
    surface.send(view, reviewer, "CASE:TFC-04G Reviewer, I will say it myself.");
    await until(async () => (await jsonLines(node.codexLog)).find((entry) => entry.text.includes("CASE:TFC-04G Reviewer, I will say it myself.")), "the typed message ran on the Team unit's member", 90_000);
    evidence["TFC-04g"] = { workerTurn: turn };
  }, 240_000);

  it("TFC-04c an Org that is running: Continue on a direct agent unit and Switch and continue on a Team unit's member", async () => {
    const { orgRunId, worker, reviewer, surface, workerFailed, reviewerFailed, reviewerDefinition } = await failedOrg("TFC-04C", false);
    await node.setCodex("ok");
    const view = await open(surface.rootPath);
    const continued = await ask(surface, view, worker, workerFailed.turn_id, null, 60_000);
    expect(continued.outcome, JSON.stringify(continued)).toBe("accepted");
    await until(async () => (await continueTurnsOnCodexList()).find((turn) => turn.mode === "ok"), "the direct agent's continue turn on Codex", 60_000);
    const { pick } = await pickerReading(surface.root, reviewer, reviewerFailed.turn_id);
    const switched = await ask(surface, view, reviewer, reviewerFailed.turn_id, pick, 60_000);
    expect(switched.outcome, JSON.stringify(switched)).toBe("accepted");
    await until(() => model.requests.find((entry) => entry.lastUser.includes(CONTINUE) && entry.all.includes(reviewer)), "the switched member's continue turn reached AutoByteus", 60_000);
    evidence["TFC-04c"] = { orgRunId, continued, switched };
  }, 240_000);

  it("TFC-04b a stopped Org's member rows read Error, as REQ-004 says of every status on desktop and phone: the Org's rows as a client builds them (its tree, then the run-status feed of what the rows hold), after the Stop and the server restart", async () => {
    const { orgRunId, worker, reviewer, editor } = await failedOrg("TFC-04B");
    await restart();
    // The Org's rows as the clients build them: the tree's rows, then the run-status feed of the Org and of each row's own run
    // (`statusRunsOf`: a row opened in the Org holds the Org's own run), then each row's flag as the web reads it (an agent row its
    // own agent's, a mounted team any of its agents').
    const runTree = (await session.gql(`query($k:String!,$r:String!){runTree(kind:$k,runId:$r)}`, { k: "agent_org", r: orgRunId })).runTree as Json;
    const treeRows = (Array.isArray(runTree) ? runTree : runTree.rows) as Json[];
    const heldRuns = [{ kind: "agent_org" as const, runId: orgRunId }, ...treeRows.flatMap((row) => row.openTarget && row.openTarget.runKind !== "agent_org"
      ? [{ kind: row.openTarget.runKind as "agent" | "agent_team", runId: row.openTarget.runId as string }] : [])];
    const runStatus = await openRunStatus(...heldRuns);
    const snapshots = runStatus.frames.filter((frame) => frame.type === "RUN_STATUS_SNAPSHOT").flatMap((frame) => frame.payload.runs as Json[]);
    const turnFailed = new Map<string, boolean>(snapshots.flatMap((run) => (run.agents as Json[]).map((agent) => [agent.agentRunId as string, agent.lastTurnFailed as boolean] as const)));
    const rowFailed = (row: Json) => row.kind === "org_team" ? (row.statusIds as string[]).some((id) => turnFailed.get(id) === true) : turnFailed.get(row.statusIds?.[0]) === true;
    evidence["TFC-04b"] = { rows: treeRows.map((row) => ({ key: row.key, kind: row.kind, address: row.address, openTarget: row.openTarget, statusIds: row.statusIds, shownFailed: rowFailed(row) })),
      heldRuns, snapshots };
    runStatus.close();
    const workerRow = treeRows.find((row) => (row.statusIds as string[] | undefined)?.includes(worker) && row.kind === "org_agent");
    const squadRow = treeRows.find((row) => row.kind === "org_team");
    expect(workerRow, "the direct agent has a row in the Org's tree").toBeTruthy();
    expect(squadRow, "the Team unit has a row in the Org's tree").toBeTruthy();
    expect(rowFailed(workerRow!), "the direct agent's row reads Error, the Org stopped and the server restarted").toBe(true);
    expect(rowFailed(squadRow!), "the Team unit's row reads Error through its failed member").toBe(true);
    expect([turnFailed.get(reviewer), turnFailed.get(editor)], "the member that failed, and the one that never did").toEqual([true, false]);
  }, 240_000);

  it("TFC-04j a stale click on a stopped Org: the failure was continued, the Org stopped again, a second Continue answers already_continued with no second turn (the unit is restored before the claim answers: IR-004 known risk 3, its state recorded)", async () => {
    const made = await failedOrg("TFC-04J");
    const { orgRunId, worker, surface, workerFailed } = made;
    await node.setCodex("ok");
    const view = await open(surface.rootPath);
    const first = await ask(surface, view, worker, workerFailed.turn_id, null, 120_000);
    expect(first.outcome, `${JSON.stringify(first)} :: the node's log: ${serverLogAbout("CONTINUE_TURN")}`).toBe("accepted");
    await until(async () => (await continueTurnsOnCodexList()).find((entry) => entry.mode === "ok"), "the continue turn on Codex", 90_000);
    await wait(2_000);
    view.close();
    expect((await session.gql(`mutation($id:String!){terminateAgentOrgRun(agentOrgRunId:$id){success}}`, { id: orgRunId })).terminateAgentOrgRun.success).toBe(true);
    const again = await open(surface.rootPath);
    const second = await ask(surface, again, worker, workerFailed.turn_id, null, 120_000);
    expect(second.outcome, "the stale click on the stopped Org").toBe("already_continued");
    await wait(2_000);
    expect(await continueTurnsOnCodex(), "one continue turn in all").toBe(1);
    const runStatus = await openRunStatus({ kind: "agent_org", runId: orgRunId });
    const orgAfter = runStatus.frames.filter((frame) => frame.type === "RUN_STATUS_SNAPSHOT").flatMap((frame) => frame.payload.runs as Json[])[0];
    runStatus.close();
    evidence["TFC-04j"] = { first, second, orgAfterTheStaleClick: orgAfter };
  }, 240_000);

  // --- an Org unit's standing comes from its Org (SR-015, CR-010; DEC-021) ------------------------------------------------------

  /** The Org's own entry in the run-status feed, as every client's Org row follows it (a fresh subscription: its snapshot is the current state). */
  const orgEntry = async (orgRunId: string): Promise<Json> => {
    const feed = await openRunStatus({ kind: "agent_org", runId: orgRunId });
    const run = feed.frames.filter((frame) => frame.type === "RUN_STATUS_SNAPSHOT").flatMap((frame) => frame.payload.runs as Json[])[0]!;
    feed.close();
    return run;
  };

  it("TFC-16 Model Routing on, a live Org's direct agent unit reaches its usage limit: the node switches it (autobyteus-646 DEC-003, which SR-015 turns on for Org agent units); the unit continues on AutoByteus, the Org's tree holds the new launch, the switch is recorded", async () => {
    const made = await org();
    const { orgRunId, worker, surface } = made;
    // Configured but signed out in the test-owned home: the node decides, with explicit auto-approve.
    await session.gql('mutation{setModelRouterLaunch(runtimeKind:"claude_agent_sdk",llmModelIdentifier:"haiku")}');
    await session.gql("mutation{setModelRoutingEnabled(enabled:true)}");
    expect((await session.gql("mutation{setModelRoutingAutoApprove(enabled:true)}")).setModelRoutingAutoApprove)
      .toMatchObject({ enabled: true, autoApprove: true, active: false, reasonCode: "SIGNED_OUT" });
    try {
      await node.setCodex("limit");
      const view = await open(surface.rootPath);
      surface.send(view, worker, "CASE:TFC-16 Worker, book the flight.");
      const request = await until(() => model.requests.find((entry) => entry.lastUser.includes(CONTINUE) && entry.all.includes(worker)),
        `the continue turn reached AutoByteus: Model Routing switched the Org's direct unit :: switches: ${JSON.stringify(await jsonLines(path.join(node.root, "model-routing", "switches_active.jsonl")))} :: the node's log: ${serverLogAbout("witch")}`, 120_000);
      expect(request.lastUser, "the hand-over and the continue sentence arrive in one message").toMatch(/^\[System: runtime hand-over\][\s\S]*\n\nContinue the task where it was left off\.$/);
      const switches = await until(async () => { const all = (await jsonLines(path.join(node.root, "model-routing", "switches_active.jsonl"))).filter((record) => record.agentRunId === worker); return all.length ? all : null; }, "the switch record");
      expect(switches, "one switch, recorded as made").toMatchObject([{ agentRunId: worker, from: { runtimeKind: CODEX, llmModelIdentifier: CODEX_MODEL }, to: { runtimeKind: "autobyteus", llmModelIdentifier: autobyteusModel }, outcome: "switched" }]);
      const storedTree = await readOrgRunTree(session.gql, node.memory, orgRunId);
      const unit = (storedTree.rootOrg.members as Json[]).flatMap((member) => "agentRunId" in member ? [member] : member.members as Json[]).find((agent) => agent.agentRunId === worker)!;
      expect(unit.launchConfiguration ?? unit, "the Org's tree holds the unit's new launch").toMatchObject({ runtimeKind: "autobyteus", llmModelIdentifier: autobyteusModel });
      expect(await node.metadata(worker), "the unit's own record is still the Org's unit").toMatchObject({ runtimeKind: "autobyteus", llmModelIdentifier: autobyteusModel, containedIn: { orgRunId } });
      expect((await jsonLines(node.codexLog)).filter((turn) => turn.text.includes("CASE:TFC-16")), "Codex ran the failed turn once and no other").toHaveLength(1);
      evidence["TFC-16"] = { orgRunId, worker, continueRequest: request.lastUser.slice(0, 160), switches, launch: unit.launchConfiguration ?? unit };
    } finally {
      await session.gql(`mutation{setModelRoutingEnabled(enabled:false)}`);
    }
  }, 300_000);

  it("TFC-17 an archived Org's direct agent unit: Switch and continue is refused, 'the run was archived', and nothing starts (SR-015: a unit is listed, archived and deleted with its Org)", async () => {
    const made = await failedOrg("TFC-17", true);
    const { orgRunId, worker, surface, workerFailed } = made;
    await node.setCodex("ok");
    const view = await open(surface.rootPath);
    const { pick } = await pickerReading(surface.root, worker, workerFailed.turn_id);
    const archived = (await session.gql(`mutation($id:String!){archiveStoredAgentOrgRun(orgRunId:$id){success message}}`, { id: orgRunId })).archiveStoredAgentOrgRun;
    expect(archived, JSON.stringify(archived)).toMatchObject({ success: true });
    const answer = await ask(surface, view, worker, workerFailed.turn_id, pick, 120_000);
    expect(answer, `${JSON.stringify(answer)} :: the node's log: ${serverLogAbout("CONTINUE_TURN")}`).toMatchObject({ outcome: "switch_refused" });
    expect(String(answer.reason), "the refusal says why").toMatch(/archived/i);
    await wait(2_000);
    expect(await node.metadata(worker), "the unit was not switched").toMatchObject({ runtimeKind: CODEX, llmModelIdentifier: CODEX_MODEL });
    expect(continueTurnsOnAutobyteus(worker), "AutoByteus got no continue turn").toBe(0);
    expect(await continueTurnsOnCodex(), "Codex got no continue turn").toBe(0);
    evidence["TFC-17"] = { orgRunId, archived, answer };
  }, 300_000);

  it("TFC-18 a live Org with one unit working and another failed: the Org's own entry in the feed reads running (busy before error) while the failure is open on the failed unit; when the working unit fails too it reads error (DEC-021, the fold the Org row shows)", async () => {
    const made = await org();
    const { orgRunId, worker, reviewer, surface } = made;
    await node.setCodex("limit");
    const view = await open(surface.rootPath);
    const workerOwn = await open(surface.ownPath(worker));
    const reviewerOwn = await open(surface.ownPath(reviewer));
    surface.send(view, reviewer, "CASE:TFC-18 Reviewer, keep working. HOLD_LIMIT:12000");
    await until(async () => (await jsonLines(node.codexLog)).find((turn) => turn.text.includes("CASE:TFC-18 Reviewer")), "the reviewer's turn started on Codex", 60_000);
    surface.send(view, worker, "CASE:TFC-18 Worker, fail now.");
    await until(() => failedFrames(workerOwn)[0], "the direct unit's TURN_FAILED", 60_000);
    const whileWorking = await orgEntry(orgRunId);
    // The Org's own entry is the fold of its units (busy before error): running while one works. The failure stays open on the failed unit's own entry.
    expect(whileWorking, "a unit works and another's failure is open: the Org reads running").toMatchObject({ kind: "agent_org", status: "running" });
    const unitsWhileWorking = new Map((whileWorking.agents as Json[]).map((agent) => [agent.agentRunId as string, agent]));
    expect(unitsWhileWorking.get(worker), "the failed unit's own entry keeps the failure open").toMatchObject({ lastTurnFailed: true });
    expect(unitsWhileWorking.get(reviewer), "the working unit reads running").toMatchObject({ status: "running" });
    await until(() => failedFrames(reviewerOwn)[0], "the working unit's TURN_FAILED after the hold", 60_000);
    await wait(1_000);
    const afterBoth = await orgEntry(orgRunId);
    // A live Org's own status is the fold (error); the Org-level `lastTurnFailed` flag is the stopped Org's, so it is recorded, not asserted.
    expect(afterBoth, "nothing is working and a failure is open: the Org reads error").toMatchObject({ kind: "agent_org", status: "error" });
    expect((afterBoth.agents as Json[]).filter((agent) => agent.lastTurnFailed === true).map((agent) => agent.agentRunId).sort(), "both failures are open on their units").toEqual([worker, reviewer].sort());
    evidence["TFC-18"] = { orgRunId, whileWorking, afterBoth };
  }, 240_000);

  // --- a live agent ---------------------------------------------------------------------------------------------------

  const agentRun = async (definitionId: string, runtimeKind: string, llmModelIdentifier: string) => {
    const created = (await session.gql(`mutation($input:CreateAgentRunInput!){createAgentRun(input:$input){success message runId}}`,
      { input: { agentDefinitionId: definitionId, workspaceRootPath: node.workspace, llmModelIdentifier, autoExecuteTools: true, runtimeKind } })).createAgentRun;
    expect(created.success, created.message).toBe(true);
    return created.runId as string;
  };
  /** A Codex agent run whose first turn failed on the limit, watched by two clients (the desktop and the phone). */
  const failedAgent = async (tag: string) => {
    const definitionId = await definition(tag.toLowerCase());
    const runId = await agentRun(definitionId, CODEX, CODEX_MODEL);
    const surface = agentSurface(runId);
    const desktop = await open(surface.rootPath);
    const phone = await open(surface.rootPath);
    await node.setCodex("limit");
    surface.send(desktop, runId, `CASE:${tag} Book the flight.`);
    const failed = await until(() => failedFrames(desktop)[0] && failedFrames(phone)[0] ? failedFrames(desktop)[0] : null, "both clients show the failure", 60_000);
    await until(() => lastStatus(desktop, surface, runId)?.status === "error" ? true : null, "the run is in Error", 30_000);
    return { definitionId, runId, surface, desktop, phone, failed };
  };

  it("TFC-05 two clients click Continue on the same failure (AC-008): one continue turn, the other is already_continued; the continue fails again: a new card, the old card cannot continue again", async () => {
    const { runId, surface, desktop, phone, failed } = await failedAgent("TFC-05");
    // The limit is still in force: the one continue turn fails again.
    const [first, second] = await Promise.all([ask(surface, desktop, runId, failed.turn_id, null), ask(surface, phone, runId, failed.turn_id, null)]);
    expect([first.outcome, second.outcome].sort(), JSON.stringify([first, second])).toEqual(["accepted", "already_continued"]);
    const again = await until(() => failedFrames(desktop)[1] && failedFrames(phone)[1] ? failedFrames(desktop)[1] : null, "the continue turn failed again on both clients", 60_000);
    await wait(1_000);
    expect(again.turn_id, "a new failure of its own").not.toBe(failed.turn_id);
    expect([failedFrames(desktop).length, failedFrames(phone).length], "two failures, two cards: none more").toEqual([2, 2]);
    expect(await continueTurnsOnCodex(), "one continue turn").toBe(1);
    await until(() => lastStatus(desktop, surface, runId)?.status === "error" && lastStatus(desktop, surface, runId)?.last_turn_failed === true ? true : null, "Error again", 30_000);
    // The first card is settled, the new card continues (the limit has reset).
    expect((await ask(surface, phone, runId, failed.turn_id, null)).outcome, "the old card").toBe("already_continued");
    await node.setCodex("ok");
    const next = await ask(surface, desktop, runId, again.turn_id, null);
    expect(next.outcome, JSON.stringify(next)).toBe("accepted");
    await until(() => { const status = lastStatus(desktop, surface, runId); return status?.status === "idle" && status.last_turn_failed === false ? true : null; }, "the run leaves Error", 60_000);
    expect(await continueTurnsOnCodex(), "two continue turns in all: one per failure").toBe(2);
    const frames = await historyFramesOf(runId, null);
    expect(frames.filter((frame) => frame.type === "TURN_FAILED").map((frame) => frame.payload.turn_id), "both cards after a reload, in order").toEqual([failed.turn_id, again.turn_id]);
    evidence["TFC-05"] = { runId, outcomes: [first.outcome, second.outcome], failures: [failed.turn_id, again.turn_id] };
  }, 240_000);

  it("TFC-06 Continue and Switch and continue raced from two clients, in both orders (AC-015, QR-002): exactly one continue turn, the other refused as already continued", async () => {
    const rounds: Json[] = [];
    for (const order of ["continue-first", "switch-first"] as const) {
      const subject = await failedAgent(order === "continue-first" ? "TFC-06A" : "TFC-06B");
      const { runId, surface, desktop, phone, failed, definitionId } = subject;
      await node.setCodex("ok");
      const { pick } = await pickerReading(surface.root, runId, failed.turn_id);
      const codexBefore = await continueTurnsOnCodex();
      const plain = () => ask(surface, desktop, runId, failed.turn_id, null);
      const switching = () => ask(surface, phone, runId, failed.turn_id, pick);
      const [plainAnswer, switchAnswer] = order === "continue-first" ? await (async () => { const a = plain(); const b = switching(); return Promise.all([a, b]); })()
        : await (async () => { const b = switching(); const a = plain(); return Promise.all([a, b]); })();
      expect([plainAnswer.outcome, switchAnswer.outcome].sort(), `${order}: ${JSON.stringify([plainAnswer, switchAnswer])}`).toEqual(["accepted", "already_continued"]);
      const switchWon = switchAnswer.outcome === "accepted";
      await until(() => switchWon ? continueTurnsOnAutobyteus(runId) >= 1 : null, "the switched run's continue turn", 90_000).catch(async () => {
        if (switchWon) throw new Error("the winning Switch and continue never reached AutoByteus");
        return null;
      });
      await until(() => { const status = lastStatus(desktop, surface, runId); return status?.status === "idle" && status.last_turn_failed === false ? true : null; }, "the run leaves Error", 90_000);
      await wait(1_000);
      expect((await continueTurnsOnCodex() - codexBefore) + continueTurnsOnAutobyteus(runId), `${order}: exactly one continue turn in all`).toBe(1);
      expect((await continueTurnsOnCodex()) - codexBefore, `${order}: on Codex only when the plain Continue won`).toBe(switchWon ? 0 : 1);
      const launch = await node.metadata(runId);
      expect(launch.runtimeKind, `${order}: the launch is the winner's`).toBe(switchWon ? "autobyteus" : CODEX);
      rounds.push({ order, winner: switchWon ? "switch_and_continue" : "continue", plain: plainAnswer.outcome, switching: switchAnswer.outcome });
    }
    evidence["TFC-06"] = rounds;
  }, 360_000);

  it("TFC-07 the user types a message after a failure (AC-009): it runs, the status leaves Error, the old failure cannot be continued, its card stays", async () => {
    const { runId, surface, desktop, phone, failed } = await failedAgent("TFC-07");
    await node.setCodex("ok");
    surface.send(phone, runId, "CASE:TFC-07 I will do it by hand.");
    await until(async () => (await jsonLines(node.codexLog)).find((turn) => turn.text.includes("CASE:TFC-07 I will do it by hand.")), "the typed message ran on Codex", 60_000);
    await until(() => { const status = lastStatus(desktop, surface, runId); return status?.status === "idle" && status.last_turn_failed === false ? true : null; }, "the status leaves Error", 60_000);
    const refused = await ask(surface, desktop, runId, failed.turn_id, null);
    expect(refused.outcome, "a newer turn started since: nothing to continue").toBe("not_continuable");
    expect(await continueTurnsOnCodex(), "no continue turn ran").toBe(0);
    const frames = await historyFramesOf(runId, null);
    expect(frames.filter((frame) => frame.type === "TURN_FAILED").map((frame) => frame.payload.turn_id), "the failure's card stays in the history").toEqual([failed.turn_id]);
    expect((await agentListing(runId))?.lastTurnFailed, "the lists do not show Error").toBe(false);
    evidence["TFC-07"] = { runId, failed: failed.turn_id, refused };
  }, 240_000);

  it("TFC-08 a refused switch changes nothing (a model the node cannot run, an unknown runtime); the same failure then continues on a valid pick", async () => {
    const { runId, surface, desktop, failed, definitionId } = await failedAgent("TFC-08");
    await node.setCodex("ok");
    const before = await node.metadata(runId);
    const codexTurns = (await jsonLines(node.codexLog)).length;
    const unknownModel = await ask(surface, desktop, runId, failed.turn_id, { runtime_kind: "autobyteus", llm_model_identifier: "no-such-model:e2e" });
    expect(unknownModel.outcome, JSON.stringify(unknownModel)).toBe("switch_refused");
    expect(String(unknownModel.reason), "the node's words name the model").toContain("no-such-model:e2e");
    const unknownRuntime = await ask(surface, desktop, runId, failed.turn_id, { runtime_kind: "no_such_runtime", llm_model_identifier: "x" });
    expect(unknownRuntime.outcome, JSON.stringify(unknownRuntime)).toBe("switch_refused");
    await wait(1_000);
    expect(await node.metadata(runId), "the launch is unchanged").toMatchObject({ runtimeKind: before.runtimeKind, llmModelIdentifier: before.llmModelIdentifier });
    expect((await jsonLines(node.codexLog)).length, "no turn ran").toBe(codexTurns);
    expect(lastStatus(desktop, surface, runId), "still in Error").toMatchObject({ status: "error", last_turn_failed: true });
    const { pick } = await pickerReading(surface.root, runId, failed.turn_id);
    const accepted = await ask(surface, desktop, runId, failed.turn_id, pick, 120_000);
    expect(accepted.outcome, JSON.stringify(accepted)).toBe("accepted");
    await until(() => continueTurnsOnAutobyteus(runId) >= 1 ? true : null, "the continue turn reached AutoByteus", 90_000);
    expect(continueTurnsOnAutobyteus(runId), "one continue turn").toBe(1);
    evidence["TFC-08"] = { runId, refusals: [unknownModel, unknownRuntime], accepted };
  }, 240_000);

  // --- a native AutoByteus run -----------------------------------------------------------------------------------------

  /** A native run on the scripted AutoByteus model, watched on its own stream. */
  const nativeRun = async (tag: string, toolNames: string[] = []) => {
    const definitionId = await definition(tag.toLowerCase(), toolNames);
    const runId = await agentRun(definitionId, "autobyteus", autobyteusModel);
    const surface = agentSurface(runId);
    const watcher = await open(surface.rootPath);
    return { definitionId, runId, surface, watcher };
  };
  const occurrences = (text: string, part: string) => text.split(part).length - 1;

  it("TFC-820 rejects an invalid switch setting before commit, then applies the corrected effort on the first turn", async () => {
    const { surface, watcher, runId } = await nativeRun("TFC-820");
    await node.setCodex("ok");
    model.failProvider = { status: 500, body: JSON.stringify({ error: { message: "Model unavailable" } }) };
    surface.send(watcher, runId, "CASE:TFC-820 Review this draft.");
    const failure = await until(() => failedFrames(watcher)[0], "native turn failed", 90_000)
      .finally(() => { model.failProvider = null; });
    const before = await node.metadata(runId);
    const choose = (reasoning_effort: string) => ask(surface, watcher, runId, failure.turn_id, {
      runtime_kind: CODEX, llm_model_identifier: CODEX_MODEL, llm_config: { reasoning_effort },
    });
    const refused = await choose("impossible");
    expect(refused.outcome, JSON.stringify(refused)).toBe("switch_refused");
    expect(refused.reason).toBe(`${CODEX_MODEL} can't run now: Value is not one of the supported options.`);
    const unchanged = await node.metadata(runId);
    expect(unchanged).toMatchObject({ runtimeKind: "autobyteus", llmModelIdentifier: before.llmModelIdentifier });
    expect(unchanged.llmConfig).toEqual(before.llmConfig);
    expect((await jsonLines(node.codexLog)).slice(codexBase)).toEqual([]);
    const accepted = await choose("high");
    expect(accepted.outcome, JSON.stringify(accepted)).toBe("accepted");
    const turn = await until(async () => (await continueTurnsOnCodexList())[0], "Codex turn/start");
    expect(turn).toMatchObject({ model: CODEX_MODEL, effort: "high" });
    const stored = await node.metadata(runId);
    expect(stored).toMatchObject({ runtimeKind: CODEX, llmModelIdentifier: CODEX_MODEL, llmConfig: { reasoning_effort: "high" } });
    console.log("TFC-820", JSON.stringify({ refused: refused.reason, effort: turn.effort, stored: stored.llmConfig }));
  }, 240_000);

  it("TFC-09 a native AutoByteus run: the provider fails (HTTP 500) on the first call, and after a tool call; one card each, also after a reload and a restart; Continue's request holds the failed input once, the earlier tool call and its result, and the continue sentence (AC-006, AC-007, AC-011)", async () => {
    await fs.writeFile(path.join(node.workspace, "notes.txt"), "TFC09-SENTINEL-CONTENT\n");
    const providerDown = { status: 500, body: JSON.stringify({ error: { message: "The upstream model server had an error (E2E)" } }) };
    // A: the first call fails; B: a tool runs, then the next call fails.
    const first = await nativeRun("TFC-09A", ["read_file"]);
    model.failProvider = providerDown;
    first.surface.send(first.watcher, first.runId, "CASE:TFC-09A Read the notes.");
    const firstFailed = await until(() => failedFrames(first.watcher)[0], "the first call's TURN_FAILED", 90_000);
    model.failProvider = null;
    const second = await nativeRun("TFC-09B", ["read_file"]);
    model.script("TFC-09B", [() => { model.failProvider = providerDown; return { toolCalls: [{ name: "read_file", args: { path: path.join(node.workspace, "notes.txt") } }] }; }]);
    second.surface.send(second.watcher, second.runId, "CASE:TFC-09B Read the notes, then summarise.");
    const secondFailed = await until(() => failedFrames(second.watcher)[0], "the second run's TURN_FAILED after a tool call", 90_000);
    model.failProvider = null;
    await wait(1_500);
    expect([failedFrames(first.watcher).length, failedFrames(second.watcher).length], "one failure each").toEqual([1, 1]);
    for (const failure of [firstFailed, secondFailed]) expect(failure, "a provider failure, not a usage limit").toMatchObject({ error_kind: null, runtime_kind: "autobyteus", llm_model_identifier: autobyteusModel });
    // One stored card and no separate error row, after a reload.
    for (const run of [first, second]) {
      const frames = await historyFramesOf(run.runId, null);
      expect(frames.filter((frame) => frame.type === "TURN_FAILED"), "one card after a reload").toHaveLength(1);
      expect(frames.filter((frame) => frame.type === "ERROR"), "no separate error row").toEqual([]);
    }
    first.watcher.close(); second.watcher.close();
    await restart();
    // After a server restart: the lists keep both in Error, then Continue.
    expect((await agentListing(first.runId))?.lastTurnFailed, "the first run reads Error after the restart").toBe(true);
    expect((await agentListing(second.runId))?.lastTurnFailed, "the second run reads Error after the restart").toBe(true);
    const continued: Json[] = [];
    for (const [run, failed, tag] of [[first, firstFailed, "TFC-09A"], [second, secondFailed, "TFC-09B"]] as const) {
      const watcher = await open(run.surface.rootPath);
      const answer = await ask(run.surface, watcher, run.runId, failed.turn_id, null, 120_000);
      expect(answer.outcome, JSON.stringify(answer)).toBe("accepted");
      const request = await until(() => model.requests.find((entry) => entry.all.includes(`CASE:${tag}`) && entry.lastUser.includes(CONTINUE)), `${tag}: the continue request`, 90_000);
      continued.push({ tag, lastUser: request.lastUser, all: request.all, toolResults: request.toolResults });
      evidence["TFC-09"] = { failures: [firstFailed, secondFailed], continued };
      expect(request.lastUser.endsWith(CONTINUE), `${tag}: the request ends with the continue sentence`).toBe(true);
      expect(occurrences(request.all, `CASE:${tag} `), `${tag}: the failed input once in the working context`).toBe(1);
      if (tag === "TFC-09B") expect(request.toolResults.join("\n"), "the earlier tool call's result is in the working context").toContain("TFC09-SENTINEL-CONTENT");
      expect((await ask(run.surface, watcher, run.runId, failed.turn_id, null)).outcome, `${tag}: the same failure again`).toBe("already_continued");
      watcher.close();
    }
    evidence["TFC-09"] = { failures: [firstFailed, secondFailed], continued };
  }, 420_000);

  it("TFC-10 ARCH-REV-009's named residual: a newer turn stopped as soon as it starts (before its first record can be read back): the failed flag is the same on the run's ending frame as on the not-live lists, in every attempt", async () => {
    const attempts: Json[] = [];
    for (let attempt = 1; attempt <= 6; attempt += 1) {
      const subject = await failedAgent(`TFC-10-${attempt}`);
      const { runId, surface, desktop, phone } = subject;
      expect(lastStatus(desktop, surface, runId), "Error before the newer turn").toMatchObject({ status: "error", last_turn_failed: true });
      const seen = surface.statuses(desktop, runId).length;
      // The newer turn is held on the runtime; the run is stopped the moment its status leaves Error (the lifecycle has then cleared the failure).
      surface.send(phone, runId, `CASE:TFC-10-${attempt} again HOLD_LIMIT:4000`);
      await until(() => surface.statuses(desktop, runId).slice(seen).some((status) => status.status !== "error"), "the newer turn started", 30_000);
      const stopped = (await session.gql(`mutation($id:String!){terminateAgentRun(agentRunId:$id){success}}`, { id: runId })).terminateAgentRun.success;
      expect(stopped).toBe(true);
      const ending = await until(() => surface.statuses(desktop, runId).slice(seen).find((status) => status.status === "offline"), "the run's ending offline frame", 30_000);
      const listed = await agentListing(runId);
      const failures = (await historyFramesOf(runId, null)).filter((frame) => frame.type === "TURN_FAILED").map((frame) => ({ turn_id: frame.payload.turn_id, code: frame.payload.code, message: frame.payload.message }));
      attempts.push({ attempt, failuresStored: failures, statusesSince: surface.statuses(desktop, runId).slice(seen).map((status) => [status.status, status.last_turn_failed]),
        endingFlag: ending.last_turn_failed, listedFlag: listed?.lastTurnFailed ?? null, listedStatus: listed?.status ?? null });
      desktop.close(); phone.close();
    }
    evidence["TFC-10"] = attempts;
    expect(attempts.filter((entry) => entry.endingFlag !== entry.listedFlag), "the live ending frame and the not-live list disagree").toEqual([]);
  }, 300_000);

  it("TFC-11 the failure card carries the same text the wire carries today, and no raw provider payload (QR-001): on a native run the card's message equals the run's terminal ERROR message, live, in the stored history and in the run's files", async () => {
    const run = await nativeRun("TFC-11");
    model.failProvider = { status: 401, body: JSON.stringify({ error: { message: "Incorrect API key provided: sk-proj-TFC11masked****ABCD.", type: "invalid_request_error", code: "invalid_api_key" } }) };
    run.surface.send(run.watcher, run.runId, "CASE:TFC-11 Do the work.");
    const failed = await until(() => failedFrames(run.watcher)[0], "the TURN_FAILED of the key failure", 90_000);
    model.failProvider = null;
    evidence["TFC-11-frames"] = run.watcher.frames.filter((frame) => frame.type === "ERROR" || frame.type === "TURN_FAILED").map((frame) => frame);
    const wire = await until(() => run.watcher.frames.find((frame) => frame.type === "ERROR"),
      `the wire's ERROR frame (frame types: ${JSON.stringify([...new Set(run.watcher.frames.map((frame) => frame.type))])})`, 15_000);
    expect(failed.message, "the card's message is the wire's message").toBe(wire.payload.message);
    expect(String(failed.message), "a message, not the raw provider payload").not.toMatch(/invalid_request_error|^\s*[\[{]/);
    const frames = await historyFramesOf(run.runId, null);
    const stored = frames.filter((frame) => frame.type === "TURN_FAILED");
    expect(stored, "one stored card").toHaveLength(1);
    expect(stored[0]!.payload.message, "the stored message is the same text").toBe(failed.message);
    const files = (await fs.readdir(path.join(node.memory, "agents", run.runId), { recursive: true, withFileTypes: true })).filter((entry) => entry.isFile());
    const raw = (await Promise.all(files.map((file) => fs.readFile(path.join(file.parentPath, file.name), "utf8").catch(() => "")))).join("\n");
    expect(raw, "the raw provider payload is in no file of the run").not.toContain("invalid_request_error");
    evidence["TFC-11"] = { card: failed, wireMessage: wire.payload.message, files: files.map((file) => file.name) };
  }, 240_000);

  it("TFC-12 no model can run now (AC-014, server side): the node's reading lists no usable model but the failed one's blocked, the suggestion is null, and Continue is still available", async () => {
    const { runId, surface, desktop, failed, definitionId } = await failedAgent("TFC-12");
    model.down = true;
    try {
      const reading = (await session.gql(`{availableAgentRuntimes}`)).availableAgentRuntimes as Json;
      const suggestion = await proposal(surface.root, runId, failed.turn_id);
      evidence["TFC-12"] = { reading, suggestion };
      expect(suggestion, "the node has nothing to suggest").toBeNull();
      const usable = ((reading.agentRuntimes ?? []) as Json[]).flatMap((entry) => (entry.providers ? (entry.providers as Json[]).map((provider) => provider.models) : [entry.models])
        .flatMap((models: unknown) => Array.isArray(models) ? models as Json[] : []).filter((entry2: Json) => !entry2.blocked).map((entry2: Json) => `${entry.runtime}:${entry2.id}`));
      expect(usable.filter((name) => name !== `${CODEX}:${CODEX_MODEL}`), "no other usable model").toEqual([]);
      // The same failure still continues on the runtime it failed on, once the limit is over.
      await node.setCodex("ok");
      const answer = await ask(surface, desktop, runId, failed.turn_id, null);
      expect(answer.outcome, JSON.stringify(answer)).toBe("accepted");
    } finally {
      model.down = false;
    }
  }, 240_000);
});

// --- a real Claude Agent SDK run (gated separately) ----------------------------------------------------------------------------

describe.skipIf(!LIVE_CLAUDE)("A real Claude run fails its first turn and Continue makes it answer (built server, test vault)", () => {
  let node!: TestNode;
  let session!: Session;
  const sockets: Connection[] = [];
  const evidence: Record<string, unknown> = {};

  beforeAll(async () => {
    await fs.access(path.join(SERVER_DIR, "dist", "app.js"));
    // No sign-in at first: the node's HOME is its own (no Claude login), and no key is passed.
    node = await TestNode.create({});
    session = await node.start();
  }, 240_000);

  afterAll(async () => {
    if (EVIDENCE_DIR) {
      await fs.mkdir(EVIDENCE_DIR, { recursive: true });
      await fs.writeFile(path.join(EVIDENCE_DIR, "turn-failure-continue-live-claude.json"), `${JSON.stringify(evidence, null, 2)}\n`);
    }
    for (const conn of sockets) conn.close();
    if (session) await node.stop(session).catch(() => undefined);
    for (const child of children) if (child.exitCode === null && child.signalCode === null) child.kill("SIGKILL");
    if (node) await fs.rm(node.root, { recursive: true, force: true });
  }, 60_000);

  it("TFC-14 a real Claude run: the first turn fails (not signed in), one card and Error; after a restart signed in, Continue is accepted once and the real model answers the kept input", async () => {
    const modelsOf = async () => ((await session.gql(`query{providerModelCatalogSnapshots(runtimeKind:"claude_agent_sdk"){llmModels{modelIdentifier}}}`))
      .providerModelCatalogSnapshots as Json[]).flatMap((snapshot) => (snapshot.llmModels as Json[]).map((entry) => entry.modelIdentifier as string));
    const unsigned = await modelsOf();
    const claudeModel = unsigned.find((id) => /haiku/i.test(id)) ?? unsigned[0];
    evidence["models-before-sign-in"] = unsigned;
    expect(claudeModel, `Claude models before the sign-in: ${unsigned.join(", ")}`).toBeTruthy();
    const definitionId = (await session.gql(`mutation($input:CreateAgentDefinitionInput!){createAgentDefinition(input:$input){id}}`,
      { input: { name: `live-claude-${randomUUID().slice(0, 6)}`, role: "tester", description: "turn failure live E2E", instructions: "Answer in one short line.", toolNames: [], skillNames: [] } })).createAgentDefinition.id as string;
    const created = (await session.gql(`mutation($input:CreateAgentRunInput!){createAgentRun(input:$input){success message runId}}`,
      { input: { agentDefinitionId: definitionId, workspaceRootPath: node.workspace, llmModelIdentifier: claudeModel, autoExecuteTools: true, runtimeKind: "claude_agent_sdk" } })).createAgentRun;
    evidence["create-run"] = created;
    expect(created.success, created.message).toBe(true);
    const runId = created.runId as string;
    const surface = agentSurface(runId);
    const first = await connect(session, surface.rootPath); sockets.push(first);
    surface.send(first, runId, "CASE:TFC-14 Reply with exactly the word PONG and nothing else.");
    const failed = await until(() => failedFrames(first)[0], `the first turn's TURN_FAILED (frames: ${JSON.stringify([...new Set(first.frames.map((frame) => frame.type))])})`, 150_000);
    await wait(1_500);
    evidence["failure"] = failed;
    evidence["frames-first-turn"] = first.frames.filter((frame) => ["TURN_FAILED", "ERROR", "AGENT_STATUS", "TURN_COMPLETED"].includes(frame.type));
    expect(failedFrames(first), "one failure for the one failed turn").toHaveLength(1);
    expect(surface.statuses(first, runId).at(-1), "the run reads Error").toMatchObject({ status: "error", last_turn_failed: true });
    const frames = await session.gql(`query($id:String!){page: agentRunHistoryPage(agentRunId:$id){frames}}`, { id: runId });
    expect((frames.page.frames as Frame[]).filter((frame) => frame.type === "TURN_FAILED"), "one stored card").toHaveLength(1);
    first.close();
    await node.stop(session);
    // Signed in: the node reads the test vault itself (read-only) and Claude uses its API key.
    node.useEnv({ AUTOBYTEUS_TEST_VAULT: LIVE_VAULT!, CLAUDE_AGENT_SDK_AUTH_MODE: "api-key" });
    session = await node.start();
    const watcher = await connect(session, surface.rootPath); sockets.push(watcher);
    const answer = await ask(surface, watcher, runId, failed.turn_id, null, 150_000);
    evidence["continue-answer"] = answer;
    expect(answer.outcome, JSON.stringify(answer)).toBe("accepted");
    const rows = await until(async () => {
      const page = await session.gql(`query($id:String!){page: agentRunHistoryPage(agentRunId:$id){frames}}`, { id: runId });
      const entries = historyEntriesOfFrames(page.page.frames ?? []) as Array<Record<string, unknown>>;
      const assistant = entries.filter((entry) => entry.role === "assistant" && String(entry.content ?? "").trim() !== "");
      return assistant.length ? { entries, assistant } : null;
    }, "the real model's answer in the run's history", 150_000);
    evidence["rows"] = rows.entries;
    const text = JSON.stringify(rows.assistant);
    expect(text, "the real model answered the kept input").toMatch(/PONG/i);
    await until(() => surface.statuses(watcher, runId).at(-1)?.status === "idle" ? true : null, "the run leaves Error for idle", 60_000);
    expect(surface.statuses(watcher, runId).at(-1), "the status leaves Error").toMatchObject({ status: "idle", last_turn_failed: false });
    const again = await ask(surface, watcher, runId, failed.turn_id, null, 30_000);
    expect(again.outcome, "a second Continue on the same failure").toBe("already_continued");
  }, 600_000);
});

// --- a large Team's failure read (gated separately; a measurement) ---------------------------------------------------------------

describe.skipIf(!LARGE_TEAM)("A stopped Team of many members whose latest turns failed: the failure flag's read cost (built server, scripted Codex)", () => {
  const MEMBERS = Number(process.env.TURN_FAILURE_LARGE_TEAM_MEMBERS ?? 24);
  const TRACE_MB = Number(process.env.TURN_FAILURE_LARGE_TEAM_TRACE_MB ?? 8);
  const READS = 15;
  let node!: TestNode;
  let session!: Session;
  const sockets: Connection[] = [];
  const evidence: Record<string, unknown> = {};

  beforeAll(async () => {
    await fs.access(path.join(SERVER_DIR, "dist", "app.js"));
    node = await TestNode.create({});
    await node.setCodex("ok");
    session = await node.start();
  }, 240_000);

  afterAll(async () => {
    if (EVIDENCE_DIR) {
      await fs.mkdir(EVIDENCE_DIR, { recursive: true });
      await fs.writeFile(path.join(EVIDENCE_DIR, "turn-failure-continue-large-team.json"), `${JSON.stringify(evidence, null, 2)}\n`);
    }
    for (const conn of sockets) conn.close();
    if (session) await node.stop(session).catch(() => undefined);
    for (const child of children) if (child.exitCode === null && child.signalCode === null) child.kill("SIGKILL");
    if (node) await fs.rm(node.root, { recursive: true, force: true });
  }, 120_000);

  const stats = (ms: number[]) => {
    const sorted = [...ms].sort((a, b) => a - b);
    const at = (q: number) => sorted[Math.min(sorted.length - 1, Math.floor(q * sorted.length))]!;
    return { reads: ms.length, min: Math.round(sorted[0]!), p50: Math.round(at(0.5)), p95: Math.round(at(0.95)), max: Math.round(sorted.at(-1)!) };
  };
  const timed = async (read: () => Promise<unknown>): Promise<number> => { const started = performance.now(); await read(); return performance.now() - started; };
  /** The web's history list query (`runHistoryQueries.ts`), reduced to the Team runs' members; `flag` adds the failure flag the web asks for. */
  const listQuery = (flag: boolean) => `{ listWorkspaceRunHistory(limitPerAgent: 6) { workspaceRootPath teamDefinitions { teamDefinitionId runs { teamRunId isActive members { memberAddress agentRunId status${flag ? " lastTurnFailed" : ""} } } } } }`;

  /** What the node answers for this Team now: the list read with and without the flag, and the run-status snapshot (the phone's and desktop's feed). */
  const measure = async (teamRunId: string, label: string) => {
    const listed = async (flag: boolean) => (await session.gql(listQuery(flag))).listWorkspaceRunHistory as Json[];
    const membersOf = async () => (await listed(true)).flatMap((workspace) => workspace.teamDefinitions as Json[]).flatMap((definition) => definition.runs as Json[])
      .find((run) => run.teamRunId === teamRunId)?.members as Json[];
    const members = await membersOf();
    expect(members, `${label}: the Team's members are listed`).toHaveLength(MEMBERS);
    expect(members.filter((member) => member.lastTurnFailed === true), `${label}: every member's failure is open`).toHaveLength(MEMBERS);
    const snapshotMs = async () => timed(async () => {
      const socket = new WebSocket(`${session.url.replace(/^http/, "ws")}/ws/run-status`);
      const frames: Frame[] = [];
      socket.on("message", (raw: unknown) => { try { frames.push(JSON.parse(String(raw)) as Frame); } catch { /* ignore */ } });
      await new Promise<void>((resolve, reject) => { socket.once("open", () => resolve()); socket.once("error", reject); });
      socket.send(JSON.stringify({ type: "SUBSCRIBE", payload: { runs: [{ kind: "agent_team", runId: teamRunId }] } }));
      await until(() => frames.some((frame) => frame.type === "RUN_STATUS_SNAPSHOT"), "the run-status snapshot", 60_000);
      socket.terminate();
    });
    const withFlag: number[] = []; const statusOnly: number[] = []; const snapshots: number[] = [];
    for (let read = 0; read < READS; read += 1) {
      withFlag.push(await timed(() => listed(true)));
      statusOnly.push(await timed(() => listed(false)));
      snapshots.push(await snapshotMs());
    }
    return { label, listWithFlag: stats(withFlag), listStatusOnly: stats(statusOnly), runStatusSnapshot: stats(snapshots) };
  };

  it("TFC-15 a stopped Team of many members whose latest turns failed, each with a long raw trace: the failure flag's read stays a tail read", async () => {
    const agentDefinition = (await session.gql(`mutation($input:CreateAgentDefinitionInput!){createAgentDefinition(input:$input){id}}`,
      { input: { name: `large-team-member-${randomUUID().slice(0, 6)}`, role: "member", description: "turn failure large Team", instructions: "Answer briefly.", toolNames: [], skillNames: [] } })).createAgentDefinition.id as string;
    const names = Array.from({ length: MEMBERS }, (_, index) => `m${String(index).padStart(2, "0")}`);
    const launch = { runtimeKind: CODEX, llmModelIdentifier: CODEX_MODEL, llmConfig: null, autoExecuteTools: true, workspaceRootPath: node.workspace };
    const teamDefinitionId = (await session.gql(`mutation($input:CreateAgentTeamDefinitionInput!){createAgentTeamDefinition(input:$input){id}}`,
      { input: { name: `large-team-${randomUUID().slice(0, 6)}`, description: "turn failure large Team", instructions: "Answer briefly.", coordinatorMemberName: names[0],
        nodes: names.map((memberName) => ({ memberName, ref: agentDefinition, refScope: "SHARED" })) } })).createAgentTeamDefinition.id as string;
    const created = (await session.gql(`mutation($input:CreateAgentTeamRunInput!){createAgentTeamRun(input:$input){success message teamRunId}}`,
      { input: { teamDefinitionId, teamConfigs: [{ teamAddress: "/", ...launch }], memberConfigs: names.map((memberName) => ({ memberAddress: `/${memberName}`, agentDefinitionId: agentDefinition, ...launch })) } })).createAgentTeamRun;
    expect(created.success, created.message).toBe(true);
    const teamRunId = created.teamRunId as string;
    const surface = teamSurface(teamRunId);
    const members = ((await node.teamTree(teamRunId)).rootTeam.members as Json[]).map((member) => member.agentRunId as string);
    expect(members).toHaveLength(MEMBERS);
    // Every member fails its first turn on the limit.
    await node.setCodex("limit");
    const conn = await connect(session, surface.rootPath); sockets.push(conn);
    members.forEach((id, index) => surface.send(conn, id, `CASE:TFC-15 Do part ${index}.`));
    await until(() => members.every((id) => surface.statuses(conn, id).at(-1)?.status === "error") ? true : null, `all ${MEMBERS} members in Error`, 240_000);
    conn.close();
    await session.gql(`mutation($id:String!){terminateAgentTeamRun(teamRunId:$id){success}}`, { id: teamRunId });
    await node.stop(session);
    session = await node.start();
    const small = await measure(teamRunId, "short traces");
    // Each member's active raw trace grows to TRACE_MB: older turns are put in front of what is there, so the failed turn stays the tail.
    await node.stop(session);
    const files: string[] = [];
    for (const entry of await fs.readdir(node.memory, { recursive: true, withFileTypes: true })) {
      if (entry.isFile() && entry.name === "raw_traces_active.jsonl" && members.some((id) => path.join(entry.parentPath, entry.name).includes(id))) files.push(path.join(entry.parentPath, entry.name));
    }
    expect(files, "one active raw trace per member").toHaveLength(MEMBERS);
    let grown = 0;
    for (const file of files) {
      const original = await fs.readFile(file, "utf8");
      const lines = original.split("\n").filter(Boolean).map((line) => JSON.parse(line) as Json);
      const template = lines.find((record) => record.trace_type === "user")!;
      const filler = "x".repeat(200);
      const bulk: string[] = [];
      let size = 0;
      for (let index = 0; size < TRACE_MB * 1024 * 1024; index += 1) {
        const record = JSON.stringify({ ...template, trace_type: index % 2 === 0 ? "user" : "assistant", turn_id: `old-turn-${Math.floor(index / 2)}`, content: `${filler} ${index}`, ts: Number(template.ts) - 1_000_000 + index * 0.001 });
        bulk.push(record); size += record.length + 1;
      }
      await fs.writeFile(file, `${bulk.join("\n")}\n${original}`);
      grown += size;
    }
    session = await node.start();
    const large = await measure(teamRunId, `${TRACE_MB} MB traces per member`);
    evidence["TFC-15"] = { members: MEMBERS, traceMbPerMember: TRACE_MB, totalMbGrown: Math.round(grown / 1048576), small, large };
    // A tail read: the long traces must not make the flagged list read slower than a few times the short-trace one.
    expect(large.listWithFlag.p95, JSON.stringify({ small, large })).toBeLessThan(small.listWithFlag.p95 * 3 + 250);
    expect(large.runStatusSnapshot.p95, JSON.stringify({ small, large })).toBeLessThan(small.runStatusSnapshot.p95 * 3 + 250);
  }, 1_200_000);
});
