import { prepareLiveHome } from "../helpers/live-test-home.js";
/**
 * Running agents keep their configured MCP tools across a restart and every later change of those tools (autobyteus-741),
 * on the BUILT server: real restarts (SIGTERM, the app's quit), the real startup order (runs restored before the
 * background "MCP Tool Registration" task) and a real stdio MCP server (`autobyteus-ts/tests/fixtures/mcp-stdio-fixture-server.mjs`
 * behind a test-written gate). While `<root>/mcp-gate/hold` exists, every start of the server waits before it answers
 * `initialize` (at most 50 s, under the MCP SDK's 60 s request timeout). While `fail` exists, a start exits 1 after the hold.
 * So a test can keep the configured MCP tools "not settled" for exactly as long as it needs, without a timing bound.
 * The definition lists the server's `cmr_echo` and the platform tool `list_projects`.
 *
 *   CMR-01  (AC-001, AC-003, AC-004, AC-005, AC-008) R1 calls cmr_echo → restart with the server held → R1 is restored and
 *           answers its next input while the load is still held, with no tool notice and its seen record unchanged →
 *           a new run R2 starts in the same window, without the tool → release: after the load R1 has cmr_echo, with no
 *           notice, and the call works. R2 hears "Now available: cmr_echo." and the call works.
 *   CMR-02  (AC-004 alternate) restart with the server held, then failing: R1's input in the window carries no notice and
 *           the record keeps cmr_echo → after the load R1 hears "No longer available: cmr_echo." and the record drops it.
 *   CMR-03  (AC-002, AC-007) re-discovery after the failure → "Now available: cmr_echo."; re-discovery with no change →
 *           no notice, and the call works.
 *   CMR-04  (AC-006) server saved disabled → "No longer available"; enabled + discovered → "Now available"; deleted →
 *           "No longer available"; each time the run's own tool list follows.
 *   CMR-05  (REQ-003, RSK-001) a definition save (removing list_projects) while a re-discovery is held: R1's input in the
 *           window carries no removal and the record keeps both names → after the re-discovery R1 hears only
 *           "No longer available: list_projects."
 *   CMR-01-CLAUDE, CMR-01-CODEX  CMR-01 on the real Claude CLI (applies a new list at once) and the real Codex app-server
 *           (takes it at its next turn start), with natural-language turns; the tool call is read from the run's history.
 *
 * Runtimes: the scripted AGY CLI (`tests/fixtures/agy-failure-cli.mjs`, `linked_skills`: `LIST_TOOLS` replies with the
 * tools of the run's Agent Tools session, `CALL_TOOL:{…}` calls one), Claude (vault key, api-key mode, haiku) and Codex
 * (gpt-6.1-terra or CODEX_E2E_MODEL). Isolation as TESTING.md says. Each runtime runs on its own built node with its own
 * data root, HOME and CLI home; nothing of the user's AutoByteus, Claude or Codex data is read or written.
 * Gates (each runtime alone): RUN_AGY_FAILURE_E2E=1 with ANTIGRAVITY_CLI_COMMAND=<abs agy-failure-cli.mjs>;
 *   RUN_CLAUDE_E2E=1 with AUTOBYTEUS_TEST_VAULT=https://127.0.0.1:29780; RUN_CODEX_E2E=1 (the host's ~/.codex/auth.json).
 * Built server first: pnpm -C autobyteus-server-ts build. Command (the real HOME only to find the CLIs):
 *   env -i PATH="$PATH" HOME="$HOME" USER="$USER" LOGNAME="$LOGNAME" TMPDIR="$TMPDIR" <gate> \
 *     pnpm -C autobyteus-server-ts exec vitest run tests/e2e/restart-resume/configured-mcp-tools-after-restart.e2e.test.ts --no-watch
 * CMR_E2E_EVIDENCE_DIR (optional) keeps each case's summary.
 */
