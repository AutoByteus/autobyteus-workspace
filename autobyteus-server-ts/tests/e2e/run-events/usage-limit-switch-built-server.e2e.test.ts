import { testClaudeEnv } from "../helpers/test-owned-claude.js";
import { prepareLiveHome } from "../helpers/live-test-home.js";
/**
 * A run whose runtime reaches its usage limit continues on another runtime (autobyteus-646, AC-001..AC-004), on the
 * BUILT server (`dist/app.js` as its own process on a test-owned data root), driven through GraphQL and the agent and
 * team WebSockets as the desktop app does. Nothing real is called:
 * - Codex: `tests/fixtures/codex-usage-limit-app-server.mjs` (CODEX_APP_SERVER_COMMAND) is a whole scripted app-server.
 *   While its state file says `limit`, each turn fails with the three terminal errors Codex sends for a used-up limit
 *   (`error` with codexErrorInfo usageLimitExceeded, thread status failed, turn failed), and its rate limits read shows
 *   the 5-hour window used up until RESET_AT.
 * - AutoByteus (the fallback): an LM Studio-compatible scripted model, which records what each agent's model received.
 * - Antigravity (UL-08): `tests/fixtures/agy-failure-cli.mjs`, `runtime_error`, with a scripted usage read.
 *
 * autobyteus-771: the baseline uses auto-approve and a configured but blocked router (W4: history and
 * the node choose); UL-07 and UL-13 turn it off (W1, W5); UL-03 and UL-14 set an active router (W2, W3).
 *
 *   UL-01  first-turn switch, Model Routing on with its configured router blocked: one router request for the turn's three errors; the run
 *          continues on the agent's most-used runtime (agent_history); one row (the marker), no row for the continue
 *          message; the model reads the continue text; C-2 `switched`.
 *   UL-02  mid-work switch: an answered Codex turn, then the limit; the new runtime receives the earlier work.
 *   UL-04  a Team member: the coordinator on Codex is switched while the Team runs; its tree holds the new launch; after a
 *          graceful restart it answers on AutoByteus and Codex gets no turn.
 *   UL-05  nothing usable (AutoByteus' model server down, every AGY model used up): the run stays on Codex with one
 *          Error notice pointing to Settings (R-18); C-2 `no_fallback`.
 *   UL-09  no history of this agent, AutoByteus usable: the node fallback (R-17), recorded as `node_fallback` (R-19).
 *   UL-06  delegation: an agent whose default is the live-blocked Codex model is started from its history, with the note.
 *   UL-07  Model Routing off (W1): no event, nothing remembered, switched or recorded; the run stays on Codex in Error
 *          with the runtime's own message, as before autobyteus-646.
 *   UL-08  Antigravity, which gives no usage-limit signal (R-16): its ERROR goes out at once (one live error row), its
 *          backend's limits read after it sends ERROR_CLASSIFIED (no client frame), and the run switches (the scripted
 *          AGY CLI `runtime_error` "quota" turn; its scripted usage read shows the run's model used up).
 *   UL-11  delegation by the node fallback (R-17): the delegator runs on the AGY model the live report blocks (the inherited
 *          launch can't run), the target's default is the live-blocked Codex model and it has no history: the copy starts
 *          on the node fallback, the result's note says so, and the copy's launch records `node_fallback`.
 *   UL-12  a Team member switched by the node fallback: the coordinator (no history) on Codex reaches the limit; the
 *          Team tree holds its new launch and the metadata names the node.
 *   UL-10  not quiet: the person's second message is still running on Codex (held 4 s) when the switch decided at the
 *          first failure arrives; the switch waits for the run's next idle status (after that turn ends), switches once,
 *          and the hand-over carries both messages.
 *   UL-13  Model Routing off (W5): a delegation whose default is the Codex model live-blocked starts on it, as
 *          before autobyteus-646; no history is asked.
 *   UL-03  the router answers (W2): the Model Router agent (AutoByteus, the scripted model) receives "Runtime request <id>",
 *          answers with `propose_runtime_and_model` within the budget; the switch is chosen by the Model Router.
 *   UL-14  the router does not answer (W3): its turn is held past the one-minute setting’s 55 s deadline; history decides, with the router's
 *          failure "no valid answer by the usage-limit deadline".
 *   UL-15  W8: the node's `.env` keeps `AUTOBYTEUS_USAGE_LIMIT_SWITCH_ENABLED=false` (a node that opted out before
 *          autobyteus-675) for every case; it is listed as a custom, deletable setting, and every switch above happens
 *          with it there: Model Routing alone decides.
 *   UL-17  real failed turn, shared router proposal and manual switch over GraphQL and WS.
 *   UL-22  three simultaneous Team failures; queued requests expire without posting.
 *   UL-21  restart during ASKING drops transient state; history at read time and no router line.
 *   UL-20  edited settings without platform-supplied history in a second request; auto-applied settings reach Codex.
 *   UL-19  application-owned agent and Team: never automatic, settled picker, manual choices, history while off.
 *   UL-18A/B/C task copy failures under standalone and Org roots (both limits and ordinary errors).
 *   UL-30  application-owned AGY quota: proposed Codex effort survives picker, switch and continuation.
 *   UL-27/28/29/32 posted and queued turns: continue, disable, replace and stop.
 *   UL-24  pre-771 notice without details replays unchanged after a restart (V36).
 *   UL-16  live, gated separately: the Model Router on Claude Agent SDK (test vault) gets a real runtime request and answers
 *          from its `answer-runtime-request` skill: `propose_runtime_and_model` within the default budget, a model discovered through the tools,
 *          a reason and evidence of cold learning before the choice. UL-31 uses the same live gate; run alone
 *          with -t 'UL-31 ' for the live Team queue and a healthy live report. DEC-033: Sonnet 5.5 only.
 *
 * Gate: RUN_USAGE_LIMIT_SWITCH_E2E=1. Prerequisite: `pnpm -C autobyteus-server-ts build` for this worktree. No
 * credentials. macOS/Linux. About 4 minutes. Run (in autobyteus-server-ts):
 *   env -i PATH="$PATH" HOME="$(cd "$(mktemp -d)" && pwd -P)" TMPDIR="$TMPDIR" USER="$USER" RUN_USAGE_LIMIT_SWITCH_E2E=1 \
 *     pnpm exec vitest run tests/e2e/run-events/usage-limit-switch-built-server.e2e.test.ts --no-watch
 * UL-25/26 and the UL-19 V50 cap: for the wall-clock checks also set RUN_ROUTING_WINDOW_E2E=1; run separately.
 * Optional: USAGE_LIMIT_SWITCH_E2E_EVIDENCE_DIR keeps a JSON receipt per case.
 * UL-23 V32 instruction-based learning: use the same live gates as UL-16, synthetic indexed journals only.
 * Run alone with -t UL-23 in three separate invocations with separate receipt directories; inspect each summary.
 * UL-16 also needs RUN_USAGE_LIMIT_SWITCH_LIVE_ROUTER=1 and AUTOBYTEUS_TEST_VAULT=https://127.0.0.1:29780
 * (`provider.anthropic.api-key`); it runs alone with `-t UL-16`, about 2 minutes.
 */
import { once } from "node:events";
import { spawn, type ChildProcess } from "node:child_process";
import { randomUUID } from "node:crypto";
import fs from "node:fs/promises";
import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import os from "node:os";
import path from "node:path";
import WebSocket from "ws";
import { afterAll, beforeAll, beforeEach, afterEach, describe, expect, it } from "vitest";
import { builtServerLaunchEnvironment } from "../helpers/built-server-launch-credential.js";
import { sendE2eSendMessageCommand } from "../helpers/websocket-command-helpers.js";
import { capturedTestVaultSetting } from "../../../../test-support/test-vault/test-vault-selection.js";

import { buildConfigurationProbePackage, CONFIGURATION_PROBE_APPLICATION_ID } from "../../fixtures/application-configuration/build-package.mjs";
import { turnIdOfReplayTurnGroup } from "../../../src/run-history/projection/historical-replay-event-identity.js";
import { delegatedRunsOf, readRunTree } from "../helpers/run-tree-delegated.js";
import { historyEntriesOfFrames } from "../../helpers/history-entries.js";
import { runFolderUnder } from "../../helpers/memory-folders-on-disk.js";
const ENABLED = process.env.RUN_USAGE_LIMIT_SWITCH_E2E === "1" && process.platform !== "win32";
const SERVER_DIR = path.resolve(__dirname, "../../..");
const CODEX_FAKE = path.join(SERVER_DIR, "tests", "fixtures", "codex-usage-limit-app-server.mjs");
const AGY_CLI = path.join(SERVER_DIR, "tests", "fixtures", "agy-failure-cli.mjs");
/** An AGY model the scripted usage read shows used up (the fixture names every extra model "Retiring test model"). */
const AGY_LIMITED_MODEL = "agy-limited";
const EVIDENCE_DIR = process.env.USAGE_LIMIT_SWITCH_E2E_EVIDENCE_DIR?.trim() || null;
const MODEL_KEY = "usage-limit-fixture";
/** The usage-limit switch removed by autobyteus-675; the node's `.env` keeps it set to false (W8). */
const STORED_OLD_SWITCH = "AUTOBYTEUS_USAGE_LIMIT_SWITCH_ENABLED";
/** UL-16/23/31: a live Model Router on Claude Agent SDK; its key comes only from the test vault. */
const VAULT = capturedTestVaultSetting();
const LIVE_ROUTER = process.env.RUN_USAGE_LIMIT_SWITCH_LIVE_ROUTER === "1" && Boolean(VAULT);
const CODEX_MODEL = "gpt-e2e";
const CODEX = "codex_app_server";
const RESET_AT = new Date(Math.ceil((Date.now() + 3 * 3_600_000) / 60_000) * 60_000).toISOString();
/** The marker's and notice's time ("Nov 27, 09:00 UTC"), as the server renders it. */
const RESET_TEXT = (() => {
  const date = new Date(RESET_AT);
  return `${date.toLocaleString("en-US", { month: "short", timeZone: "UTC" })} ${date.getUTCDate()}, ${RESET_AT.slice(11, 16)} UTC`;
})();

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

// --- the scripted AutoByteus model: each request is kept with its messages -------------------------------------

type ModelRequest = { at: number; lastUser: string; all: string; toolResults: string[] };
type Reply = { refused?: boolean; toolCalls?: Array<{ name: string; args: Json }>; text?: string; delayMs?: number };

class ScriptedModel {
  readonly requests: ModelRequest[] = [];
  /** Replies by a tag the request's messages contain (`CASE:<tag>`), in order; otherwise "OK.". */
  private readonly scripts = new Map<string, Array<(request: ModelRequest) => Reply>>();
  private server: Server | null = null;
  origin = "";
  /** While true, the model list is not served: the node's AutoByteus LM Studio provider is left out (not usable). */
  down = false;
  /** The Model Router agent's replies to a runtime request (its turn's last user message starts "Runtime request <id>."). */
  router: ((request: ModelRequest, requestId: string) => Reply) | null = null;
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
    const user = textOf([...messages].reverse().find((message) => message.role === "user")?.content ?? "");
    // A provider refusal can leave two adjacent router inputs combined into one user message.
    // Answer the latest request, using the ID and agent from that same request.
    const lastRequest = user.startsWith("Runtime request ") ? user.lastIndexOf("Runtime request rq_") : -1;
    const request: ModelRequest = {
      at: Date.now(), all: messages.map((message) => textOf(message.content)).join("\n"),
      lastUser: lastRequest < 0 ? user : user.slice(lastRequest),
      toolResults: messages.slice(lastAssistant + 1).filter((message) => message.role === "tool").map((message) => textOf(message.content)),
    };
    const hasTools = Array.isArray(body.tools) && body.tools.length > 0;
    if (hasTools) this.requests.push(request);
    const tag = request.all.match(/CASE:([A-Z0-9-]+)/)?.[1];
    const switchRequestId = /^Runtime request (rq_\w+)\./.exec(request.lastUser)?.[1];
    const step = hasTools && switchRequestId && this.router ? (r: ModelRequest) => this.router!(r, switchRequestId)
      : hasTools && tag ? this.scripts.get(tag)?.shift() : undefined;
    const reply: Reply = step ? step(request) : { text: "OK." };
    if (reply.refused) {
      await wait(1_500); // Keep the worker card in choosing before the router turn fails.
      res.writeHead(400, { "content-type": "application/json" });
      res.end(JSON.stringify({ error: { message: "Scripted router model refusal" } }));
      return;
    }
    // Keep an intentionally slow model stream open without generating tokens or sleeping in the server under test.
    if (reply.delayMs) {
      res.writeHead(200, { "content-type": "text/event-stream" });
      res.flushHeaders();
      const heartbeat = setInterval(() => res.write(": working\n\n"), 10_000);
      try { await wait(reply.delayMs); } finally { clearInterval(heartbeat); }
    }
    const toolCalls = reply.toolCalls?.map((call, index) => ({ index, id: `call-${randomUUID().slice(0, 12)}`, type: "function",
      function: { name: call.name, arguments: JSON.stringify(call.args) } }));
    const delta = toolCalls?.length ? { role: "assistant", tool_calls: toolCalls } : { role: "assistant", content: reply.text ?? "OK." };
    const chunk = (value: Json, finish: string | null) => ({ id: `fixture-${this.requests.length}`, object: "chat.completion.chunk", created: 1,
      model: MODEL_KEY, choices: [{ index: 0, delta: value, finish_reason: finish }] });
    if (!res.headersSent) res.writeHead(200, { "content-type": "text/event-stream" });
    res.end(`data: ${JSON.stringify(chunk(delta, null))}\n\ndata: ${JSON.stringify(chunk({}, toolCalls?.length ? "tool_calls" : "stop"))}\n\ndata: [DONE]\n\n`);
  }
}

// --- the node ---------------------------------------------------------------------------------------------------

type Session = Readonly<{ url: string; gql: <T = any>(query: string, variables?: Json) => Promise<T>; child: ChildProcess; output: () => string }>;
const children: ChildProcess[] = [];

