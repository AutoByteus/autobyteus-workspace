import { prepareLiveHome } from "../../helpers/live-test-home.js";
/**
 * Native (AutoByteus runtime) long turns on the BUILT server (autobyteus-90): mid-turn compaction and messages taken into
 * a running turn, with a real model where the criterion asks for one.
 *
 * `dist/app.js` runs as a child process on a test-owned runtime root (`startBuiltTestServer`); the test drives it as the
 * app does (GraphQL, `/ws/agent/<id>`, `/ws/agent-team/<id>`). A recorder loaded into the server process
 * (`tests/fixtures/provider-call-recorder.mjs`, `NODE_OPTIONS=--import`) keeps every provider request body as production
 * built it, with the server clock's times of the request, its response headers and its end (never headers or keys).
 *
 * Cases:
 *   LT90-E2E-001 (AC-002, REQ-001, QR-003; live Anthropic) a native Claude agent (Haiku 5.5, thinking on with high effort as
 *                the run's model settings set it) reads four files with `run_bash` in one long turn. Settings lower the
 *                context window (`AUTOBYTEUS_ACTIVE_CONTEXT_TOKENS_OVERRIDE`, trigger ratio) after a first short turn, sized
 *                from its observed prompt, so the request after the third read crosses the trigger. The compaction runs
 *                inside the running turn, after that response's tool call ran and before the turn's next model request;
 *                Anthropic accepts the summary request and the request after it, which starts with the summary and keeps the
 *                current tool call (without its thinking) and its result; the compaction card is in that turn (live stream;
 *                stored history has no native compaction card, FU-005).
 *   LT90-E2E-002 (AC-009, REQ-008..011, UC-010; live Anthropic) a Team: the coordinator is the repository's scripted
 *                Antigravity CLI (`tests/fixtures/agy-failure-cli.mjs`), which calls the real `send_message_to` when the
 *                test opens a gate; the native member works through a three-step task. A note sent while the member's
 *                command runs (the command is moved to the background after 3 s, autobyteus-925) and one sent while its
 *                model response streams are taken into the running turn at its next model request, once each, in order,
 *                with the same sender attribution as a message that starts a turn; a note sent while the final answer
 *                streams starts the member's next turn. Stored history shows each once, and every stored raw trace of the
 *                member has its own id (ESC-001).
 *   LT90-E2E-004 (AC-008 of autobyteus-925, UC-009, ESC-001; live Anthropic) the same Team shape: while the native
 *                member's command runs, the user sends it a message and then the lead sends a note. The command is moved
 *                to the background, and both are in the turn's next model request, in order, once each.
 *   LT90-E2E-003 (UC-006, REQ-003, CR-004; no gate, no key) a size refusal from a model with no context-window metadata
 *                (no token budget, so no compaction is possible) ends the turn at once with the size message; see its
 *                describe block below.
 *
 * Gate: RUN_NATIVE_LONG_TURN_LIVE_E2E=1 for the live cases, with `provider.anthropic.api-key` in the test vault
 * (AUTOBYTEUS_TEST_VAULT, TESTING.md#test-vault; a missing key is reported as a skip, never a pass). Prerequisite:
 * `pnpm -C autobyteus-server-ts build`. From `autobyteus-server-ts`, in a clean environment:
 * Prepare ISO_HOME and the sharing address first (TESTING.md#test-vault, Private HOME).
 *   env -i PATH="$PATH" HOME="$ISO_HOME" TMPDIR="$TMPDIR" AUTOBYTEUS_TEST_VAULT="$AUTOBYTEUS_TEST_VAULT" \
 *     RUN_NATIVE_LONG_TURN_LIVE_E2E=1 ./node_modules/.bin/vitest run tests/e2e/runtime/autobyteus-runtime/autobyteus-native-long-turn-live-built-server.e2e.test.ts --no-watch
 * Optional: LT90_E2E_ANTHROPIC_MODEL (default claude-haiku-5-5), LT90_E2E_EVIDENCE_DIR (case receipts, request summaries).
 * Cost: small (Haiku 5.5; about 15 calls of under 25K input tokens each).
 */
import fs from "node:fs/promises";
import http from "node:http";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import WebSocket from "ws";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  executeGraphql,
  removeOwnedTestRuntime,
  startBuiltTestServer,
  testRuntimeRoot,
} from "../../../../../test-support/live-e2e/test-runtime-bootstrap.mjs";
import { capturedTestVaultSetting } from "../../../../../test-support/test-vault/test-vault-selection.js";
import { sendE2eSendMessageCommand } from "../../helpers/websocket-command-helpers.js";
import { agentStreamFramesOf, memberStreamPath } from "../../helpers/agent-stream-frames.js";
import { HISTORY_WINDOW_QUERY, historyEntriesOfFrames, type HistoryFrame } from "../../../helpers/history-entries.js";
import { summaryRequestMode, requestMessages } from "../../helpers/native-runtime-live-harness.js";
import { COMPACTION_SUMMARY_HEADINGS } from "autobyteus-ts/memory/compaction/compaction-summary-parser.js";

type Json = Record<string, any>;
type Frame = { type: string; payload: Json; at: number };
type RecordedCall = { index: number; at: number; host: string; pathname: string; body: Json; headersAt?: number; status?: number;
  endAt?: number; stopReasons?: string[]; toolUse?: boolean; usage?: Json; errorBody?: string | null };

const BUILT = existsSync(path.resolve("dist/app.js"));
const TEST_VAULT = capturedTestVaultSetting()?.trim() || "";
const LIVE = process.env.RUN_NATIVE_LONG_TURN_LIVE_E2E === "1" && BUILT && TEST_VAULT !== "";
const MODEL = process.env.LT90_E2E_ANTHROPIC_MODEL?.trim() || "claude-haiku-5-5";
const EVIDENCE_DIR = process.env.LT90_E2E_EVIDENCE_DIR?.trim() || "";
const RECORDER = path.resolve("tests/fixtures/provider-call-recorder.mjs");
const AGY_CLI = path.resolve("tests/fixtures/agy-failure-cli.mjs");
const STEP_MS = 600_000;
const NATIVE = "autobyteus";
/** Case receipts, written to LT90_E2E_EVIDENCE_DIR after each describe block. */
const receipts: Json = {};
const writeReceipts = async () => {
  if (!EVIDENCE_DIR) return;
  await fs.mkdir(EVIDENCE_DIR, { recursive: true });
  await fs.writeFile(path.join(EVIDENCE_DIR, "LT90-receipts.json"), `${JSON.stringify(receipts, null, 2).split(testRuntimeRoot).join("<test-runtime-root>")}\n`);
};

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const until = async <T>(check: () => T | null | undefined | false | Promise<T | null | undefined | false>, label: string, ms = STEP_MS): Promise<T> => {
  const deadline = Date.now() + ms;
  while (Date.now() < deadline) { const value = await check(); if (value) return value; await wait(100); }
  throw new Error(`Timed out after ${ms} ms: ${label}`);
};