import fs from "node:fs/promises";
import { existsSync, readFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { spawnSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";
import WebSocket from "ws";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  executeGraphql,
  removeOwnedTestRuntime,
  startBuiltTestServer,
  testRuntimeRoot,
} from "../../../../test-support/live-e2e/test-runtime-bootstrap.mjs";
import { capturedTestVaultSetting } from "../../../../test-support/test-vault/test-vault-selection.js";
import { sendE2eSendMessageCommand } from "../helpers/websocket-command-helpers.js";
import { agentStreamFramesOf } from "../helpers/agent-stream-frames.js";
import { historyEntriesOfFrames } from "../../helpers/history-entries.js";

type Json = Record<string, any>;
type Wire = { type: string; payload: Json };
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const which = (command: string): string => {
  const found = spawnSync("/bin/sh", ["-c", `command -v ${command}`], { encoding: "utf8" }).stdout.trim();
  return found && path.isAbsolute(found) ? found : "";
};
const until = async (check: () => boolean | Promise<boolean>, label: string, ms = 120_000) => {
  const deadline = Date.now() + ms;
  let last: unknown;
  while (Date.now() < deadline) { try { if (await check()) return; } catch (error) { last = error; } await wait(200); }
  throw new Error(`Timed out: ${label}${last ? ` (${String(last)})` : ""}`);
};

const BUILT = existsSync(path.resolve("dist/app.js"));
const TEST_VAULT = capturedTestVaultSetting() ?? "";
const AGY_CLI = process.env.ANTIGRAVITY_CLI_COMMAND ?? "";
const AGY_ENABLED = process.env.RUN_AGY_FAILURE_E2E === "1" && BUILT && AGY_CLI !== ""
  && spawnSync(AGY_CLI, ["--version"], { stdio: "ignore" }).status === 0;
const CLAUDE_CLI = which("claude");
const CODEX_CLI = which("codex");
const CODEX_AUTH = path.join(os.homedir(), ".codex", "auth.json");
const CLAUDE_ENABLED = process.env.RUN_CLAUDE_E2E === "1" && BUILT && TEST_VAULT !== "" && CLAUDE_CLI !== "";
const CODEX_ENABLED = process.env.RUN_CODEX_E2E === "1" && BUILT && CODEX_CLI !== "" && existsSync(CODEX_AUTH);
const EVIDENCE_DIR = process.env.CMR_E2E_EVIDENCE_DIR?.trim() || "";

const FIXTURE = fileURLToPath(new URL("../../../../autobyteus-ts/tests/fixtures/mcp-stdio-fixture-server.mjs", import.meta.url));
const SERVER_ID = "cmr";
const ECHO = "cmr_echo";
const PLATFORM_TOOL = "list_projects";
const LOAD_DONE = "Background task 'MCP Tool Registration' completed successfully.";
/** A pass runs asynchronously after its trigger (as `live-tool-list-updates.e2e.test.ts` waits after a save). */
const PASS_MS = 3_000;
const NOTICE_SENDER = "system.tool_list_update_notifier";

/** The gate in front of the real fixture server: hold while `hold` exists (≤ 50 s), exit 1 while `fail` exists. */
const GATE_SCRIPT = `import { appendFileSync, existsSync } from "node:fs";
const gate = process.env.CMR_MCP_GATE_DIR;
appendFileSync(gate + "/starts.log", process.pid + "\\n");
const started = Date.now();
while (existsSync(gate + "/hold") && Date.now() - started < 50000) await new Promise((resolve) => setTimeout(resolve, 100));
if (existsSync(gate + "/fail")) process.exit(1);
await import(process.env.CMR_MCP_FIXTURE_URL);
`;

type Mode = "scripted" | "live";
/** A turn's history entries, short: kinds, tool calls with their outcome, the text of notices and replies. */
const summarize = (added: Json[]) => added.map((entry) => entry.kind === "tool_call"
  ? { kind: entry.kind, toolName: entry.toolName, toolStatus: entry.toolStatus, toolError: entry.toolError ?? null,
      toolResult: JSON.stringify(entry.toolResult ?? null).slice(0, 200) }
  : { kind: entry.kind, role: entry.role ?? null, content: String(entry.content ?? "").slice(0, 200) });

/** One built node on its own data root and runtime home, restarted in place; one runtime per node. */
const configuredMcpNode = (label: string, runtimeKind: string, mode: Mode,
  runtimeEnvironment: (root: string) => Promise<Record<string, string>>) => {
  const runtimeRoot = path.join(testRuntimeRoot, `configured-mcp-${label}-${process.pid}-${Date.now()}`);
  const gateDir = path.join(runtimeRoot, "mcp-gate");
  let server: Awaited<ReturnType<typeof startBuiltTestServer>> | null = null;
  let environment: Record<string, string> = {};
  let model = "";
  const evidence: Json = { label, runtimeKind, cases: {} };
  const gql = async <T = any>(query: string, variables: Record<string, unknown> = {}): Promise<T> => executeGraphql<T>(server!.serverUrl, query, variables);
  const output = () => server?.output() ?? "";
  /** Each session's server log, kept for the evidence (a failure's cause is read there). */
  const outputs: string[] = [];
  const launch = async () => {
    prepareLiveHome(environment.HOME);
    server = await startBuiltTestServer({ runtimeRoot, ...(TEST_VAULT ? { testVaultSetting: TEST_VAULT } : {}), environment });
  };
  const stop = async () => { if (server) { outputs.push(server.output()); await server.stop(); server = null; } };
  const gate = {
    set: async (name: "hold" | "fail") => { await fs.writeFile(path.join(gateDir, name), ""); },
    clear: async (name: "hold" | "fail") => { await fs.rm(path.join(gateDir, name), { force: true }); },
    starts: () => { try { return readFileSync(path.join(gateDir, "starts.log"), "utf8").split("\n").filter(Boolean).length; } catch { return 0; } },
  };
  const serverInput = (enabled: boolean) => ({ serverId: SERVER_ID, transportType: "STDIO", enabled, toolNamePrefix: SERVER_ID,
    stdioConfig: { command: process.execPath, args: [path.join(runtimeRoot, "gated-mcp-server.mjs")], cwd: runtimeRoot, env: [
      { name: "CMR_MCP_GATE_DIR", secret: false, value: gateDir },
      { name: "CMR_MCP_FIXTURE_URL", secret: false, value: pathToFileURL(FIXTURE).href },
    ] } });
  const configure = async (enabled: boolean) => {
    await gql("mutation($input: McpServerInput!) { configureMcpServer(input: $input) { savedConfig { __typename } } }", { input: serverInput(enabled) });
  };
  const discover = async () => (await gql<{ discoverAndRegisterMcpServerTools: { success: boolean; message: string } }>(
    "mutation($id: String!) { discoverAndRegisterMcpServerTools(serverId: $id) { success message } }", { id: SERVER_ID })).discoverAndRegisterMcpServerTools;
  const deleteServer = async () => (await gql("mutation($id: String!) { deleteMcpServer(serverId: $id) { success message } }", { id: SERVER_ID })).deleteMcpServer as Json;
  const pickModel = async (preferred: string[]) => {
    const snapshots = (await gql("query($runtimeKind: String) { providerModelCatalogSnapshots(runtimeKind: $runtimeKind) { llmModels { modelIdentifier } } }",
      { runtimeKind })).providerModelCatalogSnapshots as Json[];
    const available = snapshots.flatMap((snapshot) => (snapshot.llmModels as Json[]).map((entry) => entry.modelIdentifier as string));
    const chosen = preferred.map((fragment) => available.find((id) => id.includes(fragment))).find(Boolean) ?? available[0];
    expect(chosen, `${runtimeKind} models: ${available.join(", ")}`).toBeTruthy();
    return chosen!;
  };
  const createDefinition = async () => (await gql("mutation($input: CreateAgentDefinitionInput!) { createAgentDefinition(input: $input) { id } }",
    { input: { name: `Configured MCP ${label} ${randomUUID().slice(0, 6)}`, role: "assistant", description: "autobyteus-741 E2E",
      instructions: "Do exactly what the user asks. Keep replies short.", category: "runtime-e2e", toolNames: [ECHO, PLATFORM_TOOL] } })).createAgentDefinition.id as string;
  const saveTools = async (definitionId: string, toolNames: string[]) => {
    await gql("mutation($input: UpdateAgentDefinitionInput!) { updateAgentDefinition(input: $input) { id } }", { input: { id: definitionId, toolNames } });
  };
  const createRun = async (definitionId: string, name: string) => {
    const workspace = path.join(runtimeRoot, `workspace-${name}`);
    await fs.mkdir(workspace, { recursive: true });
    const created = (await gql("mutation($input: CreateAgentRunInput!) { createAgentRun(input: $input) { success message runId } }",
      { input: { agentDefinitionId: definitionId, runtimeKind, llmModelIdentifier: model, llmConfig: null, autoExecuteTools: true, workspaceRootPath: workspace } })).createAgentRun as Json;
    expect(created.success, created.message).toBe(true);
    return created.runId as string;
  };
  const isActive = async (runId: string) =>
    (await gql(`query($id:String!){getAgentRunResumeConfig(runId:$id){isActive}}`, { id: runId })).getAgentRunResumeConfig.isActive === true;
  const entries = async (runId: string): Promise<Json[]> => (historyEntriesOfFrames((await gql(
    `query($id:String!){getRunProjection: agentRunHistoryPage(agentRunId: $id) { conversation: frames }}`, { id: runId })).getRunProjection?.conversation ?? []) ?? []) as Json[];
  const seen = async (runId: string): Promise<string[] | null> => {
    const raw = await fs.readFile(path.join(runtimeRoot, "memory", "agents", runId, "seen_tool_names.json"), "utf8").catch(() => null);
    return raw === null ? null : (JSON.parse(raw) as { toolNames: string[] }).toolNames;
  };
  const turnEnded = (message: Wire) => message.type === "TURN_COMPLETED" || message.type === "TURN_INTERRUPTED";
  const failed = (message: Wire) => message.type === "ERROR" || (message.type === "AGENT_COMMAND_ACK" && message.payload.state !== "accepted");

  /** The person's message on the run's own stream. Resolves once the turn ends, with the reply, this turn's tool
   * notices and the history entries the turn added. */
  const talk = async (runId: string, content: string, label: string) => {
    const before = (await entries(runId)).length;
    const messages: Wire[] = [];
    const socket = new WebSocket(`ws://127.0.0.1:${new URL(server!.serverUrl).port}/ws/agent/${runId}`);
    socket.on("message", (raw: unknown) => {
      try {
        for (const frame of agentStreamFramesOf(JSON.parse(String(raw)) as never) as unknown as Array<{ type?: string; payload?: Json }>) {
          if (typeof frame.type === "string") messages.push({ type: frame.type, payload: frame.payload && typeof frame.payload === "object" ? frame.payload : {} });
        }
      } catch { /* diagnostic rows only */ }
    });
    await new Promise<void>((resolve, reject) => { socket.once("open", () => resolve()); socket.once("error", reject); });
    await until(() => messages.some((m) => m.type === "CONNECTED"), `${label}: CONNECTED`);
    sendE2eSendMessageCommand(socket, { agent_run_id: runId, content });
    await until(() => messages.some(turnEnded) || messages.some(failed), `${label}: the turn ended`, 300_000);
    await wait(1_000);
    socket.close();
    expect(messages.filter(failed).map((m) => m.payload), `${label}: errors`).toEqual([]);
    const added = (await entries(runId)).slice(before);
    const reply = messages.filter((m) => m.type === "SEGMENT_CONTENT").map((m) => String(m.payload.delta ?? "")).join("");
    const notices = added.filter((entry) => entry.kind === "system_task_notification" && entry.senderId === NOTICE_SENDER).map((entry) => String(entry.content ?? ""));
    return { reply, notices, added };
  };
  /** The tools of the run's Agent Tools session (scripted AGY only). */
  const listTools = async (runId: string, label: string) => {
    const turn = await talk(runId, "LIST_TOOLS", label);
    const match = /TOOLS:(\[.*\])/s.exec(turn.reply);
    expect(match, `${label}: TOOLS reply (${turn.reply.slice(0, 300)})`).toBeTruthy();
    return { ...turn, tools: (JSON.parse(match![1]) as Array<{ name: string }>).map((tool) => tool.name) };
  };
  /** Calls cmr_echo with a token; `ok` when the tool answered with it. */
  const callEcho = async (runId: string, label: string) => {
    const token = `CMR-${randomUUID().slice(0, 6).toUpperCase()}`;
    if (mode === "scripted") {
      const turn = await talk(runId, `CALL_TOOL:${JSON.stringify({ name: ECHO, arguments: { text: token } })}`, label);
      return { ...turn, ok: turn.reply.startsWith("CALLED:") && turn.reply.includes(token) && !turn.reply.includes("\"isError\":true") };
    }
    // No "if you do not have it" escape: Codex lists MCP tools only inside its code-mode `exec` (`ALL_TOOLS`), and with
    // an escape the model may answer without looking (seen once on gpt-6.1-terra). A tool that is really absent still
    // fails the case: the model finds no such tool, and no successful call is recorded.
    const turn = await talk(runId, `Look up your ${ECHO} tool (an MCP tool) and call it once with text "${token}". Then reply with exactly: DONE`, label);
    const calls = turn.added.filter((entry) => entry.kind === "tool_call" && typeof entry.toolName === "string"
      && (entry.toolName === ECHO || entry.toolName.endsWith(`__${ECHO}`) || entry.toolName.endsWith(`.${ECHO}`)));
    const ok = calls.some((entry) => !entry.toolError && entry.toolStatus === "success" && JSON.stringify(entry.toolResult ?? "").includes(token));
    return { ...turn, ok, calls };
  };
  /** A turn that only proves the run answers (in the held window). */
  const windowTurn = async (runId: string, label: string) => mode === "scripted"
    ? listTools(runId, label)
    : { ...(await talk(runId, "Reply with exactly: OK", label)), tools: null as string[] | null };
  const restart = async (caseId: string, restored: number) => {
    await stop();
    await launch();
    await until(() => output().includes("Running runs after the restart:"), `${caseId}: the restore summary`);
    const summary = output().match(/Running runs after the restart: [^\n]*/)?.[0] ?? "";
    expect(summary, `${caseId}: the restore`).toBe(`Running runs after the restart: ${restored} brought back, 0 skipped, 0 failed`);
    return summary;
  };
  const keep = async (caseId: string, value: unknown) => {
    evidence.cases[caseId] = value;
    if (!EVIDENCE_DIR) return;
    await fs.mkdir(EVIDENCE_DIR, { recursive: true });
    await fs.writeFile(path.join(EVIDENCE_DIR, `configured-mcp-${label}.json`), JSON.stringify(evidence, null, 2).replaceAll(runtimeRoot, "<RUNTIME_ROOT>"));
  };
  const state = { definitionId: "", r1: "", r2: "" };

  /** CMR-01 on this node's runtime. */
  const restartJourney = async (caseId: string) => {
    const log: Json = { caseId };
    await configure(true);
    const discovered = await discover();
    expect(discovered.success, discovered.message).toBe(true);
    state.definitionId = await createDefinition();
    state.r1 = await createRun(state.definitionId, "r1");
    const first = await callEcho(state.r1, `${caseId} R1 before the restart`);
    log.before = { ok: first.ok, notices: first.notices, added: summarize(first.added) };
    expect(first.ok, `${caseId}: R1 calls ${ECHO} before the restart (${first.reply.slice(0, 300)}; ${JSON.stringify(log.before.added).slice(0, 1200)})`).toBe(true);
    expect(await seen(state.r1), `${caseId}: R1's seen record before the restart`).toEqual(expect.arrayContaining([ECHO, PLATFORM_TOOL]));
    await until(async () => JSON.parse(await fs.readFile(path.join(runtimeRoot, "restart-resume", "running-runs.json"), "utf8").catch(() => "null"))
      ?.runs?.some((run: Json) => run.rootRunId === state.r1) === true, `${caseId}: R1 recorded running`, 15_000);

    // The restart: the configured MCP server is held at its start, so the background load cannot end yet.
    await gate.set("hold");
    log.summary = await restart(caseId, 1);
    await until(() => isActive(state.r1), `${caseId}: R1 running again`);
    const inWindow = await windowTurn(state.r1, `${caseId} R1 in the held window`);
    state.r2 = await createRun(state.definitionId, "r2");
    const r2Window = mode === "scripted" ? await listTools(state.r2, `${caseId} R2 in the held window`) : null;
    const seenInWindow = await seen(state.r1);
    const loadDoneInWindow = output().includes(LOAD_DONE);
    log.window = { r1Tools: inWindow.tools, r1Notices: inWindow.notices, r1Seen: seenInWindow, r2Tools: r2Window?.tools ?? null,
      r2Notices: r2Window?.notices ?? null, loadDoneInWindow };
    expect(loadDoneInWindow, `${caseId}: the restored run answered while the MCP load was still running (REQ-007)`).toBe(false);
    expect(inWindow.notices, `${caseId}: no tool notice for R1 while the configured tools are not settled (AC-003)`).toEqual([]);
    if (inWindow.tools) expect(inWindow.tools, `${caseId}: R1 lacks ${ECHO} before the load`).not.toContain(ECHO);
    expect(seenInWindow, `${caseId}: R1's seen record keeps ${ECHO} (AC-003)`).toEqual(expect.arrayContaining([ECHO, PLATFORM_TOOL]));
    if (r2Window) {
      expect(r2Window.tools, `${caseId}: R2 starts without ${ECHO}`).not.toContain(ECHO);
      expect(r2Window.notices, `${caseId}: R2's first input carries no notice`).toEqual([]);
    }

    await gate.clear("hold");
    await until(() => output().includes(LOAD_DONE), `${caseId}: the MCP load ended`, 90_000);
    await wait(PASS_MS);
    if (mode === "scripted") {
      const after = await listTools(state.r1, `${caseId} R1 after the load`);
      log.r1AfterTools = after.tools;
      log.r1AfterToolsNotices = after.notices;
      expect(after.tools, `${caseId}: R1 has ${ECHO} after the load, with no input in between (AC-001)`).toContain(ECHO);
      expect(after.notices, `${caseId}: no notice: R1 has the names it was last told (AC-004)`).toEqual([]);
    }
    const r1Call = await callEcho(state.r1, `${caseId} R1 calls after the load`);
    log.r1After = { ok: r1Call.ok, notices: r1Call.notices, seen: await seen(state.r1), added: summarize(r1Call.added) };
    await keep(caseId, log);
    expect(r1Call.ok, `${caseId}: R1's ${ECHO} works after the load (AC-001) (${r1Call.reply.slice(0, 300)}; ${JSON.stringify(log.r1After.added).slice(0, 1200)})`).toBe(true);
    expect(r1Call.notices, `${caseId}: R1 hears nothing about its tools (AC-004)`).toEqual([]);
    expect(log.r1After.seen, `${caseId}: R1's seen record still lists ${ECHO}`).toEqual(expect.arrayContaining([ECHO, PLATFORM_TOOL]));
    const r2Call = await callEcho(state.r2, `${caseId} R2 calls after the load`);
    log.r2After = { ok: r2Call.ok, notices: r2Call.notices, seen: await seen(state.r2), added: summarize(r2Call.added) };
    expect(r2Call.notices.join("\n"), `${caseId}: R2 hears that ${ECHO} came (AC-005)`).toContain(`Now available: ${ECHO}.`);
    expect(r2Call.notices.join("\n"), `${caseId}: and nothing was removed`).not.toContain("No longer available");
    expect(r2Call.ok, `${caseId}: R2's ${ECHO} works after the load (${r2Call.reply.slice(0, 300)})`).toBe(true);
    await keep(caseId, log);
  };

  return {
    runtimeRoot, gate, state, configure, discover, deleteServer, saveTools, talk, listTools, callEcho, seen, restart, isActive,
    output, keep, restartJourney,
    setModel: (value: string) => { model = value; evidence.model = value; },
    pickModel,
    setUp: async () => {
      await fs.mkdir(gateDir, { recursive: true });
      await fs.writeFile(path.join(runtimeRoot, "gated-mcp-server.mjs"), GATE_SCRIPT);
      environment = await runtimeEnvironment(runtimeRoot);
      await launch();
    },
    tearDown: async () => {
      try {
        await gate.clear("hold"); await gate.clear("fail"); await stop();
        if (EVIDENCE_DIR) {
          await fs.mkdir(EVIDENCE_DIR, { recursive: true });
          await fs.writeFile(path.join(EVIDENCE_DIR, `configured-mcp-${label}-server.log`),
            outputs.map((text, index) => `=== server session ${index + 1}\n${text}`).join("\n").replaceAll(runtimeRoot, "<RUNTIME_ROOT>"));
        }
      } finally { await removeOwnedTestRuntime(runtimeRoot); }
    },
  };
};

describe.runIf(AGY_ENABLED)("configured MCP tools across a restart and later changes (scripted AGY)", () => {
  const node = configuredMcpNode("agy", "antigravity_cli", "scripted", async (root) => {
    const home = path.join(root, "agy-home");
    await fs.mkdir(home, { recursive: true });
    return { HOME: home, ANTIGRAVITY_CLI_COMMAND: AGY_CLI, AGY_FAKE_CASE: "linked_skills" };
  });
  beforeAll(async () => { await node.setUp(); node.setModel("gemini-3.8-flash-low"); }, 300_000);
  afterAll(async () => { await node.tearDown(); }, 180_000);

  it("CMR-01: a restored run gets its configured MCP tool after the background load, with no false removal; a new run hears it came", async () => {
    await node.restartJourney("CMR-01");
  }, 900_000);

  it("CMR-02: a server that fails at the restart: held while not settled, then a confirmed removal", async () => {
    const { r1 } = node.state;
    await node.gate.set("hold");
    await node.gate.set("fail");
    const summary = await node.restart("CMR-02", 2);
    await until(() => node.isActive(r1), "CMR-02: R1 running again");
    const inWindow = await node.listTools(r1, "CMR-02 R1 in the held window");
    const seenInWindow = await node.seen(r1);
    const loadDoneInWindow = node.output().includes(LOAD_DONE);
    await node.gate.clear("hold");
    await until(() => node.output().includes(LOAD_DONE), "CMR-02: the MCP load ended", 90_000);
    await wait(PASS_MS);
    const after = await node.talk(r1, "Hello.", "CMR-02 R1 after the failed load");
    const seenAfter = await node.seen(r1);
    await node.gate.clear("fail");
    await node.keep("CMR-02", { summary, window: { tools: inWindow.tools, notices: inWindow.notices, seen: seenInWindow, loadDoneInWindow },
      after: { notices: after.notices, seen: seenAfter } });
    expect(loadDoneInWindow, "CMR-02: the input was in the window").toBe(false);
    expect(inWindow.notices, "CMR-02: no notice while not settled").toEqual([]);
    expect(seenInWindow, "CMR-02: the record keeps the tool while not settled").toEqual(expect.arrayContaining([ECHO, PLATFORM_TOOL]));
    expect(after.notices, "CMR-02: one notice after settling").toHaveLength(1);
    expect(after.notices[0], "CMR-02: the confirmed removal (AC-004 alternate)").toContain(`No longer available: ${ECHO}.`);
    expect(seenAfter, "CMR-02: the record drops the tool").not.toContain(ECHO);
    expect(seenAfter, "CMR-02: and keeps the rest").toContain(PLATFORM_TOOL);
  }, 600_000);

  it("CMR-03: re-discovery gives the tool back with \"Now available\"; a re-discovery with no change says nothing", async () => {
    const { r1 } = node.state;
    const first = await node.discover();
    expect(first.success, first.message).toBe(true);
    await wait(PASS_MS);
    const back = await node.listTools(r1, "CMR-03 R1 after the re-discovery");
    const again = await node.discover();
    expect(again.success, again.message).toBe(true);
    await wait(PASS_MS);
    const call = await node.callEcho(r1, "CMR-03 R1 calls after an unchanged re-discovery");
    await node.keep("CMR-03", { back: { tools: back.tools, notices: back.notices }, unchanged: { ok: call.ok, notices: call.notices } });
    expect(back.tools, "CMR-03: the tool is back in the run's session (AC-002)").toContain(ECHO);
    expect(back.notices.join("\n"), "CMR-03: \"Now available\" (REQ-004)").toContain(`Now available: ${ECHO}.`);
    expect(call.notices, "CMR-03: an unchanged re-discovery posts nothing (AC-007)").toEqual([]);
    expect(call.ok, `CMR-03: the tool works (${call.reply.slice(0, 300)})`).toBe(true);
  }, 600_000);

  it("CMR-04: disable, enable and delete reach the running agent with true notices", async () => {
    const { r1 } = node.state;
    await node.configure(false);
    await wait(PASS_MS);
    const disabled = await node.listTools(r1, "CMR-04 R1 after the disable");
    await node.configure(true);
    const rediscovered = await node.discover();
    expect(rediscovered.success, rediscovered.message).toBe(true);
    await wait(PASS_MS);
    const enabled = await node.listTools(r1, "CMR-04 R1 after the enable");
    const deleted = await node.deleteServer();
    expect(deleted.success, deleted.message).toBe(true);
    await wait(PASS_MS);
    const gone = await node.listTools(r1, "CMR-04 R1 after the delete");
    await node.keep("CMR-04", { disabled: { tools: disabled.tools, notices: disabled.notices }, enabled: { tools: enabled.tools, notices: enabled.notices },
      deleted: { tools: gone.tools, notices: gone.notices }, seenAfterDelete: await node.seen(r1) });
    expect(disabled.tools, "CMR-04: disabled: the run loses the tool").not.toContain(ECHO);
    expect(disabled.notices.join("\n"), "CMR-04: disabled: told (AC-006)").toContain(`No longer available: ${ECHO}.`);
    expect(enabled.tools, "CMR-04: enabled + discovered: the run has it").toContain(ECHO);
    expect(enabled.notices.join("\n"), "CMR-04: enabled: told").toContain(`Now available: ${ECHO}.`);
    expect(gone.tools, "CMR-04: deleted: the run loses the tool").not.toContain(ECHO);
    expect(gone.notices.join("\n"), "CMR-04: deleted: told (AC-006)").toContain(`No longer available: ${ECHO}.`);
  }, 600_000);

  it("CMR-05: a definition save during a held re-discovery: the removal waits until settled", async () => {
    const { r1, definitionId } = node.state;
    await node.configure(true);
    const restored = await node.discover();
    expect(restored.success, restored.message).toBe(true);
    await wait(PASS_MS);
    const back = await node.talk(r1, "Hello.", "CMR-05 R1 after the server came back");
    expect(back.notices.join("\n"), "CMR-05: the tool came back").toContain(`Now available: ${ECHO}.`);

    await node.gate.set("hold");
    const startsBefore = node.gate.starts();
    let discoverEnded = false;
    const held = node.discover().finally(() => { discoverEnded = true; });
    await until(() => node.gate.starts() > startsBefore, "CMR-05: the held re-discovery started the server");
    await node.saveTools(definitionId, [ECHO]);
    await wait(PASS_MS);
    const inWindow = await node.listTools(r1, "CMR-05 R1 during the held re-discovery");
    const seenInWindow = await node.seen(r1);
    const stillHeld = !discoverEnded;
    await node.gate.clear("hold");
    const result = await held;
    expect(result.success, result.message).toBe(true);
    await wait(PASS_MS);
    const after = await node.listTools(r1, "CMR-05 R1 after the re-discovery");
    const seenAfter = await node.seen(r1);
    await node.keep("CMR-05", { window: { tools: inWindow.tools, notices: inWindow.notices, seen: seenInWindow, stillHeld },
      after: { tools: after.tools, notices: after.notices, seen: seenAfter } });
    expect(stillHeld, "CMR-05: the input was during the re-discovery").toBe(true);
    expect(inWindow.tools, "CMR-05: the run's list follows the registry (DEC-003)").not.toContain(PLATFORM_TOOL);
    expect(inWindow.notices, "CMR-05: no removal announced while not settled (REQ-003)").toEqual([]);
    expect(seenInWindow, "CMR-05: the record keeps both names while not settled").toEqual(expect.arrayContaining([ECHO, PLATFORM_TOOL]));
    expect(after.tools, "CMR-05: after settling the run has the tool").toContain(ECHO);
    expect(after.tools, "CMR-05: and not the removed one").not.toContain(PLATFORM_TOOL);
    expect(after.notices, "CMR-05: one notice after settling").toHaveLength(1);
    expect(after.notices[0], "CMR-05: the confirmed removal").toContain(`No longer available: ${PLATFORM_TOOL}.`);
    expect(after.notices[0], "CMR-05: nothing about the re-discovered tool").not.toContain(ECHO);
    expect(seenAfter, "CMR-05: the record keeps the tool").toContain(ECHO);
    expect(seenAfter, "CMR-05: the record drops the removed name").not.toContain(PLATFORM_TOOL);
  }, 600_000);
});

describe.runIf(CLAUDE_ENABLED)("configured MCP tools across a restart (the real Claude CLI)", () => {
  const node = configuredMcpNode("claude", "claude_agent_sdk", "live", async (root) => {
    const home = path.join(root, "claude-home");
    await fs.mkdir(path.join(home, "config"), { recursive: true });
    return { HOME: home, CLAUDE_CONFIG_DIR: path.join(home, "config"), AUTOBYTEUS_CLAUDE_AUTH: "api-key" };
  });
  beforeAll(async () => { await node.setUp(); node.setModel(await node.pickModel(["haiku"])); }, 300_000);
  afterAll(async () => { await node.tearDown(); }, 180_000);
  it("CMR-01-CLAUDE: the restored run gets the tool after the load (at once), no false removal; a new run hears it came", async () => {
    await node.restartJourney("CMR-01-CLAUDE");
  }, 1_200_000);
});

describe.runIf(CODEX_ENABLED)("configured MCP tools across a restart (the real Codex app-server)", () => {
  const node = configuredMcpNode("codex", "codex_app_server", "live", async (root) => {
    const codexHome = path.join(root, "codex-home");
    await fs.mkdir(codexHome, { recursive: true });
    await fs.symlink(CODEX_AUTH, path.join(codexHome, "auth.json"));
    await fs.mkdir(path.join(root, "isolated-home"), { recursive: true });
    return { HOME: path.join(root, "isolated-home"), CODEX_HOME: codexHome };
  });
  beforeAll(async () => { await node.setUp(); node.setModel(await node.pickModel([process.env.CODEX_E2E_MODEL?.trim() || "gpt-6.1-terra"])); }, 300_000);
  afterAll(async () => { await node.tearDown(); }, 180_000);
  it("CMR-01-CODEX: the restored run gets the tool at its next turn start, no false removal; a new run hears it came", async () => {
    await node.restartJourney("CMR-01-CODEX");
  }, 1_200_000);
});
