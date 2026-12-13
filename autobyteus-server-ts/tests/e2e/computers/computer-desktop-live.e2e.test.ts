/**
 * A computer's screen and lifetime through the node's real routes (autobyteus-739; AC-004, AC-006, data-contract §2,
 * DS-004..DS-006, DS-009). A test-owned IN-PROCESS Studio server (the real composition, node access gate,
 * `GET /rest/computers` and `/ws/computer-desktop`) creates real computers in the test engine (autobyteus-770: a Computer
 * Engine virtual machine, `helpers/test-engine.ts`) through the real tools. `ComputerEngineRole` itself is mocked
 * (`vi.mock` below: `start` answers the test engine's endpoint, `stop` leaves it running); no provider or extension is
 * involved. The real role with the real provider is proven in `computer-engine-live.e2e.test.ts` (CEL), and the real
 * role with a catalog-installed stand-in provider in `computer-live.e2e.test.ts` and
 * `../applications/application-computers-live.e2e.test.ts`. The tools are called by the scripted AGY runtime (`CALL_TOOL:`; each result read from its tool log, AGY_FAKE_TOOL_LOG). Before the
 * base image is published (DEC-008), the plain computer's image is the locally built base with the Chromium switch, and
 * the idle time is 2 minutes instead of 30 (TESTING.md § Computers: the manager in-process with the local image). The
 * screen is read and driven by a minimal RFB client in this test over the real WebSocket route, as Studio's noVNC does.
 * Value-free: no credential, pairing code or key is printed or stored.
 *
 * Cases (in order):
 * - DSK-01 (AC-006, AC-002): a run's `create_computer {}` is listed for that run by `GET /rest/computers`, ready; another
 *   run's list is empty.
 * - DSK-02 (AC-006, AC-004 use): over `/ws/computer-desktop` the screen streams (RFB handshake, a framebuffer update);
 *   keys typed in View reach nothing (Chromium's tabs unchanged) and are not use (`lastUsedAt` unchanged); the same keys
 *   in Control open the typed address in the computer's Chromium (read through CDP inside) and are use.
 * - DSK-03 (AC-004, SCN-A2): two computers, real time, real idle sweep: one only watched (a View stream open all along)
 *   is removed after the idle time and its stream ends 4502; one the user types into in Control every 70 s outlives the
 *   idle time, then is removed once the typing stops. Folders stay.
 * - DSK-04 (data-contract §2.1, QR-003): a paired phone is refused `GET /rest/computers` and the stream (403
 *   NODE_ROUTE_NOT_PERMITTED); a removed or unknown computer's stream closes 4404; a fifth desktop stream on the node
 *   closes 4429.
 * - DSK-05 (AC-004 limit, SCN-A1): four runs create a computer at the same moment, all ready; a fifth run's is refused
 *   `COMPUTER_LIMIT_REACHED` with nothing created; each creator destroys its own.
 * - DSK-06 (AC-004 delegated work, SCN-A3; vault and node image): a computer with AutoByteus, paired as a computer peer
 *   with no network provider, whose delegated run makes model calls for longer than the idle time is kept; after the
 *   run ends it is removed by the idle sweep.
 * - DSK-07 (SCN-001, SCN-A4, AC-002, REQ-012; vault): a Claude agent with the three tools and the skills
 *   `autobyteus-computers` and `browser-automation` is asked for a secret behind a sign-in page; it creates a computer,
 *   drives its Chromium with the browser-automation launcher, asks the user to sign in; the user (this test) types the
 *   password over the Control stream; the agent reads the secret and destroys the computer.
 *
 * Gate: RUN_COMPUTER_LIVE_E2E=1 on an Apple silicon Mac or Linux x86_64, the test engine (COMPUTER_LIVE_E2E_DOCKER_HOST and
 * COMPUTER_LIVE_E2E_DOCKER_COMMAND, as `helpers/test-engine-host.mjs` prints them), COMPUTER_DESKTOP_LIVE_E2E_IMAGE (a
 * base image with the Chromium switch in that engine, e.g. the pinned `autobyteus/chrome-vnc@sha256:…`), ANTIGRAVITY_CLI_COMMAND (absolute path of
 * `tests/fixtures/agy-failure-cli.mjs`). DSK-06 also needs AUTOBYTEUS_TEST_VAULT and COMPUTER_DESKTOP_LIVE_E2E_NODE_IMAGE
 * (an image running this worktree's server package on that base, TESTING.md § Computers); DSK-07 needs
 * AUTOBYTEUS_TEST_VAULT and COMPUTER_DESKTOP_LIVE_E2E_SKILLS (a folder holding the `autobyteus-computers` and
 * `browser-automation` skills). Command (repository root; about 25 minutes):
 *   env -i PATH="$PATH" HOME="$HOME" USER="$USER" LOGNAME="$LOGNAME" TMPDIR="$TMPDIR" AUTOBYTEUS_TEST_VAULT=~/.autobyteus-test/vault \
 *     COMPUTER_LIVE_E2E_DOCKER_HOST=<unix://…> COMPUTER_LIVE_E2E_DOCKER_COMMAND=<docker> \
 *     RUN_COMPUTER_LIVE_E2E=1 COMPUTER_DESKTOP_LIVE_E2E_IMAGE=<base> COMPUTER_DESKTOP_LIVE_E2E_NODE_IMAGE=<node image> \
 *     COMPUTER_DESKTOP_LIVE_E2E_SKILLS=<skills folder> ANTIGRAVITY_CLI_COMMAND=$PWD/autobyteus-server-ts/tests/fixtures/agy-failure-cli.mjs \
 *     pnpm -C autobyteus-server-ts exec vitest run tests/e2e/computers/computer-desktop-live.e2e.test.ts --no-watch
 * COMPUTER_DESKTOP_LIVE_E2E_EVIDENCE_DIR (optional) keeps one value-free JSON summary per case. Afterwards no container
 * this test created is left (the failsafe removes them by exact name).
 */