/** The recorder's file as calls: request, headers and end lines joined by index. */
const readCalls = (file: string): RecordedCall[] => {
  if (!existsSync(file)) return [];
  const calls = new Map<number, RecordedCall>();
  for (const line of readFileSync(file, "utf8").split("\n").filter(Boolean)) {
    const entry = JSON.parse(line) as Json;
    if (entry.event === "request") calls.set(entry.index, { index: entry.index, at: entry.at, host: entry.host, pathname: entry.pathname, body: entry.body });
    const call = calls.get(entry.index);
    if (!call) continue;
    if (entry.event === "headers") Object.assign(call, { headersAt: entry.at, status: entry.status });
    if (entry.event === "end") Object.assign(call, { endAt: entry.at, status: entry.status, stopReasons: entry.stopReasons, toolUse: entry.toolUse, usage: entry.usage, errorBody: entry.errorBody });
  }
  return [...calls.values()].sort((a, b) => a.index - b.index);
};
const promptOf = (call: RecordedCall) => (call.usage?.input ?? 0) + (call.usage?.cacheRead ?? 0) + (call.usage?.cacheWrite ?? 0);
const isSummary = (call: RecordedCall) => summaryRequestMode(call.body) !== null;
/** The (role, block types) shape of an Anthropic request's messages, for evidence. */
const shapeOf = (body: Json) => (Array.isArray(body.messages) ? body.messages as Json[] : []).map((message) => ({
  role: message.role,
  blocks: typeof message.content === "string" ? ["text"] : (message.content as Json[]).map((block) => block.type),
}));
const summarizeCall = (call: RecordedCall) => ({
  index: call.index, at: call.at, headersAt: call.headersAt ?? null, endAt: call.endAt ?? null, status: call.status ?? null,
  stopReasons: call.stopReasons ?? [], toolUse: call.toolUse ?? null, usage: call.usage ?? null, summaryMode: summaryRequestMode(call.body),
  shape: shapeOf(call.body), thinking: call.body.thinking ?? null, outputConfig: call.body.output_config ?? null, errorBody: call.errorBody ?? null,
});
const digest = (frames: Frame[]) => frames.filter((frame) => !["SEGMENT_CONTENT"].includes(frame.type)).map((frame) => {
  const pick: Json = { type: frame.type, at: frame.at };
  for (const key of ["turn_id", "status", "phase", "trigger", "compaction_operation_id", "code", "message", "tool_name", "segment_type", "agent_run_id"]) {
    const value = frame.payload?.[key];
    if (value !== undefined && value !== null) pick[key] = typeof value === "string" ? value.slice(0, 200) : value;
  }
  return pick;
});
/** The turn of each usage frame on an agent's own stream: the one that ran then (the usage frame does not name it). */
const usageTurnsOf = (frames: Frame[]): string[] => {
  let turn = "";
  return frames.flatMap((frame) => {
    if (frame.type === "TURN_STARTED") turn = String(frame.payload.turn_id);
    return frame.type === "TOKEN_USAGE_UPDATED" ? [turn] : [];
  });
};

/** Four text files of about 4,000 tokens each; each carries one code line. */
const partFiles = (): Record<string, string> => Object.fromEntries(Array.from({ length: 4 }, (_, index) => {
  const n = index + 1;
  const lines = Array.from({ length: 115 }, (_, i) =>
    `Row ${n}.${i + 1}: sensor S${(n * 17 + i) % 41} reported ${(n * 131 + i * 7) % 997} units at station ${(n * 5 + i) % 29}; status nominal.`);
  return [`part-${n}.txt`, [`CODE: LT90-P${n}-${(n * 37) % 101}`, ...lines].join("\n")];
}));

