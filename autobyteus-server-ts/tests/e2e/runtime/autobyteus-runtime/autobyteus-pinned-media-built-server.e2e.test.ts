import { prepareLiveHome } from "../../helpers/live-test-home.js";
/**
 * Pinned media and the reasoning-refusal recovery of the native runtime on the BUILT server (autobyteus-102,
 * anthropic-thinking-prefix-binding).
 *
 * The native runtime keeps a message's local images, audio and video in the run's own folder
 * (`<run folder>/working_context_media/<sha256><ext>`) from the moment the message enters the history, so every later request,
 * also after a restart, sends the bytes the model saw first even when the original file is overwritten (REQ-001). When
 * Anthropic still refuses a request because a kept thinking block no longer matches the history before it, the runtime removes
 * all kept reasoning once and sends again in the same turn (REQ-003).
 *
 * `dist/app.js` runs as a child process on a test-owned runtime root (`startBuiltTestServer`); the test drives it as the app does
 * (GraphQL, `/ws/agent/<id>`). The workload is the computer-use pattern: each step copies a new panel onto one path
 * (`screen.png`) with `run_bash` and reads that path with `read_file`.
 *
 * Cases:
 *   PM102-E2E-001 (AC-001, AC-002, AC-006, AC-007, REQ-005, REQ-006, UC-001, UC-004, UC-009; no key, no gate) a native run on an
 *                 OpenAI-compatible custom provider whose model is a scripted endpoint in this test process (the endpoint keeps
 *                 each request body as the real OpenAI chat renderer built it). Three panels are read through the one path.
 *                 Each request carries, for every earlier read, the panel the model saw then, not the file's current content;
 *                 the run folder holds one pinned file per distinct image (named by its content hash) and the snapshot names no
 *                 workspace path; after a server restart the restored run's next request still carries the first bytes; the memory
 *                 sync scanner lists nothing of the media folder; deleting the run removes the folder with it.
 *   PM102-E2E-002 (AC-001 live, UC-001; live Anthropic) the same workload on a Claude model that thinks (Haiku 5.5 by default) with
 *                 thinking on and high effort.
 *                 Anthropic accepts every request (no 400), kept thinking sits after an overwritten read, and every request
 *                 carries the earlier panels' first bytes.
 *   PM102-E2E-003 (AC-003 live, AC-008, REQ-004, REQ-007, UC-002, UC-003; live Anthropic) a run whose history was written before the
 *                 upgrade (its image strings name the original workspace file, no media folder) is restored by a server restart and
 *                 told to overwrite that file under fresh thinking. Anthropic refuses the next request with the real "bound to a
 *                 different conversation" 400; the runtime removes the kept thinking, records one `LlmPhase.reasoningRefused`
 *                 trace and sends again in the same turn (the old message keeps naming the original path, so each further overwrite of it
 *                 under fresh thinking is refused and recovered the same way; the model decides how many steps it takes); the turn completes with no error; the old message still names the
 *                 original path. When the model keeps no thinking before the overwrite the scenario did not happen: the case is
 *                 skipped with that reason, never passed.
 *
 * Gates: PM102-E2E-001 needs only a built server (`pnpm -C autobyteus-server-ts build`). PM102-E2E-002 and -003 need
 * RUN_NATIVE_PINNED_MEDIA_LIVE_E2E=1 and `provider.anthropic.api-key` in the test vault (AUTOBYTEUS_TEST_VAULT,
 * TESTING.md#test-vault; a missing key is reported as a skip with its reason `missing capability provider.anthropic.api-key (shared vault <address>)`,
 * never a pass; AUTOBYTEUS_LIVE_STRICT=1 turns it into a failure). From `autobyteus-server-ts`, in a clean environment:
 * Use an empty ISO_HOME by default. Only for live cases prepare it per TESTING.md#test-vault.
 *   env -i PATH="$PATH" HOME="$ISO_HOME" TMPDIR="$TMPDIR" NODE_ENV=development \
 *     ./node_modules/.bin/vitest run tests/e2e/runtime/autobyteus-runtime/autobyteus-pinned-media-built-server.e2e.test.ts --no-watch
 *   (live cases: add AUTOBYTEUS_TEST_VAULT="$AUTOBYTEUS_TEST_VAULT" RUN_NATIVE_PINNED_MEDIA_LIVE_E2E=1 after `env -i`)
 * Optional: PM102_E2E_ANTHROPIC_MODEL (default claude-haiku-5-5; `claude-opus-5-5` also keeps thinking on this workload, while
 * `claude-sonnet-5-5` kept none in the runs of autobyteus-102, so the live cases skip there with that reason), PM102_E2E_EVIDENCE_DIR (case receipts: request summaries with
 * image digests, never image payloads or keys).
 * Cost: the live cases are small (four small panels, about 10 calls each).
 */
import fs from "node:fs/promises";
import http from "node:http";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { deflateSync } from "node:zlib";
import WebSocket from "ws";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  executeGraphql,
  removeOwnedTestRuntime,
  startBuiltTestServer,
  testRuntimeRoot,
} from "../../../../../test-support/live-e2e/test-runtime-bootstrap.mjs";
import { closeLiveServerVault, initializeLiveServerVault, requireLiveCapability } from "../../../../../test-support/test-vault/live-server-vault.js";
import { capturedTestVaultSetting } from "../../../../../test-support/test-vault/test-vault-selection.js";
import { sendE2eSendMessageCommand } from "../../helpers/websocket-command-helpers.js";
import { agentStreamFramesOf } from "../../helpers/agent-stream-frames.js";
import { memorySyncFoldersOf } from "../../../../src/compositions/application-memory-composition.js";
import { LocalMemoryExportScanner } from "../../../../src/memory-sync/source/local-memory-export-scanner.js";