import { randomUUID } from "node:crypto";
import fs from "node:fs";
import http from "node:http";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import WebSocket from "ws";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { engineDocker, testEngineEndpoint } from "./helpers/test-engine.js";

const IMAGE = process.env.COMPUTER_DESKTOP_LIVE_E2E_IMAGE?.trim() ?? "";
const NODE_IMAGE = process.env.COMPUTER_DESKTOP_LIVE_E2E_NODE_IMAGE?.trim() ?? "";
const SKILLS = process.env.COMPUTER_DESKTOP_LIVE_E2E_SKILLS?.trim() ?? "";
const AGY = process.env.ANTIGRAVITY_CLI_COMMAND?.trim() ?? "";
const ENGINE = testEngineEndpoint();
const READY = process.env.RUN_COMPUTER_LIVE_E2E === "1" && Boolean(IMAGE) && Boolean(AGY) && ENGINE !== null;

// Before the server modules load: the local base for plain computers and a 2-minute idle time (TESTING.md § Computers).
vi.mock("../../../src/computers/computer-images.js", async (original) => ({
  ...(await original<typeof import("../../../src/computers/computer-images.js")>()),
  plainComputerImage: () => process.env.COMPUTER_DESKTOP_LIVE_E2E_IMAGE?.trim() || null,
}));
// `ComputerEngineRole` mocked: its `start` answers the test engine, no provider or extension (autobyteus-770).
vi.mock("../../../src/computers/computer-engine-role.js", async () => {
  const { testEngineEndpoint: endpointOf } = await import("./helpers/test-engine.js");
  const endpoint = endpointOf();
  class ComputerEngineRole {
    async unavailable() { return null; }
    async start() { if (!endpoint) throw new Error("no test engine"); return endpoint; }
    async stop() { /* the test engine keeps running */ }
  }
  return { ComputerEngineRole };
});
vi.mock("../../../src/computers/computer-settings.js", async (original) => {
  const real = await original<typeof import("../../../src/computers/computer-settings.js")>();
  return { ...real, COMPUTER_LIMITS: Object.freeze({ ...real.COMPUTER_LIMITS, idleMinutes: 2 }) };
});
const hoisted = await vi.hoisted(async () => {
  const { ENGINE_TEST_PLATFORM } = await import("./helpers/engine-test-platform.js");
  if (process.env.RUN_COMPUTER_LIVE_E2E !== "1" || !ENGINE_TEST_PLATFORM) return { home: "", toolLog: "" };
  const nodeFs = await import("node:fs");
  const nodeOs = await import("node:os");
  const nodePath = await import("node:path");
  const home = nodeFs.realpathSync(nodeFs.mkdtempSync(nodePath.join(nodeOs.tmpdir(), "computer-desktop-live-home-")));
  const toolLog = nodePath.join(home, "agy-tool-calls.jsonl");
  Object.assign(process.env, {
    HOME: home, AGY_FAKE_CASE: "linked_skills", AGY_FAKE_TOOL_LOG: toolLog,
    CLAUDE_AGENT_SDK_AUTH_MODE: "api-key", CLAUDE_CONFIG_DIR: nodePath.join(home, "claude-config"),
    ...(process.env.COMPUTER_DESKTOP_LIVE_E2E_NODE_IMAGE ? { AUTOBYTEUS_COMPUTER_NODE_IMAGE: process.env.COMPUTER_DESKTOP_LIVE_E2E_NODE_IMAGE } : {}),
  });
  return { home, toolLog };
});

import { appConfigProvider } from "../../../src/config/app-config-provider.js";
import { configureNodeIdentityCapability } from "../../../src/remote-access/services/node-identity-service.js";
import { startStudioE2eRuntimeServer } from "../helpers/studio-runtime-test-server.js";
import { capturedTestVaultSetting } from "../../../../test-support/test-vault/test-vault-selection.js";
import { closeLiveServerVault, initializeLiveServerVault } from "../../../../test-support/test-vault/live-server-vault.js";

type Json = Record<string, any>;
type Frame = { type: string; payload: Json };
const VAULT = Boolean(capturedTestVaultSetting());
const EVIDENCE_DIR = process.env.COMPUTER_DESKTOP_LIVE_E2E_EVIDENCE_DIR?.trim() || "";
const CASE_TIMEOUT = 1_200_000;
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const until = async (check: () => boolean | Promise<boolean>, label: string, ms = 180_000, every = 500) => {
  const deadline = Date.now() + ms;
  let last: unknown;
  while (Date.now() < deadline) {
    try { if (await check()) return; } catch (error) { last = error; }
    await wait(every);
  }
  throw new Error(`Timed out: ${label}${last ? ` (${String(last).slice(0, 300)})` : ""}`);
};
const docker = ENGINE ? engineDocker(ENGINE) : async (..._args: string[]) => ({ code: 1, stdout: "", stderr: "no test engine" });
const evidence = (name: string, summary: Json) => {
  if (!EVIDENCE_DIR) return;
  fs.mkdirSync(EVIDENCE_DIR, { recursive: true });
  fs.writeFileSync(path.join(EVIDENCE_DIR, `${name}.json`), `${JSON.stringify(summary, null, 2)}\n`);
};

