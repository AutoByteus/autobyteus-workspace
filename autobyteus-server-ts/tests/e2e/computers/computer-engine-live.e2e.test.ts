/**
 * The Computer Engine end to end on this Mac (autobyteus-770): a test-owned BUILT node (this worktree's `dist/app.js`, its
 * own data root) installs the shipped Computer Engine package from a test-signed catalog, and agents' computers run in
 * the engine's virtual machine. Real tool calls (the scripted AGY evaluator sends `CALL_TOOL:`), the node's real
 * Extensions routes, the real Lima virtual machine and Docker inside it. The node's PATH starts with a recording `docker`
 * that answers as a Mac without Docker would: computers never call the host's Docker (REQ-006, AC-005).
 *
 * Cases:
 * - CEL-01 (AC-006, AC-005 Off, AC-008 platform; C-3), no virtual machine: create_computer is refused, with the code and
 *   text an agent relays, when the list cannot be read, when the verified list does not offer the engine, when it is
 *   offered for another platform only, when it needs a newer AutoByteus, when it is not installed, when its install
 *   failed, and when it is installed and turned off; the recording `docker` is never called.
 * The cases below need the package (COMPUTER_ENGINE_LIVE_E2E_PACKAGE) and run on one node in this order, each starting
 * from the state the one before left: CEL-09 → 02 → 03 → 04 → 05 → 06 → 07 → 12 → 13 → 08 → 11 → 10.
 * - CEL-09 (UC-001, DS-001): the node quits during Install's "Creating the virtual machine" (SIGTERM), then crashes
 *   there (SIGKILL): no machine process is left, and at the next start the unfinished install is gone (the extension's
 *   folder and its machine folder) and the item is not installed.
 * - CEL-02 (AC-001 on a test node, QR-005, SR-007): Install: progress, then On and Ready with the status "Stopped: …";
 *   the machine is in `<data>/vm/<6 hex>`; nothing in the node's `~/.lima` or `~/Library/Caches/lima`.
 * - CEL-03 (AC-002 plain, AC-003, AC-005 On, QR-001; R-F): a plain computer sharing a folder on a test disk image under
 *   `/Volumes` is ready; the machine runs; it mounts exactly the shared-folder roots read-only and the computers folder
 *   writable; the container mounts only its own folders; the shared file is visible; a file it writes is the Mac user's;
 *   `run_in_computer` stops at its limit; Chromium answers; the screen port answers RFB; a second computer while the
 *   engine runs and its image is present is ready in ≤ 30 s.
 * - CEL-04 (AC-004, QR-004, QR-002; C-15): the last computer destroyed → the machine stops; `limactl stop --force` of
 *   the stopped machine succeeds (a stop that cancelled a start forces one); the next computer, with the engine stopped
 *   and the image present, is ready in ≤ 30 s.
 * - CEL-05 (AC-004 node stop, DS-006): the node stops with a computer → no machine process; at the next start its record
 *   is removed, and the next create removes its container.
 * - CEL-06 (AC-007 Off): Off with a computer → the record is gone, the machine stopped, create is refused "turned off";
 *   On → create works.
 * - CEL-07 (AC-007 Update; CRR-002 F-4): Update to 1.0.1 with the same pins, with a computer → the record is gone, the
 *   machine stops and is kept (not created again), 1.0.1 is installed, the next create works.
 * - CEL-12 (AC-007 Update; SR-009 AR-010): the last computer destroyed and, at once, Update to 1.0.2 while the machine
 *   still runs: the Update's stop joins the machine's stop; 1.0.2 is installed and ready, no failure, no record.
 * - CEL-13 (AC-007 Update; SR-008 FO-2, C-15): Update to 1.0.3 while the machine boots for an agent's create (its host
 *   agent running): the create ends `COMPUTER_REMOVED_WHILE_STARTING`, no record; no `limactl` or host agent is left
 *   (listed every 250 ms for 20 s), nor a virtual machine; 1.0.3 is installed; the next create starts it in ≤ 30 s.
 * - CEL-08 (AC-007 Remove, SR-007): Remove with a computer → the record is gone, no machine process,
 *   `extensions/computer-engine` and `vm/<6 hex>` are gone, create is refused "install it".
 * - CEL-11 (AC-007 Off; DS-004 step 3, SR-008 FO-1): installed again (1.0.1, a fresh engine without the image), Off while
 *   a computer starts (its image downloading): no record is left when Off answers, the create ends
 *   `COMPUTER_REMOVED_WHILE_STARTING`, no record is left `removing`, no cleanup failure is logged; then On again.
 * - CEL-10 (AC-007 Remove; SR-008 FO-2, C-15): Remove while the machine boots for an agent's create (`limactl start c`
 *   running): Remove answers without errors within 10 s; the create ends `COMPUTER_REMOVED_WHILE_STARTING`; no record,
 *   no `limactl` or host agent (listed every 250 ms for 20 s), no virtual machine and neither folder is left; create is
 *   refused "install it". It ends the engine removed through the product.
 *
 * Gate: RUN_COMPUTER_ENGINE_LIVE_E2E=1 on macOS and a built server (`pnpm -C autobyteus-server-ts build`); for CEL-02…13
 * also Apple silicon, COMPUTER_ENGINE_LIVE_E2E_PACKAGE (the extensions repository's `computer-engine` folder; the test
 * packs it as 1.0.0 and, for the Updates, as 1.0.1, 1.0.2 and 1.0.3) and optionally COMPUTER_ENGINE_LIVE_E2E_DOWNLOADS (a folder of the
 * pinned files, named as the package's PINS; without it, Install downloads about 1 GB from upstream). The machine uses
 * all CPUs, half the memory and up to 100 GB of disk while it runs; the plain computer image (1.1 GB) is pulled inside it
 * once. The data root must have a real path of at most 65 bytes (a clone under /private/tmp). Command (repository
 * root; about 30 minutes):
 *   env -i PATH="$PATH" HOME="$HOME" USER="$USER" LOGNAME="$LOGNAME" TMPDIR="$TMPDIR" RUN_COMPUTER_ENGINE_LIVE_E2E=1 \
 *     COMPUTER_ENGINE_LIVE_E2E_PACKAGE=<extensions>/computer-engine COMPUTER_ENGINE_LIVE_E2E_DOWNLOADS=<folder> \
 *     pnpm -C autobyteus-server-ts exec vitest run tests/e2e/computers/computer-engine-live.e2e.test.ts --no-watch
 * COMPUTER_ENGINE_LIVE_E2E_EVIDENCE_DIR (optional) keeps one value-free JSON summary per case. Afterwards nothing of the
 * test is left: Remove deletes the machine, and the failsafe deletes it by its exact folder.
 */
import { execFile, execFileSync, type ChildProcess } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import WebSocket from "ws";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buildTestPackage, type TestDescription } from "../../fixtures/extension-packages.js";
import { disposeHarness } from "../applications/helpers/listing-harness.js";
import {
  removeOwnedTestRuntime,
  startBuiltTestServer,
  testRuntimeRoot,
} from "../../../../test-support/live-e2e/test-runtime-bootstrap.mjs";
import {
  COMPUTER_ENGINE_ID,
  TestExtensionCatalog,
  dockerCallsOf,
  engineDocker,
  extensionItem,
  extensionList,
  extensionMutation,
  recordingDockerShim,
  setExtensionEnabled,
  settledExtension,
  standInEngineDescription,
  standInEnginePackage,
  type EngineEndpoint,
} from "./helpers/test-engine.js";

type Json = Record<string, any>;
type Frame = { type: string; payload: Json };
type Node = Awaited<ReturnType<typeof startBuiltTestServer>>;