class TestNode {
  constructor(readonly root: string, private readonly env: Record<string, string>) {}
  static async create(env: Record<string, string>): Promise<TestNode> {
    const root = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), "usage-limit-e2e-")));
    for (const dir of ["home", "db", "workspace"]) await fs.mkdir(path.join(root, dir));
    // W8: like a node that turned the removed usage-limit switch off before autobyteus-675; nothing reads the line.
    await fs.writeFile(path.join(root, ".env"), `AUTOBYTEUS_SERVER_HOST=http://127.0.0.1:8000\nAPP_ENV=test\nLMSTUDIO_HOSTS=${env.LMSTUDIO_HOSTS ?? ""}\n`
      + `${STORED_OLD_SWITCH}=false\n`);
    if (LIVE_ROUTER) Object.assign(env, await testClaudeEnv(path.join(root, "home")));
    return new TestNode(root, env);
  }
  get workspace(): string { return path.join(this.root, "workspace"); }
  get codexState(): string { return path.join(this.root, "codex-state.json"); }
  get codexLog(): string { return path.join(this.root, "codex-turns.jsonl"); }
  metadata(runId: string): Promise<Json> { return fs.readFile(path.join(runFolderUnder(this.root, "agents", runId), "run_metadata.json"), "utf8").then((text) => JSON.parse(text) as Json); }
  tree(teamRunId: string): Promise<Json> {
    // The user's team runs are in the node's memory, an application's in its own.
    return fs.readFile(path.join(runFolderUnder(this.root, "agent_teams", teamRunId), "team_run_execution_tree.json"), "utf8").then((text) => JSON.parse(text) as Json);
  }
  setCodex(mode: "ok" | "limit" | "error"): Promise<void> { return fs.writeFile(this.codexState, JSON.stringify({ mode })); }

  async start(): Promise<Session> {
    const env: NodeJS.ProcessEnv = Object.fromEntries(["PATH", "USER", "LANG", "TMPDIR", "SHELL"].flatMap((key) => process.env[key] === undefined ? [] : [[key, process.env[key]]]));
    Object.assign(env, { HOME: path.join(this.root, "home"),
      CLAUDE_CONFIG_DIR: path.join(this.root, "home", ".claude"),
      CODEX_APP_SERVER_COMMAND: CODEX_FAKE, CODEX_FAKE_STATE: this.codexState, CODEX_FAKE_LOG: this.codexLog, CODEX_FAKE_MODEL: CODEX_MODEL,
      CODEX_FAKE_RESET_AT: RESET_AT,
      // UL-08: every AGY turn fails ("Report runtime case: quota"); its usage read shows the extra model's group used up.
      ANTIGRAVITY_CLI_COMMAND: AGY_CLI, AGY_FAKE_CASE: "runtime_error", AGY_FAKE_EXTRA_MODELS: AGY_LIMITED_MODEL,
      AGY_FAKE_USAGE_FILE: path.join(this.root, "agy-usage.json"), ...this.env, ...builtServerLaunchEnvironment() });
    if (env.AUTOBYTEUS_TEST_VAULT) prepareLiveHome(path.join(this.root, "home"));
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

type Frame = { type: string; payload: Json; receivedAt?: string };
const openStream = async (session: Session, kind: "agent" | "agent-team" | "agent-org", runId: string) => {
  const socket = new WebSocket(`${session.url.replace(/^http/, "ws")}/ws/${kind}/${runId}`);
  const frames: Frame[] = [];
  socket.on("message", (raw: unknown) => { try { frames.push({ ...JSON.parse(String(raw)), receivedAt: new Date().toISOString() }); } catch { /* ignore */ } });
  await new Promise<void>((resolve, reject) => { socket.once("open", () => resolve()); socket.once("error", reject); });
  await until(() => frames.some((frame) => frame.type === "CONNECTED" || frame.type === "TEAM_EXECUTION_VIEW_SNAPSHOT" || frame.type === "ROOT_EXECUTION_VIEW_SNAPSHOT"), `${kind} stream ${runId}`, 30_000);
  return { frames, socket, send: (agentRunId: string, content: string) => sendE2eSendMessageCommand(socket, { agent_run_id: agentRunId, content }), close: () => socket.terminate() };
};

describe.skipIf(!ENABLED)("A usage limit switches the run's runtime (built server, scripted Codex and AutoByteus)", () => {
  const model = new ScriptedModel();
  const evidence: Record<string, unknown> = {};
  let node!: TestNode;
  let session!: Session;
  let autobyteusModel = "";

  const definition = async (label: string, toolNames: string[] = [], defaultLaunchConfig: Json | null = null) => (await session.gql(
    `mutation($input:CreateAgentDefinitionInput!){createAgentDefinition(input:$input){id}}`,
    { input: { name: `${label}-${randomUUID().slice(0, 6)}`, role: label, description: `${label} (usage limit E2E)`,
      instructions: "Answer briefly.", toolNames, skillNames: [], ...(defaultLaunchConfig ? { defaultLaunchConfig } : {}) } })).createAgentDefinition.id as string;
  const agentRun = async (definitionId: string, runtimeKind: string, llmModelIdentifier: string) => {
    const created = (await session.gql(`mutation($input:CreateAgentRunInput!){createAgentRun(input:$input){success message runId}}`,
      { input: { agentDefinitionId: definitionId, workspaceRootPath: node.workspace, llmModelIdentifier, autoExecuteTools: true, runtimeKind } })).createAgentRun;
    expect(created.success, created.message).toBe(true);
    return created.runId as string;
  };
  const conversation = async (runId: string) => historyEntriesOfFrames((await session.gql(`query($id:String!){getRunProjection: agentRunHistoryPage(agentRunId: $id) { conversation: frames }}`, { id: runId })).getRunProjection?.conversation ?? []);
  /** One AutoByteus run of the definition, answered once: its history (C-8). */
  const history = async (definitionId: string, tag: string) => {
    const runId = await agentRun(definitionId, "autobyteus", autobyteusModel);
    const stream = await openStream(session, "agent", runId);
    stream.send(runId, `CASE:${tag} Earlier work.`);
    await until(() => model.of(`CASE:${tag}`).length >= 1, `${tag} history run answered`);
    await wait(500);
    stream.close();
  };
  const allRequests = async (): Promise<Json[]> =>
    (await session.gql("{modelRoutingRequests(limit:50)}")).modelRoutingRequests.requests;
  let previous: Set<string>;
  beforeEach(async () => { previous = new Set((await allRequests()).map(r => r.requestId)); });
  afterEach(async () => {
    const files = await fs.readdir(path.join(node.root, "model-routing")).catch(() => []);
    expect(files.filter(f => /^(switches|decisions|proposals)_/.test(f))).toEqual([]);
    expect(await fs.stat(path.join(node.root, "run-events")).catch(() => null)).toBeNull();
  });
  const newRequests = async () => (await allRequests()).filter(r => !previous.has(r.requestId));
  const usageRequests = async () => (await newRequests()).filter(r => r.kind === "usage_limit");
  const oneUsage = async (failure?: string, ms = 90_000) => {
    const records = await until(async () => {
      const rows = await usageRequests();
      return rows.length ? rows : null;
    }, "one usage-limit request", ms);
    expect(records).toMatchObject([failure ? { outcome: "failed", outcomeReason: { code: failure }, choices: [] }
      : { outcome: "answered", outcomeReason: null, choices: [expect.any(Object)] }]);
    return records[0]!;
  };
  const expectedNotice = (row: Json, chosenBy: string) => ({
    from: row.subject.from, chosenBy, reason: row.choices[0]?.reason ?? null,
    to: row.choices[0] ? { runtimeKind: row.choices[0].runtimeKind, llmModelIdentifier: row.choices[0].llmModelIdentifier,
      llmConfig: row.choices[0].llmConfig } : { runtimeKind: "autobyteus", llmModelIdentifier: autobyteusModel, llmConfig: {} },
  });
  const marker = (chosen: string) => `Codex App Server usage limit reached (resets ${RESET_TEXT}) — switched to AutoByteus (${autobyteusModel}). ${chosen}`;
  /** The previous agent's journal the hand-over names in the new runtime's request (its most recent work file). */
  const handedOverJournal = (request: ModelRequest) => {
    const file = /read (\/\S+\/work_journal\/work_journal_\d+\.md) completely/.exec(request.all)?.[1];
    expect(file, "the hand-over names the previous agent's journal").toBeTruthy();
    return fs.readFile(file!, "utf8");
  };
  /** R-10: the continue message, an input presented as a notice; the hand-over preface combines into it on the same turn. */
  const CONTINUE = "Continue the task where it was left off.";
  /** DEC-025 V33–35: compare actual live and reopened protocol frames, not a joined UI fixture. */
  const checkNotice = async (label: string, runId: string, stream: Awaited<ReturnType<typeof openStream>>, record: Json) => {
    const notice = (frame: Frame) => frame.type === "SYSTEM_TASK_NOTIFICATION" && frame.payload.sender_id === "system.usage_limit";
    const live = await until(() => stream.frames.find(notice)?.payload, "automatic notice on the live stream");
    const rows = await until(async () => {
      const result = await session.gql("query($id:String!){agentRunHistoryPage(agentRunId:$id){frames}}", { id: runId });
      const frames = result.agentRunHistoryPage.frames as Frame[];
      return frames.some(notice) ? frames : null;
    }, "reopened automatic notice");
    const stored = rows.find(notice)!.payload;
    evidence[label + "-notice"] = { runId, live: live.details, reopened: stored.details };
    expect(live.content).toBe(CONTINUE);
    expect(live.details).toEqual({ kind: "runtime_switch", from: record.from, to: record.to,
      resetAt: RESET_AT, chosenBy: record.chosenBy, reason: record.chosenBy === "model_router" ? record.reason : null });
    expect(stored.details).toEqual(live.details);
    expect(stored.content).toBe(live.content);
    expect(rows.filter(notice)).toHaveLength(1);
    expect(stream.frames.filter(notice)).toHaveLength(1);
    expect(rows.some(frame => frame.type === "SYSTEM_TASK_NOTIFICATION" && !notice(frame) && frame.payload.details?.kind === "runtime_switch")).toBe(false);
  };


  /** The continue turn's request: its last user message carries the hand-over and the continue text together. */
  const continueTurnOf = (runId: string) => model.requests.find((entry) => entry.lastUser.includes(CONTINUE) && entry.all.includes(runId));

  /** The scripted AGY usage read: the named models' group used up until RESET_AT. */
  const agyUsage = (models: string) => fs.writeFile(path.join(node.root, "agy-usage.json"), JSON.stringify({ status: "SUCCESS", response: "",
    usage: { total_tokens: 0 }, command: { name: "usage", data: { groups: [{ name: "Retiring", description: `Models within this group: ${models}`,
      buckets: [{ id: "r-weekly", name: "Weekly", window: "weekly", remaining_fraction: 0, reset_time: RESET_AT }] }] } } }));

  beforeAll(async () => {
    await fs.access(path.join(SERVER_DIR, "dist", "app.js"));
    await model.listen();
    // UL-16/23/31 only: the node reads the test vault (read-only) and Claude uses the loopback provider; HOME is the node's.
    node = await TestNode.create({ LMSTUDIO_HOSTS: model.origin,
      ...(LIVE_ROUTER ? { AUTOBYTEUS_TEST_VAULT: VAULT! } : {}) });
    await agyUsage("Retiring test model");
    await node.setCodex("ok");
    // First start discards only the retired logs. Keep a sentinel beside them.
    const routing = path.join(node.root, "model-routing");
    const retired = path.join(node.root, "run-events");
    for (const dir of [routing, retired]) await fs.mkdir(dir, { recursive: true });
    for (const name of ["events_active.jsonl", "events_000001.jsonl"]) await fs.writeFile(path.join(retired, name), "{}\n");
    for (const name of ["decisions_active.jsonl", "switches_active.jsonl", "proposals_active.jsonl", "keep.txt"]) {
      await fs.writeFile(path.join(routing, name), "{}\n");
    }
    session = await node.start();
    expect(await fs.readdir(routing)).toContain("keep.txt");
    const models = (await session.gql(`mutation{reloadProviderModelCatalog(providerId:"LMSTUDIO",runtimeKind:"autobyteus"){llmModels{modelIdentifier}}}`))
      .reloadProviderModelCatalog.llmModels.map((entry: Json) => entry.modelIdentifier as string);
    autobyteusModel = models.find((id: string) => id.startsWith(MODEL_KEY)) ?? "";
    expect(autobyteusModel, models.join(", ")).toBeTruthy();
    // 874: unset + no launch reads OFF; an existing launch with the switch unset still works. The baseline uses a configured but blocked
    // router and auto-approve on to exercise the history and node fallback paths without inference.
    expect((await session.gql(`{modelRoutingStatus}`)).modelRoutingStatus).toMatchObject({ enabled: false, active: false, reasonCode: "OFF", agentRunId: null });
    await session.gql(`mutation($m:String!){setModelRouterLaunch(runtimeKind:"antigravity_cli", llmModelIdentifier:$m)}`, { m: AGY_LIMITED_MODEL });
    const on = (await session.gql(`mutation{setModelRoutingAutoApprove(enabled:true)}`)).setModelRoutingAutoApprove;
    expect(on).toMatchObject({ enabled: true, autoApprove: true, active: false, reasonCode: "MODEL_BLOCKED" });
    expect(on, "the usage-limit setting is gone").not.toHaveProperty("usageLimitSwitchEnabled");
  }, 240_000);

  afterAll(async () => {
    if (EVIDENCE_DIR) {
      await fs.mkdir(EVIDENCE_DIR, { recursive: true });
      await fs.writeFile(path.join(EVIDENCE_DIR, "usage-limit-switch-built-server.json"), `${JSON.stringify({ resetAt: RESET_AT, ...evidence,
        requests: await allRequests(), codexTurns: await jsonLines(node.codexLog) }, null, 2)}\n`);
    }
    if (session) await node.stop(session).catch(() => undefined);
    for (const child of children) if (child.exitCode === null && child.signalCode === null) child.kill("SIGKILL");
    await model.close();
    if (node) await fs.rm(node.root, { recursive: true, force: true });
  }, 60_000);

  const setMinutes = async (minutes: number) => {
    const { setModelRoutingTimeLimit } = await session.gql("mutation($n:Int!){setModelRoutingTimeLimit(minutes:$n)}", { n: minutes });
    expect(setModelRoutingTimeLimit.timeLimitMinutes).toBe(minutes);
  };
  // Observe the active agent subscriptions. Never infer a state change from a request record.
  const proposalEvents = (stream: Awaited<ReturnType<typeof openStream>>, agentRunId: string): Json[] =>
    stream.frames.filter(f => f.type === "SWITCH_PROPOSAL_UPDATED").map(({ payload, receivedAt }) => ({
      agentRunId, turnId: payload.turn_id, revision: payload.revision, askMsLeft: payload.ask_ms_left, status: payload.status, at: receivedAt,
      proposedBy: payload.proposed_by, proposal: payload.proposal, routerFailure: payload.router_failure,
    }));
  // Revisions are process-wide; another member can advance the counter between these events.
  const proposalCycle = (rows: Json[]) => {
    expect(rows.map(r => r.status)).toEqual(["asking", "ready"]);
    const [opening, final] = rows as [Json, Json];
    expect(opening.askMsLeft).toBeGreaterThan(0);
    expect(opening.askMsLeft).toBeLessThanOrEqual(30 * 60_000);
    expect(Number.isSafeInteger(opening.revision)).toBe(true);
    expect(opening.revision).toBeGreaterThan(2 ** 31);
    expect(final.turnId).toBe(opening.turnId);
    expect(final.askMsLeft).toBeNull();
    expect(final.revision).toBeGreaterThan(opening.revision);
    return final;
  };
  const watchers: Array<Awaited<ReturnType<typeof openStream>>> = [];
  afterEach(() => { for (const watcher of watchers.splice(0)) watcher.close(); });
  const watchTeam = async (teamRunId: string, ids: string[]) => {
    const feeds = new Map<string, Awaited<ReturnType<typeof openStream>>>();
    for (const id of ids) {
      const feed = await openStream(session, "agent", `${id}?root_kind=agent_team&root_run_id=${teamRunId}`);
      watchers.push(feed);
      feeds.set(id, feed);
    }
    return (id: string) => proposalEvents(feeds.get(id)!, id);
  };

  it("UL-15 a stored usage-limit switch left from before autobyteus-675 (W8) is listed as a custom setting and read by nothing", async () => {
    const settings = (await session.gql(`{getServerSettings{key value description isEditable isDeletable}}`)).getServerSettings as Json[];
    expect(settings.find((setting) => setting.key === STORED_OLD_SWITCH), "listed as a custom, deletable setting").toEqual({
      key: STORED_OLD_SWITCH, value: "false", description: "Custom user-defined setting", isEditable: true, isDeletable: true });
    expect((await session.gql(`{modelRoutingStatus}`)).modelRoutingStatus, "Model Routing alone decides").toMatchObject({ enabled: true });
    // Every switch below (UL-01…UL-12, UL-03, UL-14) happens with this line in the node's `.env`.
    expect(await fs.readFile(path.join(node.root, ".env"), "utf8")).toContain(`${STORED_OLD_SWITCH}=false`);
    evidence["UL-15"] = { listed: settings.find((setting) => setting.key === STORED_OLD_SWITCH) };
  }, 30_000);

  // Codex is not exhausted yet. The user changes just the proposed setting, not the model;
  // the next request must tell the router it was not accepted. The second answer is applied as-is.
  it("UL-20 late AGY limit: edit the router's effort, no platform history on the next request, auto-apply the next choice", async () => {
    const editor = await definition("editor");
    await history(editor, "UL-20H");
    await node.setCodex("ok");
    await session.gql('mutation($m:String!){setModelRouterLaunch(runtimeKind:"autobyteus",llmModelIdentifier:$m)}', { m: autobyteusModel });
    const requests: string[] = [];
    model.router = (request, requestId) => {
      if (request.toolResults.length) return { text: "Answered." };
      requests.push(request.lastUser);
      return { toolCalls: [{ name: "propose_runtime_and_model", args: { requestId,
        choices: [{ agent: /^- (.+?) — /m.exec(request.lastUser)![1], runtime: CODEX, model: CODEX_MODEL,
          settings: { reasoning_effort: "low" }, reason: "A short edit needs little reasoning." }] } }] };
    };
    const seen: Json[] = [];
    try {
      for (const automatic of [false, true]) {
        await session.gql('mutation($e:Boolean!){setModelRoutingAutoApprove(enabled:$e)}', { e: automatic });
        const runId = await agentRun(editor, "antigravity_cli", AGY_LIMITED_MODEL);
        const stream = await openStream(session, "agent", runId);
        const before = (await jsonLines(node.codexLog)).length;
        try {
          stream.send(runId, "Report runtime case: quota");
          const failure = await until(() => stream.frames.find(row => row.type === "TURN_FAILED")?.payload, "AGY failure");
          const effort = automatic ? "low" : "high";
          if (!automatic) {
            const proposal = await until(async () => {
              const view = await readProposal({ kind: "agent", runId }, runId, failure.turn_id);
              return view.proposedBy === "model_router" ? view : null;
            }, "router proposal after late classification", 45_000);
            expect(proposal).toMatchObject({ status: "READY", proposal: { runtimeKind: CODEX, llmModelIdentifier: CODEX_MODEL,
              llmConfig: { reasoning_effort: "low" } } });
            stream.socket.send(JSON.stringify({ type: "CONTINUE_TURN", payload: { turn_id: failure.turn_id, switch_to: {
              runtime_kind: CODEX, llm_model_identifier: CODEX_MODEL, llm_config: { reasoning_effort: effort } } } }));
          }
          const turn = await until(async () => (await jsonLines(node.codexLog))[before], "Codex continuation", 60_000);
          expect(turn).toMatchObject({ model: CODEX_MODEL, effort });
          const records = await usageRequests();
          expect(records).toHaveLength(automatic ? 2 : 1);
          const latest = records[0]!;
          expect(latest).toMatchObject({ outcome: "answered", choices: [{ runtimeKind: CODEX,
            llmModelIdentifier: CODEX_MODEL, llmConfig: { reasoning_effort: "low" } }] });
          if (automatic) await checkNotice("UL-20", runId, stream, expectedNotice(latest, "model_router"));
          seen.push({ runId, firstTurnEffort: turn.effort, latest });
        } finally { stream.close(); }
      }
      expect(requests).toHaveLength(2);
      for (const request of requests) {
        expect(budgetOf(request)).toBeGreaterThan(0);
        expect(request).not.toContain("you proposed it; the person chose another");
      }
    } finally {
      evidence["UL-20"] = { seen, requests };
      model.router = null;
      await session.gql('mutation($m:String!){setModelRouterLaunch(runtimeKind:"antigravity_cli",llmModelIdentifier:$m)}', { m: AGY_LIMITED_MODEL });
      await session.gql("mutation{setModelRoutingAutoApprove(enabled:true)}");
    }
  }, 240_000);


  const probeApplication = async (applicationId: string, runtimeKind: string, model: string) => {
    await session.gql('mutation($m:String!){setModelRouterLaunch(runtimeKind:"autobyteus",llmModelIdentifier:$m)}', { m: autobyteusModel });
    await session.gql('mutation{setModelRoutingEnabled(enabled:true)}');
    expect((await session.gql('mutation{setModelRoutingAutoApprove(enabled:true)}')).setModelRoutingAutoApprove)
      .toMatchObject({ active: true, autoApprove: true });
    expect((await session.gql("{modelRoutingStatus}")).modelRoutingStatus.timeLimitMinutes).toBe(10);
    const built = buildConfigurationProbePackage({ destination: path.join(node.root, "fixture-" + applicationId),
      applicationId, agent: true, runtimeKind, model });
    await session.gql('mutation($input:ImportApplicationPackageInput!){importApplicationPackage(input:$input){packageId}}',
      { input: { sourceKind: "LOCAL_PATH", source: built.packageRoot } });
    const apps = (await session.gql("{listApplications{id localApplicationId}}")).listApplications as Json[];
    const app = apps.find(row => row.localApplicationId === applicationId)!;
    const endpoint = "/applications/" + encodeURIComponent(app.id);
    const rest = async (method: string, route: string, body?: Json) => {
      const response = await fetch(session.url + "/rest" + route, { method,
        ...(body ? { headers: { "content-type": "application/json" }, body: JSON.stringify(body) } : {}) });
      const result = await response.json() as Json;
      expect(response.status, JSON.stringify(result)).toBe(200);
      return result;
    };
    await rest("POST", endpoint + "/backend/ensure-ready");
    const page = (await rest("GET", endpoint + "/page")).pagePath;
    return async (team: boolean, text: string) => {
      // A pick in an earlier conversation is saved in Configure (autobyteus-98): start on the package's own launch again.
      await rest("DELETE", endpoint + "/execution-resource-configurations/" + (team ? "probeTeam" : "probeAgent"));
      const target = team ? "launchProbeRun" : "launchProbeAgentRun";
      const binding = (await rest("POST", page + "/backend/queries/" + target, {
        input: { launchRequestId: randomUUID(), text } })).result;
      const { bindingId, teamRunId } = binding;
      const agentRunId: string = team ? (await node.tree(teamRunId)).rootTeam.members[0].agentRunId : binding.agentRunId;
      const root = team ? { kind: "agent_team", runId: teamRunId as string } : { kind: "agent", runId: agentRunId };
      const base = page + "/agent-conversations/" + encodeURIComponent(bindingId);
      const api = (suffix: string, query: Record<string, string>, body?: Json) =>
        rest(body ? "POST" : "GET", base + suffix + "?" + new URLSearchParams({ ...(team ? { member: "/probe" } : {}), ...query }), body);
      const view = () => api("", { version: "2" });
      // Like UL-20, AGY classifies a plain error as a usage limit after the first failure frame.
      const failure = await until(async () => ((await view()).entries as Json[]).find(row =>
        row.kind === "TURN_FAILURE" && row.failure.usageLimit), "application usage limit", 45_000);
      expect(failure.failure).toMatchObject({ usageLimit: true, continuable: true });
      // The public conversation uses a replay group; the shared proposal service takes the underlying turn.
      const turnId = turnIdOfReplayTurnGroup(failure.turnId);
      expect(turnId).toBeTruthy();
      const read = () => readProposal(root, agentRunId, turnId!);
      return { bindingId, root, agentRunId, turnId, failure, read, api, view };
    };
  };

  // The target Codex model must be usable in the live report.
  it("UL-30 V26 nonempty router settings reach the application picker and the first continued turn", async () => {
    await node.setCodex("ok");
    const from = { runtimeKind: "antigravity_cli", llmModelIdentifier: AGY_LIMITED_MODEL };
    const open = await probeApplication("effort-probe", from.runtimeKind, from.llmModelIdentifier);
    const to = { runtimeKind: CODEX, llmModelIdentifier: CODEX_MODEL, llmConfig: { reasoning_effort: "low" } };
    model.router = (request, requestId) => {
      const reply = scriptedProposal(request, requestId);
      if (reply.toolCalls) Object.assign(reply.toolCalls[0]!.args.choices[0], {
        runtime: to.runtimeKind, model: to.llmModelIdentifier, settings: to.llmConfig,
      });
      return reply;
    };
    try {
      const before = (await jsonLines(node.codexLog)).length;
      const { agentRunId, failure, read, api } = await open(false, "Report runtime case: quota");
      const { suggested } = await api("/switch-options", { turn: failure.turnId });
      const card = await read();
      const observation: Json = { agentRunId, suggested, card };
      evidence["UL-30"] = observation;
      expect(card).toMatchObject({ status: "READY", proposedBy: "model_router", proposal: to });
      expect(suggested).toEqual(card.proposal);
      const answer = await oneUsage();
      expect(await api("/model", {}, { from, to: suggested, turnId: failure.turnId })).toMatchObject({ outcome: "SWITCHED" });
      expect(await api("/reopen", {}, {})).toMatchObject({ status: "ATTACHED" });
      expect(await api("/continue", {}, { turnId: failure.turnId })).toMatchObject({ outcome: "ACCEPTED" });
      const turn = await until(async () => (await jsonLines(node.codexLog))[before], "first Codex turn");
      const records = await newRequests();
      Object.assign(observation, { model: turn.model, effort: turn.effort, records });
      expect(turn).toMatchObject({ model: CODEX_MODEL, effort: "low" });
      expect(records).toEqual([answer]);
      expect(answer.choices).toMatchObject([to]);
    } finally {
      model.router = null;
      await session.gql('mutation($m:String!){setModelRouterLaunch(runtimeKind:"antigravity_cli",llmModelIdentifier:$m)}', { m: AGY_LIMITED_MODEL });
    }
  }, 180_000);

  it("UL-24 V36 a pre-771 continuation reopens unchanged without automatic switch details", async () => {
    const old = await definition("earlier-writer");
    await history(old, "UL-24H");
    await node.setCodex("limit");
    const runId = await agentRun(old, CODEX, CODEX_MODEL);
    const stream = await openStream(session, "agent", runId);
    try {
      stream.send(runId, "CASE:UL-24 Continue earlier work.");
      await until(() => continueTurnOf(runId), "the native continuation", 90_000);
      await checkNotice("UL-24", runId, stream, expectedNotice(await oneUsage("NOT_ACTIVE"), "agent_history"));
    } finally { stream.close(); }

    // Only the disposable test node. Remove the optional field from this one persisted notice while stopped.
    await node.stop(session);
    const dir = path.join(node.root, "memory", "agents", runId);
    const entry = (await fs.readdir(dir, { recursive: true, withFileTypes: true }))
      .find(file => file.name === "raw_traces_active.jsonl")!;
    const file = path.join(entry.parentPath, entry.name);
    const raw = await jsonLines(file);
    const notices = raw.filter(row => row.trace_type === "system_task_notification" && row.sender_id === "system.usage_limit");
    expect(notices).toHaveLength(1);
    expect(notices[0]!.details.kind).toBe("runtime_switch");
    delete notices[0]!.details;
    await fs.writeFile(file, raw.map(row => JSON.stringify(row)).join("\n") + "\n");
    session = await node.start();
    const result = await session.gql("query($id:String!){agentRunHistoryPage(agentRunId:$id){frames}}", { id: runId });
    const frames = result.agentRunHistoryPage.frames as Frame[];
    const restored = frames.filter(row => row.type === "SYSTEM_TASK_NOTIFICATION" && row.payload.sender_id === "system.usage_limit");
    expect(restored).toHaveLength(1);
    const { content, details, preface } = restored[0]!.payload;
    evidence["UL-24"] = { runId, content, hasDetails: details !== undefined, hasPreface: Boolean(preface) };
    expect(content).toBe(CONTINUE);
    expect(details).toBeUndefined();
    expect(preface).toMatch(/^\[System: runtime hand-over\]/);
  }, 300_000);

  it("UL-01 first-turn switch with Model Routing on, configured router blocked: one request for three errors, the history runtime, the marker and continue notice rows, the hand-over in the continue turn, C-2", async () => {
    const operator = await definition("operator");
    await history(operator, "UL-01H");
    await node.setCodex("limit");
    const runId = await agentRun(operator, CODEX, CODEX_MODEL);
    const stream = await openStream(session, "agent", runId);
    stream.send(runId, "CASE:UL-01 Book the flight.");
    const request = await until(() => continueTurnOf(runId), "the continue message reached AutoByteus", 90_000);
    expect(request.lastUser, "the hand-over is in the continue turn's own message").toMatch(/^\[System: runtime hand-over\][\s\S]*\n\nContinue the task where it was left off\.$/);
    expect(await handedOverJournal(request), "the hand-over carries the failed input").toContain("CASE:UL-01 Book the flight.");
    expect((await jsonLines(node.codexLog)).filter((turn) => turn.text.includes("CASE:UL-01")), "one Codex turn").toHaveLength(1);
    const routed = await oneUsage("NOT_ACTIVE");
    expect(routed).toMatchObject({ agents: [{ agentDefinitionId: operator }],
      subject: { from: { runtimeKind: CODEX, llmModelIdentifier: CODEX_MODEL } } });
    await checkNotice("UL-01", runId, stream, expectedNotice(routed, "agent_history"));
    // R-19: the run's launch records who chose it.
    expect(await node.metadata(runId)).toMatchObject({ runtimeKind: "autobyteus", llmModelIdentifier: autobyteusModel,
      launchSource: { origin: "agent_history", fallbacks: [] } });
    // The rows of the switch, after the failed input (R-7, R-10): the marker and the continue notice, both labelled notices;
    // no user row. The hand-over preface the model read is not a row of its own (autobyteus-654 I1, was FU-646-02).
    const rows = await until(async () => {
      const all = (await conversation(runId)) as Json[];
      return all.some((row) => row.kind === "system_task_notification" && row.senderId === "system.usage_limit") ? all : null;
    }, "the continue notice row");
    const afterInput = rows.slice(rows.findIndex((row) => row.content === "CASE:UL-01 Book the flight.") + 1)
      .filter((row) => row.role !== "assistant").map((row) => [row.kind, row.role ?? null, row.senderId ?? null, String(row.content).split("\n")[0]]);
    expect(afterInput).toEqual([
      ["system_task_notification", null, "system.runtime_handover", marker("Chosen from this agent's history.")],
      ["system_task_notification", null, "system.usage_limit", CONTINUE],
    ]);
    expect(rows.filter((row) => row.role === "user" && String(row.content).includes(CONTINUE)), "never a user row").toEqual([]);
    expect(stream.frames.filter((frame) => frame.type === "SYSTEM_TASK_NOTIFICATION" && frame.payload.sender_id === "system.usage_limit"
      && frame.payload.content === CONTINUE), "the continue notice live, once").toHaveLength(1);
    // autobyteus-83 REQ-011 (AC-016 c): the continue row carries the hand-over the agent read in front of it, as `preface`, on the
    // live frame and in the stored history; the marker row, which is the hand-over's own row, carries none.
    const handOverPreface = /^\[System: runtime hand-over\]/;
    const continueFrame = stream.frames.find((frame) => frame.type === "SYSTEM_TASK_NOTIFICATION" && frame.payload.sender_id === "system.usage_limit"
      && frame.payload.content === CONTINUE)!;
    expect(String(continueFrame.payload.preface), "the continue notice's preface, live").toMatch(handOverPreface);
    const storedContinue = rows.find((row) => row.kind === "system_task_notification" && row.senderId === "system.usage_limit")!;
    expect(String(storedContinue.preface), "the continue notice's preface, stored").toMatch(handOverPreface);
    expect(rows.filter((row) => row.senderId === "system.runtime_handover").map((row) => row.preface), "the marker row has no preface").toEqual([undefined]);
    stream.close();
    evidence["UL-01"] = { runId, routed, continueRequest: request.lastUser, rows: afterInput };
  }, 180_000);

  it("UL-02 mid-work switch: an answered Codex turn, then the limit; the new runtime receives the earlier work", async () => {
    const writer = await definition("writer");
    await history(writer, "UL-02H");
    await node.setCodex("ok");
    const runId = await agentRun(writer, CODEX, CODEX_MODEL);
    const stream = await openStream(session, "agent", runId);
    stream.send(runId, "CASE:UL-02 Draft the outline.");
    const firstTurn = await until(async () => (await jsonLines(node.codexLog)).find((turn) => turn.text.includes("CASE:UL-02 Draft")), "the first Codex turn");
    await until(() => stream.frames.some((frame) => frame.type === "AGENT_STATUS" && frame.payload.status === "idle"), "the first turn ended", 30_000);
    await node.setCodex("limit");
    stream.send(runId, "CASE:UL-02 Now write section two.");
    const request = await until(() => continueTurnOf(runId), "the continue message after mid-work", 90_000);
    expect(request.lastUser).toContain("[System: runtime hand-over]");
    const journal = await handedOverJournal(request);
    expect(journal, "the earlier work is in the hand-over").toContain(`CODEX_OK ${firstTurn.turnId}`);
    expect(journal).toContain("CASE:UL-02 Draft the outline.");
    expect(journal).toContain("CASE:UL-02 Now write section two.");
    await oneUsage("NOT_ACTIVE");
    stream.close();
    evidence["UL-02"] = { runId, continueRequest: request.lastUser };
  }, 180_000);

  it("UL-04 a Team member is switched while the Team runs, and after a graceful restart it answers on AutoByteus", async () => {
    const lead = await definition("lead");
    const helper = await definition("helper");
    await history(lead, "UL-04H");
    const teamDefinitionId = (await session.gql(`mutation($input:CreateAgentTeamDefinitionInput!){createAgentTeamDefinition(input:$input){id}}`,
      { input: { name: `usage-limit-team-${randomUUID().slice(0, 6)}`, description: "usage limit E2E team", instructions: "Answer briefly.",
        coordinatorMemberName: "lead", nodes: [{ memberName: "lead", ref: lead, refScope: "SHARED" }, { memberName: "helper", ref: helper, refScope: "SHARED" }] } }))
      .createAgentTeamDefinition.id as string;
    const codexLaunch = { runtimeKind: CODEX, llmModelIdentifier: CODEX_MODEL, autoExecuteTools: true, workspaceRootPath: node.workspace };
    const autoLaunch = { runtimeKind: "autobyteus", llmModelIdentifier: autobyteusModel, autoExecuteTools: true, workspaceRootPath: node.workspace };
    const created = (await session.gql(`mutation($input:CreateAgentTeamRunInput!){createAgentTeamRun(input:$input){success message teamRunId}}`,
      { input: { teamDefinitionId, teamConfigs: [{ teamAddress: "/", ...codexLaunch }], memberConfigs: [
        { memberAddress: "/lead", agentDefinitionId: lead, ...codexLaunch }, { memberAddress: "/helper", agentDefinitionId: helper, ...autoLaunch }] } })).createAgentTeamRun;
    expect(created.success, created.message).toBe(true);
    const teamRunId = created.teamRunId as string;
    const coordinatorOf = (tree: Json) => (tree.rootTeam.members as Json[]).find((member) => member.address === tree.rootTeam.coordinatorAddress)!;
    const coordinator = coordinatorOf(await node.tree(teamRunId)).agentRunId as string;
    await node.setCodex("limit");
    const stream = await openStream(session, "agent-team", teamRunId);
    stream.send(coordinator, "CASE:UL-04 Coordinate the release.");
    const continued = await until(() => continueTurnOf(coordinator), "the member continued", 120_000);
    expect(continued.lastUser).toContain("[System: runtime hand-over]");
    expect(await handedOverJournal(continued)).toContain("CASE:UL-04 Coordinate the release.");
    const switched = coordinatorOf(await node.tree(teamRunId));
    expect(switched.launchConfiguration, "the Team tree holds the member's new launch").toMatchObject({ runtimeKind: "autobyteus", llmModelIdentifier: autobyteusModel });
    await oneUsage("NOT_ACTIVE");
    await wait(1_500);
    stream.close();

    await node.stop(session);
    session = await node.start();
    const codexTurnsBefore = (await jsonLines(node.codexLog)).length;
    await until(async () => (await session.gql(`query($id:String!){getTeamRunResumeConfig(teamRunId:$id){isActive}}`, { id: teamRunId })).getTeamRunResumeConfig.isActive,
      "the Team is running again", 90_000).catch(() => undefined);
    const after = await openStream(session, "agent-team", teamRunId);
    after.send(coordinator, "CASE:UL-04 After the restart, report status.");
    await until(() => model.of("CASE:UL-04 After the restart").length >= 1, "the member answered on AutoByteus after the restart", 90_000);
    expect((await jsonLines(node.codexLog)).length, "no Codex turn after the restart").toBe(codexTurnsBefore);
    after.close();
    evidence["UL-04"] = { teamRunId, coordinator, launch: switched.launchConfiguration };
  }, 360_000);

  it("UL-05 nothing usable (R-17, R-18): the run stays on Codex with one Error notice that points to Settings; C-2 no_fallback", async () => {
    const lonely = await definition("lonely");
    await node.setCodex("limit");
    const runId = await agentRun(lonely, CODEX, CODEX_MODEL);
    // Nothing else can run: AutoByteus' LM Studio stops answering and every AGY model shows used up.
    model.down = true;
    await agyUsage("Gemini test, Retiring test model");
    try {
      const stream = await openStream(session, "agent", runId);
      stream.send(runId, "CASE:UL-05 Do the work.");
      const notice = await until(() => stream.frames.find(f => f.type === "SYSTEM_TASK_NOTIFICATION"
        && f.payload.content.includes("No other runtime can run now"))?.payload.content, "no fallback", 90_000);
      expect(notice).toContain(`Codex App Server · ${CODEX_MODEL} until ${RESET_TEXT}`);
      expect(notice).toContain(`Antigravity CLI · ${AGY_LIMITED_MODEL} until ${RESET_TEXT}`);
      expect(notice).toContain("Choose one in the run's Settings to continue.");
      expect(stream.frames.filter(f => f.payload.content === notice)).toHaveLength(1);
      const records = await newRequests();
      expect(records).toEqual([]);
      expect(await node.metadata(runId)).toMatchObject({ runtimeKind: CODEX, llmModelIdentifier: CODEX_MODEL });
      stream.close();
      evidence["UL-05"] = { runId, records, notice };
    } finally {
      model.down = false;
      await agyUsage("Retiring test model");
    }
  }, 180_000);

  it("UL-09 the agent has no history but AutoByteus is usable (R-17, R-19): it switches by the node fallback, recorded as chosen by the node", async () => {
    const newcomer = await definition("newcomer");
    await node.setCodex("limit");
    const runId = await agentRun(newcomer, CODEX, CODEX_MODEL);
    const stream = await openStream(session, "agent", runId);
    stream.send(runId, "CASE:UL-09 Start the work.");
    const records = await oneUsage("NOT_ACTIVE");
    await until(() => continueTurnOf(runId), "the continue message reached AutoByteus", 90_000);
    expect(await node.metadata(runId)).toMatchObject({ runtimeKind: "autobyteus", launchSource: { origin: "node_fallback", fallbacks: [] } });
    const rows = (await conversation(runId)) as Json[];
    expect(rows.filter((row) => row.content === marker("Chosen by the node.")), "the marker names the node").toHaveLength(1);
    stream.close();
    evidence["UL-09"] = { runId, records };
  }, 180_000);

  it("UL-06 delegation: a default on the live-blocked Codex model is skipped; the agent starts from its history with the note", async () => {
    const coder = await definition("coder", [], { runtimeKind: CODEX, llmModelIdentifier: CODEX_MODEL, llmConfig: null });
    await history(coder, "UL-06H");
    await node.setCodex("limit");
    const manager = await definition("manager", ["delegate_task"]);
    const managerRun = await agentRun(manager, "autobyteus", autobyteusModel);
    const coderName = (await session.gql(`query($id:String!){agentDefinition(id:$id){name}}`, { id: coder })).agentDefinition.name as string;
    const address = `/${coderName.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "")}`;
    model.script("UL-06", [
      () => ({ toolCalls: [{ name: "delegate_task", args: { recipient_address: address, description: "CASE:UL-06C Write the parser." } }] }),
      () => ({ text: "Delegated." }),
    ]);
    const stream = await openStream(session, "agent", managerRun);
    stream.send(managerRun, "CASE:UL-06 Delegate the parser to the coder.");
    const answer = await until(() => model.requests.find((entry) => entry.all.includes("CASE:UL-06 Delegate") && entry.toolResults.length > 0), "the delegation result", 120_000);
    const result = answer.toolResults.join("\n");
    expect(result, result).toContain(`${CODEX_MODEL} is blocked until ${RESET_AT.slice(0, 16).replace("T", " ")} UTC`);
    expect(result).toContain(`it runs on AutoByteus / ${autobyteusModel} (chosen from its history).`);
    expect((await jsonLines(node.codexLog)).filter((turn) => turn.text.includes("CASE:UL-06C")), "the copy never started on Codex").toEqual([]);
    stream.close();
    evidence["UL-06"] = { result };
  }, 180_000);

  it("UL-07 Model Routing off (W1): no event, nothing switched or recorded; the run stays on Codex in Error with the runtime's message", async () => {
    const idle = await definition("idle");
    await history(idle, "UL-07H");
    expect((await session.gql(`mutation{setModelRoutingEnabled(enabled:false)}`)).setModelRoutingEnabled).toMatchObject({ enabled: false, reasonCode: "OFF" });
    try {
      await node.setCodex("limit");
      const runId = await agentRun(idle, CODEX, CODEX_MODEL);
      const stream = await openStream(session, "agent", runId);
      stream.send(runId, "CASE:UL-07 Try it.");
      const errors = await until(() => {
        const found = stream.frames.filter((frame) => frame.type === "ERROR" && frame.payload.error_effect === "terminal");
        return found.length ? found : null;
      }, "the run's terminal error", 60_000);
      const failure = await until(() => stream.frames.find(row => row.type === "TURN_FAILED")?.payload, "history card");
      const pick = await readProposal({ kind: "agent", runId }, runId, failure.turn_id);
      expect(pick).toMatchObject({ status: "READY", proposedBy: "agent_history", routerFailure: null,
        proposal: { runtimeKind: "autobyteus", llmModelIdentifier: autobyteusModel } });
      await wait(3_000);
      expect(await newRequests()).toEqual([]);
      expect(await node.metadata(runId)).toMatchObject({ runtimeKind: CODEX, llmModelIdentifier: CODEX_MODEL });
      expect(stream.frames.filter((frame) => frame.type === "SYSTEM_TASK_NOTIFICATION" && ["system.usage_limit", "system.runtime_handover"]
        .includes(String(frame.payload.sender_id))), "no switch notice").toEqual([]);
      expect((await jsonLines(node.codexLog)).filter((turn) => turn.text.includes("CASE:UL-07")), "one Codex turn").toHaveLength(1);
      stream.close();
      evidence["UL-07"] = { runId, pick, errors: errors.map((frame) => frame.payload) };
    } finally {
      await session.gql(`mutation{setModelRoutingEnabled(enabled:true)}`);
    }
  }, 120_000);

  it("UL-08 Antigravity (no usage-limit signal): the ERROR at once, ERROR_CLASSIFIED after its limits read; exactly one error row, then the switch rows", async () => {
    const researcher = await definition("researcher");
    await history(researcher, "UL-08H");
    const runId = await agentRun(researcher, "antigravity_cli", AGY_LIMITED_MODEL);
    const stream = await openStream(session, "agent", runId);
    stream.send(runId, "Report runtime case: quota");
    const records = await oneUsage("NOT_ACTIVE");
    expect(records.subject.from).toMatchObject({ runtimeKind: "antigravity_cli", llmModelIdentifier: AGY_LIMITED_MODEL });
    await checkNotice("UL-08", runId, stream, expectedNotice(records, "agent_history"));
    await until(() => continueTurnOf(runId), "the continue message reached AutoByteus", 90_000);
    const rows = await until(async () => {
      const all = (await conversation(runId)) as Json[];
      return all.some((row) => row.senderId === "system.usage_limit") ? all : null;
    }, "the continue notice row");
    // Live: exactly one error row (the ERROR at once), and no frame for the late classification, then the switch.
    const errorFrames = stream.frames.filter((frame) => frame.type === "ERROR");
    expect(errorFrames, "one live error row").toHaveLength(1);
    expect(errorFrames[0]!.payload).toMatchObject({ code: "AGY_TURN_ERROR", error_effect: "terminal" });
    expect(stream.frames.filter((frame) => JSON.stringify(frame).includes("ERROR_CLASSIFIED") || JSON.stringify(frame).includes("Unmapped AgentRunEvent")),
      "no client frame for the late classification").toEqual([]);
    const continueFrame = stream.frames.findIndex((frame) => frame.type === "SYSTEM_TASK_NOTIFICATION" && frame.payload.sender_id === "system.usage_limit");
    expect(continueFrame, "the continue notice after the error").toBeGreaterThan(stream.frames.indexOf(errorFrames[0]!));
    // Stored (the reload): the switch rows after the failed turn's work. An error is a live row only, as for every run.
    const shown = rows.slice(rows.findIndex((row) => row.content === "Report runtime case: quota") + 1)
      .filter((row) => row.kind !== "message" && row.kind !== "tool_call")
      .map((row) => [row.kind, row.senderId ?? null, String(row.content).split("\n")[0]]);
    expect(shown).toEqual([
      ["system_task_notification", "system.runtime_handover", `Antigravity CLI usage limit reached (resets ${RESET_TEXT}) — switched to AutoByteus (${autobyteusModel}). Chosen from this agent's history.`],
      // autobyteus-654 I1: no second row for the hand-over preface.
      ["system_task_notification", "system.usage_limit", "Continue the task where it was left off."],
    ]);
    stream.close();
    evidence["UL-08"] = { runId, records, shown };
  }, 180_000);

  it("UL-11 delegation by the node fallback: the inherited launch is blocked, the default is blocked and there is no history; the copy starts on the node fallback, noted and recorded", async () => {
    const tester = await definition("tester", [], { runtimeKind: CODEX, llmModelIdentifier: CODEX_MODEL, llmConfig: null });
    const lead = await definition("delegating-lead", ["delegate_task"]);
    await node.setCodex("limit"); // AGY and Codex both report the limit now.
    const leadRun = await agentRun(lead, "antigravity_cli", AGY_LIMITED_MODEL);
    const testerName = (await session.gql(`query($id:String!){agentDefinition(id:$id){name}}`, { id: tester })).agentDefinition.name as string;
    const address = `/${testerName.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "")}`;
    const stream = await openStream(session, "agent", leadRun);
    const call = `CALL_TOOL:${JSON.stringify({ name: "delegate_task", arguments: { recipient_address: address, description: "CASE:UL-11C Write the tests." } })}`;
    stream.send(leadRun, call);
    const answer = await until(() => {
      // The reply streams as SEGMENT_CONTENT or SEGMENT_CONTENT_BATCH (items with their deltas).
      const text = stream.frames.flatMap((frame) => frame.type === "SEGMENT_CONTENT" ? [String(frame.payload.delta ?? "")]
        : frame.type === "SEGMENT_CONTENT_BATCH" ? ((frame.payload.items ?? []) as Json[]).map((item) => String(item.delta ?? "")) : []).join("");
      return text.includes("CALLED:") ? text : null;
    }, "the delegation result", 120_000);
    const result = JSON.parse(answer.slice(answer.indexOf("CALLED:") + "CALLED:".length)) as Json;
    const resultText = JSON.stringify(result);
    expect(resultText, resultText).toContain(`it runs on AutoByteus / ${autobyteusModel} (chosen by the node)`);
    expect(resultText).toContain(`${CODEX_MODEL} is blocked until`);
    const copyRunId = (JSON.stringify(result).match(/"target_agent_run_id\\?":\\?"([^"\\]+)/) ?? [])[1] ?? "";
    expect(copyRunId, resultText).toBeTruthy();
    expect(await node.metadata(copyRunId)).toMatchObject({ runtimeKind: "autobyteus", llmModelIdentifier: autobyteusModel,
      launchSource: expect.objectContaining({ origin: "node_fallback" }) });
    expect((await jsonLines(node.codexLog)).filter((turn) => turn.text.includes("CASE:UL-11C")), "the copy never started on Codex").toEqual([]);
    stream.close();
    evidence["UL-11"] = { result, copyRunId, copyLaunch: (await node.metadata(copyRunId)).launchSource };
  }, 180_000);

  it("UL-12 a Team member is switched by the node fallback (no history); the Team tree holds its new launch", async () => {
    const lead = await definition("fresh-lead");
    const helper = await definition("fresh-helper");
    const teamDefinitionId = (await session.gql(`mutation($input:CreateAgentTeamDefinitionInput!){createAgentTeamDefinition(input:$input){id}}`,
      { input: { name: `usage-limit-team-nf-${randomUUID().slice(0, 6)}`, description: "usage limit E2E team (node fallback)", instructions: "Answer briefly.",
        coordinatorMemberName: "lead", nodes: [{ memberName: "lead", ref: lead, refScope: "SHARED" }, { memberName: "helper", ref: helper, refScope: "SHARED" }] } }))
      .createAgentTeamDefinition.id as string;
    const codexLaunch = { runtimeKind: CODEX, llmModelIdentifier: CODEX_MODEL, autoExecuteTools: true, workspaceRootPath: node.workspace };
    const autoLaunch = { runtimeKind: "autobyteus", llmModelIdentifier: autobyteusModel, autoExecuteTools: true, workspaceRootPath: node.workspace };
    const created = (await session.gql(`mutation($input:CreateAgentTeamRunInput!){createAgentTeamRun(input:$input){success message teamRunId}}`,
      { input: { teamDefinitionId, teamConfigs: [{ teamAddress: "/", ...codexLaunch }], memberConfigs: [
        { memberAddress: "/lead", agentDefinitionId: lead, ...codexLaunch }, { memberAddress: "/helper", agentDefinitionId: helper, ...autoLaunch }] } })).createAgentTeamRun;
    expect(created.success, created.message).toBe(true);
    const teamRunId = created.teamRunId as string;
    const coordinatorOf = (tree: Json) => (tree.rootTeam.members as Json[]).find((member) => member.address === tree.rootTeam.coordinatorAddress)!;
    const coordinator = coordinatorOf(await node.tree(teamRunId)).agentRunId as string;
    await node.setCodex("limit");
    const stream = await openStream(session, "agent-team", teamRunId);
    stream.send(coordinator, "CASE:UL-12 Coordinate the launch.");
    const continued = await until(() => continueTurnOf(coordinator), "the member continued", 120_000);
    expect(await handedOverJournal(continued)).toContain("CASE:UL-12 Coordinate the launch.");
    await oneUsage("NOT_ACTIVE");
    const switched = coordinatorOf(await node.tree(teamRunId));
    expect(switched.launchConfiguration, "the Team tree holds the member's new launch").toMatchObject({ runtimeKind: "autobyteus", llmModelIdentifier: autobyteusModel });
    const rows = (await conversation(coordinator).catch(() => null)) as Json[] | null;
    stream.close();
    evidence["UL-12"] = { teamRunId, coordinator, launch: switched.launchConfiguration, launchSource: switched.launchSource ?? null, rows: rows?.length ?? null };
  }, 240_000);

  it("UL-10 not quiet: the person's second message is still running on Codex when the switch arrives; the switch waits for that turn's end, then switches once and hands both messages over", async () => {
    const analyst = await definition("analyst");
    await history(analyst, "UL-10H");
    await node.setCodex("limit");
    const runId = await agentRun(analyst, CODEX, CODEX_MODEL);
    const stream = await openStream(session, "agent", runId);
    // The first message fails on the limit at once; the person's next one, sent as soon as the first reached Codex, is a
    // turn of its own (HOLD_LIMIT) still at work for 4 s on Codex when the switch decided at the first failure arrives.
    stream.send(runId, "CASE:UL-10 Analyse the logs.");
    await until(async () => (await jsonLines(node.codexLog)).some((entry) => entry.text.includes("CASE:UL-10 Analyse")), "the first turn reached Codex", 30_000);
    stream.send(runId, "CASE:UL-10 Also check the alerts. HOLD_LIMIT:4000");
    const request = await until(() => continueTurnOf(runId), "the continue message reached AutoByteus", 120_000);
    const turns = (await jsonLines(node.codexLog)).filter((entry) => entry.text.includes("CASE:UL-10"));
    expect(turns.map((entry) => entry.text.includes("HOLD_LIMIT")), "two Codex turns, the second held").toEqual([false, true]);
    const ends = await jsonLines(`${node.codexLog}.ends.jsonl`);
    const secondEnded = ends.find((entry) => entry.turnId === turns[1]!.turnId);
    expect(secondEnded, "the held turn ended on Codex").toBeTruthy();
    const records = await usageRequests();
    expect(Date.parse(records.at(-1)!.openedAt)).toBeLessThan(Date.parse(secondEnded!.endedAt));
    await checkNotice("UL-10", runId, stream, expectedNotice(records[0]!, "agent_history"));
    expect(model.requests.filter(r => r.lastUser.includes(CONTINUE) && r.all.includes(runId))).toHaveLength(1);
    const journal = await handedOverJournal(request);
    expect(journal, "the hand-over carries both messages").toContain("CASE:UL-10 Analyse the logs.");
    expect(journal).toContain("CASE:UL-10 Also check the alerts.");
    expect(session.output(), "never reported as not switched").not.toContain(`agent run '${runId}' was not switched`);
    stream.close();
    evidence["UL-10"] = { runId, records, heldTurnEndedAt: secondEnded!.endedAt };
  }, 180_000);

  /** A delegation by an AutoByteus manager to a definition with a Codex default: the `delegate_task` result's text. */
  const delegateFromManager = async (tag: string, target: string): Promise<string> => {
    const manager = await definition("manager", ["delegate_task"]);
    const managerRun = await agentRun(manager, "autobyteus", autobyteusModel);
    const targetName = (await session.gql(`query($id:String!){agentDefinition(id:$id){name}}`, { id: target })).agentDefinition.name as string;
    const address = `/${targetName.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "")}`;
    model.script(tag, [
      () => ({ toolCalls: [{ name: "delegate_task", args: { recipient_address: address, description: `CASE:${tag}C Write the parser.` } }] }),
      () => ({ text: "Delegated." }),
    ]);
    const stream = await openStream(session, "agent", managerRun);
    stream.send(managerRun, `CASE:${tag} Delegate the parser.`);
    const answer = await until(() => model.requests.find((entry) => entry.all.includes(`CASE:${tag} Delegate`) && entry.toolResults.length > 0),
      "the delegation result", 120_000);
    stream.close();
    return answer.toolResults.join("\n");
  };

  it("UL-13 Model Routing off (W5): a delegation whose default is the Codex model live-blocked starts on it, as before 646; its limit leaves it in Error", async () => {
    const coder = await definition("off-coder", [], { runtimeKind: CODEX, llmModelIdentifier: CODEX_MODEL, llmConfig: null });
    await history(coder, "UL-13H");
    expect((await session.gql(`mutation{setModelRoutingEnabled(enabled:false)}`)).setModelRoutingEnabled).toMatchObject({ enabled: false });
    try {
      await node.setCodex("limit");
      const result = await delegateFromManager("UL-13", coder);
      expect(result, "no exhaustion note, no history").not.toMatch(/exhausted|chosen from its history|Model Router/);
      const copyRunId = (result.match(/"target_agent_run_id\\?"\s*:\s*\\?"([^"\\]+)/) ?? [])[1] ?? "";
      expect(copyRunId, result).toBeTruthy();
      expect(await node.metadata(copyRunId)).toMatchObject({ runtimeKind: CODEX, llmModelIdentifier: CODEX_MODEL,
        launchSource: expect.objectContaining({ origin: "agent_default" }) });
      // Its first turn runs on Codex and hits the limit (W1): no event, no switch.
      await until(async () => (await jsonLines(node.codexLog)).some((turn) => turn.text.includes("CASE:UL-13C")), "the copy's Codex turn", 60_000);
      await wait(3_000);
      expect(await newRequests()).toEqual([]);
      expect(await node.metadata(copyRunId)).toMatchObject({ runtimeKind: CODEX, llmModelIdentifier: CODEX_MODEL });
      evidence["UL-13"] = { result, copyRunId };
    } finally {
      await session.gql(`mutation{setModelRoutingEnabled(enabled:true)}`);
    }
  }, 180_000);

  it("UL-03 the router answers (W2): the Model Router agent gets the runtime request and answers with propose_runtime_and_model; the switch is the router's", async () => {
    await session.gql(`mutation($r:String!,$m:String!){setModelRouterLaunch(runtimeKind:$r, llmModelIdentifier:$m)}`, { r: "autobyteus", m: autobyteusModel });
    expect((await session.gql(`{modelRoutingStatus}`)).modelRoutingStatus).toMatchObject({ enabled: true, active: true });
    const reason = "It ran this agent well before and has limit left.";
    await setMinutes(1);
    const replies: Array<{ requestId: string; results: string[] }> = [];
    model.router = (request, requestId) => {
      replies.push({ requestId, results: request.toolResults });
      const agent = /^- (.+?) — /m.exec(request.lastUser)![1];
      const propose = (runtime: string, model: string) => ({ toolCalls: [{ name: "propose_runtime_and_model", args: {
        requestId, choices: [{ agent, runtime, model, settings: {}, reason }],
      } }] });
      switch (replies.length) {
        case 1: return { toolCalls: [{ name: "list_available_agent_runtimes", args: {} }] };
        case 2: return { toolCalls: [{ name: "list_available_agent_runtimes", args: { runtime: CODEX } }] };
        case 3: return propose(CODEX, CODEX_MODEL); // deliberate blocked choice (V53)
        case 4: return { toolCalls: [{ name: "list_available_agent_runtimes", args: { runtime: "autobyteus" } }] };
        case 5: return propose("autobyteus", autobyteusModel);
        default: return { text: "Answered." };
      }
    };
    try {
      const planner = await definition("planner");
      await history(planner, "UL-03H");
      await node.setCodex("limit");
      const runId = await agentRun(planner, CODEX, CODEX_MODEL);
      const stream = await openStream(session, "agent", runId);
      stream.send(runId, "CASE:UL-03 Plan the trip.");
      const answer = await oneUsage();
      expect(answer).toMatchObject({ requestId: replies[0]!.requestId, choices: [{ reason,
        runtimeKind: "autobyteus", llmModelIdentifier: autobyteusModel, llmConfig: {} }] });
      const records = [answer];
      const elapsedMs = Date.parse(answer.endedAt) - Date.parse(answer.openedAt);
      evidence["UL-03"] = { runId, records, replies, elapsedMs };
      expect(elapsedMs, "discovery and retry inside the short window").toBeLessThan(55_000);
      const routerRequest = model.requests.find((entry) => entry.lastUser.includes("planner (usage limit E2E)") && /^Runtime request rq_\w+\./.test(entry.lastUser) && entry.toolResults.length === 0);
      expect(routerRequest?.lastUser, "the router read the runtime request").toContain(`Why it needs a launch: its usage limit was reached on ${CODEX} / ${CODEX_MODEL}`);
      expect(budgetOf(routerRequest!.lastUser)).toBeLessThanOrEqual(55);
      expect(routerRequest!.lastUser).not.toContain(autobyteusModel);
      expect(new Set(replies.map(r => r.requestId)).size).toBe(1);
      expect(replies[1]!.results.join(" ")).toContain(CODEX_MODEL);
      expect(replies[1]!.results.join(" ")).not.toContain('"exhausted":');
      expect(replies[2]!.results.join(" ")).toContain("reasoning_effort");
      expect(replies[3]!.results.join(" ")).toContain("blocked until " + RESET_AT.slice(0, 16).replace("T", " ") + " UTC");
      expect(replies[4]!.results.join(" ")).toContain(autobyteusModel);
      expect(routerRequest?.all, "the router's instructions name its runtime-request job").toContain("Use your skill `answer-runtime-request`");
      expect(routerRequest?.all, "the router's skill catalog lists the runtime-request skill").toContain("**answer-runtime-request**");
      expect(routerRequest?.all, "the router's skill catalog lists the learning skill").toContain("**learn-routing-knowledge**");
      await until(() => continueTurnOf(runId), "the continue message reached AutoByteus", 90_000);
      expect(await node.metadata(runId)).toMatchObject({ runtimeKind: "autobyteus", llmModelIdentifier: autobyteusModel,
        launchSource: expect.objectContaining({ origin: "model_router" }) });
      const rows = (await conversation(runId)) as Json[];
      expect(rows.filter((row) => row.content === marker(`Chosen by the Model Router: ${reason.replace(/\.$/, "")}.`)), "the marker names the router").toHaveLength(1);
      await checkNotice("UL-03", runId, stream, expectedNotice(answer, "model_router"));
      stream.close();
      evidence["UL-03"] = { runId, records, routerRequest: routerRequest?.lastUser, replies, elapsedMs };
    } finally {
      await setMinutes(10);
      model.router = null;
    }
  }, 180_000);

  it("UL-14 the router does not answer in time (W3): its turn is held past 55 s; history decides, with the router's failure", async () => {
    await session.gql(`mutation($m:String!){setModelRouterLaunch(runtimeKind:"autobyteus",llmModelIdentifier:$m)}`, { m: autobyteusModel });
    await setMinutes(1);
    model.router = (request) => request.toolResults.length ? { text: "Done." } : { text: "Still thinking.", delayMs: 60_000 };
    try {
      const reviewer = await definition("reviewer");
      await history(reviewer, "UL-14H");
      await node.setCodex("limit");
      const runId = await agentRun(reviewer, CODEX, CODEX_MODEL);
      const stream = await openStream(session, "agent", runId);
      stream.send(runId, "CASE:UL-14 Review the change.");
      const row = await oneUsage("TIME_LIMIT", 120_000);
      const elapsed = Date.parse(row.endedAt) - Date.parse(row.openedAt);
      expect(elapsed).toBeGreaterThan(50_000);
      expect(elapsed).toBeLessThan(60_000);
      expect(model.requests.some((entry) => /^Runtime request rq_\w+\./.test(entry.lastUser) && entry.all.includes("reviewer (usage limit E2E)")),
        "the router received the request").toBe(true);
      await until(() => continueTurnOf(runId), "the continue message reached AutoByteus", 90_000);
      await checkNotice("UL-14", runId, stream, expectedNotice(row, "agent_history"));
      stream.close();
      evidence["UL-14"] = { runId, row, elapsed };
      // Let the router's held turn end before the node stops.
      await wait(6_000);
    } finally {
      model.router = null;
      await setMinutes(10);
    }
  }, 180_000);

  const readProposal = async (root: { kind: string; runId: string }, id: string, turn: string) => (await session.gql(`query($root:RunRootInput!,$id:String!,$turn:String!){
        switchProposal(root:$root,agentRunId:$id,turnId:$turn){revision askMsLeft status proposedBy reason routerFailure{code detail} proposal{runtimeKind llmModelIdentifier llmConfig}}
      }`, { root, id, turn })).switchProposal as Json;

  const scriptedProposal: NonNullable<ScriptedModel["router"]> = (request, requestId) => request.toolResults.length ? { text: "Answered." }
      : { delayMs: 6_000, toolCalls: [{ name: "propose_runtime_and_model", args: { requestId,
        choices: [{ agent: /^- (.+?) — /m.exec(request.lastUser)![1], runtime: "autobyteus", model: autobyteusModel,
          settings: {}, reason: "This model can continue the draft." }] } }] };

  // 771 UC-001: the streamed failure identifies the exact turn. No automatic switch while the proposal is pending.
  const manualProposal = async (label: string, scripted: boolean) => {
    const status = (await session.gql("mutation{setModelRoutingAutoApprove(enabled:false)}")).setModelRoutingAutoApprove;
    expect(status).toMatchObject({ enabled: true, active: true, autoApprove: false });
    const author = await definition("author");
    await history(author, label + "H");
    await node.setCodex("limit");
    const runId = await agentRun(author, CODEX, CODEX_MODEL);
    const stream = await openStream(session, "agent", runId);
    try {
      stream.send(runId, `CASE:${label} Write the announcement.`);
      const failed = await until(() => stream.frames.find(row => row.type === "TURN_FAILED")?.payload, "failed turn");
      const read = () => readProposal({ kind: "agent", runId }, runId, failed.turn_id);
      const first = await read();
      if (scripted) expect(first).toMatchObject({ status: "ASKING", proposedBy: "agent_history" });
      const second = await openStream(session, "agent", runId);
      try {
        const readyOn = async (screen: typeof stream) => until(() => screen.frames.find(f => f.type === "SWITCH_PROPOSAL_UPDATED"
          && f.payload.turn_id === failed.turn_id && f.payload.status === "ready")?.payload, "ready by event", scripted ? 50_000 : 630_000);
        if (scripted) {
          const asking = await read();
          expect(asking.status).toBe("ASKING");
          expect(asking.askMsLeft).toBeGreaterThan(0);
          expect(asking.askMsLeft).toBeLessThanOrEqual(first.askMsLeft);
        }
        const update = await readyOn(stream);
        if (scripted) expect(await readyOn(second)).toEqual(update);
        expect(update).toMatchObject({ ask_ms_left: null, proposed_by: "model_router", router_failure: null });
      } finally { second.close(); }
      const ready = await read();
      expect(ready.revision).toBe(proposalCycle(proposalEvents(stream, runId)).revision);
      evidence[label] = { runId, turn: failed.turn_id, first, ready };
      expect(ready, JSON.stringify(ready)).toMatchObject({ status: "READY", proposedBy: "model_router", routerFailure: null });
      expect(await read()).toEqual(ready);
      const before = await usageRequests();
      expect(await node.metadata(runId)).toMatchObject({ runtimeKind: CODEX });
      const { runtimeKind, llmModelIdentifier, llmConfig } = ready.proposal;
      stream.socket.send(JSON.stringify({ type: "CONTINUE_TURN", payload: { turn_id: failed.turn_id,
        switch_to: { runtime_kind: runtimeKind, llm_model_identifier: llmModelIdentifier, llm_config: llmConfig } } }));
      const result = await until(() => stream.frames.find(row => row.type === "CONTINUE_TURN_RESULT")?.payload, "continue result", 90_000);
      expect(result, JSON.stringify(result)).toMatchObject({ outcome: "accepted" });
      const records = await usageRequests();
      evidence[label] = { runId, turn: failed.turn_id, first, ready, result, records };
      expect(records).toEqual(before);
      const matching = records.filter(r => r.agents.some((a: Json) => a.agentDefinitionId === author));
      expect(matching).toMatchObject([{ outcome: "answered", choices: [ready.proposal] }]);
      expect(await node.metadata(runId)).toMatchObject({ runtimeKind, llmModelIdentifier });
    } finally {
      stream.close();
      await session.gql("mutation{setModelRoutingAutoApprove(enabled:true)}");
    }
  };

  it("UL-17 auto-approve off: asking, transient proposal and a real Switch and continue tap", async () => {
    await session.gql(`mutation($m:String!){setModelRouterLaunch(runtimeKind:"autobyteus",llmModelIdentifier:$m)}`, { m: autobyteusModel });
    model.router = scriptedProposal;
    try { await manualProposal("UL-17", true); } finally { model.router = null; }
  }, 240_000);

  it("UL-33 failed router turn: event, card and newest request agree, history remains selected", async () => {
    await session.gql('mutation($m:String!){setModelRouterLaunch(runtimeKind:"autobyteus",llmModelIdentifier:$m)}', { m: autobyteusModel });
    await session.gql("mutation{setModelRoutingAutoApprove(enabled:false)}");
    const ref = await definition("reviewer");
    await history(ref, "UL-33H");
    await node.setCodex("limit");
    const runId = await agentRun(ref, CODEX, CODEX_MODEL);
    const stream = await openStream(session, "agent", runId);
    try {
      model.router = () => ({ refused: true });
      stream.send(runId, "CASE:UL-33 Check the report.");
      const ready = await until(() => proposalEvents(stream, runId).find(e => e.status === "ready"), "failed router event");
      const records = await usageRequests();
      expect(records).toHaveLength(1);
      const row = records[0]!;
      const routerId = row.routerRunId;
      const routerHistory = await session.gql("query($id:String!){agentRunHistoryPage(agentRunId:$id){frames}}", { id: routerId });
      const outcomes = routerHistory.agentRunHistoryPage.frames.filter((f: Frame) =>
        ["TURN_FAILED", "TURN_COMPLETED", "ERROR", "ASSISTANT_COMPLETE"].includes(f.type)).map((f: Frame) =>
          [f.type, f.payload.turn_id, f.payload.code, f.payload.is_error, f.payload.message?.slice(0, 100)]);
      const read = await readProposal({ kind: "agent", runId }, runId, ready.turnId);
      const status = (await session.gql("{modelRoutingStatus}")).modelRoutingStatus;
      const trace = { outcomes, ready, row, read, lastFailedRequest: status.lastFailedRequest };
      evidence["UL-33"] = trace;
      expect(outcomes.some(([type, , code]: string[]) => type === "TURN_FAILED" && code === "LLM_PROVIDER_ERROR")).toBe(true);
      expect(row, JSON.stringify(trace)).toMatchObject({ outcome: "failed", outcomeReason: {
        code: "TURN_FAILED", detail: expect.stringContaining("Scripted router model refusal") }, choices: [] });
      expect(ready.revision).toBe(proposalCycle(proposalEvents(stream, runId)).revision);
      expect(ready).toMatchObject({ askMsLeft: null, proposedBy: "agent_history", routerFailure: row.outcomeReason,
        proposal: { runtimeKind: "autobyteus", llmModelIdentifier: autobyteusModel } });
      expect(read).toMatchObject({ revision: ready.revision, askMsLeft: null, status: "READY", proposal: ready.proposal, routerFailure: row.outcomeReason });
      expect(status).toMatchObject({ active: true,
        lastFailedRequest: { requestId: row.requestId, ...row.outcomeReason } });
    } finally {
      model.router = null;
      stream.close();
      await session.gql("mutation{setModelRoutingAutoApprove(enabled:true)}");
    }
  }, 120_000);

  // Each delegation starts on Codex with routing off, so a live block cannot
  // redirect the copy before the experiment. Make the actual failure on a second task input, while on.
  for (const [label, kind, team] of [
    ["UL-18A", "agent", true], ["UL-18B", "agent_org", false], ["UL-18C", "agent_org", true],
  ] as const) {
    for (const mode of ["limit", "error"] as const) {
      it(`${label} ${kind} → delegated ${team ? "Team member" : "agent"}: ${mode} card through the owning root`, async () => {
        await session.gql('mutation{setModelRoutingEnabled(enabled:false)}');
        await node.setCodex("ok");
        const tag = `${label}-${mode.toUpperCase()}`;
        const owner = await definition("owner", ["delegate_task", "send_message_to"]);
        const worker = await definition("worker", [], { runtimeKind: CODEX, llmModelIdentifier: CODEX_MODEL, llmConfig: null });
        await history(worker, tag + "H");
        const teamName = `crew-${randomUUID().slice(0, 6)}`;
        if (team) {
          const helper = await definition("helper");
          await session.gql('mutation($input:CreateAgentTeamDefinitionInput!){createAgentTeamDefinition(input:$input){id}}',
            { input: { name: teamName, description: "Proofread", instructions: "Review briefly.", coordinatorMemberName: "worker",
              nodes: [{ memberName: "worker", ref: worker, refScope: "SHARED" }, { memberName: "helper", ref: helper, refScope: "SHARED" }] } });
        }
        const name = team ? teamName : (await session.gql('query($id:String!){agentDefinition(id:$id){name}}', { id: worker })).agentDefinition.name;
        const address = "/" + name.toLowerCase().replace(/[^a-z0-9]+/g, "_");
        let runId: string;
        let managerId: string;
        if (kind === "agent") {
          runId = managerId = await agentRun(owner, "autobyteus", autobyteusModel);
        } else {
          const org = (await session.gql('mutation($input:CreateAgentOrgDefinitionInput!){createAgentOrgDefinition(input:$input){id}}',
            { input: { name: "office-" + randomUUID().slice(0, 6), description: "Proofread", instructions: "Review.", handoffs: [],
              members: [{ memberName: "owner", ref: owner, refType: "AGENT", refScope: "SHARED" }] } })).createAgentOrgDefinition;
          const created = (await session.gql('mutation($input:CreateAgentOrgRunInput!){createAgentOrgRun(input:$input){success message agentOrgRunId}}',
            { input: { agentOrgDefinitionId: org.id, agentOverrides: [], teamOverrides: [], rootConfiguration: {
              runtimeKind: "autobyteus", llmModelIdentifier: autobyteusModel, autoExecuteTools: true, workspaceRootPath: node.workspace } } })).createAgentOrgRun;
          expect(created.success, created.message).toBe(true);
          runId = created.agentOrgRunId;
          const tree = await readRunTree(session.gql, kind, runId);
          managerId = tree.rows.find(row => row.openTarget?.agentRunId)!.openTarget.agentRunId;
        }
        const enclosing = { kind, runId };
        const manager = await openStream(session, kind === "agent" ? "agent" : "agent-org", runId);
        const ask = (content: string) => kind === "agent" ? manager.send(managerId, content)
          : sendE2eSendMessageCommand(manager.socket, { root_subject_kind: kind, root_run_id: runId,
            target_agent_run_id: managerId, command_id: randomUUID(), content });
        let own: Awaited<ReturnType<typeof openStream>> | undefined;
        try {
          model.script(tag, [
            () => ({ toolCalls: [{ name: "delegate_task", args: { recipient_address: address, description: `CASE:${tag}C Check the headline.` } }] }),
            () => ({ text: "Delegated." }),
          ]);
          ask(`CASE:${tag} Delegate.`);
          const answer = await until(() => model.of(`CASE:${tag} Delegate`).find(row => row.toolResults.length), "delegate_task result", 60_000);
          const copy = delegatedRunsOf(await readRunTree(session.gql, kind, runId)).taskExecutions[0];
          expect(copy?.kind, answer.toolResults.join(" ")).toBe(team ? "team" : "agent");
          const id = (team ? copy!.coordinatorAgentRunId : copy!.agentRunId) as string;
          expect(id).toBeTruthy();
          await until(async () => (await jsonLines(node.codexLog)).some(row => row.text.includes(`CASE:${tag}C`)), "copy on Codex", 45_000);
          // The workspace binding browses the copy's own execution root, not the enclosing run.
          const root = team ? { kind: "agent_team", runId: copy!.teamRunId as string } : { kind: "agent", runId: id };
          own = await openStream(session, "agent", team ? `${id}?root_kind=agent_team&root_run_id=${root.runId}` : id);
          await session.gql('mutation($m:String!){setModelRouterLaunch(runtimeKind:"autobyteus",llmModelIdentifier:$m)}', { m: autobyteusModel });
          await session.gql('mutation{setModelRoutingEnabled(enabled:true)}');
          await session.gql('mutation{setModelRoutingAutoApprove(enabled:false)}');
          await node.setCodex(mode);
          model.router = scriptedProposal;
          model.script(tag, [
            () => ({ toolCalls: [{ name: "send_message_to", args: { target_agent_run_id: id, content: "Check the body too." } }] }),
            () => ({ text: "Sent." }),
          ]);
          ask(`CASE:${tag} Send the next request.`);
          const failed = await until(() => own!.frames.find(row => row.type === "TURN_FAILED")?.payload, "task copy TURN_FAILED", 45_000);
          const read = () => readProposal(root, id, failed.turn_id);
          const first = await read();
          evidence[tag] = { enclosing, root, id, failed, first };
          expect(first, JSON.stringify(first)).toMatchObject({ status: mode === "limit" ? "ASKING" : "READY", proposedBy: "agent_history",
            proposal: { runtimeKind: "autobyteus", llmModelIdentifier: autobyteusModel } });
          if (mode === "limit") {
            const event = await until(() => proposalEvents(own!, id).find(e => e.status === "ready"), "task copy event", 50_000);
            expect(event).toMatchObject({ turnId: failed.turn_id, proposedBy: "model_router", revision: proposalCycle(proposalEvents(own!, id)).revision });
          }
          const ready = await read();
          evidence[tag] = { enclosing, root, id, failed, first, ready };
          expect(ready).toMatchObject({ proposedBy: mode === "limit" ? "model_router" : "agent_history", routerFailure: null });
          expect(await usageRequests()).toHaveLength(mode === "limit" ? 1 : 0);
        } finally {
          own?.close();
          manager.close();
          model.router = null;
          await session.gql("mutation{setModelRoutingAutoApprove(enabled:true)}");
        }
      }, 180_000);
    }
  }

  it("UL-19 application-owned run: even with auto-approve, store the proposal and do not switch", async () => {
    const open = await probeApplication(CONFIGURATION_PROBE_APPLICATION_ID, CODEX, CODEX_MODEL);
    await node.setCodex("limit");
    const from = { runtimeKind: CODEX, llmModelIdentifier: CODEX_MODEL };
    try {
      let agentDefinitionId = "";
      const includeCap = process.env.RUN_ROUTING_WINDOW_E2E === "1";
      for (const kind of ["agent", "team", ...(includeCap ? ["cap"] : []), "off"]) {
        const cap = kind === "cap";
        if (cap) await setMinutes(10);
        const team = kind === "team";
        const enabled = kind !== "off";
        if (!enabled) {
          await session.gql("mutation{setModelRoutingEnabled(enabled:false)}");
          // Starting on Codex again also switches this application's earlier conversations back (autobyteus-98), so the
          // history case needs prior work of this agent outside them.
          await history(agentDefinitionId, "UL-19H");
        }
        let answerAt = 0;
        model.router = (request, requestId) => {
          const reply = scriptedProposal(request, requestId);
          if (!request.toolResults.length && !team) {
            reply.delayMs = cap ? 92_000 : 25_000;
            if (cap) {
              // Distinguish the eventual choice from this agent's earlier native switch.
              Object.assign(reply.toolCalls![0]!.args.choices[0], { runtime: "antigravity_cli", model: "gemini-3.8-flash-low" });
            }
            answerAt = Date.now() + reply.delayMs;
          }
          return reply;
        };
        const previousRequests = await usageRequests();
        const { bindingId, root, agentRunId, turnId, failure, read, api, view } = await open(team, "CASE:UL-19 Write the report.");
        const first = await read();
        const tag = "UL-19-" + kind;
        const observation: Json = { bindingId, root, agentRunId, turnId, first };
        evidence[tag] = observation;
        expect(first.status).toBe(enabled ? "ASKING" : "READY");
        if (kind === "agent") {
          expect(await node.metadata(agentRunId)).toMatchObject({ runtimeKind: CODEX });
          agentDefinitionId = (await node.metadata(agentRunId)).agentDefinitionId;
        }
        if (enabled) {
          observation.failedAt = Date.now();
          if (!team) await until(() => answerAt > 0, "router turn started");
          const opened = await read();
          expect(opened.status).toBe("ASKING");
          expect(opened.askMsLeft).toBeGreaterThan(0);
          if (cap) await wait(Math.max(0, observation.failedAt + 20_000 - Date.now()));
          else if (!team) {
            await setMinutes(20);
            observation.afterEdit = await read();
            expect(observation.afterEdit.status).toBe("ASKING");
            expect(observation.afterEdit).toEqual({ ...opened, askMsLeft: expect.any(Number) });
            expect(observation.afterEdit.askMsLeft).toBeLessThanOrEqual(opened.askMsLeft);
            await wait(Math.max(0, observation.failedAt + 10_000 - Date.now()));
          }
        }
        const startedAt = Date.now();
        const options = await api("/switch-options", { turn: failure.turnId });
        const settledAt = Date.now();
        const ready = await read();
        Object.assign(observation, { startedAt, settledAt, suggested: options.suggested, ready });
        if (cap) {
          const waited = settledAt - startedAt;
          Object.assign(observation, { openedMs: startedAt - observation.failedAt, waited, interim: ready });
          expect(waited).toBeGreaterThanOrEqual(59_900);
          expect(waited).toBeLessThan(65_000);
          expect(ready).toMatchObject({ status: "ASKING", proposedBy: "agent_history" });
          expect(options.suggested).toEqual(ready.proposal);
          expect(settledAt).toBeLessThan(answerAt);
          const later = await until(async () => {
            const row = await read();
            return row.status === "READY" ? row : null;
          }, "late application proposal");
          const reopened = await api("/switch-options", { turn: failure.turnId });
          Object.assign(observation, { ready: later, reopened: reopened.suggested });
          expect(later).toMatchObject({ proposedBy: "model_router", proposal: { runtimeKind: "antigravity_cli" } });
          expect(later.proposal).not.toEqual(ready.proposal);
          expect(reopened.suggested).toEqual(later.proposal);
          expect(await usageRequests()).toHaveLength(previousRequests.length + 1);
          continue;
        }
        if (kind === "agent") {
          Object.assign(observation, { answerAt, openedMs: startedAt - observation.failedAt, settledMs: settledAt - observation.failedAt });
          expect(startedAt).toBeLessThan(answerAt);
          expect(settledAt).toBeGreaterThanOrEqual(answerAt);
          expect(observation.settledMs).toBeLessThan(60_000);
        }
        expect(ready.status).toBe("READY");
        expect(ready.askMsLeft).toBeNull();
        if (enabled) expect(ready.revision).toBeGreaterThan(first.revision);
        else expect(ready).toEqual(first);
        if (enabled) expect(ready).toMatchObject({ proposedBy: "model_router",
          proposal: { runtimeKind: "autobyteus", llmModelIdentifier: autobyteusModel, llmConfig: {} } });
        else expect(ready.proposedBy).toBe("agent_history");
        expect(options.suggested).toEqual(ready.proposal);
        expect((await view()).model).toMatchObject(from);
        const recorded = await usageRequests();
        expect(recorded).toHaveLength(previousRequests.length + Number(enabled));
        if (enabled) expect(recorded[0]).toMatchObject({ outcome: "answered", choices: [ready.proposal] });

        const command = (to: Json) => api("/model", {}, { from, to, turnId: failure.turnId });
        expect(await command({ ...options.suggested, llmModelIdentifier: "not-an-offered-model" })).toMatchObject({ outcome: "REFUSED" });
        expect(await usageRequests()).toEqual(recorded);
        // The member's human chooses a different, offered runtime. The agent's human takes the proposal.
        const to = team ? { runtimeKind: "antigravity_cli", llmModelIdentifier: "gemini-3.8-flash-low", llmConfig: {} } : options.suggested;
        expect(options.models).toContainEqual(expect.objectContaining({ runtimeKind: to.runtimeKind, llmModelIdentifier: to.llmModelIdentifier }));
        expect(await command(to)).toMatchObject({ outcome: "SWITCHED" });
        expect((await view()).model).toMatchObject({ runtimeKind: to.runtimeKind, llmModelIdentifier: to.llmModelIdentifier });
        const records = await usageRequests();
        Object.assign(observation, { records, to });
        expect(records).toEqual(recorded);
        if (!team) {
          expect(await api("/reopen", {}, {})).toMatchObject({ status: "ATTACHED" });
          expect(await api("/continue", {}, { turnId: failure.turnId })).toMatchObject({ outcome: "ACCEPTED" });
          await until(async () => ((await view()).entries as Json[]).some(row => row.kind === "AGENT_TEXT"), "continued application turn");
          expect(await usageRequests()).toEqual(recorded);
        }
      }
    } finally {
      model.router = null;
      await setMinutes(10);
      await session.gql("mutation{setModelRoutingEnabled(enabled:true)}");
    }
  }, 300_000);

  const burstTeam = async (names: string[]) => {
    const nodes = [];
    for (const memberName of names) {
      const ref = await definition("burst-" + memberName);
      await history(ref, "UL-22H-" + memberName);
      nodes.push({ memberName, ref, refScope: "SHARED" });
    }
    const teamDefinitionId = (await session.gql('mutation($i:CreateAgentTeamDefinitionInput!){createAgentTeamDefinition(input:$i){id}}',
      { i: { name: "burst-" + randomUUID().slice(0, 6), description: "Burst", instructions: "Review.", coordinatorMemberName: "lead", nodes } }))
      .createAgentTeamDefinition.id;
    const launch = { runtimeKind: CODEX, llmModelIdentifier: CODEX_MODEL, autoExecuteTools: true, workspaceRootPath: node.workspace };
    const created = (await session.gql('mutation($i:CreateAgentTeamRunInput!){createAgentTeamRun(input:$i){success message teamRunId}}',
      { i: { teamDefinitionId, teamConfigs: [{ teamAddress: "/", ...launch }], memberConfigs: nodes.map(({ memberName, ref }) =>
        ({ memberAddress: "/" + memberName, agentDefinitionId: ref, ...launch })) } })).createAgentTeamRun;
    expect(created.success, created.message).toBe(true);
    const runId = created.teamRunId as string;
    const ids = (await node.tree(runId)).rootTeam.members.map((member: Json) => member.agentRunId) as string[];
    expect(ids).toHaveLength(names.length);
    return { runId, ids, leadDefinition: nodes[0]!.ref };
  };

  it("UL-22 three Team failures share one busy router but have individual deadlines (V22)", async () => {
    const { runId, ids } = await burstTeam(["lead", "helper", "editor"]);
    await session.gql('mutation($m:String!){setModelRouterLaunch(runtimeKind:"autobyteus",llmModelIdentifier:$m)}', { m: autobyteusModel });
    await setMinutes(1);
    await session.gql("mutation{setModelRoutingAutoApprove(enabled:false)}");
    await node.setCodex("limit");
    const stream = await openStream(session, "agent-team", runId);
    let posts = 0;
    model.router = () => { posts++; return { delayMs: 61_000, text: "No decision." }; };
    try {
      const events = await watchTeam(runId, ids);
      ids.forEach(id => stream.send(id, "CASE:UL-22 Review."));
      const proposals = await until(() => {
        const rows = ids.flatMap(events).filter(row => row.status === "ready");
        return rows.length >= 3 ? rows : null;
      }, "three ready events", 65_000);
      const traces = (await fs.readdir(path.join(node.root, "memory"), { recursive: true, withFileTypes: true }))
        .filter(entry => entry.name === "raw_traces_active.jsonl").map(entry => path.join(entry.parentPath, entry.name));
      const observations = await Promise.all(proposals.map(async row => {
        const file = traces.find(file => file.includes(row.agentRunId))!;
        const failure = (await jsonLines(file)).reverse().find(trace => trace.trace_type === "turn_failure" && trace.turn_id === row.turnId)!;
        const reading = await readProposal({ kind: "agent_team", runId }, row.agentRunId, row.turnId);
        return { row, elapsedMs: Date.parse(row.at) - failure.ts * 1000, reading };
      }));
      await wait(8_000); // First turn ends. Expired queue entries must not reach the provider then.
      evidence["UL-22"] = { observations, posts };
      expect(posts).toBe(1);
      expect(proposals.map(row => row.agentRunId).sort()).toEqual([...ids].sort());
      const failures = ["BUSY", "BUSY", "TIME_LIMIT"];
      expect(proposals.map(row => row.routerFailure.code).sort()).toEqual(failures);
      expect((await usageRequests()).map(row => row.outcomeReason.code).sort()).toEqual(failures);
      for (const { row, elapsedMs, reading } of observations) {
        expect(elapsedMs).toBeGreaterThanOrEqual(54_999); // 1 ms timestamp resolution
        expect(elapsedMs).toBeLessThan(60_000);
        expect(reading).toMatchObject({ status: "READY", proposedBy: "agent_history", routerFailure: row.routerFailure,
          proposal: { runtimeKind: "autobyteus", llmModelIdentifier: autobyteusModel } });
        expect(row.revision).toBe(proposalCycle(events(row.agentRunId)).revision);
      }
    } finally {
      stream.close();
      model.router = null;
      await setMinutes(10);
      await session.gql("mutation{setModelRoutingAutoApprove(enabled:true)}");
    }
  }, 180_000);

  // V37: real Team, failure timestamps, queue, router agent and subscriptions. Only the provider's thinking time is scripted.
  for (const minutes of [10, 3]) {
    const label = minutes === 10 ? "UL-25" : "UL-26";
    it.skipIf(process.env.RUN_ROUTING_WINDOW_E2E !== "1")(label + " two Team limits share one router at " + minutes + " minutes", async () => {
      const { runId, ids } = await burstTeam(["lead", "editor"]);
      await session.gql('mutation($m:String!){setModelRouterLaunch(runtimeKind:"autobyteus",llmModelIdentifier:$m)}', { m: autobyteusModel });
      await session.gql("mutation{setModelRoutingAutoApprove(enabled:false)}");
      if (minutes !== 10) await setMinutes(minutes);
      expect((await session.gql("{modelRoutingStatus}")).modelRoutingStatus.timeLimitMinutes).toBe(minutes);
      await node.setCodex("limit");
      const stream = await openStream(session, "agent-team", runId);
      const posts: Array<{ at: number; remaining: number }> = [];
      const observed: Json = { posts, minutes };
      evidence[label] = observed;
      model.router = (request, requestId) => {
        if (request.toolResults.length) return { text: "Done." };
        posts.push({ at: request.at, remaining: budgetOf(request.lastUser) });
        const delayMs = posts.length > 1 ? 0 : minutes === 10 ? 360_000 : 182_000;
        return { ...scriptedProposal(request, requestId), delayMs };
      };
      try {
        const events = await watchTeam(runId, ids);
        ids.forEach(id => stream.send(id, "CASE:" + label + " Write a newsletter."));
        const read = async () => ids.map(events);
        const opening = await until(async () => {
          const rows = await read();
          return rows.every(lines => lines.length) ? rows.map(lines => lines[0]!) : null;
        }, "both asking lines");
        observed.opening = opening;
        const card = (row: Json) => readProposal({ kind: "agent_team", runId }, row.agentRunId, row.turnId);
        for (const row of opening) {
          expect(row.status).toBe("asking");
          expect((await card(row)).status).toBe("ASKING");
        }
        // The socket collects the events throughout the provider turn.
        await wait(minutes === 10 ? 353_000 : 170_000);
        const settled = await until(async () => {
          const rows = await read();
          return rows.every(lines => lines.at(-1)?.status === "ready") ? rows.map(lines => lines.at(-1)!) : null;
        }, "both decisions", 60_000);
        observed.settled = settled;
        if (minutes === 3) await wait(12_000); // A late answer must not cause another post or a second decision.
        for (const row of settled) {
          expect(await card(row)).toMatchObject({ status: "READY", proposedBy: minutes === 10 ? "model_router" : "agent_history" });
          expect(proposalCycle(events(row.agentRunId)).revision).toBe(row.revision);
          expect(await usageRequests()).toHaveLength(2);
        }
        if (minutes === 10) {
          expect(posts).toHaveLength(2);
          expect(posts[1]!.at - posts[0]!.at).toBeGreaterThanOrEqual(359_999);
          expect(posts[1]!.remaining).toBeGreaterThan(200);
          expect(posts[1]!.remaining).toBeLessThan(245);
        } else {
          expect(posts).toHaveLength(1);
          expect(settled.map(row => row.routerFailure.code).sort()).toEqual(["BUSY", "TIME_LIMIT"]);
        }
      } finally {
        stream.close();
        model.router = null;
        await setMinutes(10);
        await session.gql("mutation{setModelRoutingAutoApprove(enabled:true)}");
      }
    }, 520_000);
  }

  // Two real open failures. Hold the provider until the second request has joined the queue.
  for (const [label, action] of [["UL-27", "continue"], ["UL-28", "disable"], ["UL-29", "replace"], ["UL-32", "stop"]] as const) {
    it(label + " posted and queued usage-limit requests: " + action, async () => {
      await session.gql('mutation($m:String!){setModelRouterLaunch(runtimeKind:"autobyteus",llmModelIdentifier:$m)}', { m: autobyteusModel });
      await session.gql("mutation{setModelRoutingAutoApprove(enabled:false)}");
      await node.setCodex("limit");
      const ids: string[] = [];
      const streams: Awaited<ReturnType<typeof openStream>>[] = [];
      const posts: number[] = [];
      model.router = (request, requestId) => {
        if (request.toolResults.length) return { text: "Done." };
        posts.push(Date.now());
        return { ...scriptedProposal(request, requestId), delayMs: 16_000 };
      };
      try {
        for (const name of ["busy", "waiting"]) {
          const ref = await definition(label + "-" + name);
          await history(ref, label + "-" + name);
          ids.push(await agentRun(ref, CODEX, CODEX_MODEL));
        }
        for (const id of ids) {
          const stream = await openStream(session, "agent", id);
          streams.push(stream);
          stream.send(id, "CASE:" + label + " Write a greeting.");
          await until(() => proposalEvents(stream, id)[0]?.status === "asking", "opened proposal");
          await until(() => posts.length === 1, "only the first turn was posted");
        }
        const queued = ids[1]!;
        await wait(800);
        const turnId = proposalEvents(streams[1]!, queued)[0]!.turnId;
        const view = await readProposal({ kind: "agent", runId: queued }, queued, turnId);
        expect(view.status).toBe("ASKING");
        if (action === "continue") {
          streams[1]!.socket.send(JSON.stringify({ type: "CONTINUE_TURN", payload: { turn_id: turnId, switch_to: {
            runtime_kind: view.proposal.runtimeKind, llm_model_identifier: view.proposal.llmModelIdentifier, llm_config: view.proposal.llmConfig } } }));
          const result = await until(() => streams[1]!.frames.find(row => row.type === "CONTINUE_TURN_RESULT")?.payload, "early tap");
          expect(result.outcome).toBe("accepted");
          expect(proposalEvents(streams[0]!, ids[0]!).at(-1)?.status).toBe("asking");
        } else if (action === "stop") {
          const id = (await session.gql("{modelRoutingStatus}")).modelRoutingStatus.agentRunId;
          expect(id).toBeTruthy();
          const result = await session.gql("mutation($id:String!){terminateAgentRun(agentRunId:$id){success}}", { id });
          expect(result.terminateAgentRun.success).toBe(true);
        } else if (action === "disable") {
          await session.gql("mutation{setModelRoutingEnabled(enabled:false)}");
        } else {
          await session.gql('mutation($m:String!){setModelRouterLaunch(runtimeKind:"antigravity_cli",llmModelIdentifier:$m)}', { m: AGY_LIMITED_MODEL });
        }
        const lines = async () => ids.map((id, i) => proposalEvents(streams[i]!, id));
        const expected = action === "continue" ? 1 : 2;
        await until(async () => (await lines()).filter(rows => rows.at(-1)?.status === "ready").length === expected,
          "settled still-open failures", action === "continue" ? 30_000 : 10_000);
        await wait(Math.max(0, posts[0]! + 20_000 - Date.now()));
        const states = await lines();
        const records = await usageRequests();
        expect(records).toHaveLength(2);
        evidence[label] = { action, posts, states, records };
        expect(posts).toHaveLength(1);
        if (action === "continue") {
          expect(states[0]!.at(-1)).toMatchObject({ status: "ready", proposedBy: "model_router" });
          expect(states[1]!.map(row => row.status)).toEqual(["asking"]);
          expect(records.map(r => r.outcomeReason?.code ?? r.outcome).sort()).toEqual(["NO_LONGER_NEEDED", "answered"]);
        } else {
          const code = action === "stop" ? "STOPPED" : action === "disable" ? "TURNED_OFF" : "ROUTER_CHANGED";
          for (const row of records) expect(row).toMatchObject({ outcome: action === "stop" ? "failed" : "cancelled",
            outcomeReason: { code }, choices: [] });
          for (const rows of states) {
            expect(rows).toHaveLength(2);
            expect(rows[1]).toMatchObject({ status: "ready", proposedBy: "agent_history",
              routerFailure: action === "stop" ? { code } : null });
          }
        }
      } finally {
        for (const stream of streams) stream.close();
        model.router = null;
        await session.gql("mutation{setModelRoutingEnabled(enabled:true)}");
        await session.gql("mutation{setModelRoutingAutoApprove(enabled:true)}");
      }
    }, 140_000);
  }

  it("UL-21 AC-028 two restarts while asking: history only, no stale proposal or failure, then continue", async () => {
    await session.gql('mutation($m:String!){setModelRouterLaunch(runtimeKind:"autobyteus",llmModelIdentifier:$m)}', { m: autobyteusModel });
    await setMinutes(10);
    await session.gql("mutation{setModelRoutingAutoApprove(enabled:false)}");
    let received = false;
    model.router = () => { received = true; return { delayMs: 61_000, text: "No choice." }; };
    const analyst = await definition("analyst");
    await history(analyst, "UL-21H");
    await node.setCodex("limit");
    const runId = await agentRun(analyst, CODEX, CODEX_MODEL);
    const stream = await openStream(session, "agent", runId);
    let restored: Awaited<ReturnType<typeof openStream>> | undefined;
    try {
      stream.send(runId, "CASE:UL-21 Prepare the report.");
      const failed = await until(() => stream.frames.find(row => row.type === "TURN_FAILED")?.payload, "failed turn");
      const read = () => readProposal({ kind: "agent", runId }, runId, failed.turn_id);
      await until(() => received, "router still working", 30_000);
      const first = await read();
      expect(first).toMatchObject({ status: "ASKING", proposedBy: "agent_history" });
      const opening = proposalEvents(stream, runId);
      expect(opening.map(line => line.status)).toEqual(["asking"]);
      // Simulate process loss after opening, before settlement, only on the owned disposable child.
      const exited = once(session.child, "exit");
      session.child.kill("SIGKILL");
      await exited;
      session = await node.start();
      const during = await read();
      const elapsedMs = Date.now() - Date.parse(failed.occurred_at);
      expect(first.revision).toBe(opening[0]!.revision);
      expect(first.askMsLeft).toBeGreaterThan(0);
      expect(during.revision).toBeGreaterThan(first.revision);
      expect(during).toMatchObject({ askMsLeft: null, status: "READY", proposedBy: "agent_history", routerFailure: null, proposal: first.proposal });
      await node.stop(session);
      session = await node.start();
      const restarted = await read();
      expect(restarted.revision).toBeGreaterThan(during.revision);
      expect(restarted).toEqual({ ...during, revision: restarted.revision });
      restored = await openStream(session, "agent", runId);
      const snapshot = await until(() => restored!.frames.find(row => row.type === "AGENT_STREAM_SNAPSHOT")?.payload, "restored snapshot");
      const reloaded = (snapshot.frames as Frame[]).find(row => row.type === "TURN_FAILED")?.payload;
      expect(reloaded?.turn_id).toBe(failed.turn_id);
      const ready = await read();
      expect(ready).toEqual(restarted);
      const readyMs = Date.now() - Date.parse(failed.occurred_at);
      restored.socket.send(JSON.stringify({ type: "CONTINUE_TURN", payload: { turn_id: failed.turn_id, switch_to: {
        runtime_kind: ready.proposal.runtimeKind, llm_model_identifier: ready.proposal.llmModelIdentifier, llm_config: ready.proposal.llmConfig } } }));
      const result = await until(() => restored!.frames.find(row => row.type === "CONTINUE_TURN_RESULT")?.payload, "continued");
      expect(result).toMatchObject({ outcome: "accepted" });
      evidence["UL-21"] = { runId, first, opening, during, elapsedMs, ready, readyMs, result };
      expect(await usageRequests()).toEqual([]);
      expect(await node.metadata(runId)).toMatchObject({ runtimeKind: ready.proposal.runtimeKind });
    } finally {
      stream.close();
      restored?.close();
      model.router = null;
      await session.gql("mutation{setModelRoutingAutoApprove(enabled:true)}");
    }
  }, 180_000);


  const budgetOf = (request: string) => {
    expect(request).toContain("Use your answer-runtime-request skill.");
    expect(request).toContain("First read your saved routing knowledge as instructed.");
    expect(request).toContain("Then call list_available_agent_runtimes for this node");
    expect(request).toContain("The full list omits settings.");
    expect(request).not.toContain("knowledge.md");
    expect(request).not.toMatch(/Usable now|also blocked|Delegated from|no settings:|reasoning_effort/i);
    expect(request).not.toMatch(/Its launches in|Its earlier switches|task kinds used|chosen by the person/i);
    const time = request.split("\n")[0]!.match(/Answer within (?:(\d+) minutes?)? ?(?:(\d+) seconds?)?\.$/);
    expect(time, "time left at dispatch").not.toBeNull();
    return Number(time![1] ?? 0) * 60 + Number(time![2] ?? 0);
  };

  // DEC-032. Use completed tool replies, not the presence of the tool name in the instructions.
  const discovery = (calls: Json[], launch: Json) => calls.flatMap((row, index) => {
    if (!/list_available_agent_runtimes$/.test(row.toolName)) return [];
    const result = typeof row.toolResult === "string" && row.toolStatus === "success" ? JSON.parse(row.toolResult) : row.toolResult;
    const listed = (result?.agentRuntimes ?? []).flatMap((r: Json) =>
      [...(r.models ?? []), ...(r.providers ?? []).flatMap((p: Json) => p.models ?? [])]);
    const chosen = listed.find((m: Json) => m.id === launch.llmModelIdentifier);
    const limited = listed.find((m: Json) => m.id === CODEX_MODEL);
    return [{ index, status: row.toolStatus, runtime: row.toolArgs?.runtime ?? null,
      modelReturned: Boolean(chosen), limitModelReturned: Boolean(limited),
      hasExhausted: Boolean(limited && "exhausted" in limited), blocked: limited?.blocked?.until ?? null,
      settingsReturned: (chosen?.settings ?? []).map((s: Json) => s.name) }];
  });
  const checkDiscovery = async (reads: ReturnType<typeof discovery>, launch: Json, proposed: number, after: number) => {
    const succeeded = reads.filter(r => r.status === "success" && r.index < proposed);
    const full = succeeded.find(r => !r.runtime && r.limitModelReturned);
    expect(full, "read the node report before proposing").toBeDefined();
    expect(full!.index, "read the file before listing").toBeGreaterThan(after);
    // Inspect the model catalog independently: an empty choice does not mean the model has no settings.
    const { providerModelCatalogSnapshots } = await session.gql(
      "query($r:String!){providerModelCatalogSnapshots(runtimeKind:$r){llmModels{modelIdentifier configSchema}}}", { r: launch.runtimeKind });
    const model = providerModelCatalogSnapshots.flatMap((s: Json) => s.llmModels)
      .find((m: Json) => m.modelIdentifier === launch.llmModelIdentifier);
    expect(model, "selected model in the live catalog").toBeDefined();
    const settings = Object.keys(model.configSchema?.properties ?? {});
    if (!settings.length) return;
    const focused = succeeded.find(r => r.runtime === launch.runtimeKind && r.modelReturned);
    expect(focused, "read the selected runtime's models before proposing").toBeDefined();
    expect(focused!.index).toBeGreaterThan(full!.index);
    expect(focused!.settingsReturned).toEqual(expect.arrayContaining(settings));
  };

  const knowledge = "model-routing-knowledge.md";
  const knowledgeFile = () => path.join(node.root, "memory", "semantic", "autobyteus-model-router", knowledge);
  const readKnowledge = () => fs.readFile(knowledgeFile(), "utf8").catch((error: NodeJS.ErrnoException) => {
    if (error.code === "ENOENT") return "";
    throw error;
  });
  const turn = async (id: string, text: string) => {
    const stream = await openStream(session, "agent", id);
    try {
      const before = (await conversation(id)).length;
      stream.send(id, text);
      const ended = await until(() => stream.frames.find(row => ["TURN_COMPLETED", "TURN_FAILED", "ERROR"].includes(row.type)),
        "synthetic journal or router turn", 120_000);
      expect(ended.type).toBe("TURN_COMPLETED");
      return await until(async () => {
        const rows = (await conversation(id)).slice(before);
        return rows.some(row => row.role === "assistant") ? rows : null;
      }, "stored conversation");
    } finally { stream.close(); }
  };

  const seedJournal = async (definitionId: string, seen: Json) => {
    const topic = "Marigold";
    const earlier = await agentRun(definitionId, "autobyteus", autobyteusModel);
    await turn(earlier, topic + " newsletter: Codex hit its usage limit. The writer switched to Claude Sonnet; the editor accepted the revised copy.");
    expect((await session.gql("mutation{startMemoryIndexing}")).startMemoryIndexing).toBe(true);
    await until(async () => {
      seen.index = (await session.gql("{memoryIndexStatus{state textIndexHasContent}}")).memoryIndexStatus;
      return seen.index.textIndexHasContent;
    }, "test journal text indexed", 120_000);
    await until(async () => (await session.gql("query($q:String!){memorySearch(query:$q,limit:10){results{runId}}}", { q: topic }))
      .memorySearch.results.some((row: Json) => row.runId === earlier), "earlier run searchable", 90_000);
    return earlier;
  };

  // DEC-033: fail closed if the configured SDK alias does not actually resolve to Sonnet 5.5.
  const openSonnet = async (seen: Json, effort?: "medium"): Promise<string> => {
    const snapshots = (await session.gql('query{providerModelCatalogSnapshots(runtimeKind:"claude_agent_sdk"){llmModels{modelIdentifier canonicalName}}}'))
      .providerModelCatalogSnapshots as Json[];
    const model = snapshots.flatMap(row => row.llmModels).find(row => row.canonicalName === "claude-sonnet-5-5");
    expect(model, "DEC-033 requires Claude Sonnet 5.5").toBeDefined();
    seen.routerModel = model.modelIdentifier;
    seen.canonicalName = model.canonicalName;
    const status = (await session.gql('mutation($m:String!,$c:JSON){setModelRouterLaunch(runtimeKind:"claude_agent_sdk",llmModelIdentifier:$m,llmConfig:$c)}',
      { m: model.modelIdentifier, c: effort ? { reasoning_effort: effort } : null })).setModelRouterLaunch;
    expect(status).toMatchObject({ enabled: true, active: true });
    return (await session.gql("mutation{openModelRouterAgent}")).openModelRouterAgent as string;
  };

  // V32 runs alone on an empty test-owned node. The journal and every actor are synthetic.
  const proposedChoice = (row: Json) => {
    if (!/propose_runtime_and_model$/.test(row.toolName) || row.toolStatus !== "success") return undefined;
    const { runtime, model, settings, reason } = row.toolArgs.choices[0];
    return { runtime, model, settings, reason };
  };

  // SR-034: Claude can invoke a configured skill or read its SKILL.md.
  // Keep the observed order without saving file paths or tool responses.
  const openedSkill = (row: Json) => {
    if (row.toolStatus !== "success") return null;
    const args = row.toolArgs;
    for (const name of ["answer-runtime-request", "learn-routing-knowledge"]) {
      if (/skill$/i.test(row.toolName) && args?.skill?.split(":").pop() === name) return name;
      if (!/read|bash/i.test(row.toolName)) continue;
      const source = args?.file_path ?? args?.path ?? args?.command;
      if (typeof source === "string" && source.includes(name + "/SKILL.md")) return name;
    }
    return null;
  };

  it.skipIf(!LIVE_ROUTER)("UL-23 live router records and explains a journal lesson, then reads it before proposing (V32)", async () => {
    const seen: Json = { acceptance: "instruction-based" };
    evidence["UL-23"] = seen;
    const earlier = await seedJournal(await definition("newsletter"), seen);
    const teacher = await openSonnet(seen);
    const installed = await fs.readFile(path.join(node.root, "agents", "autobyteus-model-router", "agent.md"), "utf8");
    seen.templateInstalled = installed === await fs.readFile(path.join(SERVER_DIR, "src/built-in-agents/templates/model-router/agent.md"), "utf8");
    expect(seen.templateInstalled).toBe(true);
    for (const skill of ["answer-runtime-request", "learn-routing-knowledge"]) {
      const installedSkill = await fs.readFile(path.join(node.root, "agents", "autobyteus-model-router", "skills", skill, "SKILL.md"), "utf8");
      expect(installedSkill, `the ${skill} skill is installed`).toBe(await fs.readFile(path.join(SERVER_DIR, "src/built-in-agents/templates/model-router/skills", skill, "SKILL.md"), "utf8"));
    }
    seen.initialBytes = Buffer.byteLength(await readKnowledge());
    expect(seen.initialBytes).toBe(0);
    const steps = await turn(teacher, "Please learn from earlier work in this node's work journals about the Marigold newsletter. "
      + "What runtime switch worked? Give me a brief summary. Use only this disposable node's journal and your semantic memory; no web or shell.");
    const reply = steps.filter(row => row.role === "assistant").map(row => row.content).join(" ");
    seen.steps = steps.filter(row => row.kind === "tool_call")
      .map(row => ({ name: row.toolName, status: row.toolStatus, skill: openedSkill(row) }));
    seen.summary = reply;
    const saved = await readKnowledge();
    seen.saved = { bytes: Buffer.byteLength(saved), topic: /marigold/i.test(saved), sonnet: /sonnet/i.test(saved) };
    seen.foundEarlier = steps.some(row => row.kind === "tool_call" && /search_memory$/.test(row.toolName) && row.toolStatus === "success"
      && JSON.stringify(row.toolResult).includes(earlier));
    expect(seen.foundEarlier).toBe(true);
    expect(saved).toMatch(/sonnet/i);
    expect(saved).toMatch(/marigold/i);
    // DEC-026: one response, no confirmation turn. Inspect the summary in each receipt for the actual lesson.
    expect(reply).toMatch(/sonnet/i);
    // A new conversation cannot get the lesson from the teacher's chat.
    // 874: launch edits keep the conversation. Archive the synthetic teacher, not its semantic memory.
    const stop = await session.gql("mutation($id:String!){terminateAgentRun(agentRunId:$id){success}}", { id: teacher });
    expect(stop.terminateAgentRun.success).toBe(true);
    const archive = await session.gql("mutation($id:String!){archiveStoredRun(runId:$id){success}}", { id: teacher });
    expect(archive.archiveStoredRun.success).toBe(true);
    const reader = await openSonnet(seen, "medium");
    expect(await readKnowledge()).toBe(saved);
    expect(reader).not.toBe(teacher);
    seen.newConversation = true;
    const watch = await openStream(session, "agent", reader);
    await node.setCodex("limit");
    const id = await agentRun(await definition("marigold-newsletter-writer"), CODEX, CODEX_MODEL);
    const stream = await openStream(session, "agent", id);
    try {
      stream.send(id, "Write this week's Marigold newsletter.");
      const answer = await oneUsage(undefined, 630_000);
      const record = expectedNotice(answer, "model_router");
      seen.requestRecord = answer;
      await checkNotice("UL-23", id, stream, record);
      const ended = await until(() => watch.frames.find(row => ["TURN_COMPLETED", "TURN_FAILED", "ERROR"].includes(row.type)),
        "reader finished processing the runtime request", 90_000);
      seen.ended = ended.type;
      expect(ended.type).toBe("TURN_COMPLETED");
      const rows = await until(async () => {
        const entries = await conversation(reader);
        return entries.some(row => /propose_runtime_and_model$/.test(row.toolName) && row.toolStatus === "success") ? entries : null;
      }, "stored proposal from fresh router");
      const request = rows.find(row => row.kind === "system_task_notification" && /^Runtime request rq_/.test(row.content ?? ""))?.content;
      seen.runtimeRequest = Boolean(request);
      seen.remainingSeconds = budgetOf(request ?? "");
      expect(seen.remainingSeconds).toBeGreaterThan(0);
      expect(seen.remainingSeconds).toBeLessThanOrEqual(595);
      const calls = rows.filter(row => row.kind === "tool_call");
      const trace = calls.map(row => ({
        name: row.toolName, status: row.toolStatus,
        skill: openedSkill(row), choice: proposedChoice(row),
        namedFile: JSON.stringify(row.toolArgs).includes(knowledge),
        returnedLesson: /sonnet/i.test(JSON.stringify(row.toolResult)) && /marigold/i.test(JSON.stringify(row.toolResult)),
      }));
      const read = trace.findIndex(call => call.status === "success" && call.namedFile && call.returnedLesson);
      const proposed = trace.findIndex(call => /propose_runtime_and_model$/.test(call.name));
      const reads = discovery(calls, record.to);
      seen.request = { calls: trace, read, proposed, record, reads };
      expect(seen.runtimeRequest).toBe(true);
      expect(reply, "the router says what it recorded").toMatch(
        /model-routing-knowledge\.md|\b(records?|recorded|created|saved|stored|noted|added|wrote|written|logged|updated|remembered|captured|documented|kept|committed|filed)\b/i,
      );
      expect(read, "the fresh router read the saved lesson before proposing").toBeGreaterThanOrEqual(0);
      expect(proposed).toBeGreaterThan(read);
      await checkDiscovery(reads, record.to, proposed, read);
      expect(await node.metadata(id)).toMatchObject({ launchSource: { origin: "model_router" } });
    } finally { stream.close(); watch.close(); }
  }, 1_300_000);

  // IR-015: an inline search result can contain the journal lines. A shell heredoc
  // can save the file too; require both a successful write and the actual lesson.
  const coldCall = (row: Json, earlier: string) => {
    const file = JSON.stringify(row.toolArgs).includes(knowledge);
    const result = JSON.stringify(row.toolResult);
    const changed = file && row.toolStatus === "success" && (/write|edit/i.test(row.toolName)
      || /(?:>>?|\btee\b)\s*[^\n]*model-routing-knowledge\.md/.test(row.toolArgs?.command ?? ""));
    return { name: row.toolName, status: row.toolStatus, skill: openedSkill(row), choice: proposedChoice(row),
      file, changed, source: result.includes(earlier),
      lesson: /Marigold/i.test(result) && /Sonnet/i.test(result) };
  };
  const checkCold = (calls: ReturnType<typeof coldCall>[], saved: string) => {
    // SR-034a: the knowledge read need not be tool call zero.
    const read = calls.findIndex(row => row.file && row.status === "error" && /read|bash/i.test(row.name));
    expect(read, "attempted the missing knowledge file").toBeGreaterThanOrEqual(0);
    const search = calls.findIndex(row => /search_memory$/.test(row.name) && row.status === "success");
    expect(search, "cold router searched work journals after the miss").toBeGreaterThan(read);
    const write = calls.findIndex(row => row.changed);
    const list = calls.findIndex(row => /list_available_agent_runtimes$/.test(row.name));
    const propose = calls.findIndex(row => /propose_runtime_and_model$/.test(row.name));
    // Contract §6 permits discovery during study. Preserve exact order in the receipt.
    expect(write, "merged the lesson into semantic memory before proposing").toBeGreaterThan(search);
    expect(propose).toBeGreaterThan(write);
    const matches = calls.slice(search, write);
    expect(matches.some(row => row.source), "the indexed journal was returned before recording").toBe(true);
    expect(matches.some(row => row.lesson), "matching lines inline or read separately").toBe(true);
    expect(saved).toMatch(/sonnet/i);
    return { read, search, write, list, propose, wroteBeforeList: write < list };
  };

  it.skipIf(!LIVE_ROUTER)("UL-16 live router (W2): a Model Router on Claude Agent SDK answers a runtime request from its instructions, with propose_runtime_and_model, within the budget", async () => {
    const cold: Json = {};
    evidence["UL-16-cold"] = cold;
    const routerRunId = await openSonnet(cold);
    const routerModel = cold.routerModel;
    const writer = await definition("writer");
    const earlier = await seedJournal(writer, cold);
    expect(await readKnowledge()).toBe("");
    await node.setCodex("limit");
    const runId = await agentRun(writer, CODEX, CODEX_MODEL);
    const stream = await openStream(session, "agent", runId);
    stream.send(runId, "CASE:UL-16 Write a one-line release note.");
    const answer = await oneUsage(undefined, 630_000);
    const record = expectedNotice(answer, "model_router");
    await checkNotice("UL-16", runId, stream, record);
    const routerRows = await conversation(routerRunId) ?? [];
    const stringsIn = (value: unknown): string[] => typeof value === "string" ? [value] : Array.isArray(value) ? value.flatMap(stringsIn)
      : value && typeof value === "object" ? Object.values(value).flatMap(stringsIn) : [];
    const request = stringsIn(routerRows).find((text) => /^Runtime request rq_\w+\./.test(text)) ?? "";
    const tools = routerRows.filter(row => row.kind === "tool_call");
    cold.calls = tools.map(row => coldCall(row, earlier));
    cold.saved = await readKnowledge();
    evidence["UL-16"] = { routerModel, routerRunId, runId, answer, request, routerConversation: routerRows };
    expect(request, "the router received the runtime request").toContain(`Why it needs a launch: its usage limit was reached on ${CODEX} / ${CODEX_MODEL}`);
    expect(String(record!.reason).trim(), "a one-sentence reason").not.toBe("");
    expect(Date.parse(answer.endedAt) - Date.parse(answer.openedAt)).toBeLessThan(600_000);
    const reads = discovery(tools, record!.to);
    cold.reads = reads;
    cold.remainingSeconds = budgetOf(request);
    cold.order = checkCold(cold.calls, cold.saved);
    const proposed = tools.findIndex(row => /propose_runtime_and_model$/.test(row.toolName));
    await checkDiscovery(reads, record!.to, proposed, 0);
    expect(await node.metadata(runId)).toMatchObject({ runtimeKind: record!.to.runtimeKind, llmModelIdentifier: record!.to.llmModelIdentifier,
      launchSource: expect.objectContaining({ origin: "model_router" }) });
    stream.close();
    await manualProposal("UL-16-manual", false);
    cold.following = (await conversation(routerRunId)).slice(routerRows.length)
      .filter(row => row.kind === "tool_call").map(row => coldCall(row, earlier));
  }, 1_600_000);

  // V37'' and V52'': no artificial inference delay here. UL-25/26 cover the six-minute and expiry boundaries.
  it.skipIf(!LIVE_ROUTER)("UL-31 two Team limits share a live Sonnet 5.5 router on a node with a healthy live report", async () => {
    const seen: Json = { turns: [] };
    evidence["UL-31"] = seen;
    const { runId, ids, leadDefinition } = await burstTeam(["lead", "editor"]);
    const earlier = await seedJournal(leadDefinition, seen);
    const router = await openSonnet(seen);
    await session.gql("mutation{setModelRoutingAutoApprove(enabled:false)}");
    expect(await readKnowledge()).toBe("");
    await fs.writeFile(node.codexState, JSON.stringify({ mode: "limit", reported: false }));
    const stream = await openStream(session, "agent-team", runId);
    try {
      const events = await watchTeam(runId, ids);
      ids.forEach(id => stream.send(id, "CASE:UL-31 Review the newsletter."));
      const cards = async () => ids.map(events);
      const opened = await until(async () => {
        const rows = await cards();
        return rows.every(lines => lines.length) ? rows.map(lines => lines[0]!) : null;
      }, "two openings");
      seen.opened = opened;
      const readCard = (row: Json) => readProposal({ kind: "agent_team", runId }, row.agentRunId, row.turnId);
      for (const row of opened) expect((await readCard(row)).status).toBe("ASKING");
      const ready = await until(async () => {
        const rows = await cards();
        return rows.every(lines => lines.at(-1)?.status === "ready") ? rows.map(lines => lines.at(-1)!) : null;
      }, "two live decisions", 630_000);
      seen.ready = ready;
      for (const row of ready) {
        expect(await readCard(row)).toMatchObject({ status: "READY", proposedBy: "model_router", routerFailure: null });
        expect(row.revision).toBe(proposalCycle(events(row.agentRunId)).revision);
      }
      const rows = await conversation(router);
      const offsets = rows.flatMap((r: Json, i: number) =>
        r.kind === "system_task_notification" && /^Runtime request rq_/.test(r.content ?? "") ? [i] : []);
      expect(offsets).toHaveLength(2);
      for (const [i, offset] of offsets.entries()) {
        const calls = rows.slice(offset + 1, offsets[i+1]).filter((r: Json) => r.kind === "tool_call");
        const proposed = calls.findIndex((r: Json) => /propose_runtime_and_model$/.test(r.toolName) && r.toolStatus === "success");
        const answer = calls[proposed]!.toolArgs.choices[0];
        const target = { runtimeKind: answer.runtime, llmModelIdentifier: answer.model };
        const reads = discovery(calls, target);
        const turn = { remaining: budgetOf(rows[offset]!.content!), reads, target, proposed,
          calls: calls.map((r: Json) => coldCall(r, earlier)) };
        seen.turns.push(turn);
        expect(target.llmModelIdentifier).not.toBe(CODEX_MODEL);
        expect(reads.some(r => !r.runtime && r.limitModelReturned && !r.hasExhausted && !r.blocked)).toBe(true);
        await checkDiscovery(reads, target, proposed, i === 0 ? 0 : -1);
      }
      expect(seen.turns[1].remaining).toBeLessThan(seen.turns[0].remaining);
      seen.saved = await readKnowledge();
      seen.order = checkCold(seen.turns[0].calls, seen.saved);
    } finally { stream.close(); }
  }, 720_000);
});
