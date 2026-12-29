/**
 * Computers for applications through the BUILT Studio server with real computers (autobyteus-752, API/E2E).
 *
 * Purpose: what an application sees of its agents' computers, end to end through the routes its page and backend use,
 * with real computers created by real tool calls of the application's own agent and team runs, in the test engine
 * (autobyteus-770: a Computer Engine virtual machine, `../../computers/helpers/test-engine.ts`, which the node reaches
 * through a stand-in provider installed from a test-signed catalog; the node's PATH `docker` only records calls):
 * - CFA-01 (AC-001, AC-003, AC-004): the app's agent and its team member each create a computer; the page lists each
 *   (`starting` while it starts, then `ready`) with its run and binding; the backend's `computerReady` handler gets one
 *   `COMPUTER_READY` per computer, the member's with its display name; the backend's `context.computers.list()` matches
 *   the page's list; the other application lists none and hears nothing.
 * - CFA-02 (AC-002, AC-003): the page's desktop stream of a ready computer shows the screen; View drops keys (Chromium's
 *   tabs unchanged) and is not use (`lastUsedAt` unchanged), Control types into Chromium and is use; another
 *   application's page, an unknown computer and a wrong page token are refused (4404, 4404, 404).
 * - CFA-10 (NAS-70/71, autobyteus-986): a paired phone's page, with its page pass alone, lists its application's computer
 *   and watches its screen; with another application's pass that computer is not there (4404).
 * - CFA-03 (AC-002 limit): a fifth desktop stream on the node closes 4429.
 * - CFA-04 (AC-005, AC-006): the backend removes the member's computer while a page views it (the stream ends 4502;
 *   `computerRemoved` reason `removed_by_application`); another application's and an unknown computer are refused
 *   `COMPUTER_NOT_FOUND`; the agent's `destroy_computer` gives `destroyed_by_agent`.
 * - CFA-05 (AC-008): a user's own Studio run's computer is in no application's list, stream, removal or events; the
 *   second application's computer is in its list and events only.
 * - CFA-06 (AC-006, AC-007, REQ-010): Stop removes the application's ready computer (its `application_stopped` event is
 *   held until Enter); Stop while `create_computer` is starting removes it with no event (`COMPUTER_REMOVED_WHILE_STARTING`).
 * - CFA-11 (AC-012): the backend deletes its binding (`agentExecution.delete`) while the binding's agent has a ready
 *   computer: when the delete resolves the container is gone, the node's records no longer count it, the page and backend
 *   lists and the run's Studio list are empty of it, its stream is refused 4404, and no `COMPUTER_REMOVED` arrives
 *   (`run_deleted` is not reported); a repeated delete finishes.
 * - CFA-07 (AC-006): unused, a computer is removed by the idle sweep (`idle`; the idle limit shortened, see Boundary).
 * - CFA-08 (AC-006; autobyteus-770 DS-006): after a node restart the app hears `node_restarted` for the computer from
 *   before; its container goes at the engine's next start (the next create).
 * - CFA-09 (REQ-010): removing the application's package removes its computer (no event; the app is gone).
 *
 * Boundary: `dist/app.js` as a child process on a test-owned runtime root; the computer probe package
 * (`tests/fixtures/application-computers/build-package.mjs`) imported twice (`computer-probe`, `computer-probe-2`); its
 * runs use the scripted AGY CLI (`CALL_TOOL:`; each tool result read from its tool log, AGY_FAKE_TOOL_LOG). Plain
 * computers run the release's pinned desktop image (`docker/system-level.json`), which must be pulled. The idle limit
 * is shortened to COMPUTER_PROBE_IDLE_MINUTES (default 3) by a module hook in the built server's process
 * (`tests/fixtures/application-computers/short-idle-hook.mjs`, NODE_OPTIONS), as autobyteus-752 AC-006 allows. The
 * page's screen is read and driven by a minimal RFB client over the real WebSocket route, as the SDK's noVNC does. No
 * model, no account, no key; nothing value-bearing is printed or stored.
 *
 * Gate: RUN_COMPUTER_LIVE_E2E=1 on an Apple silicon Mac or Linux x86_64 with the test engine (COMPUTER_LIVE_E2E_DOCKER_HOST and
 * COMPUTER_LIVE_E2E_DOCKER_COMMAND, as `../../computers/helpers/test-engine-host.mjs` prints them; the pinned desktop image
 * is pulled into it at the first computer) and COMPUTER_LIVE_E2E_PACKAGE (the extensions repository's `computer-engine`
 * folder, whose tools the app's agents and the user's run get). Prerequisite: `pnpm -C autobyteus-server-ts build`.
 * Run (repository root; about 20 minutes):
 *   env -i PATH="$PATH" HOME="$(cd "$(mktemp -d)" && pwd -P)" TMPDIR="$TMPDIR" RUN_COMPUTER_LIVE_E2E=1 \
 *     COMPUTER_LIVE_E2E_DOCKER_HOST=<unix://…> COMPUTER_LIVE_E2E_DOCKER_COMMAND=<docker> \
 *     COMPUTER_LIVE_E2E_PACKAGE=<extensions>/computer-engine \
 *     pnpm -C autobyteus-server-ts exec vitest run tests/e2e/applications/computers/application-computers-live.e2e.test.ts --no-watch
 * APPLICATION_COMPUTERS_LIVE_EVIDENCE_DIR (optional) keeps one value-free JSON summary per case. Afterwards no
 * container this test created is left (the failsafe removes them by exact name).
 */
import { randomBytes, randomUUID } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import WebSocket from "ws";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  createSanitizedTestEnvironment,
  removeOwnedTestRuntime,
  reserveLoopbackPort,
  startBuiltTestServer,
  testRuntimeRoot,
} from "../../../../../test-support/live-e2e/test-runtime-bootstrap.mjs";
import { buildComputerProbePackage, COMPUTER_PROBE_APPLICATION_ID } from "../../../fixtures/application-computers/build-package.mjs";
import {
  COMPUTER_ENGINE_ID,
  TestExtensionCatalog,
  computerEnginePackageFolder,
  dockerCallsOf,
  engineDocker,
  installStandInEngine,
  recordingDockerShim,
  testEngineEndpoint,
} from "../../computers/helpers/test-engine.js";
import { disposeHarness } from "../helpers/listing-harness.js";

type RunningServer = Awaited<ReturnType<typeof startBuiltTestServer>>;
type Json = Record<string, any>;