const execFileAsync = promisify(execFile);
const GATE = process.env.RUN_COMPUTER_ENGINE_LIVE_E2E === "1";
const PACKAGE = process.env.COMPUTER_ENGINE_LIVE_E2E_PACKAGE?.trim() ?? "";
const DOWNLOADS = process.env.COMPUTER_ENGINE_LIVE_E2E_DOWNLOADS?.trim() ?? "";
const EVIDENCE_DIR = process.env.COMPUTER_ENGINE_LIVE_E2E_EVIDENCE_DIR?.trim() || "";
const ON_MAC = process.platform === "darwin";
const VM_READY = GATE && ON_MAC && process.arch === "arm64" && path.isAbsolute(PACKAGE)
  && fs.existsSync(path.join(PACKAGE, "extension.json"));
const FIXTURE = path.resolve(import.meta.dirname, "../../fixtures/agy-failure-cli.mjs");
const SHORT_HEX = createHash("sha256").update(COMPUTER_ENGINE_ID).digest("hex").slice(0, 6);
const VM_CASE = 1_800_000;
const TEXT = {
  notInstalled: "Computers need the Computer Engine: install it in Settings → Extensions.",
  off: "The Computer Engine is turned off: turn it on in Settings → Extensions.",
  cannotRead: "Computers need the Computer Engine, and the list of extensions cannot be read now: try again when this computer is online.",
  notOffered: "Computers are not available on this node: the list of extensions does not offer the Computer Engine.",
  newerAutoByteus: "Computers need a newer AutoByteus: this Computer Engine needs it.",
  platform: (platform: string) => `Computers are not available on this computer: the Computer Engine has no build for ${platform}.`,
  stopped: "Stopped: starts when an agent creates a computer",
};

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const until = async (check: () => boolean | Promise<boolean>, label: string, ms = 180_000) => {
  const deadline = Date.now() + ms;
  let last: unknown;
  while (Date.now() < deadline) {
    try { if (await check()) return; } catch (error) { last = error; }
    await wait(1_000);
  }
  throw new Error(`Timed out: ${label}${last ? ` (${String(last).slice(0, 300)})` : ""}`);
};
const evidence = (name: string, summary: Json) => {
  if (!EVIDENCE_DIR) return;
  fs.mkdirSync(EVIDENCE_DIR, { recursive: true });
  fs.writeFileSync(path.join(EVIDENCE_DIR, `${name}.json`), `${JSON.stringify(summary, null, 2)}\n`);
};

/**
 * One test node: a built server on its own data root, the scripted AGY evaluator with the computer tools, and the
 * recording `docker` first on its PATH.
 */
class TestNode {
  node: Node | null = null;
  url = "";
  evaluator = "";
  readonly home: string;
  readonly fixtures: string;
  readonly shim: string;
  readonly toolLog: string;
  readonly runtimeRoot: string;

  constructor(readonly name: string, readonly catalog: TestExtensionCatalog, readonly extra: Record<string, string> = {}) {
    // A short data root: the machine's sockets live under it (ARCH-REV-003 note 5).
    this.runtimeRoot = path.join(testRuntimeRoot, `${name}-${randomUUID().slice(0, 6)}`);
    this.home = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), `${name}-home-`)));
    this.fixtures = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), `${name}-fixtures-`)));
    this.shim = recordingDockerShim(path.join(this.fixtures, "docker-bin"));
    this.toolLog = path.join(this.fixtures, "agy-tool-calls.jsonl");
  }

  get dataRoot(): string { return fs.realpathSync(this.runtimeRoot); }
  get extensionFolder(): string { return path.join(this.dataRoot, "extensions", COMPUTER_ENGINE_ID); }
  get shortDir(): string { return path.join(this.dataRoot, "vm", SHORT_HEX); }
  get child(): ChildProcess { return this.node!.child; }

  async start(): Promise<void> {
    this.node = await startBuiltTestServer({
      runtimeRoot: this.runtimeRoot,
      environment: {
        HOME: this.home,
        PATH: `${this.shim}:${process.env.PATH ?? "/usr/bin:/bin"}`,
        ANTIGRAVITY_CLI_COMMAND: FIXTURE,
        AGY_FAKE_CASE: "linked_skills",
        AGY_FAKE_TOOL_LOG: this.toolLog,
        // The first computer pulls its image inside the machine (R-B): the scripted client waits as long as the test does.
        AGY_FAKE_TOOL_TIMEOUT_MS: "1200000",
        ...this.catalog.nodeEnvironment(),
        ...this.extra,
      },
      timeoutMs: 180_000,
    });
    this.url = `http://127.0.0.1:${this.node.port}`;
    const definition = (await this.gql("mutation($input: CreateAgentDefinitionInput!) { createAgentDefinition(input: $input) { id } }", {
      input: { name: `evaluator-${randomUUID().slice(0, 6)}`, role: "assistant", description: "computer engine live e2e",
        instructions: "Answer in one short line.", category: "test", toolNames: ["create_computer", "run_in_computer", "destroy_computer"], skillNames: [] },
    })).createAgentDefinition.id as string;
    const created = (await this.gql("mutation($input: CreateAgentRunInput!) { createAgentRun(input: $input) { success message runId } }", {
      input: { agentDefinitionId: definition, workspaceRootPath: this.home, llmModelIdentifier: "gemini-3.8-flash-low",
        autoExecuteTools: true, runtimeKind: "antigravity_cli", llmConfig: null },
    })).createAgentRun;
    if (!created.success) throw new Error(`evaluator run refused: ${String(created.message).slice(0, 300)}`);
    this.evaluator = created.runId;
  }

  private outputs = 0;

  /**
   * Keeps this node process's output in the evidence folder (one file per process), its owner credential removed and
   * every line that names a credential, token, key, secret or setup code left out.
   */
  keepOutput(): void {
    if (!EVIDENCE_DIR || !this.node) return;
    const credential = this.node.ownerCredential;
    const lines = this.node.output().split("\n").map((line) => line.split(credential).join("<owner credential>"))
      .filter((line) => !/credential|token|secret|api.?key|setup.?code|password|pairing/i.test(line));
    fs.mkdirSync(EVIDENCE_DIR, { recursive: true });
    fs.writeFileSync(path.join(EVIDENCE_DIR, `${this.name}-node-output-${++this.outputs}.log`), `${lines.join("\n")}\n`);
  }

  /** This node process's output lines that match `pattern`. */
  outputMatching(pattern: RegExp): string[] { return this.node ? this.node.output().split("\n").filter((line) => pattern.test(line)) : []; }

  /** Stops the node as the app does at quit (SIGTERM), or crashes it (SIGKILL); resolves when its process is gone. */
  async halt(signal: "SIGTERM" | "SIGKILL" = "SIGTERM"): Promise<Json> {
    const child = this.child;
    this.keepOutput();
    const started = Date.now();
    if (child.exitCode === null && child.signalCode === null) {
      const closed = new Promise<void>((resolve) => child.once("close", () => resolve()));
      child.kill(signal);
      await Promise.race([closed, wait(60_000)]);
    }
    const result = { signal, exitCode: child.exitCode, signalCode: child.signalCode, tookMs: Date.now() - started };
    if (child.exitCode === null && child.signalCode === null) { child.kill("SIGKILL"); throw new Error(`the node did not stop: ${JSON.stringify(result)}`); }
    this.node = null;
    return result;
  }

  async gql(query: string, variables: Json = {}): Promise<Json> {
    const response = await fetch(`${this.url}/graphql`, {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ query, variables }),
    });
    const body = await response.json() as Json;
    if (body.errors?.length) throw new Error(`GraphQL: ${body.errors.map((e: Json) => e.message).join("; ").slice(0, 400)}`);
    return body.data;
  }

  private tools(): Json[] {
    return fs.existsSync(this.toolLog) ? fs.readFileSync(this.toolLog, "utf8").split("\n").filter(Boolean).map((line) => JSON.parse(line)) : [];
  }

  /** The evaluator calls one tool for real (`CALL_TOOL:`); the result or refusal is the one the agent got. */
  async callTool(name: string, args: Json): Promise<{ ok: boolean; result: Json | null; code: string | null; message: string | null; text: string }> {
    const before = this.tools().length;
    const frames: Frame[] = [];
    const ws = new WebSocket(`${this.url.replace("http", "ws")}/ws/agent/${this.evaluator}?access_token=${encodeURIComponent(this.node!.ownerCredential)}`);
    ws.on("message", (data) => { try { frames.push(JSON.parse(String(data)) as Frame); } catch { /* not a frame */ } });
    await new Promise((resolve, reject) => { ws.once("open", resolve); ws.once("error", reject); });
    const id = `cel-${randomUUID()}`;
    ws.send(JSON.stringify({ type: "SEND_MESSAGE", payload: { message_id: id, dedupe_key: `agent_run_input:cel:${id}`,
      context_file_paths: [], image_urls: [], content: `CALL_TOOL:${JSON.stringify({ name, arguments: args })}` } }));
    const deadline = Date.now() + 1_200_000;
    const finished = () => frames.some((f) => f.type === "TURN_COMPLETED" || (f.type === "ERROR" && f.payload?.error_effect !== "diagnostic"));
    while (!finished() && Date.now() < deadline) await wait(200);
    ws.close();
    const entry = this.tools().slice(before).filter((e) => e.name === name).at(-1);
    const mcp = entry?.result ?? null;
    let structured: Json | null = mcp?.structuredContent ?? null;
    if (!structured && typeof mcp?.content?.[0]?.text === "string") { try { structured = JSON.parse(mcp.content[0].text); } catch { structured = null; } }
    const code = structured?.error?.code ?? (entry?.error ? "MCP_CALL_ERROR" : null);
    const message = structured?.error?.message ?? entry?.error?.message ?? null;
    const ok = Boolean(mcp) && !mcp.isError && !code;
    return { ok, result: ok ? structured : null, code, message, text: JSON.stringify(entry ?? frames.slice(-5)).slice(0, 800) };
  }

  /** Each record's ID and state (`starting`, `ready`, `removing`). */
  recordStates(): string[] { return this.records().map((r) => `${r.computerId}:${r.state}`); }

  records(): Json[] {
    const file = path.join(this.runtimeRoot, "computer-lists", "computers.json");
    return fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")).computers : [];
  }

  /** Every call the node made to a PATH `docker` (the recording one answers as a Mac without Docker). */
  hostDockerCalls(): string[] { return dockerCallsOf(this.shim); }

  dispose(): void { for (const dir of [this.home, this.fixtures]) fs.rmSync(dir, { recursive: true, force: true }); }
}