type Json = Record<string, any>;
type Frame = { type: string; payload: Json; at: number };
type Call = { index: number; at: number; body: Json; status?: number; endAt?: number; errorBody?: string | null; stopReasons?: string[] };

const BUILT = existsSync(path.resolve("dist/app.js"));
const TEST_VAULT = capturedTestVaultSetting()?.trim() || "";
const LIVE = process.env.RUN_NATIVE_PINNED_MEDIA_LIVE_E2E === "1" && BUILT && TEST_VAULT !== "";
const MODEL = process.env.PM102_E2E_ANTHROPIC_MODEL?.trim() || "claude-haiku-5-5";
const EVIDENCE_DIR = process.env.PM102_E2E_EVIDENCE_DIR?.trim() || "";
const RECORDER = path.resolve("tests/fixtures/provider-call-recorder.mjs");
const NATIVE = "autobyteus";
const STEP_MS = 600_000;
const PINNED_FOLDER = "working_context_media";
const SCREEN = "screen.png";

const receipts: Json = {};
const writeReceipts = async () => {
  if (!EVIDENCE_DIR || Object.keys(receipts).length === 0) return;
  await fs.mkdir(EVIDENCE_DIR, { recursive: true });
  await fs.writeFile(path.join(EVIDENCE_DIR, "PM102-receipts.json"), `${JSON.stringify(receipts, null, 2).split(testRuntimeRoot).join("<test-runtime-root>")}\n`);
};

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const until = async <T>(check: () => T | null | undefined | false | Promise<T | null | undefined | false>, label: string, ms = STEP_MS): Promise<T> => {
  const deadline = Date.now() + ms;
  while (Date.now() < deadline) { const value = await check(); if (value) return value; await wait(100); }
  throw new Error(`Timed out after ${ms} ms: ${label}`);
};
const sha = (data: Buffer | string) => createHash("sha256").update(data).digest("hex");

// ---- synthetic panels: small PNGs, distinct bytes per panel -------------------------------------------------------
const crcTable = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) { let c = n; for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; table[n] = c >>> 0; }
  return table;
})();
const crc32 = (buffer: Buffer) => { let c = 0xffffffff; for (const byte of buffer) c = crcTable[(c ^ byte) & 0xff]! ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const pngChunk = (type: string, data: Buffer) => {
  const length = Buffer.alloc(4); length.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(body));
  return Buffer.concat([length, body, crc]);
};
/** A PNG of `width` x `height` whose pixel (x, y) is `pixel(x, y)`. */
const pngOf = (width: number, height: number, pixel: (x: number, y: number) => [number, number, number]) => {
  const header = Buffer.alloc(13); header.writeUInt32BE(width, 0); header.writeUInt32BE(height, 4); header[8] = 8; header[9] = 2;
  const rows = Buffer.alloc(height * (1 + width * 3));
  for (let y = 0; y < height; y += 1) for (let x = 0; x < width; x += 1) rows.set(pixel(x, y), y * (1 + width * 3) + 1 + x * 3);
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), pngChunk("IHDR", header), pngChunk("IDAT", deflateSync(rows)), pngChunk("IEND", Buffer.alloc(0))]);
};
/** A 3x5 pixel font for the digits, `x` and the space: the panels show "A x B", as the reproduction probe's panels do. */
const FONT: Record<string, string[]> = {
  "0": ["111", "101", "101", "101", "111"], "1": ["010", "110", "010", "010", "111"], "2": ["111", "001", "111", "100", "111"],
  "3": ["111", "001", "111", "001", "111"], "4": ["101", "101", "111", "001", "001"], "5": ["111", "100", "111", "001", "111"],
  "6": ["111", "100", "111", "101", "111"], "7": ["111", "001", "001", "010", "010"], "8": ["111", "101", "111", "101", "111"],
  "9": ["111", "101", "111", "001", "111"], x: ["000", "101", "010", "101", "000"], " ": ["000", "000", "000", "000", "000"],
};
const textPanel = (text: string, background: [number, number, number]) => {
  const scale = 8, glyph = 3 * scale, gap = scale, margin = 2 * scale, chars = [...text];
  const width = margin * 2 + chars.length * glyph + (chars.length - 1) * gap, height = margin * 2 + 5 * scale;
  return pngOf(width, height, (x, y) => {
    const along = x - margin, index = Math.floor(along / (glyph + gap)), inside = along % (glyph + gap);
    const row = FONT[chars[index] ?? " "]?.[Math.floor((y - margin) / scale)];
    const lit = along >= 0 && index < chars.length && inside < glyph && row !== undefined && row[Math.floor(inside / scale)] === "1";
    return lit ? [0, 0, 0] : background;
  });
};
/** Four panels, each "A x B" on its own background: distinct bytes, and something to compute from. */
const PANELS = [
  { text: "7 x 6", bytes: textPanel("7 x 6", [255, 255, 255]) },
  { text: "8 x 9", bytes: textPanel("8 x 9", [200, 235, 200]) },
  { text: "12 x 5", bytes: textPanel("12 x 5", [200, 220, 245]) },
  { text: "11 x 13", bytes: textPanel("11 x 13", [250, 235, 190]) },
];
const panelIndexOf = (bytes: Buffer) => PANELS.findIndex((panel) => panel.bytes.equals(bytes));

