/**
 * An application's runs stay outside the node's collaboration (autobyteus-80 REQ-011, AC-015, AC-014), on BUILT nodes.
 *
 * Written before the run machinery merge (DEC-007) and run on the code before it, where the application platform's own
 * copy of the run machinery hides its runs from the node's collaboration; the same file proves the merged code keeps
 * that answer through one rule (`RunningAgents`). Each node is `dist/app.js` on a test-owned data root.
 *
 * - AOC-01 (AC-015): a user's agent's `send_message_to(target_agent_run_id)` to a WORKING member of an application's
 *   team, and to a WORKING standalone agent of the application, answers that the agent is not running
 *   (`TARGET_AGENT_RUN_NOT_ACTIVE`); neither application run receives it. Control: the same tool reaches the user's own
 *   idle run.
 * - AOC-02 (AC-015): `list_running_agents` lists the user's own working run and none of the application's runs.
 * - AOC-03 (AC-014, REQ-011): the node's busy-run record (the restart reminders' source, written every 2 s) holds the
 *   user's busy run and none of the application's busy runs; at a graceful stop the running-run record (the restart
 *   resume's source) holds the user's run's root and none of the application's.
 * - AOC-04 (AC-015, peer): a peer node's agent's `send_message_to` with `node` to a working member of an application's
 *   team on this node answers that the agent is not running there.
 *
 * Boundary: inference is scripted: an LM Studio stand-in answers the user's native agents (`NATIVE_CALL:{…}` makes the
 * model call that tool; a tool's result is answered `CALLED:<result>`; `LM_HOLD` keeps the reply open until the test
 * ends), and the application's runs use the scripted Antigravity CLI (`tests/fixtures/agy-failure-cli.mjs`; `HOLD_TURN`
 * keeps a turn working until its run ends). The application is the configuration probe package with its single agent
 * (`buildConfigurationProbePackage({ agent: true })`). No account, no key.
 *
 * Prerequisite: `pnpm -C autobyteus-server-ts build` for the current worktree. Run (in autobyteus-server-ts):
 *   env -i PATH="$PATH" HOME="$(cd "$(mktemp -d)" && pwd -P)" TMPDIR="$TMPDIR" \
 *     pnpm exec vitest run tests/e2e/applications/app-pages/application-runs-outside-collaboration.e2e.test.ts --no-watch
 * Optional: APPLICATION_COLLABORATION_E2E_EVIDENCE_DIR=<dir> keeps a JSON receipt of what each case read.
 */
import { randomBytes, randomUUID } from "node:crypto";
import fs from "node:fs";
import { createServer, type Server, type ServerResponse } from "node:http";
import os from "node:os";
import path from "node:path";
import WebSocket from "ws";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  builtServerEntry,
  removeOwnedTestRuntime,
  reserveLoopbackPort,
  startBuiltTestServer,
  testRuntimeRoot,
} from "../../../../../test-support/live-e2e/test-runtime-bootstrap.mjs";
import { buildConfigurationProbePackage, CONFIGURATION_PROBE_APPLICATION_ID } from "../../../fixtures/application-configuration/build-package.mjs";
import { pairNodes } from "../../helpers/pair-nodes.js";
import { sendE2eSendMessageCommand } from "../../helpers/websocket-command-helpers.js";
import { memoryFoldersUnder } from "../../../helpers/memory-folders-on-disk.js";

type Json = Record<string, any>;
type RunningServer = Awaited<ReturnType<typeof startBuiltTestServer>>;

const ENABLED = fs.existsSync(builtServerEntry) && process.platform !== "win32";
const AGY_CLI = path.resolve(import.meta.dirname, "../../../fixtures/agy-failure-cli.mjs");
const NATIVE = "autobyteus";
const NATIVE_KEY = "aoc-native";
const AGY = "antigravity_cli";
const AGY_MODEL = "gemini-3.8-flash-low";
const SHOW_APPLICATION_RUNS = "AUTOBYTEUS_SHOW_APPLICATION_RUNS";
const WAIT_MS = 90_000;