// ---- a minimal RFB 3.8 client over the node's WebSocket route (security type None, as the computer's VNC offers) ----
type Rfb = {
  ws: WebSocket; closed: Promise<{ code: number; reason: string }>; width: number; height: number;
  framebufferBytes: () => number; key: (keysym: number) => void; type: (text: string) => void; click: () => void; close: () => void;
};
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
      if (closedWith) throw Object.assign(new Error(`RFB: closed ${closedWith.code} ${closedWith.reason}`), { closeCode: closedWith.code });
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
    ws.once("close", (code) => reject(Object.assign(new Error(`closed ${code}`), { closeCode: code })));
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
  // SetEncodings: Raw only; then a full FramebufferUpdateRequest.
  const enc = Buffer.alloc(8); enc[0] = 2; enc.writeUInt16BE(1, 2); enc.writeInt32BE(0, 4); ws.send(enc);
  const req = Buffer.alloc(10); req[0] = 3; req[1] = 0; req.writeUInt16BE(width, 6); req.writeUInt16BE(height, 8); ws.send(req);
  const keyEvent = (keysym: number, down: boolean) => { const b = Buffer.alloc(8); b[0] = 4; b[1] = down ? 1 : 0; b.writeUInt32BE(keysym, 4); ws.send(b); };
  return {
    ws, closed, width, height, framebufferBytes: () => afterInit,
    key: (keysym) => { keyEvent(keysym, true); keyEvent(keysym, false); },
    type: (text) => { for (const ch of text) { keyEvent(ch.codePointAt(0)!, true); keyEvent(ch.codePointAt(0)!, false); } },
    // A left click inside Chromium's window (its window covers the left half of the screen: x 15..960 at 1920x1080),
    // as a user focusing the browser before typing (PointerEvent: button 1 down, then up).
    click: () => {
      for (const mask of [1, 0]) { const b = Buffer.alloc(6); b[0] = 5; b[1] = mask; b.writeUInt16BE(Math.floor(width / 4), 2); b.writeUInt16BE(Math.floor(height / 2), 4); ws.send(b); }
    },
    close: () => ws.close(),
  };
};
/** Ctrl+L, the address, Enter: the keystrokes the panel probe's user types into the computer's Chromium. */
const typeAddress = async (rfb: Rfb, address: string) => {
  const down = (k: number) => { const b = Buffer.alloc(8); b[0] = 4; b[1] = 1; b.writeUInt32BE(k, 4); rfb.ws.send(b); };
  const up = (k: number) => { const b = Buffer.alloc(8); b[0] = 4; b[1] = 0; b.writeUInt32BE(k, 4); rfb.ws.send(b); };
  rfb.click();
  await wait(300);
  down(KEY.control); down(0x6c); up(0x6c); up(KEY.control);
  await wait(500);
  rfb.type(address);
  rfb.key(KEY.enter);
  await wait(2_500);
};

// ---- the host ----
const fixtures = hoisted.home ? fs.mkdtempSync(path.join(hoisted.home, "fixtures-")) : "";
let server: Awaited<ReturnType<typeof startStudioE2eRuntimeServer>> | null = null;
let base = "";
let wsBase = "";
let dataDir = "";
let forwarder: net.Server | null = null;
let serverPort = 0;
const created = new Set<string>();