/** The images of a request body, in order, as bytes: OpenAI chat `image_url` data URLs and Anthropic `image` base64 sources. */
const imagesOf = (body: Json): Buffer[] => {
  const found: Buffer[] = [];
  const visit = (value: unknown): void => {
    if (Array.isArray(value)) { value.forEach(visit); return; }
    if (!value || typeof value !== "object") return;
    const part = value as Json;
    if (part.type === "image_url") {
      const url = typeof part.image_url === "string" ? part.image_url : part.image_url?.url;
      if (typeof url === "string" && url.startsWith("data:")) found.push(Buffer.from(url.slice(url.indexOf(",") + 1), "base64"));
      return;
    }
    if (part.type === "image" && part.source?.type === "base64") { found.push(Buffer.from(String(part.source.data), "base64")); return; }
    if (Array.isArray(part.content)) visit(part.content);
  };
  for (const message of (Array.isArray(body.messages) ? body.messages : []) as Json[]) visit(message.content);
  return found;
};
const thinkingBlocksIn = (body: Json): number => {
  let count = 0;
  for (const message of (Array.isArray(body.messages) ? body.messages : []) as Json[]) {
    if (!Array.isArray(message.content)) continue;
    count += (message.content as Json[]).filter((block) => block.type === "thinking" || block.type === "redacted_thinking").length;
  }
  return count;
};
const digestOf = (bytes: Buffer) => sha(bytes).slice(0, 12);
const summarize = (call: Call) => ({
  index: call.index, status: call.status ?? null, stopReasons: call.stopReasons ?? [], errorBody: call.errorBody ?? null,
  images: imagesOf(call.body).map((bytes) => ({ panel: panelIndexOf(bytes), digest: digestOf(bytes) })), thinkingBlocks: thinkingBlocksIn(call.body),
  thinkingParameter: call.body.thinking ?? null, effort: call.body.output_config?.effort ?? null,
  messages: (Array.isArray(call.body.messages) ? call.body.messages as Json[] : []).length,
});

/** The recorder's file as calls (request, headers and end lines joined by index). */
const readCalls = (file: string): Call[] => {
  if (!existsSync(file)) return [];
  const calls = new Map<number, Call>();
  for (const line of readFileSync(file, "utf8").split("\n").filter(Boolean)) {
    const entry = JSON.parse(line) as Json;
    if (entry.event === "request") calls.set(entry.index, { index: entry.index, at: entry.at, body: entry.body });
    const call = calls.get(entry.index);
    if (!call) continue;
    if (entry.event === "headers") call.status = entry.status;
    if (entry.event === "end") Object.assign(call, { endAt: entry.at, status: entry.status, stopReasons: entry.stopReasons, errorBody: entry.errorBody });
  }
  return [...calls.values()].sort((a, b) => a.index - b.index);
};

// ---- the built server, its streams and the run's files ------------------------------------------------------------------
type Running = Awaited<ReturnType<typeof startBuiltTestServer>>;
const sockets: WebSocket[] = [];
const gqlOn = (server: Running) => <T = any>(query: string, variables: Record<string, unknown> = {}) => executeGraphql<T>(server.serverUrl, query, variables);
const openStream = async (server: Running, runId: string) => {
  const frames: Frame[] = [];
  const url = new URL(server.serverUrl);
  const socket = new WebSocket(`ws://${url.host}/ws/agent/${runId}`);
  socket.on("message", (raw) => {
    let parsed: Json;
    try { parsed = JSON.parse(String(raw)) as Json; } catch { return; }
    const at = Date.now();
    for (const frame of agentStreamFramesOf(parsed)) frames.push({ ...frame, at } as Frame);
  });
  await new Promise<void>((resolve, reject) => { socket.once("open", () => resolve()); socket.once("error", reject); });
  sockets.push(socket);
  await until(() => frames.some((frame) => frame.type === "CONNECTED"), `agent/${runId} CONNECTED`, 60_000);
  return { frames, socket };
};
/** One user message and its turn: the frames of the turn (ended by TURN_COMPLETED or ERROR, the run idle or in error afterwards). */
const turn = async (stream: Awaited<ReturnType<typeof openStream>>, content: string, label: string) => {
  const from = stream.frames.length;
  sendE2eSendMessageCommand(stream.socket, { content });
  await until(() => stream.frames.slice(from).some((frame) => frame.type === "TURN_COMPLETED" || frame.type === "ERROR"), `${label} ends`);
  await until(() => stream.frames.slice(from).some((frame) => frame.type === "AGENT_STATUS" && ["idle", "error"].includes(String(frame.payload.status))), `${label} settles`, 120_000);
  return stream.frames.slice(from);
};
const frameDigest = (frames: Frame[]) => frames.filter((frame) => frame.type !== "SEGMENT_CONTENT").map((frame) => {
  const pick: Json = { type: frame.type };
  for (const key of ["turn_id", "status", "code", "message", "tool_name", "last_turn_failed"]) {
    const value = frame.payload?.[key];
    if (value !== undefined && value !== null) pick[key] = typeof value === "string" ? value.slice(0, 160) : value;
  }
  return pick;
});