const receipt: Json = {};
const tempFolders: string[] = [];
const tempFolder = (label: string): string => {
  const folder = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), `aoc-${label}-`)));
  tempFolders.push(folder);
  return folder;
};
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const waitUntil = async <T>(label: string, read: () => Promise<T> | T, accept: (value: T) => boolean, timeoutMs = WAIT_MS): Promise<T> => {
  const deadline = Date.now() + timeoutMs;
  let last: T | undefined;
  while (Date.now() < deadline) {
    last = await read();
    if (accept(last)) return last;
    await sleep(250);
  }
  throw new Error(`Timed out waiting for ${label}; last value: ${JSON.stringify(last)?.slice(0, 1500)}`);
};
const textOf = (content: unknown): string => typeof content === "string" ? content
  : Array.isArray(content) ? content.map((part: Json) => part?.text ?? "").join("") : JSON.stringify(content ?? "");
const filesUnder = (dir: string): string[] => {
  const found: string[] = [];
  const walk = (current: string) => {
    let names: string[] = [];
    try { names = fs.readdirSync(current); } catch { return; }
    for (const name of names) {
      const full = path.join(current, name);
      const entry = fs.statSync(full, { throwIfNoEntry: false });
      if (entry?.isDirectory()) walk(full); else if (entry) found.push(full);
    }
  };
  walk(dir);
  return found;
};

/**
 * A stand-in for LM Studio: the model list on GET, a streamed chat completion on POST; every request body recorded. A
 * last user message with `LM_HOLD` (and no `NATIVE_CALL`) is answered only when the test ends, so its run stays busy.
 */