const gql = async (query: string, variables: Json = {}, headers: Json = {}): Promise<Json> => {
  const response = await fetch(`${base}/graphql`, { method: "POST", headers: { "content-type": "application/json", ...headers }, body: JSON.stringify({ query, variables }) });
  const body = await response.json() as Json;
  if (body.errors?.length) throw new Error(`GraphQL: ${body.errors.map((e: Json) => e.message).join("; ").slice(0, 400)}`);
  return body.data;
};
const turn = async (runId: string, content: string, timeoutMs = 300_000): Promise<Frame[]> => {
  const frames: Frame[] = [];
  const ws = new WebSocket(`${wsBase}/ws/agent/${runId}`);
  ws.on("message", (data) => { try { frames.push(JSON.parse(String(data))); } catch { /* not a frame */ } });
  await new Promise((resolve, reject) => { ws.once("open", resolve); ws.once("error", reject); });
  const id = `dsk-${randomUUID()}`;
  ws.send(JSON.stringify({ type: "SEND_MESSAGE", payload: { message_id: id, dedupe_key: `agent_run_input:dsk:${id}`, context_file_paths: [], image_urls: [], content } }));
  await until(() => frames.some((f) => f.type === "TURN_COMPLETED" || (f.type === "ERROR" && f.payload?.error_effect !== "diagnostic")), "turn", timeoutMs, 200);
  ws.close();
  return frames;
};
const toolLog = (): Json[] => (fs.existsSync(hoisted.toolLog) ? fs.readFileSync(hoisted.toolLog, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l)) : []);
type Outcome = { ok: boolean; result: Json | null; code: string | null; message: string | null };
const outcomeOf = (entry: Json | undefined): Outcome => {
  const mcp = entry?.result ?? null;
  let structured: Json | null = mcp?.structuredContent ?? null;
  if (!structured && typeof mcp?.content?.[0]?.text === "string") { try { structured = JSON.parse(mcp.content[0].text); } catch { structured = null; } }
  const code = structured?.error?.code ?? (entry?.error ? "MCP_CALL_ERROR" : null);
  return { ok: Boolean(mcp) && !mcp.isError && !code, result: structured, code, message: structured?.error?.message ?? entry?.error?.message ?? null };
};
const callTool = async (runId: string, name: string, args: Json): Promise<Outcome> => {
  const before = toolLog().length;
  await turn(runId, `CALL_TOOL:${JSON.stringify({ name, arguments: args })}`);
  const outcome = outcomeOf(toolLog().slice(before).filter((e) => e.name === name).at(-1));
  if (name === "create_computer" && outcome.ok) created.add(outcome.result!.computerId);
  return outcome;
};
const evaluatorRun = async (): Promise<string> => {
  const def = (await gql("mutation($i: CreateAgentDefinitionInput!) { createAgentDefinition(input: $i) { id } }", { i: {
    name: `dsk-agent-${randomUUID().slice(0, 6)}`, role: "assistant", description: "computer desktop live", instructions: "Use the tools.",
    category: "test", toolNames: ["create_computer", "run_in_computer", "destroy_computer"], skillNames: [] } })).createAgentDefinition.id;
  const run = (await gql("mutation($i: CreateAgentRunInput!) { createAgentRun(input: $i) { success message runId } }", { i: {
    agentDefinitionId: def, workspaceRootPath: hoisted.home, llmModelIdentifier: "gemini-3.8-flash-low", autoExecuteTools: true,
    runtimeKind: "antigravity_cli", llmConfig: null } })).createAgentRun;
  if (!run.success) throw new Error(run.message);
  return run.runId;
};
const records = (): Json[] => {
  const file = path.join(dataDir, "computer-lists", "computers.json");
  return fs.existsSync(file) ? (JSON.parse(fs.readFileSync(file, "utf8")).computers ?? []) : [];
};
const recordOf = (computerId: string) => records().find((r) => r.computerId === computerId) ?? null;
/** The run's computers in the node's one list (autobyteus-808 C-E), as `{ computerId, state }`; a refusal as answered. */
const listFor = async (runId: string, headers: Json = {}) => {
  const response = await fetch(`${base}/rest/computers`, { headers });
  const body = await response.json().catch(() => null) as Json | null;
  if (response.status !== 200 || !body) return { status: response.status, body };
  const ofRun = (body.computers as Json[]).filter((computer) => computer.owner?.kind === "run" && computer.owner.runId === runId);
  return { status: 200, body: { computers: ofRun.map((computer) => ({ computerId: computer.computerId, state: computer.state })) } };
};
const streamUrl = (computerId: string, mode: "view" | "control", token: string | null = null) =>
  `${wsBase}/ws/computer-desktop?computerId=${encodeURIComponent(computerId)}&mode=${mode}${token ? `&access_token=${encodeURIComponent(token)}` : ""}`;
const tabUrls = async (computerId: string): Promise<string[]> => {
  const listed = await docker("exec", `autobyteus-${computerId}`, "curl", "-s", "-m", "5", "http://127.0.0.1:9222/json/list");
  try { return (JSON.parse(listed.stdout) as Json[]).map((t) => String(t.url)); } catch { return []; }
};
const exists = async (computerId: string) => (await docker("ps", "-a", "--filter", `name=^/autobyteus-${computerId}$`, "--format", "{{.Names}}")).stdout.trim() !== "";
const removeLeftovers = async () => { for (const id of created) if (await exists(id)) await docker("rm", "-f", "-v", `autobyteus-${id}`); };