/** The run's own folder: the one that holds `working_context_snapshot.json` and has the run id as a path segment. */
const findRunFolder = async (runtimeRoot: string, runId: string): Promise<string | null> => {
  const walk = async (dir: string): Promise<string | null> => {
    for (const entry of await fs.readdir(dir, { withFileTypes: true }).catch(() => [])) {
      const full = path.join(dir, entry.name);
      if (!entry.isDirectory()) continue;
      if (entry.name === runId && existsSync(path.join(full, "working_context_snapshot.json"))) return full;
      const inner = await walk(full);
      if (inner) return inner;
    }
    return null;
  };
  return walk(path.join(runtimeRoot, "memory"));
};
const readSnapshot = (runFolder: string): Json => JSON.parse(readFileSync(path.join(runFolder, "working_context_snapshot.json"), "utf8")) as Json;
/** Every media string of a snapshot's messages (image, audio and video urls), in message order. */
const mediaStringsOf = (snapshot: Json): string[] => ((snapshot.messages ?? []) as Json[]).flatMap((message) =>
  [...(message.image_urls ?? []), ...(message.audio_urls ?? []), ...(message.video_urls ?? [])] as string[]);
const pinnedFiles = async (runFolder: string): Promise<string[]> => (await fs.readdir(path.join(runFolder, PINNED_FOLDER)).catch(() => [])).sort();
const tracesOf = (runFolder: string): Json[] => {
  const file = path.join(runFolder, "raw_traces_active.jsonl");
  return existsSync(file) ? readFileSync(file, "utf8").split("\n").filter(Boolean).map((line) => JSON.parse(line) as Json) : [];
};
const refusalTraces = (runFolder: string) => tracesOf(runFolder).filter((trace) => JSON.stringify(trace).includes("LlmPhase.reasoningRefused"));

const createAgent = async (gql: ReturnType<typeof gqlOn>, name: string) => (await gql<{ createAgentDefinition: { id: string } }>(
  "mutation($input: CreateAgentDefinitionInput!) { createAgentDefinition(input: $input) { id } }",
  { input: { name: `${name} ${Date.now()}`, role: "engineer", description: "autobyteus-102 pinned media E2E", category: "runtime-e2e", toolNames: ["run_bash", "read_file"],
    instructions: ["You are a careful agent working in a workspace with image panels panel1.png, panel2.png, ….",
      "Use the run_bash tool for shell commands and the read_file tool to look at an image file; one tool call at a time, in the order the user gives.",
      "Reply briefly."].join("\n") } })).createAgentDefinition.id;
const workspaceWithPanels = async (dir: string) => {
  await fs.mkdir(dir, { recursive: true });
  for (const [index, panel] of PANELS.entries()) await fs.writeFile(path.join(dir, `panel${index + 1}.png`), panel.bytes);
  return dir;
};
const createRun = async (gql: ReturnType<typeof gqlOn>, input: Json) => {
  const created = (await gql("mutation($input: CreateAgentRunInput!) { createAgentRun(input: $input) { success message runId } }", { input })).createAgentRun as Json;
  expect(created.success, created.message).toBe(true);
  return created.runId as string;
};
const stopRun = async (gql: ReturnType<typeof gqlOn>, runId: string) => {
  const stopped = (await gql("mutation($id: String!) { terminateAgentRun(agentRunId: $id) { success message } }", { id: runId })).terminateAgentRun as Json;
  expect(stopped.success, stopped.message).toBe(true);
};

const closeSockets = () => { for (const socket of sockets.splice(0)) socket.terminate(); };