const ENGINE = testEngineEndpoint();
const PACKAGE = computerEnginePackageFolder();
const READY = process.env.RUN_COMPUTER_LIVE_E2E === "1" && ENGINE !== null && PACKAGE !== null;
const AGY_CLI = path.resolve(import.meta.dirname, "../../../fixtures/agy-failure-cli.mjs");
const SHORT_IDLE_HOOK = path.resolve(import.meta.dirname, "../../../fixtures/application-computers/short-idle-hook.mjs");
const IDLE_MINUTES = Number(process.env.COMPUTER_PROBE_IDLE_MINUTES ?? "3");
const EVIDENCE_DIR = process.env.APPLICATION_COMPUTERS_LIVE_EVIDENCE_DIR?.trim() || "";
const CASE_TIMEOUT = 900_000;

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const waitUntil = async <T>(label: string, read: () => Promise<T> | T, accept: (value: T) => boolean, timeoutMs = 120_000, every = 250): Promise<T> => {
  const deadline = Date.now() + timeoutMs;
  let last: T | undefined;
  let failure: unknown = null;
  while (Date.now() < deadline) {
    try {
      last = await read();
      if (accept(last)) return last;
    } catch (error) { failure = error; }
    await wait(every);
  }
  throw new Error(`Timed out waiting for ${label}; last value: ${JSON.stringify(last)?.slice(0, 1500)}${failure ? ` (${String(failure).slice(0, 300)})` : ""}`);
};
const docker = ENGINE ? engineDocker(ENGINE) : async (..._args: string[]) => ({ code: 1, stdout: "", stderr: "no test engine" });
const containerExists = async (computerId: string) =>
  (await docker("ps", "-a", "--filter", `name=^/autobyteus-${computerId}$`, "--format", "{{.Names}}")).stdout.trim() !== "";
const tabUrls = async (computerId: string): Promise<string[]> => {
  const listed = await docker("exec", `autobyteus-${computerId}`, "curl", "-s", "-m", "5", "http://127.0.0.1:9222/json/list");
  try { return (JSON.parse(listed.stdout) as Json[]).map((tab) => String(tab.url)); } catch { return []; }
};
const evidence = (name: string, summary: Json) => {
  if (!EVIDENCE_DIR) return;
  fs.mkdirSync(EVIDENCE_DIR, { recursive: true });
  fs.writeFileSync(path.join(EVIDENCE_DIR, `${name}.json`), `${JSON.stringify(summary, null, 2)}\n`);
};

// ---- a minimal RFB 3.8 client over a desktop WebSocket route (security type None, as the computer's VNC offers) ----
type Rfb = {
  ws: WebSocket; closed: Promise<{ code: number; reason: string }>; width: number; height: number;
  framebufferBytes: () => number; key: (keysym: number) => void; type: (text: string) => void; click: () => void; close: () => void;
};
type Refusal = { opened: false; status: number | null; closeCode: number | null; reason: string };
const KEY = { control: 0xffe3, enter: 0xff0d } as const;
const openRfb = async (url: string): Promise<Rfb> => {
  const ws = new WebSocket(url);
  let buffer = Buffer.alloc(0);
  let waiter: (() => void) | null = null;
  let afterInit = 0;
  let initDone = false;
  let closedWith: { code: number; reason: string } | null = null;
  const closed = new Promise<{ code: number; reason: string }>((resolve) => ws.once("close", (code, reason) => {
    closedWith = { code, reason: String(reason) };
    waiter?.();
    resolve(closedWith);
  }));
  ws.on("message", (data: Buffer) => {
    if (initDone) { afterInit += data.length; return; }
    buffer = Buffer.concat([buffer, data]);
    waiter?.();
  });
  const need = async (n: number) => {
    while (buffer.length < n) {
      if (closedWith) throw Object.assign(new Error(`RFB: closed ${closedWith.code} ${closedWith.reason}`), { closeCode: closedWith.code, reason: closedWith.reason });
      await new Promise<void>((resolve, reject) => {
        waiter = resolve;
        setTimeout(() => reject(new Error(`RFB: waited for ${n} bytes, have ${buffer.length}`)), 30_000);
      });
    }
    const out = buffer.subarray(0, n);
    buffer = buffer.subarray(n);
    return out;
  };
  await new Promise<void>((resolve, reject) => {
    ws.once("open", () => resolve());
    ws.once("unexpected-response", (_req, res) => reject(Object.assign(new Error(`HTTP ${res.statusCode}`), { status: res.statusCode })));
    ws.once("error", reject);
    ws.once("close", (code, reason) => reject(Object.assign(new Error(`closed ${code}`), { closeCode: code, reason: String(reason) })));
  });
  const version = (await need(12)).toString("latin1");
  if (!version.startsWith("RFB ")) throw new Error(`RFB: not a server version (${JSON.stringify(version)})`);
  ws.send(Buffer.from("RFB 003.008\n", "latin1"));
  const count = (await need(1))[0]!;
  const types = [...(await need(count))];
  if (!types.includes(1)) throw new Error(`RFB: no None security (${types})`);
  ws.send(Buffer.from([1]));
  const result = (await need(4)).readUInt32BE(0);
  if (result !== 0) throw new Error(`RFB: security result ${result}`);
  ws.send(Buffer.from([1]));
  const init = await need(24);
  const width = init.readUInt16BE(0);
  const height = init.readUInt16BE(2);
  await need(init.readUInt32BE(20));
  initDone = true;
  afterInit += buffer.length;
  const enc = Buffer.alloc(8); enc[0] = 2; enc.writeUInt16BE(1, 2); enc.writeInt32BE(0, 4); ws.send(enc);
  const req = Buffer.alloc(10); req[0] = 3; req[1] = 0; req.writeUInt16BE(width, 6); req.writeUInt16BE(height, 8); ws.send(req);
  const keyEvent = (keysym: number, down: boolean) => { const b = Buffer.alloc(8); b[0] = 4; b[1] = down ? 1 : 0; b.writeUInt32BE(keysym, 4); ws.send(b); };
  return {
    ws, closed, width, height, framebufferBytes: () => afterInit,
    key: (keysym) => { keyEvent(keysym, true); keyEvent(keysym, false); },
    type: (text) => { for (const ch of text) { keyEvent(ch.codePointAt(0)!, true); keyEvent(ch.codePointAt(0)!, false); } },
    // A left click inside Chromium's window (the left half of the screen), as a user focusing the browser first.
    click: () => {
      for (const mask of [1, 0]) { const b = Buffer.alloc(6); b[0] = 5; b[1] = mask; b.writeUInt16BE(Math.floor(width / 4), 2); b.writeUInt16BE(Math.floor(height / 2), 4); ws.send(b); }
    },
    close: () => ws.close(),
  };
};
/** Opens a stream expected to be refused: the HTTP status of a refused upgrade, or the close code after it. */
const refusalOf = async (url: string): Promise<Refusal | { opened: true }> => {
  try {
    const rfb = await openRfb(url);
    const end = await Promise.race([rfb.closed, wait(5_000).then(() => null)]);
    if (end) return { opened: false, status: null, closeCode: end.code, reason: end.reason };
    rfb.close();
    return { opened: true };
  } catch (error: any) {
    return { opened: false, status: error?.status ?? null, closeCode: error?.closeCode ?? null, reason: String(error?.reason ?? error?.message ?? "") };
  }
};
/** Ctrl+L, the address, Enter: a user typing an address into the computer's Chromium. */
const typeAddress = async (rfb: Rfb, address: string) => {
  const send = (k: number, down: boolean) => { const b = Buffer.alloc(8); b[0] = 4; b[1] = down ? 1 : 0; b.writeUInt32BE(k, 4); rfb.ws.send(b); };
  rfb.click();
  await wait(300);
  send(KEY.control, true); send(0x6c, true); send(0x6c, false); send(KEY.control, false);
  await wait(500);
  rfb.type(address);
  rfb.key(KEY.enter);
  await wait(2_500);
};