/** The package description and files from the extensions repository's folder, as `scripts/pack.mjs` packs them. */
const packageFiles = (): { description: TestDescription; files: Record<string, string>; serverSource: string } => {
  const description = JSON.parse(fs.readFileSync(path.join(PACKAGE, "extension.json"), "utf8")) as TestDescription;
  const files: Record<string, string> = {};
  const walk = (dir: string, prefix: string) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.isDirectory()) walk(path.join(dir, entry.name), `${prefix}${entry.name}/`);
      else files[`${prefix}${entry.name}`] = fs.readFileSync(path.join(dir, entry.name), "utf8");
    }
  };
  walk(path.join(PACKAGE, "ui"), "ui/");
  return { description, files, serverSource: fs.readFileSync(path.join(PACKAGE, "server", "index.mjs"), "utf8") };
};

const enginePackage = async (version: string) => {
  const { description, files, serverSource } = packageFiles();
  const versioned = { ...description, version };
  return { description: versioned, built: await buildTestPackage({ description: versioned, serverSource, files }) };
};

describe.skipIf(!(GATE && ON_MAC))("the Computer Engine's refusals on a node without one (autobyteus-770 CEL-01)", () => {
  const catalog = new TestExtensionCatalog();
  let node: TestNode;

  beforeAll(async () => {
    await catalog.start();
    node = new TestNode("cel01", catalog);
    await node.start();
  }, 300_000);

  afterAll(async () => {
    if (node?.node) await node.halt().catch(() => undefined);
    await removeOwnedTestRuntime(node?.runtimeRoot).catch(() => undefined);
    node?.dispose();
    await catalog.stop().catch(() => undefined);
    await disposeHarness().catch(() => undefined);
  }, 120_000);

  it("CEL-01 (AC-006, AC-005 Off, AC-008; C-3): each state refuses with its code and text; the host's Docker is never called", async () => {
    const platform = (await extensionList(node.url)).platform;
    const steps: Json[] = [];
    const refusal = async (step: string, expected: { code: string; message: string | RegExp }, refresh = true) => {
      if (refresh) await extensionList(node.url, true);
      const created = await node.callTool("create_computer", {});
      steps.push({ step, ok: created.ok, code: created.code, message: created.message });
      expect(created.ok, `${step}: ${created.text}`).toBe(false);
      expect(created.code, step).toBe(expected.code);
      if (typeof expected.message === "string") expect(created.message, step).toBe(expected.message);
      else expect(created.message, step).toMatch(expected.message);
    };
    const offered = async (description: TestDescription, serverSource?: string) => {
      const built = await buildTestPackage({ description, ...(serverSource ? { serverSource } : {}) });
      catalog.publish([catalog.entry(description, built.bytes)]);
    };

    // Nothing is published: the catalog answers 404, so the list cannot be read (no refresh: the role fetches it).
    await refusal("the list cannot be read", { code: "COMPUTER_ENGINE_UNAVAILABLE", message: TEXT.cannotRead }, false);
    catalog.publish([]);
    await refusal("the verified list does not offer the engine", { code: "COMPUTER_PLATFORM_NOT_SUPPORTED", message: TEXT.notOffered }, false);
    const otherPlatform = platform === "darwin-x64" ? "darwin-arm64" : "darwin-x64";
    await offered(standInEngineDescription(otherPlatform));
    await refusal(`offered for ${otherPlatform} only`, { code: "COMPUTER_PLATFORM_NOT_SUPPORTED", message: TEXT.platform(platform) });
    await offered({ ...standInEngineDescription(platform), contractVersion: 4 });
    await refusal("it needs a newer AutoByteus", { code: "COMPUTER_PLATFORM_NOT_SUPPORTED", message: TEXT.newerAutoByteus });
    await offered(standInEngineDescription(platform), "export default { async install() { throw new Error(\"the test's install fails on purpose\"); },"
      + " async start() {}, async status() { return { ready: false, message: \"never\" }; }, async stop() {}, actions: {} };\n");
    await refusal("offered, not installed", { code: "COMPUTER_ENGINE_UNAVAILABLE", message: TEXT.notInstalled });
    await extensionMutation(node.url, "installExtension", COMPUTER_ENGINE_ID);
    const failed = await settledExtension(node.url, COMPUTER_ENGINE_ID, 60_000);
    expect(failed.state).toBe("failed");
    await refusal("its install failed", { code: "COMPUTER_ENGINE_UNAVAILABLE",
      message: /^The Computer Engine failed: .*the test's install fails on purpose.*\. Install it again in Settings → Extensions\.$/ }, false);
    // A provider that installs, turned off (its start would answer an engine that does not exist: it is never called).
    const nowhere: EngineEndpoint = { dockerCommand: path.join(node.fixtures, "no-engine", "docker"),
      dockerHost: `unix://${path.join(node.fixtures, "no-engine", "docker.sock")}`, dockerConfig: path.join(node.fixtures, "no-engine") };
    catalog.publish([catalog.entry(standInEngineDescription(platform), (await standInEnginePackage(nowhere, platform)).bytes)]);
    await extensionList(node.url, true);
    await extensionMutation(node.url, "installExtension", COMPUTER_ENGINE_ID);
    const installed = await settledExtension(node.url, COMPUTER_ENGINE_ID, 60_000);
    expect(installed).toMatchObject({ state: "installed", enabled: true });
    const off = await setExtensionEnabled(node.url, COMPUTER_ENGINE_ID, false);
    expect(off.errors ?? []).toEqual([]);
    await refusal("installed and turned off", { code: "COMPUTER_ENGINE_UNAVAILABLE", message: TEXT.off }, false);

    const hostDockerCalls = node.hostDockerCalls();
    evidence("CEL-01", { platform, steps, hostDockerCalls, records: node.records().length });
    expect(hostDockerCalls).toEqual([]);
    expect(node.records()).toEqual([]);
  }, 600_000);
});

describe.skipIf(!VM_READY)("the Computer Engine end to end on this Mac (autobyteus-770 CEL-02…CEL-13)", () => {
  const catalog = new TestExtensionCatalog();
  let node: TestNode;
  let volume = "";
  let volumeImage = "";
  let sharedOnVolume = "";
  let platform = "";
  /** Every computer this test created (the failsafe removes exactly these, while the machine runs). */
  const createdIds = new Set<string>();

  const engineEndpoint = (): EngineEndpoint => ({
    dockerCommand: path.join(node.extensionFolder, "data", "docker", "docker"),
    dockerHost: `unix://${path.join(node.shortDir, "c", "sock", "docker.sock")}`,
    dockerConfig: path.join(node.extensionFolder, "data", "docker-config"),
  });
  const docker = (...args: string[]) => engineDocker(engineEndpoint())(...args);
  const limactl = async (...args: string[]) => {
    const data = path.join(node.extensionFolder, "data");
    try {
      const { stdout, stderr } = await execFileAsync(path.join(data, "lima", "bin", "limactl"), args, {
        env: { PATH: "/usr/bin:/bin:/usr/sbin:/sbin", HOME: path.join(data, "home"), LIMA_HOME: node.shortDir }, maxBuffer: 16 * 1024 * 1024 });
      return { code: 0, stdout: String(stdout), stderr: String(stderr) };
    } catch (error: any) {
      return { code: typeof error?.code === "number" ? error.code : 1, stdout: String(error?.stdout ?? ""), stderr: String(error?.stderr ?? "") };
    }
  };
  /**
   * This node's engine processes: every process whose command line names its machine folder (the hostagent) or the
   * extension's folder (a `limactl` the extension runs, such as an Install's `limactl start`).
   */
  const machineProcesses = (): string[] => {
    const base = path.basename(node.runtimeRoot);
    const markers = [`${base}/vm/${SHORT_HEX}`, `${base}/extensions/${COMPUTER_ENGINE_ID}/`];
    return execFileSync("ps", ["-axww", "-o", "pid=,args="], { encoding: "utf8" }).split("\n")
      .map((line) => line.trim()).filter((line) => markers.some((marker) => line.includes(marker)));
  };
  const virtualMachineCount = (): number => execFileSync("ps", ["-axww", "-o", "args="], { encoding: "utf8" }).split("\n")
    .filter((line) => line.includes("com.apple.Virtualization.VirtualMachine")).length;
  /** Keeps the machine's own logs (Lima's host agent and the serial console, their last 400 lines) in the evidence folder. */
  const keepMachineLogs = (label: string) => {
    if (!EVIDENCE_DIR) return;
    for (const file of ["ha.stderr.log", "ha.stdout.log", "serialv.log"]) {
      const source = path.join(node.shortDir, "c", file);
      if (!fs.existsSync(source)) continue;
      const lines = fs.readFileSync(source, "utf8").split("\n").slice(-400).join("\n");
      fs.writeFileSync(path.join(EVIDENCE_DIR, `${label}-${file}`), lines);
    }
  };
  /** Waits until the node has no computer record; on a timeout keeps the record states and the node's output. */
  const recordsGone = async (label: string, ms: number) => {
    try {
      await until(() => node.records().length === 0, label, ms);
    } catch (error) {
      evidence(`${label.replace(/\W+/g, "-")}-timeout`, { records: node.recordStates(), machineProcesses: machineProcesses() });
      node.keepOutput();
      keepMachineLogs(label.replace(/\W+/g, "-"));
      throw error;
    }
  };
  const machineStopped = () => until(() => machineProcesses().length === 0, "no machine process left", 120_000);
  /**
   * Lists this node's engine processes every 250 ms for `ms` (C-15: Lima's host agent runs in its own session, so only
   * the forced stop through its pid file ends it): every line seen, when the listing first was empty, and the last one.
   */
  const watchProcesses = async (ms: number) => {
    const started = Date.now();
    const seen = new Set<string>();
    let emptyAfterMs: number | null = null;
    while (Date.now() - started < ms) {
      const listed = machineProcesses();
      listed.forEach((line) => seen.add(line));
      if (listed.length === 0 && emptyAfterMs === null) emptyAfterMs = Date.now() - started;
      if (listed.length > 0) emptyAfterMs = null;
      await wait(250);
    }
    return { seen: [...seen], emptyAfterMs, last: machineProcesses() };
  };
  const isLimactlStart = (line: string) => line.includes("/bin/limactl start c");
  const isHostAgent = (line: string) => line.includes(`/vm/${SHORT_HEX}/c/ha.pid`);
  const extensionLog = async (): Promise<string[]> => (await node.gql("query($id: String!) { extensionLog(id: $id) }", { id: COMPUTER_ENGINE_ID })).extensionLog;
  const create = async (args: Json = {}) => {
    const started = Date.now();
    const created = await node.callTool("create_computer", args);
    const readyMs = Date.now() - started;
    if (!created.ok) { node.keepOutput(); keepMachineLogs(`create-failed-${Date.now()}`); evidence(`create-failed-${Date.now()}`, { args, code: created.code, message: created.message, readyMs, records: node.recordStates() }); }
    expect(created.ok, `${created.code}: ${created.message ?? created.text}`).toBe(true);
    createdIds.add(created.result!.computerId);
    return { ...created.result!, readyMs } as Json;
  };
  const destroy = async (computerId: string) => {
    const destroyed = await node.callTool("destroy_computer", { computerId });
    expect(destroyed.ok, `${destroyed.code}: ${destroyed.message ?? destroyed.text}`).toBe(true);
  };
  const publishEngine = async (versions: string[]) => {
    const entries: Json[] = [];
    for (const version of versions) { const { description, built } = await enginePackage(version); entries.push(catalog.entry(description, built.bytes)); }
    // The catalog lists each extension once: the last version given is the offered one.
    catalog.publish(entries.slice(-1));
    expect((await extensionList(node.url, true)).catalog).toBe("verified");
  };
  const lima = (sub: string) => [path.join(node.home, sub), fs.existsSync(path.join(node.home, sub))] as const;

  beforeAll(async () => {
    await catalog.start();
    node = new TestNode("cel", catalog, {
      ...(DOWNLOADS ? { AUTOBYTEUS_COMPUTER_ENGINE_DOWNLOADS: DOWNLOADS } : {}),
    });
    await node.start();
    platform = (await extensionList(node.url)).platform;
    expect(platform).toBe("darwin-arm64");
    await publishEngine(["1.0.0"]);
    // R-F: a folder on a test disk image under /Volumes, shared into a computer.
    const name = `cel${randomUUID().slice(0, 6)}`;
    volumeImage = path.join(node.fixtures, `${name}.dmg`);
    execFileSync("hdiutil", ["create", "-quiet", "-size", "16m", "-fs", "HFS+", "-volname", name, volumeImage]);
    execFileSync("hdiutil", ["attach", "-quiet", "-nobrowse", volumeImage]);
    volume = path.join("/Volumes", name);
    sharedOnVolume = path.join(volume, "inputs");
    fs.mkdirSync(sharedOnVolume);
    fs.writeFileSync(path.join(sharedOnVolume, "input.txt"), "shared from a volume\n");
  }, 300_000);

  afterAll(async () => {
    // Failsafe, by exact names: this test's computers, then its machine and both of its folders.
    if (node?.node && machineProcesses().length > 0) {
      for (const id of createdIds) await docker("rm", "-f", "-v", `autobyteus-${id}`);
    }
    if (node?.node) await node.halt().catch(() => undefined);
    if (fs.existsSync(path.join(node.extensionFolder, "data", "lima", "bin", "limactl")) && fs.existsSync(node.shortDir)) {
      await limactl("stop", "--force", "c");
      await limactl("delete", "--force", "c");
    }
    if (volume && fs.existsSync(volume)) { try { execFileSync("hdiutil", ["detach", "-quiet", "-force", volume]); } catch { /* reported below */ } }
    evidence("CEL-cleanup", { machineProcesses: machineProcesses(), volumeLeft: Boolean(volume) && fs.existsSync(volume) });
    await removeOwnedTestRuntime(node?.runtimeRoot).catch(() => undefined);
    node?.dispose();
    await catalog.stop().catch(() => undefined);
    await disposeHarness().catch(() => undefined);
  }, 300_000);

  it("CEL-09 (UC-001, DS-001): quit, then crash, during Install's machine creation leaves nothing; the next start clears it", async () => {
    const rounds: Json[] = [];
    for (const signal of ["SIGTERM", "SIGKILL"] as const) {
      const seen: string[] = [];
      const started = await extensionMutation(node.url, "installExtension", COMPUTER_ENGINE_ID);
      expect(started.errors ?? []).toEqual([]);
      await until(async () => {
        const item = await extensionItem(node.url, COMPUTER_ENGINE_ID);
        if (item?.progress?.message && seen.at(-1) !== item.progress.message) seen.push(item.progress.message);
        return item?.progress?.message === "Creating the virtual machine";
      }, "Install reaches the machine's creation", 900_000);
      await wait(5_000);
      const during = machineProcesses();
      const halted = await node.halt(signal);
      await wait(3_000);
      const afterHalt = machineProcesses();
      const folders = { extension: fs.existsSync(node.extensionFolder), machine: fs.existsSync(node.shortDir) };
      await node.start();
      await until(async () => (await extensionItem(node.url, COMPUTER_ENGINE_ID))?.state === "notInstalled", "the item is not installed", 120_000);
      await wait(5_000);
      const after = { item: (await extensionItem(node.url, COMPUTER_ENGINE_ID))?.state, extension: fs.existsSync(node.extensionFolder),
        machine: fs.existsSync(node.shortDir), machineProcesses: machineProcesses() };
      rounds.push({ signal, progress: seen, processesDuring: during.length, halted, processesAfterHalt: afterHalt, foldersAfterHalt: folders, nextStart: after });
      // A quit stops the Install's machine at once; a crash cannot, and the next start's sweep stops it (design: "Crash
      // during Install: next start: the sweep loads package.new/, its stop(ctx) stops the left VM, folder deleted").
      if (signal === "SIGTERM") expect(afterHalt, "SIGTERM: no machine process after the node stopped").toEqual([]);
      evidence("CEL-09", { rounds });
      expect(after, signal).toEqual({ item: "notInstalled", extension: false, machine: false, machineProcesses: [] });
    }
    evidence("CEL-09", { rounds, hostDockerCalls: node.hostDockerCalls() });
    expect(rounds.map((r) => r.processesDuring > 0), "a machine process ran while Install created it").toEqual([true, true]);
    expect(node.hostDockerCalls()).toEqual([]);
  }, VM_CASE);

  it("CEL-02 (AC-001 on a test node, QR-005, SR-007): Install brings the engine: progress, On, Ready, its machine in the short folder", async () => {
    const card = await extensionItem(node.url, COMPUTER_ENGINE_ID);
    expect(card).toMatchObject({ state: "notInstalled", provides: "computer-engine" });
    expect(card!.description).toMatch(/about 1 GB.*about 4 GB of disk.*100 GB.*No administrator password/s);
    const seen: string[] = [];
    const started = Date.now();
    const begun = await extensionMutation(node.url, "installExtension", COMPUTER_ENGINE_ID);
    expect(begun.errors ?? []).toEqual([]);
    const item = await settledExtension(node.url, COMPUTER_ENGINE_ID, 1_500_000, seen);
    const installMs = Date.now() - started;
    const log = await extensionLog();
    const sizes = Object.fromEntries(["downloads", "lima"].map((sub) => [sub, Number(execFileSync("du", ["-sk", path.join(node.extensionFolder, "data", sub)], { encoding: "utf8" }).split("\t")[0])]));
    const machineKiB = Number(execFileSync("du", ["-sk", node.shortDir], { encoding: "utf8" }).split("\t")[0]);
    const listed = await limactl("list", "--json");
    const summary = { installMs, progress: seen, item: { state: item.state, enabled: item.enabled, ready: item.ready, message: item.message, installedVersion: item.installedVersion },
      log, sizesKiB: { ...sizes, machine: machineKiB }, shortDir: node.shortDir.replace(node.dataRoot, "<data>"), limaList: listed.stdout.trim(),
      machineProcesses: machineProcesses(), nodeHomeLima: [lima(".lima"), lima("Library/Caches/lima")].map(([p, e]) => ({ path: p.replace(node.home, "<home>"), exists: e })),
      hostDockerCalls: node.hostDockerCalls() };
    evidence("CEL-02", summary);
    expect(item).toMatchObject({ state: "installed", enabled: true, ready: true, message: TEXT.stopped, installedVersion: "1.0.0" });
    expect(seen).toEqual(expect.arrayContaining(["Creating the virtual machine", "Installing Docker in the virtual machine"]));
    // The pinned files, each from the developer's folder (a local copy is faster than the page's poll, so the log is read).
    for (const label of ["Lima 2.3.1", "Ubuntu 26.04", "Docker Engine 29.10.2", "Docker CLI 29.10.2"]) {
      expect(log.some((line) => line.includes(`install: downloading ${label} from `)), label).toBe(true);
    }
    expect(installMs, "QR-005: Install to a ready engine in at most 5 minutes (downloads from a local folder)").toBeLessThanOrEqual(300_000);
    expect(Buffer.byteLength(node.dataRoot)).toBeLessThanOrEqual(65);
    expect(fs.existsSync(path.join(node.shortDir, "c", "lima.yaml"))).toBe(true);
    expect(JSON.parse(listed.stdout.trim().split("\n")[0]!)).toMatchObject({ name: "c", status: "Stopped", vmType: "vz" });
    expect(summary.machineProcesses).toEqual([]);
    expect(summary.nodeHomeLima.map((e) => e.exists)).toEqual([false, false]);
    expect(node.hostDockerCalls()).toEqual([]);
  }, VM_CASE);

  let first: Json | null = null;

  it("CEL-03 (AC-002 plain, AC-003, AC-005 On, QR-001; R-F): a plain computer in the machine, its folders, its screen", async () => {
    const vmsBefore = virtualMachineCount();
    first = await create({ sharedFolders: [{ path: sharedOnVolume, name: "inputs" }] });
    const record = node.records().find((r) => r.computerId === first!.computerId)!;
    expect(record).toMatchObject({ state: "ready", node: null });
    const processes = machineProcesses();
    const vmsDuring = virtualMachineCount();
    const vmMounts = (await limactl("shell", "--workdir", "/", "c", "findmnt", "-rn", "-t", "virtiofs", "-o", "TARGET,OPTIONS")).stdout
      .trim().split("\n").filter(Boolean).map((line) => { const [target, options] = line.split(" "); return { target, readOnly: /(^|,)ro(,|$)/.test(options ?? "") }; })
      .sort((a, b) => a.target!.localeCompare(b.target!));
    const computers = fs.realpathSync(path.join(node.runtimeRoot, "computers"));
    const container = `autobyteus-${first.computerId}`;
    const containerMounts = (JSON.parse((await docker("inspect", container, "--format", "{{json .Mounts}}")).stdout) as Json[])
      .map((m) => ({ type: m.Type, source: m.Source, destination: m.Destination, readOnly: !m.RW }))
      .sort((a, b) => a.destination.localeCompare(b.destination));
    const shared = await node.callTool("run_in_computer", { computerId: first.computerId, timeoutSeconds: 30,
      argv: ["sh", "-c", "cat /home/autobyteus/shared/inputs/input.txt; touch /home/autobyteus/shared/inputs/x; echo touch=$?; echo owned > /home/autobyteus/workspace/owned.txt; ls /Users /Volumes /private 2>&1 | head -3; echo ls=$?"] });
    const owned = path.join(first.workspaceFolder, "owned.txt");
    const ownedUid = fs.existsSync(owned) ? fs.statSync(owned).uid : null;
    const limit = Date.now();
    const limited = await node.callTool("run_in_computer", { computerId: first.computerId, timeoutSeconds: 2, argv: ["sleep", "30"] });
    const limitMs = Date.now() - limit;
    const chromium = await node.callTool("run_in_computer", { computerId: first.computerId, timeoutSeconds: 30,
      argv: ["curl", "-s", "-m", "5", "http://127.0.0.1:9222/json/version"] });
    const rfb = await new Promise<string>((resolve) => {
      const socket = net.connect(record.screenPort, "127.0.0.1");
      let got = "";
      socket.setTimeout(10_000, () => { socket.destroy(); resolve(got || "timeout"); });
      socket.on("data", (chunk) => { got += chunk.toString("latin1"); if (got.length >= 12) { socket.destroy(); resolve(got.slice(0, 12)); } });
      socket.on("error", (error) => resolve(`error: ${error.message}`));
    });
    const second = await create();
    await destroy(second.computerId);
    const summary = {
      firstReadyMs: first.readyMs, firstReadyIncludesImagePull: true, secondReadyMs: second.readyMs, result: { ...first, workspaceFolder: "<data>/computers/<id>/workspace" },
      machineProcesses: processes.length, virtualMachines: { before: vmsBefore, during: vmsDuring },
      vmMounts: vmMounts.map((m) => ({ ...m, target: m.target === computers ? "<data>/computers" : m.target })),
      containerMounts: containerMounts.map((m) => ({ ...m, source: m.source.replace(node.dataRoot, "<data>").replace(volume, "<volume>") })),
      shared: shared.result?.stdout ?? shared.text, ownedByMacUser: ownedUid === process.getuid!(),
      limit: { limitMs, timedOut: limited.result?.timedOut, exitCode: limited.result?.exitCode },
      chromium: chromium.ok ? String(JSON.parse(chromium.result!.stdout).Browser) : chromium.text, rfb: rfb.replace(/\n/g, "\\n"),
      hostDockerCalls: node.hostDockerCalls(),
    };
    evidence("CEL-03", summary);
    expect(processes.length, "the machine runs").toBeGreaterThan(0);
    expect(vmMounts).toEqual([
      { target: "/Users", readOnly: true },
      { target: "/Volumes", readOnly: true },
      { target: "/private", readOnly: true },
      { target: computers, readOnly: false },
    ].sort((a, b) => a.target.localeCompare(b.target)));
    expect(containerMounts.filter((m) => m.type === "bind").map((m) => ({ destination: m.destination, readOnly: m.readOnly }))).toEqual([
      { destination: "/home/autobyteus/shared/inputs", readOnly: true },
      { destination: "/home/autobyteus/workspace", readOnly: false },
    ]);
    expect(String(shared.result?.stdout)).toMatch(/shared from a volume\ntouch=1\n/);
    expect(String(shared.result?.stdout)).not.toMatch(/ls=0[\s\S]*Users/);
    expect(fs.existsSync(path.join(sharedOnVolume, "x"))).toBe(false);
    expect(summary.ownedByMacUser).toBe(true);
    // The tool result leaves out empty fields: a command stopped at its limit has no exit code.
    expect(summary.limit).toEqual({ limitMs: expect.any(Number), timedOut: true, exitCode: undefined });
    expect(limitMs).toBeLessThan(20_000);
    expect(summary.chromium).toMatch(/Chrome|Chromium/);
    expect(rfb).toMatch(/^RFB 003\.00\d\n$/);
    expect(second.readyMs, "QR-001: ready in at most 30 s").toBeLessThanOrEqual(30_000);
    expect(node.hostDockerCalls()).toEqual([]);
  }, VM_CASE);

  it("CEL-04 (AC-004, QR-004, QR-002): the last computer destroyed stops the machine; the next starts it within 30 s", async () => {
    expect(first, "CEL-03 created a computer").not.toBeNull();
    const before = machineProcesses().length;
    await destroy(first!.computerId);
    const destroyedAt = Date.now();
    await machineStopped();
    const stopMs = Date.now() - destroyedAt;
    const item = await extensionItem(node.url, COMPUTER_ENGINE_ID);
    const listed = JSON.parse((await limactl("list", "--json")).stdout.trim().split("\n")[0]!);
    // C-15 (CRR-004): a stop that cancelled a start stops the machine by force even when it is listed stopped, so a
    // forced stop of a stopped machine must succeed, or Remove would refuse with EXTENSION_STOP_FAILED.
    const forcedOnStopped = await limactl("stop", "--force", "c");
    const next = await create();
    first = next;
    evidence("CEL-04", { processesBefore: before, stopMs, status: item?.message, limaStatus: listed.status,
      forcedStopOfStopped: { code: forcedOnStopped.code, stderr: forcedOnStopped.stderr.trim().split("\n").slice(-3) }, nextReadyMs: next.readyMs,
      records: node.records().length, hostDockerCalls: node.hostDockerCalls() });
    expect(before).toBeGreaterThan(0);
    expect(listed.status).toBe("Stopped");
    expect(forcedOnStopped.code, "`limactl stop --force` of a stopped machine succeeds").toBe(0);
    expect(item?.message).toBe(TEXT.stopped);
    expect(next.readyMs, "QR-002: the first computer with the engine stopped and its image present, in at most 30 s").toBeLessThanOrEqual(30_000);
  }, VM_CASE);

  it("CEL-05 (AC-004 node stop, DS-006): the node stops with a computer: no machine left; the next start and create clear it", async () => {
    const left = first!.computerId as string;
    expect(machineProcesses().length).toBeGreaterThan(0);
    const halted = await node.halt("SIGTERM");
    await machineStopped();
    await node.start();
    await until(() => node.records().length === 0, "the start sweep removes the record", 60_000);
    const next = await create();
    first = next;
    const oldContainer = await docker("container", "inspect", "--format", "{{.Name}}", `autobyteus-${left}`);
    evidence("CEL-05", { halted, recordsAfterStart: 0, nextReadyMs: next.readyMs, oldContainerLeft: oldContainer.code === 0,
      folderKept: fs.existsSync(path.join(node.runtimeRoot, "computers", left, "workspace")), hostDockerCalls: node.hostDockerCalls() });
    expect(halted.exitCode).toBe(0);
    expect(oldContainer.code, "the engine's start removed the container the stopped node left").not.toBe(0);
    expect(node.records().map((r) => r.computerId)).toEqual([next.computerId]);
  }, VM_CASE);

  it("CEL-06 (AC-007 Off): Off removes the computers and stops the machine; create is refused; On, create works", async () => {
    expect(node.records().length).toBe(1);
    const off = await setExtensionEnabled(node.url, COMPUTER_ENGINE_ID, false);
    expect(off.errors ?? []).toEqual([]);
    await recordsGone("Off removes the record", 120_000);
    await machineStopped();
    const refused = await node.callTool("create_computer", {});
    const on = await setExtensionEnabled(node.url, COMPUTER_ENGINE_ID, true);
    expect(on.errors ?? []).toEqual([]);
    await settledExtension(node.url, COMPUTER_ENGINE_ID, 120_000);
    const next = await create();
    first = next;
    evidence("CEL-06", { records: node.recordStates(), refused: { code: refused.code, message: refused.message }, nextReadyMs: next.readyMs, hostDockerCalls: node.hostDockerCalls() });
    expect(refused).toMatchObject({ ok: false, code: "COMPUTER_ENGINE_UNAVAILABLE", message: TEXT.off });
    expect(node.hostDockerCalls()).toEqual([]);
  }, VM_CASE);

  it("CEL-07 (AC-007 Update; CRR-002 F-4): Update with the same pins removes the computers, stops and keeps the machine", async () => {
    expect(node.records().length).toBe(1);
    const logBefore = (await extensionLog()).length;
    await publishEngine(["1.0.1"]);
    expect(await extensionItem(node.url, COMPUTER_ENGINE_ID)).toMatchObject({ update: "available" });
    const begun = await extensionMutation(node.url, "updateExtension", COMPUTER_ENGINE_ID);
    expect(begun.errors ?? []).toEqual([]);
    const item = await settledExtension(node.url, COMPUTER_ENGINE_ID, 900_000);
    await recordsGone("Update removes the record", 120_000);
    await machineStopped();
    const log = (await extensionLog()).slice(logBefore);
    const next = await create();
    first = next;
    evidence("CEL-07", { item: { state: item.state, installedVersion: item.installedVersion, ready: item.ready, message: item.message },
      log, nextReadyMs: next.readyMs, hostDockerCalls: node.hostDockerCalls() });
    expect(item).toMatchObject({ state: "installed", installedVersion: "1.0.1", enabled: true, ready: true });
    expect(log.some((line) => /the virtual machine is kept/.test(line))).toBe(true);
    expect(log.some((line) => /creating the virtual machine/.test(line))).toBe(false);
  }, VM_CASE);

  it("CEL-12 (AC-007 Update; SR-009 AR-010): Update right after the last computer went joins the machine's stop: no EXTENSION_STOP_FAILED", async () => {
    expect(node.records().length).toBe(1);
    await publishEngine(["1.0.2"]);
    expect(await extensionItem(node.url, COMPUTER_ENGINE_ID)).toMatchObject({ update: "available" });
    const logBefore = (await extensionLog()).length;
    // The last computer's destroy stops the machine (the package's `stop` action); Update follows at once, as the owner's
    // click can, so its lifecycle stop meets that stop action in flight.
    await destroy(first!.computerId);
    first = null;
    const atUpdate = machineProcesses();
    const begun = await extensionMutation(node.url, "updateExtension", COMPUTER_ENGINE_ID);
    expect(begun.errors ?? []).toEqual([]);
    const item = await settledExtension(node.url, COMPUTER_ENGINE_ID, 900_000);
    await machineStopped();
    const log = (await extensionLog()).slice(logBefore);
    evidence("CEL-12", { processesAtUpdate: atUpdate, item: { state: item.state, installedVersion: item.installedVersion, ready: item.ready,
      message: item.message, failureMessage: item.failureMessage }, log, records: node.recordStates(), hostDockerCalls: node.hostDockerCalls() });
    expect(atUpdate.length, "the machine still ran when Update began").toBeGreaterThan(0);
    expect(item).toMatchObject({ state: "installed", installedVersion: "1.0.2", enabled: true, ready: true });
    expect(item.failureMessage ?? null).toBeNull();
    expect(log.filter((line) => /could not be stopped|failed/.test(line))).toEqual([]);
    expect(node.records()).toEqual([]);
    expect(node.hostDockerCalls()).toEqual([]);
  }, VM_CASE);

  it("CEL-13 (AC-007 Update; SR-008 FO-2, C-15): Update while the machine boots for a computer cancels the start; the new version installs and starts at the next create", async () => {
    expect(node.records()).toEqual([]);
    await machineStopped();
    const machinesBefore = virtualMachineCount();
    await publishEngine(["1.0.3"]);
    const logBefore = (await extensionLog()).length;
    const creating = node.callTool("create_computer", {});
    // The boot: `limactl start c` has launched the host agent, which runs the machine.
    await until(() => machineProcesses().some(isHostAgent), "the machine boots: its host agent runs", 120_000);
    const atUpdate = { processes: machineProcesses(), records: node.recordStates() };
    const began = Date.now();
    const begun = await extensionMutation(node.url, "updateExtension", COMPUTER_ENGINE_ID);
    expect(begun.errors ?? []).toEqual([]);
    const refused = await creating;
    const refusedMs = Date.now() - began;
    const recordsAfterRefusal = node.recordStates();
    const watched = await watchProcesses(20_000);
    const item = await settledExtension(node.url, COMPUTER_ENGINE_ID, 900_000);
    const machinesAfter = virtualMachineCount();
    const log = (await extensionLog()).slice(logBefore);
    const next = await create();
    first = next;
    evidence("CEL-13", { atUpdate, createResult: { ok: refused.ok, code: refused.code, message: refused.message }, refusedMs, recordsAfterRefusal,
      processesAfterUpdate: watched, virtualMachines: { before: machinesBefore, after: machinesAfter },
      item: { state: item.state, installedVersion: item.installedVersion, ready: item.ready, message: item.message, failureMessage: item.failureMessage },
      log, nextReadyMs: next.readyMs, hostDockerCalls: node.hostDockerCalls() });
    expect(atUpdate.processes.some(isHostAgent)).toBe(true);
    expect(refused).toMatchObject({ ok: false, code: "COMPUTER_REMOVED_WHILE_STARTING" });
    expect(recordsAfterRefusal, "no computer record is left, none `removing`").toEqual([]);
    expect(watched.last, "no limactl or host agent is left after the cancelled boot").toEqual([]);
    expect(machinesAfter, "no virtual machine of this node is left").toBe(machinesBefore);
    expect(item).toMatchObject({ state: "installed", installedVersion: "1.0.3", enabled: true, ready: true });
    expect(item.failureMessage ?? null).toBeNull();
    expect(next.readyMs, "the next create starts the new version's machine").toBeLessThanOrEqual(30_000);
    expect(node.hostDockerCalls()).toEqual([]);
  }, VM_CASE);

  it("CEL-08 (AC-007 Remove, SR-007): Remove with a computer leaves no computer, no machine and no extension file", async () => {
    expect(node.records().length).toBe(1);
    const begun = await extensionMutation(node.url, "removeExtension", COMPUTER_ENGINE_ID);
    expect(begun.errors ?? []).toEqual([]);
    await until(async () => (await extensionItem(node.url, COMPUTER_ENGINE_ID))?.state === "notInstalled", "Remove finishes", 300_000);
    await recordsGone("Remove removes the record", 120_000);
    await machineStopped();
    const refused = await node.callTool("create_computer", {});
    const left = { extension: fs.existsSync(node.extensionFolder), machine: fs.existsSync(node.shortDir), machineProcesses: machineProcesses() };
    evidence("CEL-08", { left, refused: { code: refused.code, message: refused.message },
      nodeHomeLima: [lima(".lima"), lima("Library/Caches/lima")].map(([, e]) => e), hostDockerCalls: node.hostDockerCalls() });
    expect(left).toEqual({ extension: false, machine: false, machineProcesses: [] });
    expect(refused).toMatchObject({ ok: false, code: "COMPUTER_ENGINE_UNAVAILABLE", message: TEXT.notInstalled });
    expect(node.hostDockerCalls()).toEqual([]);
  }, VM_CASE);

  it("CEL-11 (AC-007 Off; DS-004 step 3, SR-008 FO-1): Off while a computer starts (its image downloading) removes it at once: no record left, none `removing`", async () => {
    // A fresh engine has no image: the first computer's start downloads it (minutes), the window this case needs.
    await publishEngine(["1.0.1"]);
    const begun = await extensionMutation(node.url, "installExtension", COMPUTER_ENGINE_ID);
    expect(begun.errors ?? []).toEqual([]);
    expect(await settledExtension(node.url, COMPUTER_ENGINE_ID, 900_000)).toMatchObject({ state: "installed", ready: true });
    const creating = node.callTool("create_computer", {});
    await until(() => node.records().some((r) => r.state === "starting") && machineProcesses().some((p) => p.includes("/data/docker/docker run")),
      "a computer is starting: its container is being created in the running engine", 300_000);
    await wait(10_000);
    const recordsAtOff = node.recordStates();
    const began = Date.now();
    const off = await setExtensionEnabled(node.url, COMPUTER_ENGINE_ID, false);
    const offMs = Date.now() - began;
    try {
      expect(off.errors ?? []).toEqual([]);
      // DS-004 step 3: `engineStopping` released the engine and removed the starting record (no Docker call) before the
      // machine stopped, so the record is gone when Off answers, and the create ends as removed while it started.
      const recordsWhenOffAnswered = node.recordStates();
      const refused = await creating;
      const refusedMs = Date.now() - began;
      const recordsAfterRefusal = node.recordStates();
      await machineStopped();
      const cleanupFailures = node.outputMatching(/could not be cleaned up|not removed as the Computer Engine stopped/);
      evidence("CEL-11", { recordsAtOff, offMs, recordsWhenOffAnswered, createResult: { ok: refused.ok, code: refused.code, message: refused.message }, refusedMs,
        recordsAfterRefusal, cleanupFailures, machineProcesses: machineProcesses(), hostDockerCalls: node.hostDockerCalls() });
      if (recordsAfterRefusal.length > 0 || cleanupFailures.length > 0) node.keepOutput();
      expect(recordsAtOff.some((r) => r.endsWith(":starting"))).toBe(true);
      expect(recordsWhenOffAnswered, "the starting record is removed before Off answers").toEqual([]);
      expect(refused).toMatchObject({ ok: false, code: "COMPUTER_REMOVED_WHILE_STARTING" });
      expect(recordsAfterRefusal, "no computer record is left, none `removing`").toEqual([]);
      expect(cleanupFailures).toEqual([]);
      expect(node.hostDockerCalls()).toEqual([]);
    } finally {
      // The engine is turned on again for CEL-10, which ends it removed through the product (DEC-012). Not asserted here,
      // so a failure of this step cannot hide the case's own failure: CEL-10's create fails when the engine is not on.
      await setExtensionEnabled(node.url, COMPUTER_ENGINE_ID, true).catch(() => undefined);
      await settledExtension(node.url, COMPUTER_ENGINE_ID, 120_000).catch(() => undefined);
    }
  }, VM_CASE);

  it("CEL-10 (AC-007 Remove; SR-008 FO-2, C-15): Remove while the machine boots for a computer answers within seconds and leaves no process, folder or computer", async () => {
    let removed = false;
    try {
      await machineStopped();
      expect(node.records()).toEqual([]);
      const machinesBefore = virtualMachineCount();
      const creating = node.callTool("create_computer", {});
      // As early in the boot as the owner can click: `limactl start c` runs; its host agent may not have its pid file yet.
      await until(() => machineProcesses().some(isLimactlStart), "the machine boots: `limactl start c` runs", 120_000);
      const atRemove = { processes: machineProcesses(), records: node.recordStates() };
      const began = Date.now();
      const answer = await extensionMutation(node.url, "removeExtension", COMPUTER_ENGINE_ID);
      const removeMs = Date.now() - began;
      removed = !(answer.errors?.length);
      const refused = await creating;
      const recordsAfterRefusal = node.recordStates();
      const watched = await watchProcesses(20_000);
      const item = await extensionItem(node.url, COMPUTER_ENGINE_ID);
      const left = { extension: fs.existsSync(node.extensionFolder), machine: fs.existsSync(node.shortDir) };
      const machinesAfter = virtualMachineCount();
      const refusedAfter = await node.callTool("create_computer", {});
      evidence("CEL-10", { atRemove, removeMs, answer: { errors: answer.errors ?? [], state: answer.data?.removeExtension?.state ?? null },
        createResult: { ok: refused.ok, code: refused.code, message: refused.message }, recordsAfterRefusal, processesAfterRemove: watched,
        item: item?.state, left, virtualMachines: { before: machinesBefore, after: machinesAfter },
        refusedAfter: { code: refusedAfter.code, message: refusedAfter.message },
        nodeHomeLima: [lima(".lima"), lima("Library/Caches/lima")].map(([, e]) => e), hostDockerCalls: node.hostDockerCalls() });
      expect(atRemove.processes.some(isLimactlStart)).toBe(true);
      expect(answer.errors ?? [], "Remove is not refused with EXTENSION_STOP_FAILED").toEqual([]);
      expect(removeMs, "Remove answers within the part's 5 s stop bound and the folders' deletion").toBeLessThanOrEqual(10_000);
      expect(refused).toMatchObject({ ok: false, code: "COMPUTER_REMOVED_WHILE_STARTING" });
      expect(recordsAfterRefusal, "no computer record is left, none `removing`").toEqual([]);
      expect(watched.last, "no limactl or host agent is left (C-15)").toEqual([]);
      expect(machinesAfter, "no virtual machine of this node is left").toBe(machinesBefore);
      expect(item?.state).toBe("notInstalled");
      expect(left).toEqual({ extension: false, machine: false });
      expect(refusedAfter).toMatchObject({ ok: false, code: "COMPUTER_ENGINE_UNAVAILABLE", message: TEXT.notInstalled });
      expect(node.hostDockerCalls()).toEqual([]);
    } finally {
      // Whatever happened, the test's engine ends removed through the product (DEC-012).
      for (let attempt = 0; !removed && attempt < 3; attempt += 1) {
        if ((await extensionItem(node.url, COMPUTER_ENGINE_ID))?.state === "notInstalled") break;
        removed = !((await extensionMutation(node.url, "removeExtension", COMPUTER_ENGINE_ID)).errors?.length);
        if (!removed) await wait(5_000);
      }
    }
  }, VM_CASE);
});