// ============================================================================================================================
describe.runIf(BUILT)("pinned media on the built server, OpenAI-compatible provider (autobyteus-102 PM102-E2E-001)", () => {
  const runtimeRoot = path.join(testRuntimeRoot, `pinned-media-oai-${process.pid}-${Date.now()}`);
  const MODEL_ID = "pm102-scripted-model";
  const requests: Json[] = [];
  let endpoint: http.Server | null = null;
  let server: Running | null = null;
  const workspace = path.join(runtimeRoot, "workspace");

  /** The scripted model: the Nth request answers with the Nth step (a tool call or text). Panel k is copied at request 2k-1. */
  const stepFor = (n: number): { tool: string; args: Json } | { text: string } => {
    if (n >= 7) return { text: n === 7 ? "All three panels were read." : "Still here." };
    const panel = Math.ceil(n / 2);
    return n % 2 === 1 ? { tool: "run_bash", args: { command: `cp panel${panel}.png ${SCREEN}` } } : { tool: "read_file", args: { path: path.join(workspace, SCREEN) } };
  };

  beforeAll(async () => {
    endpoint = http.createServer(async (request, response) => {
      if (request.method === "GET" && request.url?.startsWith("/v1/models")) {
        response.writeHead(200, { "content-type": "application/json" });
        response.end(JSON.stringify({ data: [{ id: MODEL_ID }] }));
        return;
      }
      let raw = "";
      for await (const chunk of request) raw += chunk;
      requests.push(JSON.parse(raw || "{}") as Json);
      const n = requests.length;
      const step = stepFor(n);
      const chunk = (delta: Json, finish: string | null) => `data: ${JSON.stringify({ id: `pm102-${n}`, object: "chat.completion.chunk", created: 1, model: MODEL_ID, choices: [{ index: 0, delta, finish_reason: finish }] })}\n\n`;
      response.writeHead(200, { "content-type": "text/event-stream" });
      if ("tool" in step) {
        response.end(chunk({ role: "assistant", content: null, tool_calls: [{ index: 0, id: `call_${n}`, type: "function", function: { name: step.tool, arguments: JSON.stringify(step.args) } }] }, null)
          + chunk({}, "tool_calls") + "data: [DONE]\n\n");
      } else {
        response.end(chunk({ role: "assistant", content: step.text }, null) + chunk({}, "stop") + "data: [DONE]\n\n");
      }
    });
    await new Promise<void>((resolve) => endpoint!.listen(0, "127.0.0.1", resolve));
    await fs.mkdir(path.join(runtimeRoot, "home"), { recursive: true });
    // No test vault: a custom provider's key is stored in the node's own vault, which a test vault makes read-only.
    server = await startBuiltTestServer({ runtimeRoot, environment: { HOME: path.join(runtimeRoot, "home") } });
  }, 240_000);

  afterAll(async () => {
    closeSockets();
    await writeReceipts();
    if (server) await server.stop().catch(() => undefined);
    if (endpoint) { endpoint.closeAllConnections(); await new Promise<void>((resolve) => endpoint!.close(() => resolve())); }
    await removeOwnedTestRuntime(runtimeRoot);
  }, 120_000);

  it("PM102-E2E-001: every request carries the panel the model saw, not the file's current content; the run folder holds one pinned file per image; a restart keeps them; sync skips the folder; deleting the run removes it", async () => {
    let gql = gqlOn(server!);
    const port = (endpoint!.address() as { port: number }).port;
    const provider = (await gql("mutation($input: CustomProviderInputObject!) { createCustomProvider(input: $input) { provider { id } apiKeyConfigured } }",
      { input: { name: `PM102 Endpoint ${Date.now()}`, baseUrl: `http://127.0.0.1:${port}/v1`, apiKey: "pm102-local-endpoint" } })).createCustomProvider.provider.id as string;
    const catalog = (await gql("mutation($p: String!, $r: String) { ensureProviderModelCatalog(providerId: $p, runtimeKind: $r) { llmModels { modelIdentifier value } } }",
      { p: provider, r: NATIVE })).ensureProviderModelCatalog.llmModels as Json[];
    const model = catalog.find((entry) => entry.value === MODEL_ID);
    expect(model, JSON.stringify(catalog)).toBeTruthy();
    await workspaceWithPanels(workspace);
    const agentId = await createAgent(gql, "pm102-oai");
    const runId = await createRun(gql, { agentDefinitionId: agentId, workspaceRootPath: workspace, llmModelIdentifier: model!.modelIdentifier, llmConfig: null, autoExecuteTools: true, runtimeKind: NATIVE });
    let stream = await openStream(server!, runId);

    const frames = await turn(stream, "For panels 1, 2 and 3 in order: copy the panel onto screen.png, then read screen.png.", "T1");
    expect(frames.filter((frame) => frame.type === "ERROR").map((frame) => frame.payload), "no error").toEqual([]);
    expect(requests.length, "three copy/read steps and the final answer: seven requests").toBe(7);
    expect(await fs.readFile(path.join(workspace, SCREEN)), "the workspace file now holds the last panel").toEqual(PANELS[2]!.bytes);

    // AC-001 on the wire: after read k, every request carries panels 1..k as the model saw them (the file holds panel k).
    const panelsSeen = requests.map((body) => imagesOf(body).map(panelIndexOf));
    receipts.PM102_E2E_001 = { provider: "OpenAI-compatible custom provider (scripted endpoint)", panelsSeenPerRequest: panelsSeen, requestMessages: requests.map((body) => (body.messages as Json[]).length) };
    expect(panelsSeen).toEqual([[], [], [0], [0], [0, 1], [0, 1], [0, 1, 2]]);

    // The run's folder: one pinned file per distinct image, named by content hash, holding the first bytes; the snapshot names no workspace path.
    const runFolder = await until(() => findRunFolder(runtimeRoot, runId), "the run's folder");
    await until(async () => (await pinnedFiles(runFolder)).length === 3, "three pinned files", 60_000);
    const files = await pinnedFiles(runFolder);
    expect(files).toEqual(PANELS.slice(0, 3).map((panel) => `${sha(panel.bytes)}.png`).sort());
    for (const panel of PANELS.slice(0, 3)) expect(await fs.readFile(path.join(runFolder, PINNED_FOLDER, `${sha(panel.bytes)}.png`))).toEqual(panel.bytes);
    const strings = mediaStringsOf(readSnapshot(runFolder));
    expect(strings.length, "three images in the history").toBe(3);
    for (const entry of strings) {
      expect(entry.split(path.sep).slice(-2).join("/"), `a pinned file of the run: ${entry}`).toMatch(new RegExp(`^${PINNED_FOLDER}/[0-9a-f]{64}\\.png$`));
      expect(path.dirname(path.dirname(entry)), "inside the run's own folder").toBe(runFolder);
    }
    expect(strings.some((entry) => entry.endsWith(SCREEN)), "no string names the overwritten workspace file").toBe(false);

    // AC-007: the real sync scanner over the real folder lists the snapshot but nothing of the media folder.
    const exported = (await new LocalMemoryExportScanner(memorySyncFoldersOf(path.join(runtimeRoot, "memory"))).scan()).files.map((file) => `${file.kind}/${file.relativePath}`);
    receipts.PM102_E2E_001.syncExport = { files: exported.length, snapshotListed: exported.some((entry) => entry.includes("working_context_snapshot.json")), mediaListed: exported.some((entry) => entry.includes(PINNED_FOLDER)) };
    expect(exported.some((entry) => entry.includes("working_context_snapshot.json")), "the scanner sees the run's snapshot").toBe(true);
    expect(exported.filter((entry) => entry.includes(PINNED_FOLDER)), "no pinned media is exported").toEqual([]);

    // AC-002 / UC-004: stop the node and start it again on the same data; the next message restores the run, and its request still
    // carries the three panels as first seen although screen.png holds panel 3.
    closeSockets();
    await server!.stop();
    server = await startBuiltTestServer({ runtimeRoot, environment: { HOME: path.join(runtimeRoot, "home") } });
    gql = gqlOn(server);
    stream = await openStream(server, runId);
    const restored = await turn(stream, "Say that you are still here.", "T2 (restored)");
    expect(restored.filter((frame) => frame.type === "ERROR").map((frame) => frame.payload), "no error after the restore").toEqual([]);
    expect(requests.length, "one request after the restore").toBe(8);
    receipts.PM102_E2E_001.panelsSeenAfterRestore = imagesOf(requests[7]!).map(panelIndexOf);
    expect(imagesOf(requests[7]!).map(panelIndexOf), "the restored run's request keeps the first bytes").toEqual([0, 1, 2]);
    expect(await pinnedFiles(runFolder), "the restore removed nothing the history names").toEqual(files);

    // AC-006 / REQ-005: the run's media goes with the run.
    await stopRun(gql, runId);
    const deleted = (await gql("mutation($id: String!) { deleteStoredRun(runId: $id) { success message } }", { id: runId })).deleteStoredRun as Json;
    expect(deleted.success, deleted.message).toBe(true);
    await until(async () => !existsSync(path.join(runFolder, PINNED_FOLDER)), "the media folder is removed with the run", 60_000);
    receipts.PM102_E2E_001.afterDelete = { runFolderExists: existsSync(runFolder), mediaFolderExists: existsSync(path.join(runFolder, PINNED_FOLDER)) };
    expect(existsSync(runFolder), "the run's folder is gone").toBe(false);
  }, 3 * STEP_MS);
});