describe.skipIf(!READY)("computers for applications through the built Studio server (autobyteus-752)", () => {
  const runtimeRoot = path.join(testRuntimeRoot, `app-computers-${process.pid}-${Date.now()}-${randomBytes(3).toString("hex")}`);
  const tempFolders: string[] = [];
  const tempFolder = (label: string): string => {
    const folder = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), `cfa-${label}-`)));
    tempFolders.push(folder);
    return folder;
  };
  const home = READY ? tempFolder("home") : "";
  const catalog = new TestExtensionCatalog();
  /** The node's PATH `docker`: records each call and answers as a Mac without Docker (computers never call it). */
  const hostDocker = READY ? recordingDockerShim(path.join(tempFolder("docker-bin"), "bin")) : "";
  const toolLogFile = home ? path.join(home, "agy-tool-calls.jsonl") : "";
  const seen = new Set<string>();
  let port = 0;
  let server: RunningServer | null = null;
  let url = "";
  let appA = "";
  let appB = "";
  let packageA = "";
  // CFA-01's computers: the app's agent's (X) and its team member's (Y).
  let agentBinding = "";
  let agentRun = "";
  let computerX = "";
  let teamBinding = "";
  let memberRun = "";
  let memberAddress = "";
  let computerY = "";

  const start = async (): Promise<RunningServer> => startBuiltTestServer({
    runtimeRoot, port, timeoutMs: 240_000,
    environment: createSanitizedTestEnvironment({
      HOME: home, PATH: `${hostDocker}:${process.env.PATH ?? "/usr/bin:/bin"}`, ...catalog.nodeEnvironment(), OLLAMA_HOSTS: "http://127.0.0.1:9", LMSTUDIO_HOSTS: "http://127.0.0.1:9",
      ANTIGRAVITY_CLI_COMMAND: AGY_CLI, RUN_AGY_FAILURE_E2E: "1", AGY_FAKE_CASE: "linked_skills", AGY_FAKE_TOOL_LOG: toolLogFile,
      NODE_OPTIONS: `--import ${SHORT_IDLE_HOOK}`, COMPUTER_PROBE_IDLE_MINUTES: String(IDLE_MINUTES),
    }),
  });
  const graphql = async (query: string, variables: Json = {}): Promise<Json> => {
    const response = await fetch(`${url}/graphql`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ query, variables }) });
    const body = await response.json() as Json;
    if (body.errors?.length) throw new Error(`GraphQL: ${body.errors.map((e: Json) => e.message).join(" | ").slice(0, 400)}`);
    return body.data;
  };
  const rest = async (method: string, route: string, body?: unknown, headers: Json = {}) => {
    const response = await fetch(`${url}/rest${route}`, {
      method, headers: { ...(body === undefined ? {} : { "content-type": "application/json" }), ...headers },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const text = await response.text();
    let parsed: any = null;
    try { parsed = text ? JSON.parse(text) : null; } catch { parsed = text.slice(0, 300); }
    return { status: response.status, body: parsed };
  };
  /** Studio's list of one run's computers: the node's one list (autobyteus-808 C-E) filtered by `owner.runId`. */
  const studioListOf = async (runId: string) => {
    const listed = await rest("GET", "/computers");
    if (listed.status !== 200) return listed;
    const ofRun = (listed.body.computers as Json[]).filter((computer) => computer.owner?.kind === "run" && computer.owner.runId === runId);
    return { status: 200, body: { computers: ofRun.map((computer) => ({ computerId: computer.computerId, state: computer.state })) } };
  };
  const pagePathOf = async (applicationId: string): Promise<string> => {
    const page = await rest("GET", `/applications/${encodeURIComponent(applicationId)}/page`);
    expect(page.status, JSON.stringify(page.body)).toBe(200);
    return page.body.pagePath as string;
  };
  const enter = (applicationId: string) => rest("POST", `/applications/${encodeURIComponent(applicationId)}/backend/ensure-ready`);
  const stopApplication = (applicationId: string) => rest("POST", `/applications/${encodeURIComponent(applicationId)}/backend/stop`);
  const query = async (applicationId: string, name: string, input: unknown = {}): Promise<Json> => {
    const answer = await rest("POST", `${await pagePathOf(applicationId)}/backend/queries/${name}`, { input });
    expect(answer.status, `${name}: ${JSON.stringify(answer.body)}`).toBe(200);
    return answer.body.result as Json;
  };
  /** The page's list, `GET <pagePath>/computers`. */
  const pageList = async (applicationId: string, headers: Json = {}) => rest("GET", `${await pagePathOf(applicationId)}/computers`, undefined, headers);
  const pageComputers = async (applicationId: string): Promise<Json[]> => {
    const listed = await pageList(applicationId);
    expect(listed.status, JSON.stringify(listed.body)).toBe(200);
    for (const computer of listed.body.computers as Json[]) seen.add(computer.computerId);
    return listed.body.computers as Json[];
  };
  const screenUrl = async (applicationId: string, computerId: string, mode: "view" | "control", token: string | null = null) =>
    `${url.replace(/^http/, "ws")}/ws${await pagePathOf(applicationId)}/computers/${encodeURIComponent(computerId)}/desktop?mode=${mode}${token ? `&access_token=${encodeURIComponent(token)}` : ""}`;
  const events = async (applicationId: string): Promise<Json[]> => (await query(applicationId, "computerEvents")).events as Json[];
  const eventsFor = async (applicationId: string, computerId: string) => (await events(applicationId)).filter((e) => e.payload?.computerId === computerId);
  /** One entry per event: delivery is at least once (the developer docs: deduplicate by eventId). */
  const distinct = (list: Json[]): Json[] => [...new Map(list.map((e) => [e.eventId, e])).values()];
  /** The node's computer records (the built server's data dir is the runtime root; autobyteus-808 `computer-lists/`), for `lastUsedAt`. */
  const lastUsedAt = (computerId: string): string | null => {
    const file = path.join(runtimeRoot, "computer-lists", "computers.json");
    const records = fs.existsSync(file) ? (JSON.parse(fs.readFileSync(file, "utf8")).computers ?? []) as Json[] : [];
    return (records.find((record) => record.computerId === computerId)?.lastUsedAt as string | undefined) ?? null;
  };
  /** The computers the node counts against its limit: the IDs in its records file. */
  const nodeComputerIds = (): string[] => {
    const file = path.join(runtimeRoot, "computer-lists", "computers.json");
    return fs.existsSync(file) ? ((JSON.parse(fs.readFileSync(file, "utf8")).computers ?? []) as Json[]).map((record) => record.computerId as string) : [];
  };
  const toolLog = (): Json[] => (fs.existsSync(toolLogFile) ? fs.readFileSync(toolLogFile, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l)) : []);
  const outcomeOf = (entry: Json | undefined) => {
    const mcp = entry?.result ?? null;
    let structured: Json | null = mcp?.structuredContent ?? null;
    if (!structured && typeof mcp?.content?.[0]?.text === "string") { try { structured = JSON.parse(mcp.content[0].text); } catch { structured = null; } }
    const code = structured?.error?.code ?? (entry?.error ? "MCP_CALL_ERROR" : null);
    return { ok: Boolean(mcp) && !mcp.isError && !code, result: structured, code, message: structured?.error?.message ?? entry?.error?.message ?? null };
  };
  const callText = (name: string, args: Json) => `CALL_TOOL:${JSON.stringify({ name, arguments: args })}`;
  const launchAgent = async (applicationId: string, text: string) =>
    query(applicationId, "launchAgent", { launchRequestId: `cfa-${randomBytes(4).toString("hex")}`, text }) as Promise<{ bindingId: string; agentRunId: string }>;
  /** The next tool-log entry for `name` after `from` entries (the scripted CLI logs each call's result). */
  const nextToolResult = async (from: number, name: string, timeoutMs = 180_000) =>
    outcomeOf(await waitUntil(`the ${name} result in the tool log`, () => toolLog().slice(from).find((e) => e.name === name), Boolean, timeoutMs));
  /** The app's agent creates a computer: launch with `create_computer`, wait for its result; returns the computer. */
  const appAgentComputer = async (applicationId: string) => {
    const from = toolLog().length;
    const launched = await launchAgent(applicationId, callText("create_computer", {}));
    const made = await nextToolResult(from, "create_computer");
    expect(made.ok, `${made.code}: ${made.message}`).toBe(true);
    seen.add(made.result!.computerId);
    return { ...launched, computerId: made.result!.computerId as string };
  };
  const removalEvent = (applicationId: string, computerId: string, timeoutMs = 60_000) =>
    waitUntil(`COMPUTER_REMOVED of ${computerId} in ${applicationId}`, () => eventsFor(applicationId, computerId),
      (list) => list.some((e) => e.family === "COMPUTER_REMOVED"), timeoutMs, 500);
  const userRun = async (): Promise<string> => {
    const definition = (await graphql("mutation($i: CreateAgentDefinitionInput!) { createAgentDefinition(input: $i) { id } }", { i: {
      name: `cfa-user-${randomUUID().slice(0, 6)}`, role: "assistant", description: "a user's own run", instructions: "Use the tools.",
      category: "test", toolNames: [], skillNames: [], extensionIds: [COMPUTER_ENGINE_ID] } })).createAgentDefinition.id;
    const run = (await graphql("mutation($i: CreateAgentRunInput!) { createAgentRun(input: $i) { success message runId } }", { i: {
      agentDefinitionId: definition, workspaceRootPath: tempFolder("user-ws"), llmModelIdentifier: "gemini-3.8-flash-low", autoExecuteTools: true,
      runtimeKind: "antigravity_cli", llmConfig: null } })).createAgentRun;
    expect(run.success, run.message).toBe(true);
    return run.runId as string;
  };
  const userTurn = async (runId: string, content: string) => {
    const frames: Json[] = [];
    const ws = new WebSocket(`${url.replace(/^http/, "ws")}/ws/agent/${runId}`);
    ws.on("message", (data) => { try { frames.push(JSON.parse(String(data))); } catch { /* not a frame */ } });
    await new Promise((resolve, reject) => { ws.once("open", resolve); ws.once("error", reject); });
    const id = `cfa-${randomUUID()}`;
    ws.send(JSON.stringify({ type: "SEND_MESSAGE", payload: { message_id: id, dedupe_key: `agent_run_input:cfa:${id}`, context_file_paths: [], image_urls: [], content } }));
    await waitUntil("the user's turn", () => frames.some((f) => f.type === "TURN_COMPLETED" || (f.type === "ERROR" && f.payload?.error_effect !== "diagnostic")), Boolean, 300_000, 200);
    ws.close();
  };
  const pairedPhone = async (): Promise<string> => {
    await rest("PUT", "/remote-access/settings", { phoneAccessEnabled: true }).catch(() => undefined);
    const session = await rest("POST", "/remote-access/pairing-sessions",
      { connectionWay: "tailscale", serverBaseUrl: "https://desktop.tailnet.ts.net/mobile", serverName: "CFA Node" });
    expect(session.status, JSON.stringify(Object.keys(session.body ?? {}))).toBe(201);
    const exchange = await rest("POST", "/remote-access/pairing-exchanges",
      { pairingCode: session.body.payload.pairingCode, serverBaseUrl: String(session.body.mobileUrl).split("?", 1)[0], deviceName: "CFA Phone" });
    const credential = exchange.body?.credential as string;
    expect(typeof credential).toBe("string");
    return credential;
  };

  beforeAll(async () => {
    port = await reserveLoopbackPort();
    await catalog.start();
    server = await start();
    url = server.serverUrl;
    await installStandInEngine(url, catalog, ENGINE!, PACKAGE!);
    // The import answers every installed package, so the new application is the one not listed before it.
    const applications = async () => (await graphql("{ listApplications { id localApplicationId packageId } }")).listApplications as Json[];
    for (const label of ["a", "b"]) {
      const built = buildComputerProbePackage({ destination: path.join(tempFolder(`pkg-${label}`), "package") });
      const before = new Set((await applications()).map((entry) => entry.id));
      await graphql(`mutation($input: ImportApplicationPackageInput!) { importApplicationPackage(input: $input) { packageId } }`,
        { input: { sourceKind: "LOCAL_PATH", source: built.packageRoot } });
      const added = (await applications()).filter((entry) => !before.has(entry.id));
      expect(added).toHaveLength(1);
      const app = added[0]!;
      expect(app.localApplicationId).toBe(COMPUTER_PROBE_APPLICATION_ID);
      if (label === "a") { appA = app.id; packageA = app.packageId; } else { appB = app.id; }
    }
    expect(appB).not.toBe(appA);
    for (const app of [appA, appB]) {
      const entered = await enter(app);
      expect(entered.status, JSON.stringify(entered.body)).toBe(200);
    }
  }, 300_000);

  afterAll(async () => {
    if (server && server.child.exitCode === null) await server.stop().catch(() => server!.child.kill("SIGKILL"));
    const left: string[] = [];
    for (const id of seen) if (await containerExists(id)) { left.push(id); await docker("rm", "-f", "-v", `autobyteus-${id}`); }
    evidence("cleanup", { computersSeen: [...seen].length, containersLeftAndRemoved: left, hostDockerCalls: dockerCallsOf(hostDocker) });
    await catalog.stop().catch(() => undefined);
    await disposeHarness().catch(() => undefined);
    await removeOwnedTestRuntime(runtimeRoot);
    for (const folder of tempFolders) fs.rmSync(folder, { recursive: true, force: true });
  }, 180_000);

  it("CFA-01: the app's agent and team member each create a computer; the page lists them, the backend hears READY, the other app nothing", async () => {
    const from = toolLog().length;
    const agent = await launchAgent(appA, callText("create_computer", {}));
    agentBinding = agent.bindingId;
    agentRun = agent.agentRunId;
    // While it starts, the page lists it `starting` (best effort: a fast start may skip the sample).
    const states: string[] = [];
    await waitUntil("the agent's computer listed ready", async () => {
      const own = (await pageComputers(appA)).find((c) => c.agentRunId === agentRun);
      if (own) states.push(own.state);
      return own;
    }, (own) => own?.state === "ready", 180_000, 200);
    const made = await nextToolResult(from, "create_computer");
    expect(made.ok, `${made.code}: ${made.message}`).toBe(true);
    computerX = made.result!.computerId;

    const fromTeam = toolLog().length;
    const team = await query(appA, "launchTeam", { launchRequestId: `cfa-${randomBytes(4).toString("hex")}`, text: callText("create_computer", {}) });
    teamBinding = team.bindingId;
    const member = (team.members as Json[] | null)?.[0] ?? null;
    const madeY = await nextToolResult(fromTeam, "create_computer");
    expect(madeY.ok, `${madeY.code}: ${madeY.message}`).toBe(true);
    computerY = madeY.result!.computerId;
    seen.add(computerX); seen.add(computerY);

    const listed = await pageComputers(appA);
    const y = listed.find((c) => c.computerId === computerY)!;
    memberRun = y.agentRunId;
    memberAddress = member?.memberAddress ?? "";
    const backendList = (await query(appA, "listComputers")).computers as Json[];
    const readyEvents = await waitUntil("READY for both", () => events(appA),
      (list) => [computerX, computerY].every((id) => list.some((e) => e.family === "COMPUTER_READY" && e.payload.computerId === id)), 60_000, 500);
    const otherList = await pageComputers(appB);
    const otherBackend = (await query(appB, "listComputers")).computers;
    const otherEvents = await events(appB);
    evidence("CFA-01", { agentStatesSeen: [...new Set(states)], pageList: listed, backendList, events: readyEvents, teamMembers: team.members,
      otherApp: { pageList: otherList, backendList: otherBackend, events: otherEvents } });

    expect(listed).toEqual([
      { computerId: computerX, state: "ready", kind: "plain", agentRunId: agentRun, bindingId: agentBinding },
      { computerId: computerY, state: "ready", kind: "plain", agentRunId: memberRun, bindingId: teamBinding },
    ]);
    expect(memberRun).not.toBe(agentRun);
    expect(backendList).toEqual(listed);
    const readyX = distinct(readyEvents).filter((e) => e.family === "COMPUTER_READY" && e.payload.computerId === computerX);
    const readyY = distinct(readyEvents).filter((e) => e.family === "COMPUTER_READY" && e.payload.computerId === computerY);
    expect(readyX).toHaveLength(1);
    expect(readyY).toHaveLength(1);
    expect(readyX[0]).toMatchObject({ applicationId: appA, bindingId: agentBinding, producer: { agentRunId: agentRun, displayName: null },
      payload: { computerId: computerX, kind: "plain" } });
    expect(readyY[0]).toMatchObject({ applicationId: appA, bindingId: teamBinding, producer: { agentRunId: memberRun },
      payload: { computerId: computerY, kind: "plain" } });
    expect(typeof readyY[0].producer.displayName).toBe("string");
    expect(otherList).toEqual([]);
    expect(otherBackend).toEqual([]);
    expect(otherEvents).toEqual([]);
  }, CASE_TIMEOUT);

  it("CFA-02: the page's stream shows the screen; View drops keys (no use), Control types (use); another app, an unknown computer and a wrong token are refused", async () => {
    expect(computerX, "CFA-01 created the computer").not.toBe("");
    await wait(61_000); // past the once-a-minute use throttle since the computer's creation
    const usedAtStart = lastUsedAt(computerX);
    const view = await openRfb(await screenUrl(appA, computerX, "view"));
    await waitUntil("a framebuffer update in View", () => view.framebufferBytes(), (bytes) => bytes > 10_000, 30_000);
    await typeAddress(view, "about:blank#cfa02view");
    const afterView = await tabUrls(computerX);
    const usedAfterView = lastUsedAt(computerX);
    view.close();
    const control = await openRfb(await screenUrl(appA, computerX, "control"));
    await waitUntil("a framebuffer update in Control", () => control.framebufferBytes(), (bytes) => bytes > 10_000, 30_000);
    await typeAddress(control, "about:blank#cfa02control");
    const afterControl = await tabUrls(computerX);
    await waitUntil("Control input recorded as use", () => lastUsedAt(computerX), (used) => used !== usedAtStart, 10_000).catch(() => undefined);
    const usedAfterControl = lastUsedAt(computerX);
    control.close();
    const otherApp = await refusalOf(await screenUrl(appB, computerX, "view"));
    const unknown = await refusalOf(await screenUrl(appA, "cmp_0000000000", "view"));
    const pagePath = await pagePathOf(appA);
    const wrongToken = pagePath.replace(/\/[^/]+$/, `/${"x".repeat(43)}`);
    const wrongTokenList = await rest("GET", `${wrongToken}/computers`);
    const wrongTokenStream = await refusalOf(`${url.replace(/^http/, "ws")}/ws${wrongToken}/computers/${computerX}/desktop?mode=view`);
    const badMode = await refusalOf((await screenUrl(appA, computerX, "view")).replace("mode=view", "mode=edit"));
    evidence("CFA-02", { screen: { width: view.width, height: view.height }, afterView, afterControl,
      lastUsedAt: { start: usedAtStart, afterView: usedAfterView, afterControl: usedAfterControl }, otherApp, unknown,
      wrongToken: { list: wrongTokenList.status, stream: wrongTokenStream }, badMode });
    expect(view.width).toBeGreaterThan(0);
    expect(afterView.some((u) => u.includes("cfa02view"))).toBe(false);
    expect(afterControl.some((u) => u.includes("cfa02control"))).toBe(true);
    expect(usedAtStart).not.toBeNull();
    expect(usedAfterView).toBe(usedAtStart);
    expect(Date.parse(usedAfterControl!)).toBeGreaterThan(Date.parse(usedAtStart!));
    expect(otherApp).toMatchObject({ opened: false, closeCode: 4404 });
    expect(unknown).toMatchObject({ opened: false, closeCode: 4404 });
    expect(wrongTokenList.status).toBe(404);
    expect(wrongTokenStream).toMatchObject({ opened: false, status: 404 });
    expect(badMode).toMatchObject({ opened: false, closeCode: 4400 });
  }, CASE_TIMEOUT);

  it("CFA-10: a paired phone's page, with its page pass, lists its application's computer and watches its screen; another application's pass does not reach it (NAS-70/71)", async () => {
    const phone = await pairedPhone();
    const passPathOf = async (applicationId: string): Promise<string> => {
      const page = await rest("GET", `/applications/${encodeURIComponent(applicationId)}/page`, undefined, { authorization: `Bearer ${phone}` });
      expect(page.status, JSON.stringify(page.body)).toBe(200);
      expect(page.body.pagePath).toMatch(/\/pp\./);
      return page.body.pagePath as string;
    };
    const passScreenUrl = (passPath: string) => `${url.replace(/^http/, "ws")}/ws${passPath}/computers/${encodeURIComponent(computerX)}/desktop?mode=view`;
    const passA = await passPathOf(appA);
    const list = await rest("GET", `${passA}/computers`, undefined, { origin: "null" });
    const view = await openRfb(passScreenUrl(passA));
    await waitUntil("a framebuffer update for the phone", () => view.framebufferBytes(), (bytes) => bytes > 10_000, 30_000);
    view.close();
    const otherApp = await refusalOf(passScreenUrl(await passPathOf(appB)));
    const ownerList = await pageList(appA);
    evidence("CFA-10", { phoneList: { status: list.status, computers: list.body?.computers ?? null }, phoneScreen: { width: view.width, height: view.height }, otherApp });
    expect(list.status).toBe(200);
    expect(list.body).toEqual(ownerList.body);
    expect((list.body.computers as Json[]).map((c) => c.computerId)).toContain(computerX);
    expect(view.width).toBeGreaterThan(0);
    expect(otherApp).toMatchObject({ opened: false, closeCode: 4404 });
  }, CASE_TIMEOUT);

  it("CFA-03: a fifth desktop stream on the node closes 4429", async () => {
    const viewers: Rfb[] = [];
    for (let i = 0; i < 4; i += 1) viewers.push(await openRfb(await screenUrl(appA, i % 2 ? computerY : computerX, "view")));
    const fifth = await refusalOf(await screenUrl(appA, computerX, "view"));
    for (const viewer of viewers) viewer.close();
    await wait(1_000);
    const afterClose = await refusalOf(await screenUrl(appA, computerX, "view"));
    evidence("CFA-03", { fifth, afterClosingFour: afterClose });
    expect(fifth).toMatchObject({ opened: false, closeCode: 4429 });
    expect(afterClose).toEqual({ opened: true });
  }, CASE_TIMEOUT);

  it("CFA-04: the backend removes a viewed computer (4502, removed_by_application); others' and unknown are COMPUTER_NOT_FOUND; destroy gives destroyed_by_agent", async () => {
    const viewer = await openRfb(await screenUrl(appA, computerY, "view"));
    await waitUntil("the screen", () => viewer.framebufferBytes(), (bytes) => bytes > 10_000, 30_000);
    const crossApp = await query(appB, "removeComputer", { computerId: computerY });
    const unknown = await query(appA, "removeComputer", { computerId: "cmp_0000000000" });
    const removed = await query(appA, "removeComputer", { computerId: computerY });
    const end = await Promise.race([viewer.closed, wait(30_000).then(() => null)]);
    const yEvents = await removalEvent(appA, computerY);
    const yGone = !(await containerExists(computerY));
    const listAfterY = await pageComputers(appA);
    const removedAgain = await query(appA, "removeComputer", { computerId: computerY });

    const from = toolLog().length;
    await query(appA, "sendInput", { bindingId: agentBinding, text: callText("destroy_computer", { computerId: computerX }) });
    const destroyed = await nextToolResult(from, "destroy_computer");
    const xEvents = await removalEvent(appA, computerX);
    const xGone = !(await containerExists(computerX));
    evidence("CFA-04", { crossApp, unknown, removed, viewerEnd: end, yEvents, yContainerGone: yGone, listAfterY, removedAgain,
      destroyed: { ok: destroyed.ok, code: destroyed.code }, xEvents, xContainerGone: xGone, bEvents: await events(appB) });
    expect(crossApp).toEqual({ error: expect.objectContaining({ code: "COMPUTER_NOT_FOUND" }) });
    expect(unknown).toEqual({ error: expect.objectContaining({ code: "COMPUTER_NOT_FOUND" }) });
    expect(removed).toEqual({ removed: true });
    expect(end?.code).toBe(4502);
    const yRemoved = distinct(yEvents).filter((e) => e.family === "COMPUTER_REMOVED");
    expect(yRemoved).toHaveLength(1);
    expect(yRemoved[0]).toMatchObject({ bindingId: teamBinding, producer: { agentRunId: memberRun }, payload: { computerId: computerY, kind: "plain", reason: "removed_by_application" } });
    expect(typeof yRemoved[0].producer.displayName).toBe("string");
    expect(yGone).toBe(true);
    expect(listAfterY.map((c) => c.computerId)).toEqual([computerX]);
    expect(removedAgain).toEqual({ error: expect.objectContaining({ code: "COMPUTER_NOT_FOUND" }) });
    expect(destroyed.ok, `${destroyed.code}: ${destroyed.message}`).toBe(true);
    const xRemoved = distinct(xEvents).filter((e) => e.family === "COMPUTER_REMOVED");
    expect(xRemoved).toHaveLength(1);
    expect(xRemoved[0]).toMatchObject({ bindingId: agentBinding, producer: { agentRunId: agentRun, displayName: null },
      payload: { computerId: computerX, kind: "plain", reason: "destroyed_by_agent" } });
    expect(xGone).toBe(true);
    expect(await pageComputers(appA)).toEqual([]);
    expect(await events(appB)).toEqual([]);
  }, CASE_TIMEOUT);

  let computerZ = "";
  it("CFA-05: a user's own run's computer belongs to no application; the second app's computer is its own only (AC-008)", async () => {
    const run = await userRun();
    const from = toolLog().length;
    await userTurn(run, callText("create_computer", {}));
    const userMade = await nextToolResult(from, "create_computer");
    expect(userMade.ok, `${userMade.code}: ${userMade.message}`).toBe(true);
    const userComputer = userMade.result!.computerId as string;
    seen.add(userComputer);
    const b = await appAgentComputer(appB);
    computerZ = b.computerId;
    const bList = await waitUntil("B's computer ready", () => pageComputers(appB), (list) => list.some((c) => c.computerId === computerZ && c.state === "ready"));
    const aList = await pageComputers(appA);
    const aBackend = (await query(appA, "listComputers")).computers as Json[];
    const aStream = await refusalOf(await screenUrl(appA, userComputer, "view"));
    const bStream = await refusalOf(await screenUrl(appB, userComputer, "view"));
    const aRemove = await query(appA, "removeComputer", { computerId: userComputer });
    const bRemoveUser = await query(appB, "removeComputer", { computerId: userComputer });
    const aRemoveB = await query(appA, "removeComputer", { computerId: computerZ });
    const studioList = await studioListOf(run);
    await waitUntil("B's READY", () => eventsFor(appB, computerZ), (list) => list.some((e) => e.family === "COMPUTER_READY"), 60_000, 500);
    const fromDestroy = toolLog().length;
    await userTurn(run, callText("destroy_computer", { computerId: userComputer }));
    const userDestroyed = await nextToolResult(fromDestroy, "destroy_computer");
    await wait(3_000);
    const aEvents = (await events(appA)).filter((e) => e.payload?.computerId === userComputer);
    const bEvents = await events(appB);
    evidence("CFA-05", { userComputerKind: "plain", aList, aBackend, bList, aStream, bStream, aRemove, bRemoveUser, aRemoveB,
      studioList: studioList.body, userDestroyed: userDestroyed.ok, aEventsForUser: aEvents, bEvents });
    expect(aList).toEqual([]);
    expect(aBackend).toEqual([]);
    expect(bList.map((c) => c.computerId)).toEqual([computerZ]);
    expect(bList[0]).toMatchObject({ agentRunId: b.agentRunId, bindingId: b.bindingId, state: "ready" });
    expect(aStream).toMatchObject({ opened: false, closeCode: 4404 });
    expect(bStream).toMatchObject({ opened: false, closeCode: 4404 });
    for (const refused of [aRemove, bRemoveUser, aRemoveB]) expect(refused).toEqual({ error: expect.objectContaining({ code: "COMPUTER_NOT_FOUND" }) });
    expect(studioList.body.computers).toEqual([{ computerId: userComputer, state: "ready" }]);
    expect(userDestroyed.ok).toBe(true);
    expect(aEvents).toEqual([]);
    expect(distinct(bEvents).map((e) => [e.family, e.payload.computerId])).toEqual([["COMPUTER_READY", computerZ]]);
    expect(await containerExists(computerZ)).toBe(true);
  }, CASE_TIMEOUT);

  it("CFA-06: Stop removes the app's ready computer (held until Enter); Stop while create_computer starts removes it with no event", async () => {
    // B: a ready computer, then Stop.
    expect(computerZ, "CFA-05 created B's computer").not.toBe("");
    const stopped = await stopApplication(appB);
    const zGone = !(await containerExists(computerZ));
    const pageWhileStopped = await rest("POST", `${await pagePathOf(appB)}/backend/queries/computerEvents`, { input: {} });
    const listWhileStopped = await pageList(appB);
    const entered = await enter(appB);
    const zEvents = await removalEvent(appB, computerZ);

    // A: Stop while its agent's create_computer is starting.
    const from = toolLog().length;
    const launched = await launchAgent(appA, callText("create_computer", {}));
    const starting = await waitUntil("A's computer listed starting", () => pageComputers(appA),
      (list) => list.some((c) => c.agentRunId === launched.agentRunId), 60_000, 50);
    const startingId = starting.find((c) => c.agentRunId === launched.agentRunId)!.computerId as string;
    const stateAtStop = starting.find((c) => c.agentRunId === launched.agentRunId)!.state as string;
    const stoppedA = await stopApplication(appA);
    const toolEntry = await waitUntil("the starting create_computer's result", () => toolLog().slice(from).find((e) => e.name === "create_computer"),
      Boolean, 60_000).catch(() => null);
    const startingGone = !(await containerExists(startingId));
    // The run usually ends before its tool result is logged; the server's own log names the refusal then.
    const serverLogNamesRefusal = server!.output().includes("COMPUTER_REMOVED_WHILE_STARTING");
    const enteredA = await enter(appA);
    await wait(5_000);
    const startingEvents = await eventsFor(appA, startingId);
    evidence("CFA-06", { readyStop: { status: stopped.status, state: stopped.body?.state ?? null, lastFailure: stopped.body?.lastFailure ?? null,
      containerGone: zGone, pageQueryWhileStopped: { status: pageWhileStopped.status, code: pageWhileStopped.body?.code ?? null },
      pageListWhileStopped: listWhileStopped, entered: entered.status, events: zEvents },
    startingStop: { stateAtStop, status: stoppedA.status, lastFailure: stoppedA.body?.lastFailure ?? null,
      createResult: toolEntry ? { ok: outcomeOf(toolEntry).ok, code: outcomeOf(toolEntry).code } : "not logged (the run ended first)",
      serverLogNamesRefusal, containerGone: startingGone, entered: enteredA.status, events: startingEvents } });
    expect(stopped.status, JSON.stringify(stopped.body)).toBe(200);
    expect(stopped.body.lastFailure ?? null).toBeNull();
    expect(zGone).toBe(true);
    expect(pageWhileStopped).toMatchObject({ status: 409, body: { code: "APPLICATION_STOPPED" } });
    expect(listWhileStopped).toEqual({ status: 200, body: { computers: [] } });
    expect(entered.status).toBe(200);
    const zRemoved = distinct(zEvents).filter((e) => e.family === "COMPUTER_REMOVED");
    expect(zRemoved).toHaveLength(1);
    expect(zRemoved[0].payload).toEqual({ computerId: computerZ, kind: "plain", reason: "application_stopped" });
    expect(Date.parse(zRemoved[0].deliveredAt)).toBeGreaterThanOrEqual(Date.parse(zRemoved[0].publishedAt));
    expect(stateAtStop).toBe("starting");
    expect(stoppedA.status, JSON.stringify(stoppedA.body)).toBe(200);
    expect(stoppedA.body.lastFailure ?? null).toBeNull();
    expect(startingGone).toBe(true);
    if (toolEntry) expect(outcomeOf(toolEntry).code).toBe("COMPUTER_REMOVED_WHILE_STARTING");
    expect(enteredA.status).toBe(200);
    expect(startingEvents).toEqual([]);
    expect(await pageComputers(appA)).toEqual([]);
  }, CASE_TIMEOUT);

  it("CFA-11: the backend deletes its binding whose agent has a ready computer; the computer goes at once, with no event (AC-012)", async () => {
    const made = await appAgentComputer(appA);
    await waitUntil("the computer listed ready", () => pageComputers(appA), (list) => list.some((c) => c.computerId === made.computerId && c.state === "ready"));
    await waitUntil("its READY", () => eventsFor(appA, made.computerId), (list) => list.some((e) => e.family === "COMPUTER_READY"), 60_000, 500);
    const nodeCountBefore = nodeComputerIds().length;
    const listedBefore = nodeComputerIds().includes(made.computerId);
    const deleted = await query(appA, "deleteBinding", { bindingId: made.bindingId });
    // Read at once, before any wait: the delete resolves after the computer is gone.
    const containerGone = !(await containerExists(made.computerId));
    const nodeAfter = nodeComputerIds();
    const pageAfter = await pageComputers(appA);
    const backendAfter = (await query(appA, "listComputers")).computers as Json[];
    const studioList = await studioListOf(made.agentRunId);
    const repeated = await query(appA, "deleteBinding", { bindingId: made.bindingId });
    const stream = await refusalOf(await screenUrl(appA, made.computerId, "view"));
    await wait(5_000); // a COMPUTER_REMOVED would be journaled and delivered well within this
    const eventsAfter = distinct(await eventsFor(appA, made.computerId)).map((e) => [e.family, e.payload.reason ?? null]);
    evidence("CFA-11", { deleted, containerGone, nodeCountBefore, nodeCountAfter: nodeAfter.length, listedOnNodeBefore: listedBefore,
      listedOnNodeAfter: nodeAfter.includes(made.computerId), pageAfter, backendAfter, studioList: studioList.body, repeated, stream, eventsAfter });
    expect(listedBefore).toBe(true);
    expect(deleted).toEqual({ deleted: true, binding: null });
    expect(containerGone).toBe(true);
    expect(nodeAfter).not.toContain(made.computerId);
    expect(nodeAfter.length).toBe(nodeCountBefore - 1);
    expect(pageAfter.map((c) => c.computerId)).not.toContain(made.computerId);
    expect(backendAfter.map((c) => c.computerId)).not.toContain(made.computerId);
    expect(studioList.body?.computers ?? []).toEqual([]);
    expect(repeated).toEqual({ deleted: true, binding: null });
    expect(stream).toMatchObject({ opened: false, closeCode: 4404 });
    expect(eventsAfter).toEqual([["COMPUTER_READY", null]]);
  }, CASE_TIMEOUT);

  it("CFA-07: an unused computer is removed by the idle sweep and the app hears idle", async () => {
    const made = await appAgentComputer(appA);
    const startedAt = Date.now();
    const removed = await removalEvent(appA, made.computerId, (IDLE_MINUTES + 3) * 60_000);
    const afterS = Math.round((Date.now() - startedAt) / 1000);
    const gone = !(await containerExists(made.computerId));
    evidence("CFA-07", { idleMinutes: IDLE_MINUTES, removedAfterS: afterS, events: removed, containerGone: gone });
    const event = removed.find((e) => e.family === "COMPUTER_REMOVED")!;
    expect(event).toMatchObject({ bindingId: made.bindingId, producer: { agentRunId: made.agentRunId }, payload: { computerId: made.computerId, reason: "idle" } });
    expect(afterS).toBeGreaterThanOrEqual(IDLE_MINUTES * 60 - 30);
    expect(gone).toBe(true);
  }, CASE_TIMEOUT);

  it("CFA-08: after a node restart the app hears node_restarted; the engine's next start removes the container", async () => {
    const made = await appAgentComputer(appA);
    await server!.stop().catch(() => undefined);
    const keptOverStop = await containerExists(made.computerId);
    server = await start();
    url = server.serverUrl;
    const entered = await enter(appA);
    const removed = await removalEvent(appA, made.computerId);
    // The stand-in's stop leaves the test engine running: the container goes at the engine's next start (DS-006).
    const next = await appAgentComputer(appA);
    const gone = !(await containerExists(made.computerId));
    await wait(3_000);
    const delivered = (await eventsFor(appA, made.computerId)).filter((e) => e.family === "COMPUTER_REMOVED");
    // Delivery is at least once (the developer docs: deduplicate by eventId): one event, maybe delivered more than once.
    const event = distinct(delivered);
    evidence("CFA-08", { containerKeptWhileNodeDown: keptOverStop, entered: entered.status, events: removed,
      removedDeliveries: delivered.length, distinctRemovedEvents: event.length, containerGoneAfterNextCreate: gone, nextComputer: Boolean(next.computerId),
      listAfter: (await pageComputers(appA)).length, hostDockerCalls: dockerCallsOf(hostDocker) });
    expect(keptOverStop).toBe(true);
    expect(entered.status, JSON.stringify(entered.body)).toBe(200);
    expect(event).toHaveLength(1);
    expect(event[0]).toMatchObject({ bindingId: made.bindingId, producer: { agentRunId: made.agentRunId }, payload: { computerId: made.computerId, kind: "plain", reason: "node_restarted" } });
    expect(gone).toBe(true);
  }, CASE_TIMEOUT);

  it("CFA-09: removing the application's package removes its computer; the other application is untouched", async () => {
    const made = await appAgentComputer(appA);
    const bEventsBefore = await events(appB);
    await graphql("mutation($id: String!) { removeApplicationPackage(packageId: $id) { packageId } }", { id: packageA });
    const gone = await waitUntil("A's computer removed with its package", () => containerExists(made.computerId), (exists) => !exists, 60_000, 500)
      .then(() => true, () => false);
    const studioList = await studioListOf(made.agentRunId);
    const bEventsAfter = await events(appB);
    evidence("CFA-09", { containerGone: gone, studioList: studioList.body, bEventsUnchanged: bEventsAfter.length === bEventsBefore.length,
      remainingApps: ((await graphql("{ listApplications { id } }")).listApplications as Json[]).map((a) => a.id) });
    expect(gone).toBe(true);
    expect(studioList.body?.computers ?? []).toEqual([]);
    expect(bEventsAfter).toEqual(bEventsBefore);
    // autobyteus-770 REQ-006: in all these cases the node never called a PATH `docker` (the host's Docker).
    expect(dockerCallsOf(hostDocker)).toEqual([]);
  }, CASE_TIMEOUT);
});