describe.runIf(LIVE)("native long turns on the built server (autobyteus-90, live Anthropic)", () => {
  const runtimeRoot = path.join(testRuntimeRoot, `native-long-turn-${process.pid}-${Date.now()}`);
  const recorderFile = path.join(runtimeRoot, "provider-calls.jsonl");
  let server: Awaited<ReturnType<typeof startBuiltTestServer>> | null = null;
  const sockets: WebSocket[] = [];
  let modelIdentifier = "";
  let maxOutput = 0;

  const gql = <T = any>(query: string, variables: Record<string, unknown> = {}) => executeGraphql<T>(server!.serverUrl, query, variables);
  const setSetting = (key: string, value: string) => gql("mutation($k: String!, $v: String!) { updateServerSetting(key: $k, value: $v) }", { k: key, v: value });
  const calls = () => readCalls(recorderFile);
  const openStream = async (streamPath: string) => {
    const frames: Frame[] = [];
    const url = new URL(server!.serverUrl);
    const socket = new WebSocket(`ws://${url.host}${streamPath}`);
    socket.on("message", (raw) => {
      let parsed: Json;
      try { parsed = JSON.parse(String(raw)) as Json; } catch { return; }
      const at = Date.now();
      for (const frame of agentStreamFramesOf(parsed)) frames.push({ ...frame, at } as Frame);
    });
    await new Promise<void>((resolve, reject) => { socket.once("open", () => resolve()); socket.once("error", reject); });
    sockets.push(socket);
    await until(() => frames.some((frame) => frame.type === "CONNECTED"), `${streamPath} CONNECTED`, 60_000);
    return { frames, socket };
  };

  beforeAll(async () => {
    await fs.mkdir(path.join(runtimeRoot, "home"), { recursive: true });
    prepareLiveHome(path.join(runtimeRoot, "home"));
    server = await startBuiltTestServer({ runtimeRoot, testVaultSetting: TEST_VAULT,
      environment: { HOME: path.join(runtimeRoot, "home"), NODE_OPTIONS: `--import ${RECORDER}`, PROVIDER_CALL_RECORDER_FILE: recorderFile,
        ANTIGRAVITY_CLI_COMMAND: AGY_CLI, AGY_FAKE_CASE: "linked_skills" } });
    const catalog = await gql<{ ensureProviderModelCatalog: { llmModels: Array<{ modelIdentifier: string; value: string; maxOutputTokens: number | null }> } }>(
      "mutation($p: String!, $r: String) { ensureProviderModelCatalog(providerId: $p, runtimeKind: $r) { llmModels { modelIdentifier value maxOutputTokens } } }",
      { p: "ANTHROPIC", r: NATIVE });
    const model = catalog.ensureProviderModelCatalog.llmModels.find((entry) => entry.value === MODEL);
    expect(model, catalog.ensureProviderModelCatalog.llmModels.map((entry) => entry.value).join(", ")).toBeTruthy();
    modelIdentifier = model!.modelIdentifier;
    maxOutput = model!.maxOutputTokens ?? 8192;
  }, 240_000);

  afterAll(async () => {
    for (const socket of sockets.splice(0)) socket.terminate();
    await writeReceipts();
    if (server) await server.stop();
    await removeOwnedTestRuntime(runtimeRoot);
  }, 120_000);

  const createAgent = async (name: string, instructions: string, toolNames: string[]) => (await gql<{ createAgentDefinition: { id: string } }>(
    "mutation($input: CreateAgentDefinitionInput!) { createAgentDefinition(input: $input) { id } }",
    { input: { name: `${name} ${Date.now()}`, role: "engineer", description: "autobyteus-90 native long-turn E2E", instructions, category: "runtime-e2e", toolNames } }))
    .createAgentDefinition.id;
  const workspaceWith = async (label: string, files: Record<string, string>) => {
    const dir = path.join(runtimeRoot, `${label}-workspace`);
    await fs.mkdir(dir, { recursive: true });
    for (const [name, text] of Object.entries(files)) await fs.writeFile(path.join(dir, name), text);
    return dir;
  };

  const runIdOf = async (input: Json) => {
    const created = (await gql("mutation($input: CreateAgentRunInput!) { createAgentRun(input: $input) { success message runId } }", { input })).createAgentRun as Json;
    expect(created.success, created.message).toBe(true);
    return created.runId as string;
  };
  const highTrigger = async () => {
    await setSetting("AUTOBYTEUS_ACTIVE_CONTEXT_TOKENS_OVERRIDE", String(maxOutput + 256 + 800_000));
    await setSetting("AUTOBYTEUS_COMPACTION_TRIGGER_RATIO", "0.95");
  };

  it("LT90-E2E-001: a tool loop that crosses the trigger is compacted inside the running turn; Anthropic accepts the next request; the card is in that turn", async () => {
    await highTrigger();
    const agentId = await createAgent("lt90-reader", [
      "You are a careful engineering agent working in a workspace.",
      "Use the run_bash tool for every command, exactly one command per tool call, in the order the user gives.",
      "When every requested command has run, reply in one line with exactly what the user asked.",
    ].join("\n"), ["run_bash"]);
    const workspace = await workspaceWith("lt90-001", partFiles());
    // The Claude row's thinking switch on with high effort, as a user sets it in the run's model settings.
    const runId = await runIdOf({ agentDefinitionId: agentId, workspaceRootPath: workspace, llmModelIdentifier: modelIdentifier,
      llmConfig: { thinking_enabled: true, reasoning_effort: "high" }, autoExecuteTools: true, runtimeKind: NATIVE });
    const stream = await openStream(`/ws/agent/${runId}`);
    const turn = async (content: string, label: string) => {
      const from = stream.frames.length;
      const callsFrom = calls().length;
      sendE2eSendMessageCommand(stream.socket, { content });
      await until(() => stream.frames.slice(from).some((frame) => frame.type === "TURN_COMPLETED" || frame.type === "ERROR"), `${label} ends`);
      await until(() => stream.frames.slice(from).some((frame) => frame.type === "AGENT_STATUS" && frame.payload.status === "idle"), `${label} idle`, 120_000);
      await until(() => calls().slice(callsFrom).every((call) => call.endAt), `${label} provider calls settled`, 60_000);
      return { frames: stream.frames.slice(from), calls: calls().slice(callsFrom) };
    };

    const warm = await turn("Reply with exactly: READY", "T1");
    const warmPrompt = promptOf(warm.calls.at(-1)!);
    expect(warmPrompt, "the first call reported its prompt").toBeGreaterThan(0);
    // Settings → Compaction, sized from the observed prompt P: the trigger at P + 11,000 tokens, so the request after the
    // third read crosses it and its response calls the fourth read; ratio 0.25 gives an input budget of four times the
    // trigger (no hard cap on the way). The post-compaction target (0.9 of the trigger) then holds the system prompt, tools,
    // summary and the kept fourth read, and the final request stays under the trigger (one compaction, inside the turn).
    const trigger = warmPrompt + 11_000;
    const settings = { AUTOBYTEUS_ACTIVE_CONTEXT_TOKENS_OVERRIDE: String(maxOutput + 256 + 4 * trigger), AUTOBYTEUS_COMPACTION_TRIGGER_RATIO: "0.25" };
    for (const [key, value] of Object.entries(settings)) await setSetting(key, value);

    const long = await turn("Run `cat part-1.txt`, then `cat part-2.txt`, `cat part-3.txt` and `cat part-4.txt` with run_bash, "
      + "one command per tool call, in this order. Before each next command, think through what the file you just read contains. "
      + "Then reply in one line with the four CODE values.", "T2");
    await highTrigger();
    const turnStarts = long.frames.filter((frame) => frame.type === "TURN_STARTED");
    const turnId = String(turnStarts[0]?.payload.turn_id ?? "");
    const compactionFrames = long.frames.filter((frame) => frame.type === "COMPACTION_STATUS");
    const firstOperation = String(compactionFrames[0]?.payload.compaction_operation_id ?? "");
    const firstOpFrames = compactionFrames.filter((frame) => frame.payload.compaction_operation_id === firstOperation);
    const summaries = long.calls.filter(isSummary);
    const summary = summaries[0];
    const agentCallsBefore = summary ? long.calls.filter((call) => !isSummary(call) && call.index < summary.index) : [];
    const crossing = agentCallsBefore.at(-1);
    const after = summary ? long.calls.find((call) => !isSummary(call) && call.index > summary.index) : undefined;
    const summaryMessages = (summary?.body.messages ?? []) as Json[];
    const crossingTurn = summaryMessages.filter((message) => message.role === "assistant").at(-1) as Json | undefined;
    const crossingToolIds = ((crossingTurn?.content ?? []) as Json[]).filter((block) => block.type === "tool_use").map((block) => block.id);
    const afterMessages = (after?.body.messages ?? []) as Json[];
    const afterAssistant = afterMessages.filter((message) => message.role === "assistant");
    const blocks = (message: Json | undefined) => (Array.isArray(message?.content) ? message!.content : []) as Json[];
    const historyFrames = ((await gql(HISTORY_WINDOW_QUERY, { agentRunId: runId, root: null })).agentRunHistoryPage?.frames ?? []) as HistoryFrame[];
    const finalText = long.frames.filter((frame) => frame.type === "SEGMENT_CONTENT").map((frame) => String(frame.payload.delta ?? "")).join("").slice(-300);
    receipts.LT90_E2E_001 = {
      model: MODEL, warmPrompt, trigger, settings, turnId,
      crossing: crossing ? { index: crossing.index, prompt: promptOf(crossing), hadThinking: blocks(crossingTurn).some((block) => block.type === "thinking"), toolUseIds: crossingToolIds } : null,
      summary: summary ? summarizeCall(summary) : null,
      after: after ? { ...summarizeCall(after), prompt: promptOf(after) } : null,
      calls: long.calls.map(summarizeCall), frames: digest(long.frames),
      historyFrameTypes: historyFrames.map((frame) => frame.type), finalText,
    };

    // One turn, ended normally; every provider call of it was accepted.
    expect(long.frames.filter((frame) => frame.type === "ERROR").map((frame) => frame.payload), "no error").toEqual([]);
    expect(turnStarts.length, "the long task is one turn").toBe(1);
    expect(long.frames.some((frame) => frame.type === "TURN_COMPLETED" && frame.payload.turn_id === turnId), "the turn completed").toBe(true);
    for (const call of long.calls) expect(call.status, `call ${call.index}: ${call.errorBody}`).toBe(200);
    // The trigger was crossed by a response of the tool loop, and the compaction ran before the turn's NEXT model request.
    expect(summary, "a summary request was sent in the long turn").toBeDefined();
    expect(crossing, "an agent request preceded the summary").toBeDefined();
    expect(promptOf(crossing!), "the crossing response reported a prompt at or above the trigger").toBeGreaterThanOrEqual(trigger);
    expect(crossing!.stopReasons, "the crossing response was a tool call (the loop continues)").toContain("tool_use");
    expect(after, "the turn sent a model request after the compaction (mid-turn, not after the final answer)").toBeDefined();
    expect(summary!.at, "summary request after the crossing response").toBeGreaterThanOrEqual(crossing!.endAt!);
    expect(after!.at, "the next agent request after the summary").toBeGreaterThanOrEqual(summary!.endAt!);
    // The compaction card of the running turn: requested, started and completed, each in that turn, then the turn goes on.
    expect(firstOpFrames.map((frame) => frame.payload.phase)).toEqual(["requested", "started", "completed"]);
    for (const frame of firstOpFrames) expect(frame.payload.turn_id, `${frame.payload.phase} frame's turn`).toBe(turnId);
    const completedAt = long.frames.indexOf(firstOpFrames.at(-1)!);
    const turnEndAt = long.frames.findIndex((frame) => frame.type === "TURN_COMPLETED");
    expect(completedAt, "the card completes before the turn ends").toBeLessThan(turnEndAt);
    expect(long.frames.slice(completedAt, turnEndAt).some((frame) => frame.type === "SEGMENT_START" && frame.payload.turn_id === turnId),
      "the agent streams again in the same turn after the card").toBe(true);
    // Request N+1: the summary first, then the current tool call (its id from the crossing response, without thinking) and its result.
    expect(String(blocks(afterMessages[0]).map((block) => block.text ?? "").join("") || afterMessages[0]?.content)).toContain(`## ${COMPACTION_SUMMARY_HEADINGS[0]}`);
    expect(crossingToolIds.length, "the crossing response called a tool").toBeGreaterThan(0);
    const kept = afterAssistant[0];
    expect(blocks(kept).filter((block) => block.type === "tool_use").map((block) => block.id), "the current tool call is kept").toEqual(crossingToolIds);
    expect(blocks(kept).filter((block) => block.type === "thinking" || block.type === "redacted_thinking"), "its thinking is not sent after compaction").toEqual([]);
    const keptResults = blocks(afterMessages[afterMessages.indexOf(kept!) + 1]).filter((block) => block.type === "tool_result").map((block) => block.tool_use_id);
    expect(keptResults, "its results follow it").toEqual(crossingToolIds);
    expect(promptOf(after!), "the compacted request is smaller than the crossing one").toBeLessThan(promptOf(crossing!));
  }, 3 * STEP_MS);

  /** A Team whose coordinator is the scripted AGY CLI and whose worker is a native agent; its stream and the worker's own are open. */
  const startTeam = async (label: string, workerInstructions: string) => {
    const workerDefinition = await createAgent(`${label}-worker`, workerInstructions, ["run_bash"]);
    const leadDefinition = await createAgent(`${label}-lead`, "Coordinate the team.", []);
    const teamDefinition = (await gql("mutation($input: CreateAgentTeamDefinitionInput!) { createAgentTeamDefinition(input: $input) { id } }", { input: {
      name: `${label}-team ${Date.now()}`, description: "autobyteus-90 in-turn intake", instructions: "Work together.", coordinatorMemberName: "lead",
      nodes: [{ memberName: "lead", ref: leadDefinition, refScope: "SHARED" }, { memberName: "worker", ref: workerDefinition, refScope: "SHARED" }],
    } })).createAgentTeamDefinition.id as string;
    const workspace = await workspaceWith(label, {});
    const native = { runtimeKind: NATIVE, llmModelIdentifier: modelIdentifier, llmConfig: null, autoExecuteTools: true, workspaceRootPath: workspace };
    const created = (await gql("mutation($input: CreateAgentTeamRunInput!) { createAgentTeamRun(input: $input) { success message teamRunId } }", { input: {
      teamDefinitionId: teamDefinition, teamConfigs: [{ teamAddress: "/", ...native }],
      memberConfigs: [
        // The lead is the repository's scripted Antigravity CLI: it calls the real send_message_to when the test opens each gate.
        { memberAddress: "/lead", agentDefinitionId: leadDefinition, ...native, runtimeKind: "antigravity_cli", llmModelIdentifier: "gemini-3.8-flash-low" },
        { memberAddress: "/worker", agentDefinitionId: workerDefinition, ...native },
      ],
    } })).createAgentTeamRun as Json;
    expect(created.success, created.message).toBe(true);
    const teamRunId = created.teamRunId as string;
    const tree = JSON.parse(await fs.readFile(path.join(runtimeRoot, "memory", "agent_teams", teamRunId, "team_run_execution_tree.json"), "utf8")) as Json;
    const memberId = (address: string) => (tree.rootTeam.members as Json[]).find((member) => member.address === address)!.agentRunId as string;
    const worker = memberId("/worker");
    return { teamRunId, lead: memberId("/lead"), worker, team: await openStream(`/ws/agent-team/${teamRunId}`),
      workerOwn: await openStream(memberStreamPath(worker, "agent_team", teamRunId)) };
  };
  /** Every stored raw trace of a run (each `raw_traces_active.jsonl` under its run folder). */
  const storedTraces = async (runId: string): Promise<Json[]> => {
    const files: string[] = [];
    const walk = async (dir: string): Promise<void> => {
      for (const entry of await fs.readdir(dir, { withFileTypes: true }).catch(() => [])) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) await walk(full);
        else if (entry.name === "raw_traces_active.jsonl" && full.includes(runId)) files.push(full);
      }
    };
    await walk(path.join(runtimeRoot, "memory"));
    return (await Promise.all(files.map((file) => fs.readFile(file, "utf8"))))
      .flatMap((text) => text.split("\n").filter(Boolean).map((line) => JSON.parse(line) as Json));
  };
  /** ESC-001: no two stored traces share an id; the inputs' (user) traces have the time-plus-random shape. */
  const expectUniqueTraceIds = (traces: Json[]) => {
    const ids = traces.map((trace) => String(trace.id));
    expect(ids.length, "the member's raw traces were read").toBeGreaterThan(5);
    expect(new Set(ids).size, "no two raw traces share an id").toBe(ids.length);
    for (const trace of traces.filter((entry) => entry.trace_type === "user")) expect(String(trace.id)).toMatch(/^rt_\d+_[0-9a-f-]{36}$/);
  };
  const traceDigest = (traces: Json[]) => traces.map((trace) => ({ id: trace.id, type: trace.trace_type, turn: trace.turn_id ?? null, content: String(trace.content ?? "").slice(0, 60) }));
  /** User-role messages of a request that carry `text` (the model may quote an input in its own answer). */
  const userMessagesWith = (call: RecordedCall, text: string) => requestMessages(call.body).filter((message) => message.role === "user" && message.text.includes(text)).length;

  it("LT90-E2E-002: Team member messages sent during the native member's tool call and during its model stream are taken into the running turn, once each, in order; one sent during the final answer starts the next turn", async () => {
    await highTrigger();
    const { teamRunId, lead, worker, team, workerOwn } = await startTeam("lt90-002", [
      "You are a diligent engineering agent in a team.",
      "Use the run_bash tool for commands, exactly one command per tool call.",
      "Teammates may send you short notes while you work. Do not stop or start over for them; finish the user's steps in order.",
      "When a command result says it is still running in the background, do not wait for it and do not check on it: go on with the next step.",
    ].join("\n"));
    const gates = [1, 2, 3].map((n) => path.join(runtimeRoot, `lt90-gate-${n}`));
    const notes = [1, 2, 3].map((n) => `LT90-NOTE-${n}: a short status note from the lead, number ${n}. No reply needed.`);
    const callsFrom = calls().length;
    sendE2eSendMessageCommand(team.socket, { agent_run_id: lead, content: `CALL_TOOLS:${JSON.stringify(notes.map((content, index) => ({
      name: "send_message_to", arguments: { target_agent_run_id: worker, content }, untilFile: gates[index] })))}` });
    await until(() => team.frames.some((frame) => frame.type === "AGENT_STATUS" && frame.payload.agent_run_id === lead && frame.payload.status === "running"), "the lead is busy (holding its sends)", 60_000);
    sendE2eSendMessageCommand(team.socket, { agent_run_id: worker, content: [
      "Do these steps in order.",
      "Step 1: run `sleep 20` with run_bash.",
      "Step 2: in one response, first write an essay of about 400 words on the history of river navigation as plain text, then call run_bash with `sleep 6`.",
      "Step 3: reply with a summary of about 200 words of what you did, and list the teammate notes you received. Do not call any tool in this step.",
    ].join("\n") });
    const workerCalls = () => calls().slice(callsFrom).filter((call) => !isSummary(call));
    const gateAt: number[] = [];
    const openGate = async (index: number) => { await fs.writeFile(gates[index]!, "1"); gateAt.push(Date.now()); };
    // Note 1 while the worker's `sleep 20` runs: its first request ended in that tool call. 3 s later the command is
    // moved to the background, and the next request carries its "still running" result and the note.
    await until(() => workerCalls()[0]?.endAt && workerCalls()[0]?.toolUse, "R1 ended in a tool call", 180_000);
    await openGate(0);
    // Note 2 while its second request streams (the essay and the next tool call).
    await until(() => workerCalls()[1]?.headersAt, "R2 streaming", 180_000);
    await openGate(1);
    // Note 3 while its third request streams: the final answer of the turn.
    await until(() => workerCalls()[2]?.headersAt, "R3 streaming", 300_000);
    await openGate(2);
    const arrivals = () => notes.map((note) => team.frames.find((frame) => frame.type === "TEAM_COMMUNICATION_MESSAGE" && frame.payload.message?.content === note));
    await until(() => arrivals().every(Boolean), "the three notes delivered", 120_000);
    // Note 3 starts the worker's next turn: wait for that turn's request to end and the worker to be idle again.
    await until(() => workerCalls().length >= 4 && workerCalls().every((call) => call.endAt), "the next turn's request", 300_000);
    const workerIdle = () => team.frames.filter((frame) => frame.type === "AGENT_STATUS" && frame.payload.agent_run_id === worker).at(-1)?.payload.status === "idle";
    await until(workerIdle, "worker idle", 300_000);
    const historyFrames = ((await gql(HISTORY_WINDOW_QUERY, { agentRunId: worker, root: { kind: "agent_team", runId: teamRunId } })).agentRunHistoryPage?.frames ?? []) as HistoryFrame[];
    const history = historyEntriesOfFrames(historyFrames);
    const requestCalls = workerCalls();
    const countIn = (call: RecordedCall, text: string) => JSON.stringify(call.body).split(text).length - 1;
    /** The text of the user message that carries a note, as the model received it. */
    const noteMessage = (call: RecordedCall, note: string) => requestMessages(call.body).find((message) => message.role === "user" && message.text.includes(note));
    const usageTurns = usageTurnsOf(workerOwn.frames);
    const traces = await storedTraces(worker);
    receipts.LT90_E2E_002 = {
      lead, worker, gateAt, arrivals: arrivals().map((frame) => frame?.at ?? null), traces: traceDigest(traces),
      calls: requestCalls.map(summarizeCall),
      noteCounts: requestCalls.map((call) => ({ index: call.index, counts: notes.map((note) => countIn(call, note)) })),
      noteMessages: notes.map((note, index) => { const call = requestCalls.find((entry) => countIn(entry, note) > 0); return call ? { note: index + 1, call: call.index, text: noteMessage(call, note)?.text ?? null } : null; }),
      usageTurns,
      history: history.map((entry) => ({ kind: entry.kind, role: entry.role, turnId: entry.turnId ?? null, content: String(entry.content ?? "").slice(0, 160) })),
      teamFrames: digest(team.frames).filter((frame) => frame.type !== "AGENT_STATUS"),
    };

    const [r1, r2, r3, r4] = requestCalls;
    const [a1, a2, a3] = arrivals().map((frame) => frame!.at);
    for (const call of requestCalls) expect(call.status, `call ${call.index}: ${call.errorBody}`).toBe(200);
    // When each note arrived: note 1 during the tool call, note 2 and note 3 while a model request streamed.
    expect(a1, "note 1 after R1 ended").toBeGreaterThan(r1!.endAt!);
    expect(a1, "note 1 before R2 left (during the sleep)").toBeLessThan(r2!.at);
    expect(r2!.at - a1!, "R2 leaves when the sleep is moved, not when it would have ended").toBeLessThan(6_000);
    expect(JSON.stringify(r2!.body), "the moved command's result").toContain("still running in the background");
    expect(a2, "note 2 after R2's response began").toBeGreaterThan(r2!.headersAt!);
    expect(a2, "note 2 before R2's response ended").toBeLessThan(r2!.endAt!);
    expect(r3!.stopReasons, "R3 is the final answer of the turn").toEqual(["end_turn"]);
    expect(a3, "note 3 after R3's response began").toBeGreaterThan(r3!.headersAt!);
    expect(a3, "note 3 before R3's response ended").toBeLessThan(r3!.endAt!);
    // Each note is in the running turn's NEXT model request, once, in arrival order; never earlier.
    expect(requestCalls.slice(0, 4).map((call) => notes.map((note) => countIn(call, note)))).toEqual([[0, 0, 0], [1, 0, 0], [1, 1, 0], [1, 1, 1]]);
    const order = (call: RecordedCall) => notes.map((note) => JSON.stringify(call.body).indexOf(note)).filter((index) => index >= 0);
    expect(order(r4!), "notes in arrival order").toEqual([...order(r4!)].sort((x, y) => x - y));
    // Notes 1 and 2 were taken into turn 1 (R2 and R3 are its requests); note 3 started the next turn (R4).
    expect(usageTurns.length, "one usage reading per request").toBeGreaterThanOrEqual(4);
    expect(new Set(usageTurns.slice(0, 3)).size, "R1..R3 are one turn").toBe(1);
    expect(usageTurns[3], "R4 is the next turn").not.toBe(usageTurns[0]);
    // The same sender attribution as a message that starts a turn (note 3). The attribution line is compared: a turn
    // that note 3 starts may also carry the notice of the moved commands' ends in front of it.
    const heading = (text: string | undefined) => String(text ?? "").split("\nmessage:")[0]!.split("\n").filter((line) => line.includes("sender address")).join("\n");
    expect(heading(noteMessage(r2!, notes[0]!)?.text)).toBe(heading(noteMessage(r4!, notes[2]!)?.text));
    expect(heading(noteMessage(r3!, notes[1]!)?.text)).toBe(heading(noteMessage(r4!, notes[2]!)?.text));
    expect(heading(noteMessage(r4!, notes[2]!)?.text)).toContain('sender address "/lead"');
    // The stored conversation shows each note once, in order, between the turn's own rows.
    const noteRows = history.map((entry, index) => ({ entry, index })).filter(({ entry }) => notes.some((note) => String(entry.content ?? "") === note));
    expect(noteRows.map(({ entry }) => entry.content)).toEqual(notes);
    expect(noteRows.every(({ entry }) => entry.kind === "inter_agent_message")).toBe(true);
    const turnRows = (turn: string) => history.map((entry, index) => ({ entry, index })).filter(({ entry }) => entry.turnId === turn).map(({ index }) => index);
    const firstTurnRows = turnRows(usageTurns[0]!);
    expect(noteRows[0]!.index, "note 1 inside turn 1").toBeGreaterThan(firstTurnRows[0]!);
    expect(noteRows[1]!.index, "note 2 inside turn 1").toBeLessThan(firstTurnRows.at(-1)!);
    expect(noteRows[2]!.index, "note 3 after turn 1").toBeGreaterThan(firstTurnRows.at(-1)!);
    expectUniqueTraceIds(traces);
  }, 3 * STEP_MS);

  it("LT90-E2E-004: the user's message and a Team member's note sent during one command are both in the turn's next model request, in order, once each", async () => {
    await highTrigger();
    const { teamRunId, lead, worker, team, workerOwn } = await startTeam("lt90-004", [
      "You are a diligent engineering agent in a team.",
      "Use the run_bash tool for commands, exactly one command per tool call.",
      "The user and teammates may send you short notes while you work. Do not stop or start over for them; finish the user's steps in order.",
      "When a command result says it is still running in the background, do not wait for it and do not check on it: go on with the next step.",
    ].join("\n"));
    const gate = path.join(runtimeRoot, "lt90-004-gate");
    const USER_NOTE = "LT90-USER-NOTE: the user adds that nothing else is needed. No reply needed.";
    const NOTE = "LT90-LEAD-NOTE: a short status note from the lead. No reply needed.";
    const callsFrom = calls().length;
    sendE2eSendMessageCommand(team.socket, { agent_run_id: lead, content: `CALL_TOOLS:${JSON.stringify([
      { name: "send_message_to", arguments: { target_agent_run_id: worker, content: NOTE }, untilFile: gate }])}` });
    await until(() => team.frames.some((frame) => frame.type === "AGENT_STATUS" && frame.payload.agent_run_id === lead && frame.payload.status === "running"), "the lead is busy (holding its send)", 60_000);
    sendE2eSendMessageCommand(team.socket, { agent_run_id: worker, content: [
      "Task LT90-004. Do these steps in order.",
      "Step 1: run `sleep 15` with run_bash.",
      "Step 2: run `sleep 3` with run_bash.",
      "Step 3: reply in one sentence that the steps are done, and name the notes you received. Do not call any tool in this step.",
    ].join("\n") });
    // Only this worker's requests: the moved `sleep 20` of LT90-E2E-002 ends during this case, and its notice makes
    // that case's worker send a request of its own.
    const workerCalls = () => calls().slice(callsFrom).filter((call) => !isSummary(call) && JSON.stringify(call.body).includes("Task LT90-004."));
    // During the `sleep 15` (its first request ended in that tool call): first the user's message, then the lead's note.
    await until(() => workerCalls()[0]?.endAt && workerCalls()[0]?.toolUse, "R1 ended in a tool call", 180_000);
    const userSentAt = Date.now();
    sendE2eSendMessageCommand(team.socket, { agent_run_id: worker, content: USER_NOTE });
    await until(() => team.frames.some((frame) => JSON.stringify(frame.payload).includes(USER_NOTE)), "the user's message accepted", 60_000);
    await fs.writeFile(gate, "1");
    const arrival = () => team.frames.find((frame) => frame.type === "TEAM_COMMUNICATION_MESSAGE" && frame.payload.message?.content === NOTE);
    await until(arrival, "the note delivered", 60_000);
    const workerIdle = () => team.frames.filter((frame) => frame.type === "AGENT_STATUS" && frame.payload.agent_run_id === worker).at(-1)?.payload.status === "idle";
    await until(() => workerCalls().length >= 3 && workerCalls().every((call) => call.endAt) && workerIdle(), "the worker's turn ended", 300_000);
    const requestCalls = workerCalls();
    const usageTurns = usageTurnsOf(workerOwn.frames);
    const history = historyEntriesOfFrames(((await gql(HISTORY_WINDOW_QUERY, { agentRunId: worker, root: { kind: "agent_team", runId: teamRunId } })).agentRunHistoryPage?.frames ?? []) as HistoryFrame[]);
    const traces = await storedTraces(worker);
    receipts.LT90_E2E_004 = {
      lead, worker, userSentAt, noteArrivedAt: arrival()?.at ?? null, calls: requestCalls.map(summarizeCall), usageTurns,
      counts: requestCalls.map((call) => ({ index: call.index, user: userMessagesWith(call, USER_NOTE), note: userMessagesWith(call, NOTE) })),
      history: history.map((entry) => ({ kind: entry.kind, role: entry.role, turnId: entry.turnId ?? null, content: String(entry.content ?? "").slice(0, 160) })),
      traces: traceDigest(traces),
    };

    const [r1, r2, r3] = requestCalls;
    for (const call of requestCalls) expect(call.status, `call ${call.index}: ${call.errorBody}`).toBe(200);
    // Both inputs arrived during the tool call, the user's message first.
    expect(userSentAt, "the user's message after R1 ended").toBeGreaterThan(r1!.endAt!);
    expect(arrival()!.at, "the note after the user's message").toBeGreaterThan(userSentAt);
    expect(arrival()!.at, "the note before R2 left (during the sleep)").toBeLessThan(r2!.at);
    // Both are offered to the running turn at once, so R2 takes both (autobyteus-925 AC-008), the user's first. R2 leaves
    // because the command was moved to the background, about 3 s after the user's message.
    expect(requestCalls.slice(0, 3).map((call) => [userMessagesWith(call, USER_NOTE), userMessagesWith(call, NOTE)])).toEqual([[0, 0], [1, 1], [1, 1]]);
    expect(JSON.stringify(r2!.body).indexOf(USER_NOTE)).toBeLessThan(JSON.stringify(r2!.body).indexOf(NOTE));
    expect(r2!.at - userSentAt, "read within 6 s").toBeLessThan(6_000);
    expect(JSON.stringify(r2!.body), "the moved command's result").toContain("still running in the background");
    expect(r2!.stopReasons, "R2 is a tool call (the turn has a request after it)").toEqual(["tool_use"]);
    expect(new Set(usageTurns.slice(0, 3)).size, "R1..R3 are one turn").toBe(1);
    // Stored: each input once, in order, inside the turn.
    const rowOf = (text: string) => history.map((entry, index) => ({ entry, index })).filter(({ entry }) => String(entry.content ?? "") === text);
    const userRows = rowOf(USER_NOTE);
    const noteRows = rowOf(NOTE);
    expect(userRows.map(({ entry }) => [entry.kind, entry.role, entry.turnId ?? null])).toEqual([["message", "user", usageTurns[0]]]);
    expect(noteRows.map(({ entry }) => entry.kind)).toEqual(["inter_agent_message"]);
    expect(userRows[0]!.index, "the user's message before the note").toBeLessThan(noteRows[0]!.index);
    const lastTurnRow = history.map((entry, index) => ({ entry, index })).filter(({ entry }) => entry.turnId === usageTurns[0]).at(-1)!.index;
    expect(noteRows[0]!.index, "the note inside the turn (before its final answer)").toBeLessThan(lastTurnRow);
    expectUniqueTraceIds(traces);
  }, 3 * STEP_MS);
});

