import "reflect-metadata";
import { agentRuntimeName } from "@autobyteus/agent-presentation-contracts";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import type { FastifyInstance } from "fastify";
import WebSocket from "ws";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { appConfigProvider } from "../../../src/config/app-config-provider.js";
import { startStudioE2eRuntimeServer } from "../helpers/studio-runtime-test-server.js";
import { sendE2eSendMessageCommand } from "../helpers/websocket-command-helpers.js";
import { until } from "../helpers/agy-runtime-error-fixture.js";
import { grokAcpFixturePath } from "../helpers/grok-fake-cli.js";
import { readRunTree } from "../helpers/run-tree-delegated.js";

import { historyEntriesOfFrames } from "../../helpers/history-entries.js";
/**
 * Model Routing for delegated work (autobyteus-32) through the real Studio HTTP/GraphQL/WebSocket server, the agents'
 * scoped Agent Tools MCP, the real launch usability check (the autobyteus-303 report of this node's runtimes), the
 * node's Model Router agent run, the request log. Only external CLIs are scripted, no inference:
 * - AGY: tests/fixtures/agy-failure-cli.mjs (`linked_skills`). Delegators call real tools with `CALL_TOOL:{…}`. With
 *   `AGY_FAKE_ROUTER_PLAN` an AGY run that receives "Runtime request <id>." answers it as the plan file says (valid,
 *   invalid then valid, silent, crash (the process exits mid-turn), throw (the turn fails with an error); an optional
 *   delay), calling the real `propose_runtime_and_model` (and, when asked,
 *   `list_available_agent_runtimes`), so the router is a real agent run on a scripted runtime. `AGY_FAKE_USAGE_FILE`
 *   scripts `agy -p /usage` (a used-up limit group) for U4b.
 * - Grok Build: the recorded-fixture fake CLI, a second runtime for the router to choose.
 * - Codex: `CODEX_APP_SERVER_COMMAND` names a missing file (unavailable). Claude: the real `claude` on PATH, run in this
 *   file's disposable HOME, so it is installed and signed out.
 * Cases: MR-01 routing off: exactly today's launches, no request, no record (AC-002); MR-02 routing on: a team copy
 * whose coordinator has a default; the router is asked once, for the others only, and they start on its choice on
 * another runtime; result lines, recorded sources, one request with both choices (AC-001, AC-009 data, AC-012
 * record); MR-03 an unusable answer is returned to the router and its correction used; a silent router gives the
 * inherited launch with "no valid answer by the delegation deadline" within the 60 s call bound (AC-004); MR-04 three delegations at
 * once reach the router one per turn in arrival order, and a request that waits past 50 s is never sent ("busy")
 * (AC-006); MR-05 a default on a model blocked by a used-up limit is skipped with "blocked until …" while routing is on
 * and used as today while off (AC-003); MR-06 the router set to a signed-out runtime: status `SIGNED_OUT` and an
 * inactive-router note (CR-002); MR-07 the router's definition, run and workspace are hidden unless internal agents are
 * shown, and "Talk to the router" opens its run (AC-008); MR-08 the router run's agent tools are its template's, without
 * collaboration tools (AC-011); MR-09 (C-05, CR-005) the router's CLI process dies mid-turn, then a turn fails with
 * an error: that request falls back with its reason, and the next routings are the router's again (restored run), also
 * after a router launch round trip.
 * MR-778: local member choice bypasses routing, including for the other members.
 * About 5 minutes (MR-03 and MR-04 wait for the 50 s routing budget). `MODEL_ROUTING_E2E_EVIDENCE_DIR` keeps a JSON receipt.
 * Run (a disposable HOME, as TESTING.md asks for E2E): env -i PATH="$PATH" HOME="$(mktemp -d)" TMPDIR="$TMPDIR" RUN_AGY_FAILURE_E2E=1 \
 *   ANTIGRAVITY_CLI_COMMAND=$PWD/autobyteus-server-ts/tests/fixtures/agy-failure-cli.mjs \
 *   pnpm -C autobyteus-server-ts exec vitest run tests/e2e/model-routing/model-routing-delegation.e2e.test.ts --no-watch
 */
const { home, priorHome } = await vi.hoisted(async () => {
  if (process.env["RUN_AGY_FAILURE_E2E"] !== "1") return { home: "", priorHome: process.env["HOME"] };
  const nodeFs = await import("node:fs");
  const nodeOs = await import("node:os");
  const nodePath = await import("node:path");
  const priorHome = process.env["HOME"];
  const home = nodeFs.realpathSync(nodeFs.mkdtempSync(nodePath.join(nodeOs.tmpdir(), "mr-e2e-home-")));
  process.env["HOME"] = home;
  return { home, priorHome };
});
const cli = process.env.ANTIGRAVITY_CLI_COMMAND ?? "";
const enabled = process.env.RUN_AGY_FAILURE_E2E === "1" && spawnSync(cli, ["--version"], { stdio: "ignore" }).status === 0;
const suite = enabled ? describe : describe.skip;

const AGY = "antigravity_cli";
const GROK = "grok_build";
const MODEL = "gemini-3.8-flash-low";
const GROK_MODEL = "grok-4.7";
const BLOCKED = "mr-blocked-model";
const ROUTER_ID = "autobyteus-model-router";
const FAKE_GROK_SCRIPT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../fixtures/grok-acp/fake-grok-cli.mjs");
type Frame = { type: string; payload: Record<string, any> };
type Rec = Record<string, any>;