const startFakeLmStudio = async () => {
  const requests: Json[] = [];
  const held: ServerResponse[] = [];
  const server: Server = createServer(async (req, res) => {
    if (req.method === "GET") {
      res.setHeader("content-type", "application/json");
      res.end(JSON.stringify({ models: [{ key: NATIVE_KEY, max_context_length: 32768, loaded_instances: [{ config: { context_length: 32768 } }] }] }));
      return;
    }
    let raw = "";
    for await (const chunk of req) raw += chunk;
    const body = JSON.parse(raw) as Json;
    requests.push(body);
    const last = (body.messages as Json[]).at(-1) ?? {};
    const lastText = textOf(last.content);
    const call = last.role === "user" ? /NATIVE_CALL:(\{.*\})/s.exec(lastText) : null;
    res.writeHead(200, { "content-type": "text/event-stream" });
    if (!call && last.role === "user" && lastText.includes("LM_HOLD")) { held.push(res); return; }
    const base = { id: `aoc-${requests.length}`, object: "chat.completion.chunk", created: 1, model: body.model };
    const choices = call
      ? [{ index: 0, delta: { role: "assistant", content: null, tool_calls: [{ index: 0, id: `call_${randomUUID().slice(0, 8)}`, type: "function",
          function: { name: JSON.parse(call[1]!).name, arguments: JSON.stringify(JSON.parse(call[1]!).arguments) } }] }, finish_reason: null },
        { index: 0, delta: {}, finish_reason: "tool_calls" }]
      : [{ index: 0, delta: { role: "assistant", content: last.role === "tool" ? `CALLED:${lastText.slice(0, 600)}` : "OK" }, finish_reason: null },
        { index: 0, delta: {}, finish_reason: "stop" }];
    for (const choice of choices) res.write(`data: ${JSON.stringify({ ...base, choices: [choice] })}\n\n`);
    res.end("data: [DONE]\n\n");
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const origin = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
  return {
    origin, requests,
    /**
     * The tool results the model was asked to answer, in order, from request `from` on: a request whose last message is a
     * tool result. (Each request also repeats the conversation's earlier tool results; those are not new.)
     */
    toolResultsFrom: (from: number) => requests.slice(from).map((request) => (request.messages as Json[]).at(-1))
      .filter((message): message is Json => message?.role === "tool").map((message) => textOf(message.content)),
    close: () => {
      for (const response of held) response.destroy();
      server.closeAllConnections();
      return new Promise<void>((resolve) => server.close(() => resolve()));
    },
  };
};
type FakeModel = Awaited<ReturnType<typeof startFakeLmStudio>>;

/** One built node on its own data root and port. */
class Node {
  server!: RunningServer;
  applicationId = "";
  constructor(readonly label: string, readonly runtimeRoot: string, private readonly lm: FakeModel) {}

  get url(): string { return this.server.serverUrl; }

  async start(): Promise<void> {
    const port = await reserveLoopbackPort();
    this.server = await startBuiltTestServer({
      runtimeRoot: this.runtimeRoot, port, timeoutMs: 240_000,
      environment: { HOME: tempFolder(`${this.label}-home`), OLLAMA_HOSTS: "http://127.0.0.1:9", LMSTUDIO_HOSTS: this.lm.origin,
        ANTIGRAVITY_CLI_COMMAND: AGY_CLI, RUN_AGY_FAILURE_E2E: "1", AGY_FAKE_CASE: "linked_skills" },
    });
    await this.gql("mutation($p: String!, $r: String) { reloadProviderModelCatalog(providerId: $p, runtimeKind: $r) { llmModels { modelIdentifier } } }",
      { p: "LMSTUDIO", r: NATIVE });
  }

  async gql(query: string, variables: Record<string, unknown> = {}): Promise<Json> {
    const response = await fetch(`${this.url}/graphql`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ query, variables }) });
    const body = await response.json() as { data?: Json; errors?: Array<{ message: string }> };
    if (body.errors?.length) throw new Error(`${this.label} GraphQL: ${body.errors.map((entry) => entry.message).join(" | ")}`);
    return body.data!;
  }

  async rest(method: string, route: string, body?: unknown): Promise<{ status: number; body: any }> {
    const response = await fetch(`${this.url}/rest${route}`, { method, headers: body === undefined ? {} : { "content-type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body) });
    const text = await response.text();
    return { status: response.status, body: text ? JSON.parse(text) : null };
  }

  /** Imports the probe application (team and single agent) and enters it. */
  async installProbeApplication(): Promise<void> {
    const built = buildConfigurationProbePackage({ destination: path.join(tempFolder(`${this.label}-pkg`), "package"), agent: true });
    const imported = await this.gql(`mutation($input: ImportApplicationPackageInput!) { importApplicationPackage(input: $input) { packageId applicationCount } }`,
      { input: { sourceKind: "LOCAL_PATH", source: built.packageRoot } });
    const packageId = (imported.importApplicationPackage as Json[]).find((entry) => entry.applicationCount > 0)?.packageId as string;
    const apps = (await this.gql("{ listApplications { id localApplicationId packageId } }")).listApplications as Json[];
    this.applicationId = apps.find((app) => app.packageId === packageId && app.localApplicationId === CONFIGURATION_PROBE_APPLICATION_ID)!.id as string;
    const entered = await this.rest("POST", `/applications/${encodeURIComponent(this.applicationId)}/backend/ensure-ready`);
    expect(entered.status, JSON.stringify(entered.body)).toBe(200);
  }

  /** A backend query as the application's page sends it. */
  async pageQuery(name: string, input: unknown): Promise<Json> {
    const page = await this.rest("GET", `/applications/${encodeURIComponent(this.applicationId)}/page`);
    expect(page.status, JSON.stringify(page.body)).toBe(200);
    const answer = await this.rest("POST", `${page.body.pagePath as string}/backend/queries/${name}`, { input });
    expect(answer.status, JSON.stringify(answer.body)).toBe(200);
    return answer.body.result as Json;
  }

  async activity(): Promise<Json[]> {
    return (await this.gql(`query($id: String!) { applicationAgentActivity(applicationId: $id) { runId runKind status } }`,
      { id: this.applicationId })).applicationAgentActivity as Json[];
  }

  /** Starts the application's team with a turn that stays working; answers the team run ID and its member's run ID. */
  async startWorkingApplicationTeam(): Promise<{ teamRunId: string; memberRunId: string }> {
    const started = await this.pageQuery("launchProbeRun", { launchRequestId: `aoc-${randomBytes(4).toString("hex")}`, text: "HOLD_TURN" });
    const teamRunId = started.teamRunId as string;
    await waitUntil(`${this.label}: the app team working`, () => this.activity(), (rows) => rows.some((row) => row.runId === teamRunId && row.status === "WORKING"));
    await this.gql(`mutation { updateServerSetting(key: "${SHOW_APPLICATION_RUNS}", value: "true") }`);
    const groups = (await this.gql(`{ listWorkspaceRunHistory(limitPerAgent: null) { teamDefinitions { runs { teamRunId members { agentRunId } } } } }`))
      .listWorkspaceRunHistory as Json[];
    await this.gql(`mutation { updateServerSetting(key: "${SHOW_APPLICATION_RUNS}", value: "false") }`);
    const team = groups.flatMap((group) => (group.teamDefinitions as Json[]).flatMap((definition) => definition.runs as Json[]))
      .find((run) => run.teamRunId === teamRunId)!;
    return { teamRunId, memberRunId: (team.members as Json[])[0]!.agentRunId as string };
  }

  /** Starts the application's single agent with a turn that stays working; answers its run ID. */
  async startWorkingApplicationAgent(): Promise<string> {
    const started = await this.pageQuery("launchProbeAgentRun", { launchRequestId: `aoc-${randomBytes(4).toString("hex")}`, text: "HOLD_TURN" });
    const agentRunId = started.agentRunId as string;
    await waitUntil(`${this.label}: the app agent working`, () => this.activity(), (rows) => rows.some((row) => row.runId === agentRunId && row.status === "WORKING"));
    return agentRunId;
  }

  async nativeModel(): Promise<string> {
    const models = ((await this.gql("query($r: String) { providerModelCatalogSnapshots(runtimeKind: $r) { llmModels { modelIdentifier } } }", { r: NATIVE }))
      .providerModelCatalogSnapshots as Json[]).flatMap((snapshot) => (snapshot.llmModels as Json[]).map((entry) => entry.modelIdentifier as string));
    const model = models.find((id) => id.startsWith(`${NATIVE_KEY}:`)) ?? "";
    expect(model, models.join(", ")).not.toBe("");
    return model;
  }

  /** A user's own agent run (a person starts it): `runtime` native with the scripted model, or the scripted AGY CLI. */
  async userRun(name: string, toolNames: string[], workspace: string, runtime: "native" | "agy" = "native"): Promise<string> {
    const model = runtime === "native" ? await this.nativeModel() : AGY_MODEL;
    const runtimeKind = runtime === "native" ? NATIVE : AGY;
    const definitionId = (await this.gql("mutation($input: CreateAgentDefinitionInput!) { createAgentDefinition(input: $input) { id } }",
      { input: { name, role: "assistant", description: `${name} (AOC E2E)`, instructions: "Follow the request.", toolNames,
        defaultLaunchConfig: { runtimeKind, llmModelIdentifier: model } } })).createAgentDefinition.id as string;
    const created = (await this.gql("mutation($input: CreateAgentRunInput!) { createAgentRun(input: $input) { success message runId } }",
      { input: { agentDefinitionId: definitionId, workspaceRootPath: workspace, llmModelIdentifier: model, llmConfig: null, autoExecuteTools: true, runtimeKind } }))
      .createAgentRun as Json;
    expect(created.success, created.message).toBe(true);
    return created.runId as string;
  }

  /** One turn of a user's run, through its stream as the run view sends it; waits for the turn to end unless `hold`. */
  async turn(agentRunId: string, content: string, options: { hold?: boolean } = {}): Promise<void> {
    const frames: Json[] = [];
    const socket = new WebSocket(`${this.url.replace("http", "ws")}/ws/agent/${encodeURIComponent(agentRunId)}`,
      { headers: { authorization: `Bearer ${this.server.ownerCredential}` } });
    socket.on("message", (raw) => { try { frames.push(JSON.parse(String(raw)) as Json); } catch { /* not JSON */ } });
    await new Promise<void>((resolve, reject) => { socket.once("open", () => resolve()); socket.once("error", reject); });
    await waitUntil(`${this.label}: ${agentRunId} connected`, () => frames.some((frame) => frame.type === "CONNECTED"), (ok) => ok, 60_000);
    sendE2eSendMessageCommand(socket, { agent_run_id: agentRunId, content });
    if (options.hold) {
      await waitUntil(`${this.label}: ${agentRunId} working`, () => frames.some((frame) => frame.type === "AGENT_STATUS" && /running|initializing/i.test(String(frame.payload?.status))),
        (ok) => ok, 60_000);
    } else {
      await waitUntil(`${this.label}: turn of ${agentRunId}`, () => frames.some((frame) => frame.type === "TURN_COMPLETED" || frame.type === "ERROR"), (ok) => ok, 120_000);
    }
    socket.terminate();
  }

  memoryFilesHolding(marker: string): string[] {
    return memoryFoldersUnder(this.runtimeRoot).flatMap(filesUnder).filter((file) => {
      try { return fs.readFileSync(file, "utf8").includes(marker); } catch { return false; }
    });
  }

  async stop(): Promise<void> {
    if (this.server?.child.exitCode === null) await this.server.stop().catch(() => this.server.child.kill("SIGKILL"));
  }
}

const NOT_RUNNING = "TARGET_AGENT_RUN_NOT_ACTIVE";

describe.runIf(ENABLED)("an application's runs stay outside the node's collaboration (autobyteus-80 REQ-011)", () => {
  const stamp = `${process.pid}-${Date.now()}-${randomBytes(3).toString("hex")}`;
  let lm: FakeModel;
  let alpha: Node;
  let beta: Node;
  let workspace = "";
  let appTeam = { teamRunId: "", memberRunId: "" };
  let appAgentRunId = "";
  let busyUserRunId = "";

  beforeAll(async () => {
    lm = await startFakeLmStudio();
    workspace = tempFolder("workspace");
    alpha = new Node("alpha", path.join(testRuntimeRoot, `aoc-alpha-${stamp}`), lm);
    await alpha.start();
    await alpha.installProbeApplication();
    appTeam = await alpha.startWorkingApplicationTeam();
    appAgentRunId = await alpha.startWorkingApplicationAgent();
    receipt.application = { applicationId: alpha.applicationId, appTeam, appAgentRunId };
  }, 400_000);

  afterAll(async () => {
    await Promise.all([alpha?.stop(), beta?.stop()]);
    if (lm) await lm.close();
    const directory = process.env.APPLICATION_COLLABORATION_E2E_EVIDENCE_DIR?.trim();
    if (directory) {
      fs.mkdirSync(directory, { recursive: true });
      fs.writeFileSync(path.join(directory, "application-runs-outside-collaboration.json"), `${JSON.stringify({ at: new Date().toISOString(), ...receipt }, null, 2)}\n`);
    }
    for (const node of [alpha, beta]) if (node) await removeOwnedTestRuntime(node.runtimeRoot);
    for (const folder of tempFolders) fs.rmSync(folder, { recursive: true, force: true });
  }, 120_000);

  it("AOC-01: a user's agent's message by run ID to a working app team member and to a working app agent answers not running; neither receives it (AC-015)", async () => {
    const suffix = randomUUID().slice(0, 6);
    const sender = await alpha.userRun(`AOC Sender ${suffix}`, ["send_message_to"], workspace);
    const receiver = await alpha.userRun(`AOC Receiver ${suffix}`, [], workspace, "agy");
    await alpha.turn(receiver, "First hello.");
    const results: Json = {};
    for (const [label, target] of [["appTeamMember", appTeam.memberRunId], ["appAgent", appAgentRunId], ["userRunControl", receiver]] as const) {
      const marker = `AOC-01-${label}-${suffix}`;
      const before = lm.requests.length;
      await alpha.turn(sender, `NATIVE_CALL:${JSON.stringify({ name: "send_message_to", arguments: { target_agent_run_id: target, content: `Hello ${marker}` } })}`);
      const result = await waitUntil(`the tool result for ${label}`, () => lm.toolResultsFrom(before), (found) => found.length > 0);
      results[label] = { target, result: result[0] };
      if (label === "userRunControl") {
        expect(result[0], "the control message reaches the user's own run").not.toContain(NOT_RUNNING);
        await waitUntil("the control message in the receiver's memory", () => alpha.memoryFilesHolding(marker).some((file) => file.includes(receiver)), (ok) => ok);
      } else {
        expect(result[0], `${label}: not running`).toContain(NOT_RUNNING);
        expect(result[0], `${label}: the answer names this call's target`).toContain(target);
        await sleep(1_000);
        expect(alpha.memoryFilesHolding(marker).filter((file) => file.includes(target)), `${label} never receives it`).toEqual([]);
      }
    }
    receipt.AOC01 = results;
  }, 400_000);

  it("AOC-02: list_running_agents lists the user's own working run and none of the application's runs (AC-015)", async () => {
    const suffix = randomUUID().slice(0, 6);
    busyUserRunId = await alpha.userRun(`AOC Busy ${suffix}`, [], workspace);
    await alpha.turn(busyUserRunId, "LM_HOLD keep working", { hold: true });
    const lister = await alpha.userRun(`AOC Lister ${suffix}`, ["list_running_agents"], workspace);
    const before = lm.requests.length;
    await alpha.turn(lister, `NATIVE_CALL:${JSON.stringify({ name: "list_running_agents", arguments: {} })}`);
    const [listing] = await waitUntil("the listing", () => lm.toolResultsFrom(before), (found) => found.length > 0);
    receipt.AOC02 = { busyUserRunId, listing };
    expect(listing, "the user's working run is listed").toContain(busyUserRunId);
    for (const appRunId of [appTeam.memberRunId, appTeam.teamRunId, appAgentRunId]) expect(listing).not.toContain(appRunId);
  }, 300_000);

  it("AOC-03: the busy-run record holds the user's busy run and no busy application run; at a graceful stop the running-run record holds no application root (AC-014)", async () => {
    expect(busyUserRunId, "AOC-02 started the busy user run").not.toBe("");
    const recordPath = path.join(alpha.runtimeRoot, "restart-resume", "busy-runs.json");
    const record = await waitUntil("the busy-run record lists the user's busy run", () => {
      try { return JSON.parse(fs.readFileSync(recordPath, "utf8")) as Json; } catch { return null; }
    }, (value) => JSON.stringify(value ?? {}).includes(busyUserRunId), 30_000);
    const recorded = (record!.entries as Json[]).map((entry) => entry.agentRunId as string);
    receipt.AOC03 = { busyRecord: recorded };
    // The app's runs are working (activity) while the record is written.
    const activity = await alpha.activity();
    expect(activity.filter((row) => row.status === "WORKING").map((row) => row.runId).sort()).toEqual([appAgentRunId, appTeam.teamRunId].sort());
    expect(recorded).toContain(busyUserRunId);
    for (const appRunId of [appTeam.memberRunId, appAgentRunId]) expect(recorded).not.toContain(appRunId);

    await alpha.stop();
    const runningRecordFile = filesUnder(path.join(alpha.runtimeRoot, "restart-resume")).find((file) => /running-runs/.test(path.basename(file)));
    const runningRecord = runningRecordFile ? fs.readFileSync(runningRecordFile, "utf8") : "";
    const stoppedBusy = fs.existsSync(recordPath) ? fs.readFileSync(recordPath, "utf8") : "";
    receipt.AOC03.afterStop = { runningRecordFile: runningRecordFile ? path.basename(runningRecordFile) : null, runningRecord, busyRecord: stoppedBusy };
    expect(stoppedBusy).toContain(busyUserRunId);
    for (const appRunId of [appTeam.memberRunId, appTeam.teamRunId, appAgentRunId]) {
      expect(runningRecord).not.toContain(appRunId);
      expect(stoppedBusy).not.toContain(appRunId);
    }
  }, 300_000);

  it("AOC-04: a peer node's agent's message with node to a working app team member here answers not running (AC-015)", async () => {
    beta = new Node("beta", path.join(testRuntimeRoot, `aoc-beta-${stamp}`), lm);
    await beta.start();
    await beta.installProbeApplication();
    const betaTeam = await beta.startWorkingApplicationTeam();
    // alpha was stopped by AOC-03: start it again (its own data root) to send from it.
    await alpha.start();
    await pairNodes({ granter: { gql: (query, variables) => beta.gql(query, variables), address: beta.url },
      asker: { gql: (query, variables) => alpha.gql(query, variables), address: alpha.url }, granterName: "beta", askerName: "alpha" });
    const suffix = randomUUID().slice(0, 6);
    const marker = `AOC-04-${suffix}`;
    const sender = await alpha.userRun(`AOC Peer Sender ${suffix}`, ["send_message_to"], workspace);
    const before = lm.requests.length;
    await alpha.turn(sender, `NATIVE_CALL:${JSON.stringify({ name: "send_message_to", arguments: { node: "beta", target_agent_run_id: betaTeam.memberRunId, content: `Hello ${marker}` } })}`);
    const [result] = await waitUntil("the peer tool result", () => lm.toolResultsFrom(before), (found) => found.length > 0);
    receipt.AOC04 = { betaTeam, result };
    expect(result).toMatch(/not running|NOT_RUNNING|NOT_ACTIVE/i);
    await sleep(1_000);
    expect(beta.memoryFilesHolding(marker).filter((file) => file.includes(betaTeam.memberRunId))).toEqual([]);
  }, 400_000);
});