/**
 *   LT90-E2E-003 (UC-006, REQ-003, CR-004; no model, no key) a native agent on an OpenAI-compatible custom provider whose
 *                model has no context-window metadata (no token budget, so no compaction is possible): the endpoint refuses
 *                the request as too long (OpenAI wording and code). The turn ends at once with the size message
 *                (`LLM_CONTEXT_WINDOW_EXCEEDED`, the provider's numbers), after exactly one request; the next message is
 *                answered and its request still carries the refused message's text (REQ-013).
 * It needs no gate: run it with the file in a clean environment (`env -i PATH HOME TMPDIR`).
 */
describe.runIf(BUILT)("a size refusal without a token budget on the built server (autobyteus-90 CR-004)", () => {
  const runtimeRoot = path.join(testRuntimeRoot, `native-size-refusal-${process.pid}-${Date.now()}`);
  let server: Awaited<ReturnType<typeof startBuiltTestServer>> | null = null;
  let endpoint: http.Server | null = null;
  const requests: Json[] = [];
  const MODEL_ID = "lt90-unlisted-model";
  const OVERSIZE = "LT90-OVERSIZE";
  const gql = <T = any>(query: string, variables: Record<string, unknown> = {}) => executeGraphql<T>(server!.serverUrl, query, variables);

  beforeAll(async () => {
    endpoint = http.createServer(async (request, response) => {
      if (request.method === "GET" && request.url?.startsWith("/v1/models")) {
        response.writeHead(200, { "content-type": "application/json" });
        response.end(JSON.stringify({ data: [{ id: MODEL_ID }] }));
        return;
      }
      let raw = "";
      for await (const chunk of request) raw += chunk;
      const body = JSON.parse(raw || "{}") as Json;
      requests.push({ ...body, requestPath: request.url });
      const last = (body.messages as Json[] | undefined)?.at(-1);
      const lastText = typeof last?.content === "string" ? last.content : JSON.stringify(last?.content ?? "");
      if (lastText.includes(OVERSIZE)) {
        response.writeHead(400, { "content-type": "application/json" });
        response.end(JSON.stringify({ error: { message: "This model's maximum context length is 4096 tokens. However, your messages resulted in 5000 tokens. Please reduce the length of the messages.",
          type: "invalid_request_error", param: "messages", code: "context_length_exceeded" } }));
        return;
      }
      const chunk = (delta: Json, finish: string | null) => ({ id: `lt90-${requests.length}`, object: "chat.completion.chunk", created: 1, model: MODEL_ID,
        choices: [{ index: 0, delta, finish_reason: finish }] });
      response.writeHead(200, { "content-type": "text/event-stream" });
      response.end(`data: ${JSON.stringify(chunk({ role: "assistant", content: "OK" }, null))}\n\ndata: ${JSON.stringify(chunk({}, "stop"))}\n\ndata: [DONE]\n\n`);
    });
    await new Promise<void>((resolve) => endpoint!.listen(0, "127.0.0.1", resolve));
    await fs.mkdir(path.join(runtimeRoot, "home"), { recursive: true });
    server = await startBuiltTestServer({ runtimeRoot, environment: { HOME: path.join(runtimeRoot, "home") } });
  }, 240_000);

  afterAll(async () => {
    await writeReceipts();
    if (server) await server.stop();
    if (endpoint) { endpoint.closeAllConnections(); await new Promise<void>((resolve) => endpoint!.close(() => resolve())); }
    await removeOwnedTestRuntime(runtimeRoot);
  }, 120_000);

  it("LT90-E2E-003: the refusal ends the turn at once with the size message; nothing is resent; the next message is answered with the refused text kept", async () => {
    const port = (endpoint!.address() as { port: number }).port;
    const provider = (await gql("mutation($input: CustomProviderInputObject!) { createCustomProvider(input: $input) { provider { id } apiKeyConfigured } }",
      { input: { name: `LT90 Endpoint ${Date.now()}`, baseUrl: `http://127.0.0.1:${port}/v1`, apiKey: "lt90-local-endpoint" } })).createCustomProvider.provider.id as string;
    const catalog = (await gql("mutation($p: String!, $r: String) { ensureProviderModelCatalog(providerId: $p, runtimeKind: $r) { llmModels { modelIdentifier value maxContextTokens } } }",
      { p: provider, r: NATIVE })).ensureProviderModelCatalog.llmModels as Json[];
    const model = catalog.find((entry) => entry.value === MODEL_ID);
    expect(model, JSON.stringify(catalog)).toBeTruthy();
    expect(model!.maxContextTokens ?? null, "the model has no context-window metadata").toBeNull();
    const agentId = (await gql("mutation($input: CreateAgentDefinitionInput!) { createAgentDefinition(input: $input) { id } }",
      { input: { name: `lt90-size ${Date.now()}`, role: "assistant", description: "autobyteus-90 CR-004", instructions: "Answer briefly.", category: "runtime-e2e", toolNames: [] } })).createAgentDefinition.id as string;
    const workspace = path.join(runtimeRoot, "workspace");
    await fs.mkdir(workspace, { recursive: true });
    const runId = (await gql("mutation($input: CreateAgentRunInput!) { createAgentRun(input: $input) { success message runId } }", { input: {
      agentDefinitionId: agentId, workspaceRootPath: workspace, llmModelIdentifier: model!.modelIdentifier, llmConfig: null, autoExecuteTools: true, runtimeKind: NATIVE,
    } })).createAgentRun.runId as string;
    const frames: Frame[] = [];
    const url = new URL(server!.serverUrl);
    const socket = new WebSocket(`ws://${url.host}/ws/agent/${runId}`);
    socket.on("message", (raw) => { try { for (const frame of agentStreamFramesOf(JSON.parse(String(raw)) as Json)) frames.push({ ...frame, at: Date.now() } as Frame); } catch { /* not JSON */ } });
    await new Promise<void>((resolve, reject) => { socket.once("open", () => resolve()); socket.once("error", reject); });
    try {
      await until(() => frames.some((frame) => frame.type === "CONNECTED"), "CONNECTED", 60_000);
      const from = frames.length;
      sendE2eSendMessageCommand(socket, { content: `${OVERSIZE}: please read this long report and summarize it.` });
      await until(() => frames.slice(from).some((frame) => ["ERROR", "TURN_COMPLETED", "TURN_INTERRUPTED"].includes(frame.type)), "the refused turn ends", 120_000);
      // autobyteus-83 AC-002: a failed turn leaves the run in Error (`last_turn_failed`) until a newer turn starts; it is not `idle`.
      await until(() => frames.slice(from).some((frame) => frame.type === "AGENT_STATUS" && frame.payload.status === "error" && frame.payload.last_turn_failed === true), "Error after the refusal", 60_000);
      const refused = frames.slice(from);
      const errors = refused.filter((frame) => frame.type === "ERROR");
      const refusedRequests = requests.length;
      const next = frames.length;
      sendE2eSendMessageCommand(socket, { content: "Reply with OK." });
      await until(() => frames.slice(next).some((frame) => frame.type === "TURN_COMPLETED"), "the next turn ends", 120_000);
      receipts.LT90_E2E_003 = {
        provider, model, refusedRequests, requestPaths: requests.map((entry) => entry.requestPath), requestsTotal: requests.length,
        refusedFrames: digest(refused), errors: errors.map((frame) => frame.payload),
        nextRequestUserTexts: (requests.at(-1)?.messages as Json[] ?? []).filter((message) => message.role === "user").map((message) => String(typeof message.content === "string" ? message.content : JSON.stringify(message.content)).slice(0, 200)),
      };
      expect(refusedRequests, "exactly one request: no compaction is possible, so nothing is resent").toBe(1);
      expect(errors.map((frame) => frame.payload.code)).toEqual(["LLM_CONTEXT_WINDOW_EXCEEDED"]);
      expect(String(errors[0]!.payload.message)).toBe("The conversation is too long for this model (5,000 tokens > 4,096). Compacting it did not free enough room. "
        + "Send a message to try again, or start a new run with a model that has a larger context window.");
      expect(refused.some((frame) => frame.type === "COMPACTION_STATUS"), "no compaction was attempted").toBe(false);
      expect(requests.length, "the next message sent one request").toBe(2);
      const nextUserTexts = (requests[1]!.messages as Json[]).filter((message) => message.role === "user").map((message) => JSON.stringify(message.content));
      expect(nextUserTexts.some((text) => text.includes(OVERSIZE)), "the refused message's text stays in the conversation").toBe(true);
      expect(nextUserTexts.some((text) => text.includes("Reply with OK.")), "the next message").toBe(true);
    } finally {
      socket.terminate();
    }
  }, 300_000);
});