// ============================================================================================================================
describe.runIf(LIVE)("pinned media and reasoning-refusal recovery on the built server, live Anthropic (autobyteus-102)", () => {
  const runtimeRoot = path.join(testRuntimeRoot, `pinned-media-live-${process.pid}-${Date.now()}`);
  const recorderFor = (label: string) => path.join(runtimeRoot, `provider-calls-${label}.jsonl`);
  /** Every server the cases start: the suite stops them all, so none is left running after a case ends or skips. */
  const started: Running[] = [];

  const start = async (label: string) => {
    await fs.mkdir(path.join(runtimeRoot, "home"), { recursive: true });
    prepareLiveHome(path.join(runtimeRoot, "home"));
    const running = await startBuiltTestServer({ runtimeRoot, testVaultSetting: TEST_VAULT,
      environment: { HOME: path.join(runtimeRoot, "home"), NODE_OPTIONS: `--import ${RECORDER}`, PROVIDER_CALL_RECORDER_FILE: recorderFor(label) } });
    started.push(running);
    return running;
  };
  const modelIdentifierOf = async (gql: ReturnType<typeof gqlOn>) => {
    const catalog = await gql<{ ensureProviderModelCatalog: { llmModels: Array<{ modelIdentifier: string; value: string }> } }>(
      "mutation($p: String!, $r: String) { ensureProviderModelCatalog(providerId: $p, runtimeKind: $r) { llmModels { modelIdentifier value } } }", { p: "ANTHROPIC", r: NATIVE });
    const model = catalog.ensureProviderModelCatalog.llmModels.find((entry) => entry.value === MODEL);
    expect(model, catalog.ensureProviderModelCatalog.llmModels.map((entry) => entry.value).join(", ")).toBeTruthy();
    return model!.modelIdentifier;
  };
  // The Claude row's thinking switch on with high effort, as a user sets it in the run's model settings.
  const THINKING = { thinking_enabled: true, reasoning_effort: "high" };

  // The vault is opened here only to ask it whether the key exists; the servers the cases start read the same test vault themselves.
  beforeAll(async () => {
    await initializeLiveServerVault();
  }, 60_000);

  // A missing key is reported as a skip with its reason, never a pass (TESTING.md#test-vault).
  beforeEach(async (context) => {
    await requireLiveCapability(context, "provider.anthropic.api-key");
  });

  afterAll(async () => {
    closeSockets();
    await writeReceipts();
    for (const running of started.reverse()) await running.stop().catch(() => undefined);
    await removeOwnedTestRuntime(runtimeRoot);
    await closeLiveServerVault();
  }, 120_000);

  it("PM102-E2E-002: Anthropic accepts every request of an overwrite workload with kept thinking, and each request carries the panels as first seen", async (context) => {
    const live = await start("e2e-002");
    const gql = gqlOn(live);
    const workspace = await workspaceWithPanels(path.join(runtimeRoot, "workspace-002"));
    const agentId = await createAgent(gql, "pm102-live");
    const runId = await createRun(gql, { agentDefinitionId: agentId, workspaceRootPath: workspace, llmModelIdentifier: await modelIdentifierOf(gql),
      llmConfig: THINKING, autoExecuteTools: true, runtimeKind: NATIVE });
    const stream = await openStream(live, runId);
    const frames = await turn(stream, `Do this for panels 1, 2, 3 and 4, one tool call at a time: run_bash with \`cp panel<n>.png screen.png\`, then read_file on the absolute path ${path.join(workspace, SCREEN)}. `
      + 'Each panel shows "A x B". After each read, before your next command, think carefully: compute A*B for the panel you just saw and keep a running total. At the end reply with the total only.', "T1");
    const calls = readCalls(recorderFor("e2e-002"));
    await until(() => readCalls(recorderFor("e2e-002")).every((call) => call.endAt), "provider calls settled", 60_000);
    const settled = readCalls(recorderFor("e2e-002"));
    const runFolder = (await findRunFolder(runtimeRoot, runId))!;
    receipts.PM102_E2E_002 = { model: MODEL, calls: settled.map(summarize), frames: frameDigest(frames), pinned: (await pinnedFiles(runFolder)).length,
      mediaStrings: mediaStringsOf(readSnapshot(runFolder)).map((entry) => entry.split(path.sep).slice(-2).join("/")) };

    expect(frames.filter((frame) => frame.type === "ERROR").map((frame) => frame.payload), "no error").toEqual([]);
    expect(frames.some((frame) => frame.type === "TURN_COMPLETED"), "the turn completed").toBe(true);
    for (const call of settled) expect(call.status, `call ${call.index}: ${call.errorBody}`).toBe(200);
    expect(calls.length, "a long tool loop").toBeGreaterThanOrEqual(9);
    expect(await fs.readFile(path.join(workspace, SCREEN)), "the workspace file holds the last panel").toEqual(PANELS[3]!.bytes);
    // Every request that carries images carries them as first seen: the k-th image is panel k, whatever the file holds now.
    for (const call of settled) {
      const seen = imagesOf(call.body).map(panelIndexOf);
      expect(seen, `call ${call.index}: images as first seen`).toEqual(seen.map((_, position) => position));
    }
    const widest = Math.max(...settled.map((call) => imagesOf(call.body).length));
    expect(widest, "the last requests carry all four panels").toBe(4);
    const strings = mediaStringsOf(readSnapshot(runFolder));
    expect(strings.length).toBe(4);
    expect(strings.every((entry) => entry.includes(PINNED_FOLDER)), "every image string is a pinned path").toBe(true);
    expect((await pinnedFiles(runFolder)).length, "one pinned file per distinct image").toBe(4);
    // The condition that used to strand a run: kept thinking behind an overwritten read. A model that kept no thinking did not produce it:
    // the case is then skipped with that reason, never passed.
    if (!settled.some((call) => thinkingBlocksIn(call.body) > 0 && imagesOf(call.body).length >= 2)) {
      context.skip(`the model kept no thinking behind an overwritten read (thinking blocks per request: ${settled.map((call) => thinkingBlocksIn(call.body)).join(",")}); the failing condition was not exercised`);
    }
  }, 3 * STEP_MS);

  it("PM102-E2E-003: a run written before the upgrade is restored, overwrites its old image path under fresh thinking, is refused by Anthropic, and continues in the same turn", async (context) => {
    // Phase A: a first server reads panel 1 through screen.png (the history now holds a pinned image).
    const first = await start("e2e-003-a");
    let gql = gqlOn(first);
    const workspace = await workspaceWithPanels(path.join(runtimeRoot, "workspace-003"));
    const agentId = await createAgent(gql, "pm102-upgrade");
    const runId = await createRun(gql, { agentDefinitionId: agentId, workspaceRootPath: workspace, llmModelIdentifier: await modelIdentifierOf(gql),
      llmConfig: THINKING, autoExecuteTools: true, runtimeKind: NATIVE });
    let stream = await openStream(first, runId);
    const framesA = await turn(stream, `Run \`cp panel1.png screen.png\` with run_bash, then read_file on the absolute path ${path.join(workspace, SCREEN)}, then tell me the two numbers it shows.`, "T1");
    expect(framesA.filter((frame) => frame.type === "ERROR").map((frame) => frame.payload), "phase A: no error").toEqual([]);
    const runFolder = (await findRunFolder(runtimeRoot, runId))!;
    await until(async () => (await pinnedFiles(runFolder)).length === 1, "phase A pinned the one image", 60_000);
    closeSockets();
    await stopRun(gql, runId);
    await first.stop();

    // The upgrade: history written by the code before this change names the original workspace file and has no media folder.
    const originalPath = path.join(workspace, SCREEN);
    expect(await fs.readFile(originalPath), "screen.png holds what the model saw").toEqual(PANELS[0]!.bytes);
    const snapshotFile = path.join(runFolder, "working_context_snapshot.json");
    const snapshot = readSnapshot(runFolder);
    let rewritten = 0;
    for (const message of (snapshot.messages ?? []) as Json[]) {
      if (!Array.isArray(message.image_urls)) continue;
      message.image_urls = (message.image_urls as string[]).map((entry) => { if (entry.includes(PINNED_FOLDER)) { rewritten += 1; return originalPath; } return entry; });
    }
    expect(rewritten, "the history held the pinned image").toBe(1);
    await fs.writeFile(snapshotFile, JSON.stringify(snapshot));
    await fs.rm(path.join(runFolder, PINNED_FOLDER), { recursive: true, force: true });
    const stringsBefore = mediaStringsOf(readSnapshot(runFolder));
    expect(stringsBefore).toEqual([originalPath]);

    // Phase B: the node restarts (the upgrade restart); the user's next message restores the run and has it overwrite screen.png.
    const second = await start("e2e-003-b");
    gql = gqlOn(second);
    stream = await openStream(second, runId);
    const framesB = await turn(stream, `Think carefully before every tool call. First, work out step by step the product of the two numbers on the panel you looked at earlier. Then run \`cp panel2.png screen.png\` with run_bash. Then read_file on the absolute path ${path.join(workspace, SCREEN)}. Finally reply with both products, two numbers and nothing else.`, "T2 (restored)");
    await until(() => readCalls(recorderFor("e2e-003-b")).every((call) => call.endAt), "provider calls settled", 60_000);
    const calls = readCalls(recorderFor("e2e-003-b"));
    const refused = calls.filter((call) => call.status === 400);
    const traces = refusalTraces(runFolder);
    const snapshotAfter = readSnapshot(runFolder);
    receipts.PM102_E2E_003 = { model: MODEL, calls: calls.map(summarize), frames: frameDigest(framesB), refusedCalls: refused.map((call) => call.index),
      refusalTraces: traces.length, mediaStringsAfter: mediaStringsOf(snapshotAfter).map((entry) => entry.split(path.sep).slice(-2).join("/")), pinnedAfter: (await pinnedFiles(runFolder)).length };

    if (refused.length === 0) {
      // The scenario needs kept thinking behind the overwrite; a model that did not think before its first tool call did not produce it.
      context.skip(`the model kept no thinking before the overwrite (requests: ${JSON.stringify(calls.map((call) => ({ index: call.index, status: call.status, thinking: thinkingBlocksIn(call.body) })))}); nothing was refused, so recovery was not exercised`);
    }
    // The real refusal, on the real wording the classifier keys on. The model decides how many steps it takes, so no count of requests or
    // refusals is asserted. The message written before the upgrade names the original path, so every further overwrite of that path under
    // fresh thinking is refused once more (REQ-007: nothing was migrated) and has to be recovered once more. What must hold for every
    // refusal: it is the provider's binding refusal, it follows a real change before the thinking (the old path holds other bytes than in
    // the request before), and the next request is the same history with no kept thinking and is accepted.
    for (const [position, call] of refused.entries()) {
      const which = `refusal ${position + 1} (request ${call.index})`;
      expect(String(call.errorBody), `${which}: the provider's binding refusal`).toMatch(/thinking/i);
      expect(String(call.errorBody), `${which}: the real wording`).toContain("bound to a different conversation");
      expect(thinkingBlocksIn(call.body), `${which}: the refused request carried kept thinking`).toBeGreaterThan(0);
      const before = calls.find((other) => other.index === call.index - 1);
      expect(before, `${which}: a request before it`).toBeDefined();
      expect(panelIndexOf(imagesOf(call.body)[0] ?? Buffer.alloc(0)), `${which}: the old path holds other bytes than in the request before`).not.toBe(panelIndexOf(imagesOf(before!.body)[0] ?? Buffer.alloc(0)));
      const resend = calls.find((other) => other.index === call.index + 1);
      expect(resend, `${which}: a request after the refusal`).toBeDefined();
      expect(thinkingBlocksIn(resend!.body), `${which}: all kept thinking removed`).toBe(0);
      expect(resend!.status, `${which}: the resend: ${resend!.errorBody}`).toBe(200);
    }
    // Same turn, no error, one recovery trace per refusal, the run continues to its answer.
    expect(framesB.filter((frame) => frame.type === "ERROR").map((frame) => frame.payload), "no error reached the user").toEqual([]);
    expect(framesB.filter((frame) => frame.type === "TURN_STARTED").length, "one turn").toBe(1);
    expect(framesB.some((frame) => frame.type === "TURN_COMPLETED"), "the turn completed").toBe(true);
    expect(traces.length, "one recovery trace per refusal").toBe(refused.length);
    // REQ-007: the old message still names the original path; the new image from this turn is pinned.
    const stringsAfter = mediaStringsOf(snapshotAfter);
    expect(stringsAfter[0], "the pre-upgrade message is unchanged").toBe(originalPath);
    expect(stringsAfter.slice(1).every((entry) => entry.includes(PINNED_FOLDER)), "images taken in after the upgrade are pinned").toBe(true);
    // Every image taken in after the upgrade is pinned (once per distinct image, whatever the number the model read), the old one is not.
    const pinnedNames = stringsAfter.slice(1).map((entry) => path.basename(entry));
    expect(await pinnedFiles(runFolder), "one pinned file per image taken in after the upgrade, none for the old one").toEqual([...new Set(pinnedNames)].sort());
    expect(pinnedNames, "the panel read after the overwrite is pinned").toContain(`${sha(PANELS[1]!.bytes)}.png`);
  }, 4 * STEP_MS);
});