const callTool = (name: string, args: object) => `CALL_TOOL:${JSON.stringify({ name, arguments: args })}`;
const segment = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
const objectsIn = (value: unknown): Rec[] => {
  if (Array.isArray(value)) return value.flatMap(objectsIn);
  if (!value || typeof value !== "object") return [];
  return [value as Rec, ...Object.values(value).flatMap(objectsIn)];
};
const calledResults = (conversation: unknown): string[] => (Array.isArray(conversation) ? conversation : []).flatMap((entry) => {
  const strings = objectsIn(entry).flatMap((record) => Object.values(record)).filter((value): value is string =>
    typeof value === "string" && value.includes("CALLED:"));
  return strings.length ? [strings[0]!.slice(strings[0]!.indexOf("CALLED:") + "CALLED:".length)] : [];
});
const toolResult = (called: string): Rec => {
  const raw = JSON.parse(called) as Rec;
  if (raw.structuredContent && typeof raw.structuredContent === "object") return raw.structuredContent;
  const text = raw.content?.find?.((part: any) => part.type === "text")?.text;
  try { return JSON.parse(text); } catch { return { text: text ?? called, isError: raw.isError === true }; }
};
/** A used-up "Retiring" group: the fixture names every extra model "Retiring test model", so only those are blocked. */
const usageAnswer = (resetAt: string) => JSON.stringify({ status: "SUCCESS", response: "", usage: { total_tokens: 0 }, command: { name: "usage", data: { groups: [
  { name: "Retiring", description: "Models within this group: Retiring test model", buckets: [{ id: "r-weekly", name: "Weekly", window: "weekly", remaining_fraction: 0, reset_time: resetAt }] },
] } } });