describe.skipIf(!READY)("a computer's screen and lifetime through the node's real routes (autobyteus-739)", () => {
  let runA = "";
  let computerA = "";

  beforeAll(async () => {
    dataDir = fs.mkdtempSync(path.join(hoisted.home, "data-"));
    // The node's own address (AUTOBYTEUS_SERVER_HOST, read once at start) must reach it, as on a real node: a computer's
    // node pairs with it there. The shared in-process helper listens on a random port, so a port is reserved first and
    // forwarded byte for byte to the server's port once it listens.
    forwarder = net.createServer((client) => {
      const upstream = net.connect(serverPort, "127.0.0.1");
      client.pipe(upstream).pipe(client);
      const end = () => { client.destroy(); upstream.destroy(); };
      client.on("error", end); upstream.on("error", end);
    });
    await new Promise<void>((resolve) => forwarder!.listen(0, "127.0.0.1", resolve));
    const advertised = `http://127.0.0.1:${(forwarder.address() as net.AddressInfo).port}`;
    fs.writeFileSync(path.join(dataDir, ".env"), `AUTOBYTEUS_SERVER_HOST=${advertised}\nAPP_ENV=test\n`);
    appConfigProvider.config.setCustomAppDataDir(dataDir);
    if (VAULT) await initializeLiveServerVault();
    // A real start applies the app-data capability readiness before composing the studio (server-runtime.ts); this
    // in-process host does not run that step, so the node identity is made ready here, as the other in-process suites do.
    configureNodeIdentityCapability(true);
    server = await startStudioE2eRuntimeServer();
    base = server.mainUrl.toString().replace(/\/$/, "");
    serverPort = Number(server.mainUrl.port);
    wsBase = base.replace(/^http/, "ws");
    runA = await evaluatorRun();
  }, 300_000);

  afterAll(async () => {
    await removeLeftovers();
    await server?.fastify.close().catch(() => undefined);
    forwarder?.close();
    if (VAULT) await closeLiveServerVault().catch(() => undefined);
  }, 300_000);

  it("DSK-01: a run's computer is listed for that run, ready; another run's list is empty", async () => {
    const startedAt = Date.now();
    const made = await callTool(runA, "create_computer", {});
    const readyMs = Date.now() - startedAt;
    expect(made.ok, `${made.code}: ${made.message}`).toBe(true);
    computerA = made.result!.computerId;
    const own = await listFor(runA);
    const runB = await evaluatorRun();
    const other = await listFor(runB);
    evidence("DSK-01", { readyMs, result: made.result, ownList: own, otherRunList: other });
    expect(own).toEqual({ status: 200, body: { computers: [{ computerId: computerA, state: "ready" }] } });
    expect(other).toEqual({ status: 200, body: { computers: [] } });
    expect(made.result!.node ?? null).toBeNull();
  }, CASE_TIMEOUT);

  it("DSK-02: View streams the screen and drops keys (no use); Control types into Chromium (use)", async () => {
    expect(computerA, "DSK-01 created the computer").not.toBe("");
    await wait(61_000); // past the once-a-minute use throttle since creation
    const usedAtStart = recordOf(computerA)!.lastUsedAt as string;
    const view = await openRfb(streamUrl(computerA, "view"));
    await until(() => view.framebufferBytes() > 10_000, "a framebuffer update in View", 30_000);
    await typeAddress(view, "about:blank#dsk02view");
    const afterView = await tabUrls(computerA);
    const usedAfterView = recordOf(computerA)!.lastUsedAt as string;
    view.close();
    const control = await openRfb(streamUrl(computerA, "control"));
    await until(() => control.framebufferBytes() > 10_000, "a framebuffer update in Control", 30_000);
    await typeAddress(control, "about:blank#dsk02control");
    const afterControl = await tabUrls(computerA);
    await until(() => recordOf(computerA)!.lastUsedAt !== usedAtStart, "Control input recorded as use", 10_000);
    const usedAfterControl = recordOf(computerA)!.lastUsedAt as string;
    control.close();
    evidence("DSK-02", { screen: { width: view.width, height: view.height }, afterView, afterControl,
      lastUsedAt: { start: usedAtStart, afterView: usedAfterView, afterControl: usedAfterControl } });
    expect(view.width).toBeGreaterThan(0);
    expect(afterView.some((u) => u.includes("dsk02view"))).toBe(false);
    expect(usedAfterView).toBe(usedAtStart);
    expect(afterControl.some((u) => u.includes("dsk02control"))).toBe(true);
    expect(Date.parse(usedAfterControl)).toBeGreaterThan(Date.parse(usedAtStart));
  }, CASE_TIMEOUT);

  it("DSK-03: only watched, a computer is removed after the idle time (its stream ends 4502); typed into, it is kept", async () => {
    expect(computerA, "DSK-01 created the computer").not.toBe("");
    const watchedRun = runA;
    const watched = computerA;
    const typedRun = await evaluatorRun();
    const made = await callTool(typedRun, "create_computer", {});
    expect(made.ok, `${made.code}: ${made.message}`).toBe(true);
    const typed = made.result!.computerId as string;
    // The watched computer's last use was DSK-02's Control typing; keep a View stream open on it from now on.
    const viewer = await openRfb(streamUrl(watched, "view"));
    const startedAt = Date.now();
    const timeline: Json[] = [];
    let typing = true;
    const typer = (async () => {
      while (typing) {
        const control = await openRfb(streamUrl(typed, "control"));
        control.type("a");
        await wait(1_000);
        control.close();
        timeline.push({ atS: Math.round((Date.now() - startedAt) / 1000), typed: true, lastUsedAt: recordOf(typed)?.lastUsedAt ?? null });
        for (let i = 0; i < 70 && typing; i += 1) await wait(1_000);
      }
    })();
    const watchedEnd = await Promise.race([viewer.closed, wait(330_000).then(() => null)]);
    const watchedGoneAtS = Math.round((Date.now() - startedAt) / 1000);
    // The stream ends when the container goes; the record goes right after it.
    await until(() => recordOf(watched) === null, "the watched computer's record removed", 30_000).catch(() => undefined);
    const watchedRecord = recordOf(watched);
    const typedAliveAtWatchedEnd = recordOf(typed)?.state ?? null;
    // Keep typing until well past the idle time from the first type, then stop and wait for its removal.
    await until(() => Date.now() - startedAt > 270_000, "typing past the idle time", 300_000, 1_000);
    const typedStateAfterIdleWindow = recordOf(typed)?.state ?? null;
    typing = false;
    await typer;
    const stoppedAt = Date.now();
    await until(async () => recordOf(typed) === null && !(await exists(typed)), "the typed computer removed after typing stops", 260_000, 2_000);
    const typedRemovedAfterS = Math.round((Date.now() - stoppedAt) / 1000);
    const folders = [watched, typed].map((id) => fs.existsSync(path.join(dataDir, "computers", id, "workspace")));
    created.delete(watched);
    created.delete(typed);
    computerA = "";
    evidence("DSK-03", { watched: { closeCode: watchedEnd?.code ?? null, closeReason: watchedEnd?.reason ?? null, goneAtS: watchedGoneAtS,
      recordLeft: watchedRecord !== null, containerLeft: await exists(watched) }, typed: { stateWhenWatchedWent: typedAliveAtWatchedEnd,
      stateAfterIdleWindow: typedStateAfterIdleWindow, removedAfterStopS: typedRemovedAfterS, timeline }, foldersKept: folders,
      listsAfter: { watchedRun: (await listFor(watchedRun)).body, typedRun: (await listFor(typedRun)).body } });
    expect(watchedEnd?.code).toBe(4502);
    expect(watchedRecord).toBeNull();
    expect(typedAliveAtWatchedEnd).toBe("ready");
    expect(typedStateAfterIdleWindow).toBe("ready");
    expect(typedRemovedAfterS).toBeLessThan(240);
    expect(folders).toEqual([true, true]);
  }, CASE_TIMEOUT);

  it("DSK-04: a phone is refused; a removed or unknown computer closes 4404; a fifth desktop stream closes 4429", async () => {
    const run = await evaluatorRun();
    const made = await callTool(run, "create_computer", {});
    expect(made.ok, `${made.code}: ${made.message}`).toBe(true);
    const id = made.result!.computerId as string;
    // A paired phone (owner: pairing session; phone: exchange).
    await fetch(`${base}/rest/remote-access/settings`, { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ phoneAccessEnabled: true }) }).catch(() => undefined);
    const session = await fetch(`${base}/rest/remote-access/pairing-sessions`, { method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ connectionWay: "tailscale", serverBaseUrl: "https://desktop.tailnet.ts.net/mobile", serverName: "DSK Node" }) });
    const sessionBody = await session.json() as Json;
    expect(session.status, JSON.stringify(Object.keys(sessionBody))).toBe(201);
    const exchange = await fetch(`${base}/rest/remote-access/pairing-exchanges`, { method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ pairingCode: sessionBody.payload.pairingCode, serverBaseUrl: String(sessionBody.mobileUrl).split("?", 1)[0], deviceName: "DSK Phone" }) });
    const phone = (await exchange.json() as Json).credential as string;
    expect(typeof phone).toBe("string");
    const phoneList = await listFor(run, { authorization: `Bearer ${phone}` });
    const phoneStream = await openRfb(streamUrl(id, "view", phone)).then(() => ({ opened: true }), (error) => ({ opened: false, status: error.status ?? null, closeCode: error.closeCode ?? null }));
    // Five desktop streams on the node: the fifth is refused.
    const viewers: Rfb[] = [];
    for (let i = 0; i < 4; i += 1) viewers.push(await openRfb(streamUrl(id, "view")));
    const fifth = await openRfb(streamUrl(id, "view")).then((r) => r.closed, (error) => ({ code: error.closeCode ?? null, reason: String(error.message) }));
    for (const v of viewers) v.close();
    const unknown = await openRfb(streamUrl("cmp_0000000000", "view")).then((r) => r.closed, (error) => ({ code: error.closeCode ?? null, reason: String(error.message) }));
    expect((await callTool(run, "destroy_computer", { computerId: id })).ok).toBe(true);
    created.delete(id);
    const removed = await openRfb(streamUrl(id, "view")).then((r) => r.closed, (error) => ({ code: error.closeCode ?? null, reason: String(error.message) }));
    evidence("DSK-04", { phoneList: { status: phoneList.status, code: phoneList.body?.code ?? null }, phoneStream, fifthViewer: fifth, unknownComputer: unknown, removedComputer: removed });
    expect(phoneList).toMatchObject({ status: 403, body: { code: "NODE_ROUTE_NOT_PERMITTED" } });
    expect(phoneStream.opened).toBe(false);
    expect([403, 4403]).toContain((phoneStream as Json).status ?? (phoneStream as Json).closeCode);
    expect(fifth.code).toBe(4429);
    expect(unknown.code).toBe(4404);
    expect(removed.code).toBe(4404);
  }, CASE_TIMEOUT);

  it("DSK-05: four runs create a computer at the same moment; a fifth is refused COMPUTER_LIMIT_REACHED", async () => {
    expect(records()).toEqual([]);
    const runs = await Promise.all(Array.from({ length: 5 }, () => evaluatorRun()));
    const before = toolLog().length;
    await Promise.all(runs.slice(0, 4).map((run) => turn(run, `CALL_TOOL:${JSON.stringify({ name: "create_computer", arguments: {} })}`)));
    const four = toolLog().slice(before).filter((e) => e.name === "create_computer").map(outcomeOf);
    for (const o of four) if (o.ok) created.add(o.result!.computerId);
    const alive = records().filter((r) => r.state === "ready").length;
    const fifth = await callTool(runs[4]!, "create_computer", {});
    const afterFifth = records().length;
    for (const record of records()) expect((await callTool(record.owner.runId, "destroy_computer", { computerId: record.computerId })).ok).toBe(true);
    for (const o of four) if (o.ok) created.delete(o.result!.computerId);
    evidence("DSK-05", { fourAtOnce: four.map((o) => (o.ok ? "ready" : o.code)), aliveAtOnce: alive, fifth: fifth.code, recordsAfterFifth: afterFifth, recordsAfterDestroy: records().length });
    expect(four.map((o) => o.ok)).toEqual([true, true, true, true]);
    expect(alive).toBe(4);
    expect(fifth.code).toBe("COMPUTER_LIMIT_REACHED");
    expect(afterFifth).toBe(4);
    expect(records()).toEqual([]);
  }, CASE_TIMEOUT);

  it.runIf(VAULT && Boolean(NODE_IMAGE))("DSK-06: a delegated run longer than the idle time keeps a computer with AutoByteus; then it is removed", async () => {
    const run = await evaluatorRun();
    const models = (await gql("mutation($p: String!, $r: String) { ensureProviderModelCatalog(providerId: $p, runtimeKind: $r) { llmModels { modelIdentifier } } }",
      { p: "ANTHROPIC", r: "autobyteus" })).ensureProviderModelCatalog.llmModels as Json[];
    const model = (models.find((m) => /haiku/i.test(m.modelIdentifier)) ?? models[0]).modelIdentifier;
    const pkg = path.join(fixtures, "long-worker");
    fs.mkdirSync(path.join(pkg, "agents", "long-worker"), { recursive: true });
    fs.writeFileSync(path.join(pkg, "agents", "long-worker", "agent.md"), "---\nname: Long Worker\ndescription: Works step by step.\ncategory: test\nrole: worker\n---\n\n"
      + "Do the task you are given exactly, one step at a time, with your tools.\n");
    fs.writeFileSync(path.join(pkg, "agents", "long-worker", "agent-config.json"), JSON.stringify({ toolNames: ["run_bash"], skillNames: [],
      defaultLaunchConfig: { runtimeKind: "autobyteus", llmModelIdentifier: model, llmConfig: null } }));
    const made = await callTool(run, "create_computer", { autobyteus: { agentPackages: [pkg] } });
    expect(made.ok, `${made.code}: ${made.message}`).toBe(true);
    const id = made.result!.computerId as string;
    const createdAt = Date.parse(recordOf(id)!.createdAt);
    // The pairing (autobyteus-736's routed provider beside 739's mark): a computer's node is reached on this host's
    // loopback, never through a network provider.
    const computerPeers = ((await gql("{ peerNodes { computer provider } }")).peerNodes as Json[]).filter((p) => p.computer);
    const token = `long-${randomUUID().slice(0, 8)}`;
    const delegated = await callTool(run, "delegate_task", { recipient_address: made.result!.node.agents[0].address, node: id,
      description: "Run the command `sleep 25` with run_bash, nine times, one after another (each in its own call, and wait for each to finish). "
        + `Then reply to the run that delegated this task with send_message_to, with the content ${token}. Do nothing else.` });
    expect(delegated.ok, `${delegated.code}: ${delegated.message}`).toBe(true);
    const samples: Json[] = [];
    let answeredAt = 0;
    await until(async () => {
      const record = recordOf(id);
      samples.push({ atS: Math.round((Date.now() - createdAt) / 1000), state: record?.state ?? null, lastUsedAt: record?.lastUsedAt ?? null });
      const page = (await gql("query($k: String!, $r: String!, $a: String!) { collaborationParticipantMessages(rootKind: $k, rootRunId: $r, agentRunId: $a) }",
        { k: "agent", r: run, a: run })).collaborationParticipantMessages as Json;
      if (page.messages.some((m: Json) => String(m.content).includes(token))) { answeredAt = Date.now(); return true; }
      return record === null;
    }, "the delegated run's answer (or the computer's removal)", 900_000, 15_000);
    const aliveAtAnswer = recordOf(id)?.state ?? null;
    const workedS = Math.round((answeredAt - createdAt) / 1000);
    await until(async () => recordOf(id) === null && !(await exists(id)), "idle removal after the run", 300_000, 5_000);
    const removedAfterAnswerS = Math.round((Date.now() - answeredAt) / 1000);
    created.delete(id);
    evidence("DSK-06", { model, computerPeers, workedS, aliveAtAnswer, removedAfterAnswerS, lastUsedAtSamples: samples,
      peersLeft: ((await gql("{ peerNodes { computer } }")).peerNodes as Json[]).filter((p) => p.computer).length,
      foldersKept: fs.existsSync(path.join(dataDir, "computers", id, "workspace")) });
    expect(computerPeers).toEqual([{ computer: true, provider: null }]);
    expect(answeredAt, "the delegated run answered").toBeGreaterThan(0);
    expect(workedS).toBeGreaterThan(150);
    expect(aliveAtAnswer).toBe("ready");
    expect(removedAfterAnswerS).toBeLessThan(240);
  }, CASE_TIMEOUT);

  it.runIf(VAULT && Boolean(SKILLS))("DSK-07: a Claude agent with the skills drives the computer's Chromium and hands the sign-in to the user", async () => {
    const secret = `orchid-${randomUUID().slice(0, 6)}`;
    const password = `pw${randomUUID().slice(0, 6)}`;
    const hits: Json[] = [];
    let signedIn = false;
    const site = http.createServer((req, res) => {
      let body = "";
      req.on("data", (c) => { body += c; });
      req.on("end", () => {
        hits.push({ method: req.method, path: req.url, fromHost: String(req.headers.host ?? "").split(":")[0] });
        if (req.method === "POST" && req.url === "/login") {
          signedIn = new URLSearchParams(body).get("password") === password;
          res.writeHead(303, { location: "/" }).end();
          return;
        }
        res.writeHead(200, { "content-type": "text/html" });
        res.end(signedIn
          ? `<html><head><title>Welcome</title></head><body><h1>Welcome back</h1><p id="secret">The secret word is ${secret}.</p></body></html>`
          : `<html><head><title>Sign in</title></head><body><h1>Please sign in</h1><form method="post" action="/login"><input id="password" name="password" type="password" autofocus>
<button>Sign in</button></form><script>setInterval(()=>document.getElementById('password').focus(),300)</script></body></html>`);
      });
    });
    await new Promise<void>((resolve) => site.listen(0, "127.0.0.1", resolve));
    const sitePort = (site.address() as { port: number }).port;
    try {
      await gql("mutation($p: String!) { addSkillSource(path: $p) { path } }", { p: SKILLS });
      const snapshots = (await gql("query($r: String) { providerModelCatalogSnapshots(runtimeKind: $r) { llmModels { modelIdentifier } } }", { r: "claude_agent_sdk" })).providerModelCatalogSnapshots as Json[];
      const ids = snapshots.flatMap((s) => s.llmModels.map((m: Json) => m.modelIdentifier as string));
      const model = ids.find((m) => /sonnet/i.test(m)) ?? ids[0]!;
      const def = (await gql("mutation($i: CreateAgentDefinitionInput!) { createAgentDefinition(input: $i) { id } }", { i: {
        name: "Web Helper", role: "assistant", description: "Uses a computer's browser.", instructions: "You are a helpful assistant.", category: "test",
        toolNames: ["create_computer", "run_in_computer", "destroy_computer"], skillNames: ["autobyteus-computers", "browser-automation"] } })).createAgentDefinition.id;
      const workspace = fs.mkdtempSync(path.join(hoisted.home, "agent-ws-"));
      const run = (await gql("mutation($i: CreateAgentRunInput!) { createAgentRun(input: $i) { success message runId } }", { i: {
        agentDefinitionId: def, workspaceRootPath: workspace, llmModelIdentifier: model, autoExecuteTools: true, runtimeKind: "claude_agent_sdk", llmConfig: null } })).createAgentRun;
      expect(run.success, run.message).toBe(true);
      const first = await turn(run.runId, `Please use a computer to open http://host.docker.internal:${sitePort}/ in its browser and tell me the secret word `
        + "that the site shows after sign-in. I will sign in for you when you ask me; you cannot do it yourself.", 900_000);
      const made = records().find((r) => r.owner.runId === run.runId);
      expect(made, "the agent created a computer").toBeTruthy();
      created.add(made!.computerId);
      const loginShown = (await tabUrls(made!.computerId)).some((u) => u.includes(`:${sitePort}`));
      // The user: Control, type the password into the focused field, Enter.
      const control = await openRfb(streamUrl(made!.computerId, "control"));
      await until(() => control.framebufferBytes() > 10_000, "the screen in Control", 30_000);
      control.click();
      await wait(500);
      control.type(password);
      control.key(KEY.enter);
      await until(() => signedIn, "the sign-in through the user's typing", 30_000);
      control.close();
      const second = await turn(run.runId, "I have signed in on the computer's screen. Please continue.", 900_000);
      const answerText = (frames: Frame[]) => frames.filter((f) => /^SEGMENT_CONTENT/.test(f.type)).map((f) => JSON.stringify(f.payload)).join("");
      await until(() => records().every((r) => r.owner.runId !== run.runId), "the agent destroys its computer", 300_000, 2_000).catch(() => undefined);
      const toolsUsed = [...new Set([...first, ...second].filter((f) => f.type === "TOOL_EXECUTION_STARTED").map((f) => String(f.payload?.tool_name ?? f.payload?.toolName ?? "?")))];
      const destroyed = records().every((r) => r.owner.runId !== run.runId);
      if (destroyed) created.delete(made!.computerId);
      evidence("DSK-07", { model, toolsUsed, loginShownBeforeAsking: loginShown, firstTurnAsksToSignIn: /sign/i.test(answerText(first)),
        signedInByUserTyping: signedIn, secretReported: answerText(second).includes(secret), destroyed,
        siteHits: hits.map((h) => `${h.method} ${h.path}`), browserRouteUsed: JSON.stringify([...first, ...second]).includes("BROWSER_AUTOMATION_ATTACH_ONLY") });
      expect(loginShown).toBe(true);
      expect(signedIn).toBe(true);
      expect(answerText(second)).toContain(secret);
      expect(destroyed).toBe(true);
    } finally {
      site.close();
    }
  }, CASE_TIMEOUT);
});