suite("Model Routing for delegated work (real HTTP/WS/GraphQL/scoped MCP, launch usability, a real router run on scripted AGY; fake Grok)", () => {
  let dataDir = "", workspace = "", planFile = "", routerLog = "", usageFile = "", argvLog = "", grokLog = "", grokDir = "", app: FastifyInstance | undefined, url!: URL;
  const sockets: WebSocket[] = [];
  const runIds: string[] = [];
  const ids: Record<string, string> = {};
  const names: Record<string, string> = {};
  const savedEnv = new Map<string, string | undefined>();
  const evidence: Record<string, unknown> = {};

  const graphql = async <T = any>(query: string, variables?: Record<string, unknown>): Promise<T> => {
    const response = await fetch(new URL("/graphql", url), { method: "POST",
      headers: { "content-type": "application/json" }, body: JSON.stringify({ query, variables }) });
    const body = await response.json() as { data?: T; errors?: unknown[] };
    if (!response.ok || !body.data || body.errors?.length) throw new Error(JSON.stringify(body.errors ?? body));
    return body.data;
  };
  const setPlan = (plan: Rec) => fs.writeFile(planFile, JSON.stringify(plan));
  const routerRequests = async () => (await fs.readFile(routerLog, "utf8").catch(() => "")).trim().split("\n").filter(Boolean).map((line) => JSON.parse(line) as Rec);
  const grokSessions = async () => (await fs.readFile(grokLog, "utf8").catch(() => "")).trim().split("\n").filter(Boolean)
    .map((line) => line.split(" ")).filter((argv) => argv[0] === "agent" && argv.at(-1) === "stdio")
    // Agent sessions only (an agent run passes --model; the runtime report's own discovery handshake passes none).
    .filter((argv) => argv.includes("--model")).map((argv) => argv[argv.indexOf("--model") + 1]);
  const agyModels = async () => (await fs.readFile(argvLog, "utf8").catch(() => "")).trim().split("\n").filter(Boolean).map((line) => {
    const entry = JSON.parse(line) as { argv: string[]; cwd: string };
    const index = entry.argv.indexOf("--model");
    return { cwd: entry.cwd, model: index >= 0 ? entry.argv[index + 1] ?? null : null };
  });
  const agentDefinition = async (key: string, defaultLaunchConfig: Rec | null, toolNames: string[] = []) => {
    names[key] = `MR ${key} ${randomUUID().slice(0, 4)}`;
    ids[key] = (await graphql(`mutation($input:CreateAgentDefinitionInput!){createAgentDefinition(input:$input){id}}`,
      { input: { name: names[key], role: key, description: `${key} (model routing E2E)`, instructions: "Follow the user's request.",
        toolNames, ...(defaultLaunchConfig ? { defaultLaunchConfig } : {}) } })).createAgentDefinition.id;
  };
  const teamDefinition = async (key: string, members: Record<string, string>, coordinator: string) => {
    names[key] = `MR ${key} ${randomUUID().slice(0, 4)}`;
    ids[key] = (await graphql(`mutation($input:CreateAgentTeamDefinitionInput!){createAgentTeamDefinition(input:$input){id}}`,
      { input: { name: names[key], description: `${key} team (model routing E2E)`, instructions: "Follow requests.", coordinatorMemberName: coordinator,
        nodes: Object.entries(members).map(([memberName, ref]) => ({ memberName, ref: ids[ref], refScope: "SHARED" })) } })).createAgentTeamDefinition.id;
  };
  /** A standalone delegator on AGY/MODEL with its input socket; `calls` sends one scripted tool call and returns the result. */
  const delegator = async (definition = "manager") => {
    const created = (await graphql(`mutation($input:CreateAgentRunInput!){createAgentRun(input:$input){success message runId}}`,
      { input: { agentDefinitionId: ids[definition], workspaceRootPath: workspace, llmModelIdentifier: MODEL, llmConfig: null, autoExecuteTools: true, runtimeKind: AGY } })).createAgentRun;
    expect(created.success, created.message).toBe(true);
    const runId = created.runId as string;
    runIds.push(runId);
    const socket = new WebSocket(`ws://${url.host}/ws/agent/${runId}`);
    sockets.push(socket);
    const frames: Frame[] = [];
    socket.on("message", (raw: unknown) => frames.push(JSON.parse(String(raw))));
    await new Promise<void>((resolve, reject) => { socket.once("open", resolve); socket.once("error", reject); });
    await until(() => frames.some((frame) => frame.type === "CONNECTED"), "delegator stream ready");
    const conversation = async () => historyEntriesOfFrames((await graphql(`query($id:String!){getRunProjection: agentRunHistoryPage(agentRunId: $id) { conversation: frames }}`, { id: runId })).getRunProjection?.conversation ?? []);
    const calls = async (content: string, ms = 90_000) => {
      const before = calledResults(await conversation()).length;
      const started = Date.now();
      sendE2eSendMessageCommand(socket, { agent_run_id: runId, content });
      let results: string[] = [];
      await until(async () => { results = calledResults(await conversation()); return results.length > before; }, `tool result for ${content.slice(0, 80)}`, ms);
      return { result: toolResult(results[before]!), elapsedMs: Date.now() - started };
    };
    // autobyteus-461 SR-084: the delegated runs come from the run's tree (its view carries its own parts only).
    const tree = async () => readRunTree(graphql, "agent", runId);
    return { runId, calls, tree };
  };
  const delegate = (address: string, description: string) => callTool("delegate_task", { recipient_address: address, description });
  const records = async (): Promise<Rec[]> => (await graphql("{modelRoutingRequests(limit:50)}")).modelRoutingRequests.requests;
  const status = async () => (await graphql(`{modelRoutingStatus}`)).modelRoutingStatus as Rec;
  const setEnabled = (on: boolean) => graphql(`mutation($e:Boolean!){setModelRoutingEnabled(enabled:$e)}`, { e: on });
  const setRouter = (runtimeKind: string, model: string) => graphql(`mutation($r:String!,$m:String!){setModelRouterLaunch(runtimeKind:$r, llmModelIdentifier:$m)}`, { r: runtimeKind, m: model });
  const notesOf = (result: Rec) => (result.launch_notes ?? []) as string[];
  /** A copy's recorded member launches (its `source.members`): what run Settings rows and restore read. */
  /**
   * The recorded launch sources of the delegated agents (SR-084: from the tree's rows, each with the launch its run recorded):
   * an Agent copy's, and a Team copy member's own (a member following its team has `ownSource: false`; the team default is
   * not an agent's source).
   */
  const launchSources = (tree: { rows: Rec[] }) => tree.rows.filter((row) => row.parentKey !== null && row.launch?.source && row.launch.ownSource !== false
      && ["agent", "team_member", "peer_agent", "peer_member"].includes(row.kind))
    .map((row) => ({ address: row.address as string, runtimeKind: row.launch.runtimeKind, model: row.launch.llmModelIdentifier, source: row.launch.source }));

  beforeAll(async () => {
    dataDir = await fs.mkdtemp(path.join(os.tmpdir(), "mr-e2e-"));
    workspace = path.join(dataDir, "workspace");
    await fs.mkdir(workspace);
    planFile = path.join(dataDir, "router-plan.json");
    routerLog = path.join(dataDir, "router-requests.jsonl");
    usageFile = path.join(dataDir, "agy-usage.json");
    argvLog = path.join(dataDir, "agy-argv.jsonl");
    grokDir = await fs.mkdtemp(path.join(os.tmpdir(), "mr-fake-grok-"));
    grokLog = path.join(grokDir, "grok-argv.log");
    // Catalog discovery sends initialize only, not session/new or session/prompt. Replay the recorded
    // model update at that boundary, instead of making every catalog read exhaust the discovery timeout.
    // The full prompt recording still drives the real agent session (--model).
    const catalog = path.join(grokDir, "catalog.jsonl");
    const prompt = (await fs.readFile(grokAcpFixturePath("prompt"), "utf8")).trim().split("\n");
    const update = prompt.find((line) => JSON.parse(line).msg?.method === "_x.ai/models/update");
    if (!update) throw new Error("Missing Grok catalog update in the prompt recording.");
    // A second short process reads billing without ever opening a session. An unanswered
    // billing call would consume 8 s on each read and test a stalled provider, not the queue.
    const billing = { config: { creditUsagePercent: 10, billingPeriodEnd: new Date(Date.now() + 86_400_000).toISOString() } };
    await fs.writeFile(catalog, [...prompt.slice(0, 2), update,
      JSON.stringify({ dir: "out", msg: { jsonrpc: "2.0", id: 2, method: "_x.ai/billing", params: {} } }),
      JSON.stringify({ dir: "in", msg: { jsonrpc: "2.0", id: 2, result: billing } }),
    ].join("\n") + "\n");
    await fs.writeFile(path.join(grokDir, "grok"), `#!/bin/sh\nprintf '%s\\n' "$*" >> "${grokLog}"\ncase " $* " in *" --model "*) ;; *) export FAKE_ACP_FIXTURE="${catalog}" ;; esac\nexec "${process.execPath}" "${FAKE_GROK_SCRIPT}" "$@"\n`, { mode: 0o755 });
    await setPlan({ mode: "valid", runtime: GROK, model: GROK_MODEL, reason: "Grok is signed in with limit left." });
    await fs.writeFile(path.join(dataDir, ".env"), "AUTOBYTEUS_SERVER_HOST=http://localhost:8000\nAPP_ENV=test\n");
    const env: Record<string, string | undefined> = {
      AGY_FAKE_CASE: "linked_skills", AGY_FAKE_ROUTER_PLAN: planFile, AGY_FAKE_ROUTER_LOG: routerLog, AGY_FAKE_USAGE_FILE: usageFile,
      AGY_FAKE_ARGV_LOG: argvLog, AGY_FAKE_EXTRA_MODELS: BLOCKED, GROK_BUILD_COMMAND: path.join(grokDir, "grok"),
      FAKE_ACP_FIXTURE: grokAcpFixturePath("prompt"), FAKE_ACP_REPORT_MCP_READY: "1", FAKE_GROK_VERSION: undefined, FAKE_ACP_EXIT_AT_END: undefined,
      FAKE_ACP_STOP_BEFORE: undefined, FAKE_ACP_RECORD: undefined, CODEX_APP_SERVER_COMMAND: path.join(grokDir, "missing", "codex"),
      AUTOBYTEUS_MODEL_ROUTING_ENABLED: undefined, AUTOBYTEUS_MODEL_ROUTER_RUNTIME: undefined, AUTOBYTEUS_MODEL_ROUTER_MODEL: undefined,
      AUTOBYTEUS_SHOW_INTERNAL_AGENTS: undefined,
    };
    for (const [key, value] of Object.entries(env)) {
      savedEnv.set(key, process.env[key]);
      if (value === undefined) delete process.env[key]; else process.env[key] = value;
    }
    appConfigProvider.config.setCustomAppDataDir(dataDir);
    const started = await startStudioE2eRuntimeServer();
    app = started.fastify; url = started.mainUrl;
    await agentDefinition("manager", null);
    await agentDefinition("designer", { runtimeKind: AGY, llmModelIdentifier: MODEL });
    await agentDefinition("engineer", null);
    await agentDefinition("reviewer", null);
    await agentDefinition("solo", null);
    await agentDefinition("blocked", { runtimeKind: AGY, llmModelIdentifier: BLOCKED });
    await teamDefinition("team", { designer: "designer", engineer: "engineer", reviewer: "reviewer" }, "designer");
  }, 120_000);

  afterAll(async () => {
    const errors: string[] = [];
    for (const socket of sockets) socket.terminate();
    for (const runId of runIds) await graphql(`mutation($id:String!){terminateAgentRun(agentRunId:$id){success}}`, { id: runId }).catch(() => undefined);
    if (app) await app.close();
    await new Promise((resolve) => setTimeout(resolve, 1_000));
    const leftover = spawnSync("pgrep", ["-f", dataDir || "mr-e2e-unset"], { encoding: "utf8" }).stdout.trim();
    if (dataDir && leftover) errors.push(`processes still referencing the data dir: ${leftover}`);
    const dir = process.env["MODEL_ROUTING_E2E_EVIDENCE_DIR"];
    if (dir) {
      await fs.mkdir(dir, { recursive: true });
      await fs.writeFile(path.join(dir, "model-routing-delegation.json"), `${JSON.stringify({ ...evidence, routerRequests: await routerRequests(), leftover }, null, 2)}\n`);
    }
    if (dataDir) await fs.rm(dataDir, { recursive: true, force: true });
    if (grokDir) await fs.rm(grokDir, { recursive: true, force: true });
    for (const [key, value] of savedEnv) { if (value === undefined) delete process.env[key]; else process.env[key] = value; }
    if (home) {
      if (priorHome === undefined) delete process.env["HOME"]; else process.env["HOME"] = priorHome;
      await fs.rm(home, { recursive: true, force: true });
    }
    expect(errors, "owned cleanup").toEqual([]);
  }, 120_000);

  it("MR-01 unconfigured router (effectively off): a team copy runs as today — default, then the delegating run's launch — with no routing request and no record (AC-002)", async () => {
    expect(await status(), "fresh node").toMatchObject({ enabled: false, autoApprove: false, active: false, reasonCode: "OFF", agentRunId: null });
    const manager = await delegator();
    const { result } = await manager.calls(delegate(`/${segment(names.team!)}`, "Feature off. Reply OK."));
    expect(result, JSON.stringify(result)).toMatchObject({ delegated: true, target_kind: "team" });
    expect(notesOf(result), "no notes: nothing was skipped").toEqual([]);
    expect(await routerRequests(), "no routing request").toEqual([]);
    expect(await records(), "no request record while off").toEqual([]);
    expect(await grokSessions(), "nobody started on Grok").toEqual([]);
    evidence["MR-01"] = { result };
  }, 120_000);

  it("MR-01b enabled switch without a model: delegation still bypasses the router (874 AC-10)", async () => {
    await setEnabled(true);
    const unconfigured = { enabled: false, active: false, reasonCode: "ROUTER_NOT_SET", agentRunId: null };
    expect(await status()).toMatchObject(unconfigured);
    const manager = await delegator();
    const { result } = await manager.calls(delegate(`/${segment(names.solo!)}`, "No router model yet. Reply OK."));
    expect(result.delegated).toBe(true);
    expect(notesOf(result)).toEqual([]);
    expect(await routerRequests()).toEqual([]);
    expect(await records()).toEqual([]);
    expect(await status()).toMatchObject(unconfigured);
  }, 120_000);

  it("MR-02 routing on: the router is asked once, for the members without a usable default; they start on its choice (another runtime); result lines, recorded sources, one request with both choices (AC-001, AC-009, AC-012)", async () => {
    await setRouter(AGY, MODEL);
    // DEC-007/020: configuring alone enables routing. A local start never waits for a card.
    expect(await status()).toMatchObject({ enabled: true, autoApprove: false, active: true });
    const manager = await delegator();
    const { result, elapsedMs } = await manager.calls(delegate(`/${segment(names.team!)}`, "Implement the login form. Reply OK."));
    evidence["MR-02"] = { result, elapsedMs };
    expect(result, JSON.stringify(result)).toMatchObject({ delegated: true, target_kind: "team" });
    const requests = await routerRequests();
    expect(requests, "one routing request").toHaveLength(1);
    expect(requests[0]!.addresses.map((address: string) => address.split("/").at(-1)).sort(), "only the members without a usable default").toEqual(["engineer", "reviewer"]);
    expect(requests[0]!.results.at(-1), "accepted").toMatchObject({ tool: "propose_runtime_and_model", isError: false });
    const notes = notesOf(result);
    for (const member of ["engineer", "reviewer"]) {
      expect(notes.some((note) => note.includes(`${agentRuntimeName(GROK)} / ${GROK_MODEL}, chosen by the Model Router: Grok is signed in with limit left.`)
        && note.toLowerCase().includes(member)), `a result line for ${member}: ${JSON.stringify(notes)}`).toBe(true);
    }
    expect(notes.some((note) => note.toLowerCase().includes("designer")), "the designer used its default: no line").toBe(false);
    // Team members start when first messaged: the coordinator (the designer, on its default) messages both routed members,
    // and each starts on the router's choice (a Grok session with its --model).
    // autobyteus-461 (TC-12, A-6): a delegated team is rooted at `/`, so its coordinator names a teammate `/engineer`; the
    // router's request may name the member under the delegation address.
    const coordinatorRunId = result.target_team_coordinator_agent_run_id as string;
    evidence["MR-02-addresses"] = requests[0]!.addresses;
    for (const address of requests[0]!.addresses as string[]) {
      const sent = await manager.calls(callTool("send_message_to", { target_agent_run_id: coordinatorRunId,
        content: callTool("send_message_to", { recipient_address: `/${address.split("/").at(-1)}`, content: "Start on the routed launch. Reply OK." }) }));
      expect(sent.result, JSON.stringify(sent.result)).toMatchObject({ accepted: true });
    }
    await until(async () => (await grokSessions()).length >= 2, "both routed members started on Grok", 90_000);
    expect(await grokSessions(), "each on the model the router chose").toEqual([GROK_MODEL, GROK_MODEL]);
    // Recorded sources (what run Settings rows and restore read).
    const managerTree = await manager.tree();
    const sources = launchSources(managerTree);
    evidence["MR-02-sources"] = sources;
    expect(sources.filter((entry) => entry.source.origin === "model_router").length, JSON.stringify(sources)).toBe(2);
    expect(sources.find((entry) => entry.source.origin === "model_router")?.source).toMatchObject({ choiceReason: "Grok is signed in with limit left." });
    expect(sources.some((entry) => entry.source.origin === "agent_default"), "the designer's default").toBe(true);
    expect(JSON.stringify(sources)).not.toContain("taskKind");
    const page = await records();
    evidence["MR-02-requests"] = page;
    expect(page).toMatchObject([{ kind: "start", requestId: requests[0]!.requestId, outcome: "answered",
      subject: { taskTitle: expect.stringContaining("Implement the login form.") } }]);
    expect(page[0]!.choices.map((choice: Rec) => choice.agent).sort()).toEqual([...requests[0]!.addresses].sort());
    for (const choice of page[0]!.choices) {
      expect(choice).toMatchObject({ runtimeKind: GROK, llmModelIdentifier: GROK_MODEL, reason: "Grok is signed in with limit left." });
      expect(choice).not.toHaveProperty("taskKind");
    }
  }, 180_000);

  it("MR-03 an unusable answer goes back to the router and its correction is used; a silent router gives the inherited launch with the router-failure note within the bound (AC-004)", async () => {
    const manager = await delegator();
    await setPlan({ mode: "invalid_then_valid", runtime: AGY, model: MODEL, invalidModel: "mr-no-such-model", reason: "Antigravity has Gemini left." });
    const corrected = await manager.calls(delegate(`/${segment(names.solo!)}`, "Review the change. Reply OK."));
    const request = (await routerRequests()).at(-1)!;
    expect(request.results[0], "the unusable answer is refused with what to correct").toMatchObject({ tool: "propose_runtime_and_model", isError: true });
    expect(request.results[1], "the correction is accepted").toMatchObject({ tool: "propose_runtime_and_model", isError: false });
    expect(notesOf(corrected.result).join(" ")).toContain(`${agentRuntimeName(AGY)} / ${MODEL}, chosen by the Model Router`);
    evidence["MR-03-corrected"] = { result: corrected.result, request };

    // The router's turn ends without a decision: the request fails at once (design: the failed turn ends it).
    await setPlan({ mode: "silent" });
    const ended = await manager.calls(delegate(`/${segment(names.solo!)}`, "Router turn ends without a decision. Reply OK."), 120_000);
    evidence["MR-03-turn-ended"] = ended;
    expect((await records())[0]).toMatchObject({ outcome: "failed", outcomeReason: { code: "NO_ANSWER" }, choices: [] });
    expect(notesOf(ended.result).join(" "), JSON.stringify(ended.result)).toContain("Model Router could not choose (the Model Router's turn ended without a decision)");
    expect(ended.elapsedMs, "no wait for the budget").toBeLessThan(30_000);

    // The router stays in its turn without answering: the 50 s routing budget ends the request.
    await setPlan({ mode: "silent", delayMs: 55_000 });
    const loggedBefore = (await routerRequests()).length;
    const silent = await manager.calls(delegate(`/${segment(names.solo!)}`, "Silent router. Reply OK."), 120_000);
    evidence["MR-03-silent"] = silent;
    expect((await records())[0]).toMatchObject({ outcome: "failed", outcomeReason: { code: "TIME_LIMIT" }, choices: [] });
    // Its turn goes on after the request failed; wait for it to end before the next case.
    await until(async () => (await routerRequests()).length > loggedBefore, "the silent turn ended", 60_000);
    expect(silent.result, JSON.stringify(silent.result)).toMatchObject({ delegated: true });
    expect(notesOf(silent.result).join(" "), "inherited with the router-failure note").toContain("Model Router could not choose (no valid answer by the delegation deadline)");
    expect(notesOf(silent.result).join(" ")).toContain(`${agentRuntimeName(AGY)} / ${MODEL} (inherited from the run)`);
    expect(silent.elapsedMs, "the routed delegation answers within the 60 s call bound").toBeLessThan(60_000);
    expect(silent.elapsedMs, "it waited for the budget").toBeGreaterThan(49_000);
  }, 240_000);

  it("MR-04 three delegations at once reach the router one per turn in arrival order; a request still waiting at 50 s is never sent and falls back as \"busy\" (AC-006)", async () => {
    const managers = await Promise.all([delegator(), delegator(), delegator()]);
    await setPlan({ mode: "valid", delayMs: 3_000, runtime: GROK, model: GROK_MODEL, reason: "Grok is free." });
    const before = (await routerRequests()).length;
    const quick = await Promise.all(managers.map((manager, index) => manager.calls(delegate(`/${segment(names.solo!)}`, `Burst ${index}. Reply OK.`))));
    await until(async () => (await routerRequests()).length >= before + 3, "three stored replies", 15_000);
    const burst = (await routerRequests()).slice(before);
    evidence["MR-04-quick"] = { burst, results: quick.map((entry) => ({ elapsedMs: entry.elapsedMs, notes: notesOf(entry.result) })) };
    expect(burst, "three requests").toHaveLength(3);
    expect(new Set(burst.map((entry) => entry.requestId)).size).toBe(3);
    for (let index = 1; index < burst.length; index += 1) {
      expect(burst[index]!.receivedAt, "each is sent only after the previous turn ended").toBeGreaterThanOrEqual(burst[index - 1]!.answeredAt);
    }
    for (const entry of quick) expect(notesOf(entry.result).join(" ")).toContain("chosen by the Model Router");

    // Slow turns: two turns take 30 s each, so the third has waited 50 s before the router is free.
    await setPlan({ mode: "valid", delayMs: 30_000, runtime: GROK, model: GROK_MODEL, reason: "Grok is free." });
    const slowBefore = (await routerRequests()).length;
    const slow = await Promise.all(managers.map((manager, index) => manager.calls(delegate(`/${segment(names.solo!)}`, `Slow burst ${index}. Reply OK.`), 120_000)));
    const slowNotes = slow.map((entry) => notesOf(entry.result).join(" "));
    await until(async () => (await routerRequests()).length >= slowBefore + 2, "the router's turns ended", 90_000);
    evidence["MR-04-slow"] = { requests: (await routerRequests()).slice(slowBefore), results: slow.map((entry, index) => ({ elapsedMs: entry.elapsedMs, notes: slowNotes[index] })) };
    expect(slowNotes.filter((text) => text.includes("chosen by the Model Router")).length, `one routed: ${JSON.stringify(slowNotes)}`).toBeGreaterThanOrEqual(1);
    expect(slowNotes.some((text) => text.includes("Model Router could not choose (the Model Router was busy)")), `one never sent: ${JSON.stringify(slowNotes)}`).toBe(true);
    for (const entry of slow) expect(entry.elapsedMs, "each within the 60 s call bound").toBeLessThan(60_000);
    await until(async () => (await routerRequests()).length >= slowBefore + 2 && (await status()).active === true, "router idle again", 60_000);
    expect((await routerRequests()).slice(slowBefore).length, "the never-sent request did not reach the router").toBeLessThan(3);
  }, 300_000);

  it("MR-05 a default on a model blocked by a used-up limit is skipped with \"blocked until …\" while routing is on, and used as today while off (AC-003)", async () => {
    const reset = new Date(Date.now() + 86_400_000).toISOString();
    await fs.writeFile(usageFile, usageAnswer(reset));
    await setPlan({ mode: "valid", runtime: AGY, model: MODEL, reason: "Gemini has limit left." });
    const manager = await delegator();
    const on = await manager.calls(delegate(`/${segment(names.blocked!)}`, "Blocked default, routing on. Reply OK."));
    const onNotes = notesOf(on.result).join(" ");
    evidence["MR-05-on"] = on.result;
    expect(onNotes, JSON.stringify(on.result)).toContain(`its agent default ${agentRuntimeName(AGY)} / ${BLOCKED} could not be used (${BLOCKED} is blocked until ${reset.slice(0, 16).replace("T", " ")} UTC (Retiring · weekly))`);
    expect(onNotes).toContain("chosen by the Model Router");
    await setEnabled(false);
    const off = await manager.calls(delegate(`/${segment(names.blocked!)}`, "Blocked default, routing off. Reply OK."));
    evidence["MR-05-off"] = off.result;
    expect(notesOf(off.result), "off: the default is used as today, no skip").toEqual([]);
    await until(async () => (await agyModels()).some((entry) => entry.model === BLOCKED), "the default started on its model", 30_000);
    await fs.rm(usageFile, { force: true });
    await setEnabled(true);
  }, 180_000);

  it("MR-06 the router set to a signed-out runtime: status SIGNED_OUT, and a delegation that needs it notes the inactive router (CR-002)", async () => {
    await setRouter("claude_agent_sdk", "haiku");
    const signedOut = await status();
    evidence["MR-06-status"] = signedOut;
    expect(signedOut, JSON.stringify(signedOut)).toMatchObject({ enabled: true, active: false, reasonCode: "SIGNED_OUT" });
    const manager = await delegator();
    const { result } = await manager.calls(delegate(`/${segment(names.solo!)}`, "Router signed out. Reply OK."));
    expect(notesOf(result).join(" "), JSON.stringify(result)).toContain("Model Routing is on but the Model Router is not usable");
    expect(notesOf(result).join(" ")).toContain("(inherited from the run)");
    await setRouter(AGY, MODEL);
    expect((await status()).active).toBe(true);
  }, 120_000);

  it("MR-07 the router's definition, run and workspace are hidden unless internal agents are shown; \"Talk to the router\" opens its run either way (AC-008)", async () => {
    // 874: returning to the earlier launch before activation must preserve an existing conversation.
    const prior = (await status()).agentRunId;
    await setRouter(AGY, MODEL);
    await setPlan({ mode: "valid", runtime: AGY, model: MODEL, reason: "Current launch." });
    const manager = await delegator();
    const routed = await manager.calls(delegate(`/${segment(names.solo!)}`, "Route on the current launch. Reply OK."));
    expect(notesOf(routed.result).join(" ")).toContain("chosen by the Model Router: Current launch.");
    const routerRunId = (await graphql(`mutation{openModelRouterAgent}`)).openModelRouterAgent as string;
    if (prior) expect(routerRunId).toBe(prior);
    expect(routerRunId).toBe((await records())[0]!.routerRunId);
    expect(routerRunId).toBeTruthy();
    const listed = async () => ({
      definition: ((await graphql(`{agentDefinitions{id}}`)).agentDefinitions as Rec[]).some((entry) => entry.id === ROUTER_ID),
      run: JSON.stringify((await graphql(`{listWorkspaceRunHistory{agentDefinitions{agentDefinitionId runs{runId}}}}`)).listWorkspaceRunHistory).includes(routerRunId),
      workspace: JSON.stringify((await graphql(`{workspaces{workspaceId name config}}`)).workspaces).includes("internal-workspaces"),
    });
    const hidden = await listed();
    expect(hidden, "hidden while internal agents are hidden").toEqual({ definition: false, run: false, workspace: false });
    expect(JSON.stringify((await graphql(`query($id:String!){getRunProjection: agentRunHistoryPage(agentRunId: $id) { conversation: frames }}`, { id: routerRunId })).getRunProjection),
      "its run opens by ID with the routing requests").toContain("Runtime request");
    await graphql(`mutation{updateServerSetting(key:"AUTOBYTEUS_SHOW_INTERNAL_AGENTS", value:"true")}`);
    const shown = await listed();
    await graphql(`mutation{updateServerSetting(key:"AUTOBYTEUS_SHOW_INTERNAL_AGENTS", value:"false")}`);
    evidence["MR-07"] = { routerRunId, hidden, shown };
    expect(shown, "listed once shown").toEqual({ definition: true, run: true, workspace: true });
  }, 60_000);

  it("MR-08 the router run's agent tools are its template's, without collaboration tools (AC-011)", async () => {
    await setRouter(AGY, MODEL);
    const routerRunId = (await graphql(`mutation{openModelRouterAgent}`)).openModelRouterAgent as string;
    const socket = new WebSocket(`ws://${url.host}/ws/agent/${routerRunId}`);
    sockets.push(socket);
    const frames: Frame[] = [];
    socket.on("message", (raw: unknown) => frames.push(JSON.parse(String(raw))));
    await new Promise<void>((resolve, reject) => { socket.once("open", resolve); socket.once("error", reject); });
    await until(() => frames.some((frame) => frame.type === "CONNECTED"), "router stream ready");
    sendE2eSendMessageCommand(socket, { agent_run_id: routerRunId, content: "LIST_TOOLS" });
    let tools: string[] = [];
    await until(async () => {
      const conversation = historyEntriesOfFrames((await graphql(`query($id:String!){getRunProjection: agentRunHistoryPage(agentRunId: $id) { conversation: frames }}`, { id: routerRunId })).getRunProjection?.conversation ?? []);
      const text = objectsIn(conversation).flatMap((record) => Object.values(record)).find((value) => typeof value === "string" && value.startsWith("TOOLS:")) as string | undefined;
      if (text) tools = (JSON.parse(text.slice("TOOLS:".length)) as Rec[]).map((tool) => tool.name as string);
      return tools.length > 0;
    }, "the router's tool list", 60_000);
    evidence["MR-08"] = tools;
    // AGY owns shell/file tools (run_command, view_file, write_to_file); they are not MCP tools.
    expect(tools).toEqual(expect.arrayContaining(["list_available_agent_runtimes", "propose_runtime_and_model", "search_memory"]));
    await graphql('mutation{updateServerSetting(key:"AUTOBYTEUS_SHOW_INTERNAL_AGENTS", value:"true")}');
    try {
      const defs = (await graphql("{agentDefinitions{id toolNames}}")).agentDefinitions as Rec[];
      const configured = defs.find(entry => entry.id === ROUTER_ID)?.toolNames as string[];
      evidence["MR-08-configured"] = configured;
      expect(configured).toEqual(expect.arrayContaining(["run_bash", "read_file", "write_file", "search_memory", "propose_runtime_and_model"]));
    } finally { await graphql('mutation{updateServerSetting(key:"AUTOBYTEUS_SHOW_INTERNAL_AGENTS", value:"false")}'); }
    expect(tools.filter(name => name === "search_memory")).toHaveLength(1);
    for (const excluded of ["submit_launch_choices", "submit_runtime_switch", "delegate_task", "send_message_to", "get_handoff_rules", "list_available_agents"]) {
      expect(tools, excluded).not.toContain(excluded);
    }
  }, 90_000);

  it("MR-09 C-05/CR-005: after the router's CLI dies mid-turn, or its turn fails with an error, the next routings are the router's again", async () => {
    const manager = await delegator();
    const route = async (label: string) => {
      console.log(`MR-09 step ${label}: started ${new Date().toISOString()}`);
      const { result, elapsedMs } = await manager.calls(delegate(`/${segment(names.solo!)}`, `${label}. Reply OK.`), 120_000);
      const entry = { label, elapsedMs, delegated: result.delegated, notes: notesOf(result), status: (await graphql(`{modelRoutingStatus}`)).modelRoutingStatus };
      console.log(`MR-09 step ${JSON.stringify(entry)}`);
      return entry;
    };
    const observed: Rec[] = [];
    await setRouter(AGY, MODEL);
    await setEnabled(true);
    for (const mode of ["crash", "throw"] as const) {
      await setPlan({ mode });
      observed.push(await route(`Router ${mode}`));
      const code = mode === "crash" ? "STOPPED" : "TURN_FAILED";
      const request = (await records())[0]!;
      expect(request).toMatchObject({ outcome: "failed", outcomeReason: { code }, choices: [] });
      expect(observed.at(-1)!.status).toMatchObject({ active: true, lastFailedRequest: { requestId: request.requestId, code } });
      await setPlan({ mode: "valid", runtime: AGY, model: MODEL, reason: `Back after ${mode}.` });
      observed.push(await route(`After ${mode}, 1`));
      expect(observed.at(-1)!.status.lastFailedRequest).toBeNull();
      observed.push(await route(`After ${mode}, 2`));
    }
    // A second edit before restoration must not orphan the earlier conversation.
    const beforeEdits = (await status()).agentRunId;
    expect(beforeEdits).toBeTruthy();
    await setRouter(AGY, "mr-blocked-model");
    await setRouter(AGY, MODEL);
    observed.push(await route("After a new router launch"));
    expect((await records())[0]!.routerRunId).toBe(beforeEdits);
    evidence["MR-09"] = observed;
    console.log(`MR-09 ${JSON.stringify(observed)}`);
    for (const entry of observed) expect(entry.elapsedMs, `${entry.label}: within the 50 s bound`).toBeLessThan(50_000);
    const notesOfStep = (label: string) => observed.find((entry) => entry.label === label)?.notes.join(" ") ?? "";
    // The failing request falls back with its own reason.
    expect(notesOfStep("Router crash")).toContain("the Model Router's turn was interrupted");
    expect(notesOfStep("Router throw")).toContain("the Model Router's turn failed");
    // Every later routing is the router's again, without waiting for the budget (CR-005: the stopped run is restored).
    for (const mode of ["crash", "throw"] as const) {
      for (const label of [`After ${mode}, 1`, `After ${mode}, 2`]) {
        expect(notesOfStep(label), label).toContain(`chosen by the Model Router: Back after ${mode}.`);
        expect(observed.find((entry) => entry.label === label)?.elapsedMs, label).toBeLessThan(30_000);
      }
    }
    expect(notesOfStep("After a new router launch")).toContain("chosen by the Model Router: Back after throw.");
    for (const entry of observed) expect(entry.status, entry.label).toMatchObject({ enabled: true, active: true });
  }, 400_000);
  it("MR-778 local named choices: discover, refuse the entire invalid start, correct it and start the late member without routing", async () => {
    await setRouter(AGY, MODEL);
    expect((await setEnabled(true)).setModelRoutingEnabled).toMatchObject({ active: true });
    const before = { requests: await routerRequests(), records: await records() };
    await agentDefinition("planner", null, ["list_available_agents", "list_available_agent_runtimes"]);
    const manager = await delegator("planner");
    const address = `/${segment(names.team!)}`;
    const call = async (tool: string, args: object) => (await manager.calls(callTool(tool, args))).result;
    const listed = await call("list_available_agents", { team: address });
    expect(listed.team?.members, JSON.stringify(listed)).toEqual(expect.arrayContaining([
      { name: "designer", coordinator: true, runtime: AGY, model: MODEL },
      { name: "engineer" }, { name: "reviewer" },
    ]));
    expect((await call("list_available_agents", { team: `/${segment(names.solo!)}` })).isError).toBe(true);
    const report = await call("list_available_agent_runtimes", { runtime: GROK });
    expect(report.agentRuntimes, JSON.stringify(report)).toMatchObject([{ runtime: GROK, models: expect.arrayContaining([
      expect.objectContaining({ id: GROK_MODEL }),
    ]) }]);
    const submit = (model: string) => call("delegate_task", {
      recipient_address: address, description: "Draft a release note.",
      runtime_model: { members: [{ name: "engineer", runtime: GROK, model }] },
    });
    const refused = await submit(MODEL);
    expect(refused, JSON.stringify(refused)).toMatchObject({ delegated: false });
    expect(refused.message).toContain("members[engineer].model");
    expect(refused.message).toContain(GROK_MODEL);
    expect((await manager.tree()).rows.filter(row => row.parentKey !== null)).toHaveLength(0);
    const initialSessions = (await grokSessions()).length;
    const started = await submit(GROK_MODEL);
    const chooser = segment(names.planner!);
    expect(started.launches, JSON.stringify(started)).toEqual(expect.arrayContaining([
      expect.objectContaining({ name: "designer", runtime: AGY, model: MODEL, chosen_by: "agent_default" }),
      expect.objectContaining({ name: "engineer", runtime: GROK, model: GROK_MODEL, chosen_by: "delegator", chooser }),
      expect.objectContaining({ name: "reviewer", runtime: AGY, model: MODEL, chosen_by: "inherited" }),
    ]));
    expect(launchSources(await manager.tree())).toContainEqual(expect.objectContaining({
      runtimeKind: GROK, model: GROK_MODEL, source: expect.objectContaining({ origin: "delegator", chooser }),
    }));
    expect(await grokSessions()).toHaveLength(initialSessions);
    const sent = await call("send_message_to", { target_agent_run_id: started.target_team_coordinator_agent_run_id,
      content: callTool("send_message_to", { recipient_address: "/engineer", content: "Review the note." }) });
    expect(sent, JSON.stringify(sent)).toMatchObject({ accepted: true });
    await until(async () => (await grokSessions()).length > initialSessions, "engineer's first session", 90_000);
    expect((await grokSessions()).slice(initialSessions)).toEqual([GROK_MODEL]);
    expect(await routerRequests()).toEqual(before.requests);
    expect(await records()).toEqual(before.records);
    evidence["MR-778"] = { listed, refused, started, firstSessionModel: (await grokSessions()).at(-1) };
  }, 300_000);
});
