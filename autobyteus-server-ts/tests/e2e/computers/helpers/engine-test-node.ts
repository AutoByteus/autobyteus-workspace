/**
 * A test-owned BUILT node with the real Computer Engine (autobyteus-770, moved here from `computer-engine-live` for
 * autobyteus-808): the node (this worktree's `dist/app.js`, its own data root and HOME), the scripted AGY evaluator that
 * calls the computer tools for real (`CALL_TOOL:`), the recording `docker` first on its PATH (it never calls the host's
 * Docker), and the engine's own `docker` and `limactl` for a test's checks. Used by `computer-engine-live.e2e.test.ts`
 * and `computer-engine-shared-kept-live.e2e.test.ts`.
 */
import { execFile, execFileSync, type ChildProcess } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import WebSocket from "ws";
import { buildTestPackage, type TestDescription } from "../../../fixtures/extension-packages.js";
import { startBuiltTestServer } from "../../../../../test-support/live-e2e/test-runtime-bootstrap.mjs";
import { allocateRuntime, checkMachinePaths, ownedDirectory } from "./engine-test-paths.js";
import { qemuShares } from "./qemu-shares.js";
import { COMPUTER_ENGINE_ID, dockerCallsOf, engineDocker, recordingDockerShim, type EngineEndpoint, type TestExtensionCatalog } from "./test-engine.js";
import { ENGINE_TEST_PLATFORM } from "./engine-test-platform.js";

export type Json = Record<string, any>;
type Frame = { type: string; payload: Json };
type Node = Awaited<ReturnType<typeof startBuiltTestServer>>;

const execFileAsync = promisify(execFile);
const FIXTURE = path.resolve(import.meta.dirname, "../../../fixtures/agy-failure-cli.mjs");
/** The engine's machine folder name: `<data>/vm/<6 hex of its ID>`. */
export const SHORT_HEX = createHash("sha256").update(COMPUTER_ENGINE_ID).digest("hex").slice(0, 6);

export const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
export const until = async (check: () => boolean | Promise<boolean>, label: string, ms = 180_000, everyMs = 1_000) => {
  const deadline = Date.now() + ms;
  let last: unknown;
  while (Date.now() < deadline) {
    try { if (await check()) return; } catch (error) { last = error; }
    await wait(everyMs);
  }
  throw new Error(`Timed out: ${label}${last ? ` (${String(last).slice(0, 300)})` : ""}`);
};
/** Writes one value-free JSON summary per case into `dir` (nothing without a folder). */
export const evidenceWriter = (dir: string) => (name: string, summary: Json) => {
  if (!dir) return;
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, `${name}.json`), `${JSON.stringify(summary, null, 2)}\n`);
};

export type ToolOutcome = { ok: boolean; result: Json | null; code: string | null; message: string | null; text: string };

/**
 * One test node: a built server on its own data root, the scripted AGY evaluator with Computer Engine ticked, and the
 * recording `docker` first on its PATH.
 */
export class EngineTestNode {
  node: Node | null = null;
  url = "";
  evaluator = "";
  readonly home: string;
  readonly fixtures: string;
  readonly shim: string;
  readonly toolLog: string;
  readonly runtimeRoot: string;
  private outputs = 0;
  private lastPort: number | null = null;

  constructor(
    readonly name: string,
    readonly catalog: TestExtensionCatalog,
    readonly extra: Record<string, string> = {},
    readonly options: Readonly<{ evidenceDir?: string; fixtureParent?: string }> = {},
  ) {
    // A short data root: the machine's sockets live under it (ARCH-REV-003 note 5).
    this.runtimeRoot = allocateRuntime(name);
    if (options.fixtureParent) {
      this.home = path.join(ownedDirectory(options.fixtureParent), "home");
      fs.mkdirSync(this.home, { mode: 0o700 });
    } else {
      this.home = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), `${name}-home-`)));
    }
    this.fixtures = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), `${name}-fixtures-`)));
    this.shim = recordingDockerShim(path.join(this.fixtures, "docker-bin"));
    this.toolLog = path.join(this.fixtures, "agy-tool-calls.jsonl");
  }

  get dataRoot(): string { return fs.realpathSync(this.runtimeRoot); }
  get extensionFolder(): string { return path.join(this.dataRoot, "extensions", COMPUTER_ENGINE_ID); }
  get shortDir(): string { return path.join(this.dataRoot, "vm", SHORT_HEX); }
  get child(): ChildProcess { return this.node!.child; }

  /**
   * Starts the node; `extra` adds to (or replaces) the environment given at construction for this start only.
   * `samePort` (opt-in, default off): reuse the port this node last listened on instead of reserving a fresh one —
   * for a restart case that means its own address to stay the same (SR-039), as the desktop app's own fixed-port
   * restart does; the product's address never moves across a restart, so every other restart case keeps the
   * default (a fresh port) and its already-recorded result stands unchanged.
   */
  async start(extra: Record<string, string> = {}, opts: Readonly<{ samePort?: boolean }> = {}): Promise<void> {
    const paths = checkMachinePaths(this.runtimeRoot, this.shortDir);
    ownedDirectory(this.home);
    ownedDirectory(this.fixtures);
    evidenceWriter(this.options.evidenceDir ?? "")(`${this.name}-paths`, paths);
    this.node = await startBuiltTestServer({
      runtimeRoot: this.runtimeRoot,
      ...(opts.samePort && this.lastPort !== null ? { port: this.lastPort } : {}),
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
        ...extra,
      },
      timeoutMs: 180_000,
    });
    this.lastPort = this.node.port;
    this.url = `http://127.0.0.1:${this.node.port}`;
    this.evaluator = await this.newRun();
  }

  /**
   * One more evaluator run with the same tools, for a case that needs another run; `callTool` speaks as `evaluator`.
   * Its tools are what the installed Computer Engine brings an agent that ticks it (autobyteus-961).
   */
  async newRun(): Promise<string> {
    const definition = (await this.gql("mutation($input: CreateAgentDefinitionInput!) { createAgentDefinition(input: $input) { id } }", {
      input: { name: `evaluator-${randomUUID().slice(0, 6)}`, role: "assistant", description: "computer engine live e2e",
        instructions: "Answer in one short line.", category: "test", toolNames: [], skillNames: [], extensionIds: [COMPUTER_ENGINE_ID] },
    })).createAgentDefinition.id as string;
    const created = (await this.gql("mutation($input: CreateAgentRunInput!) { createAgentRun(input: $input) { success message runId } }", {
      input: { agentDefinitionId: definition, workspaceRootPath: this.home, llmModelIdentifier: "gemini-3.8-flash-low",
        autoExecuteTools: true, runtimeKind: "antigravity_cli", llmConfig: null },
    })).createAgentRun;
    if (!created.success) throw new Error(`evaluator run refused: ${String(created.message).slice(0, 300)}`);
    return created.runId;
  }

  /**
   * Keeps this node process's output in the evidence folder (one file per process), its owner credential removed and
   * every line that names a credential, token, key, secret or setup code left out.
   */
  keepOutput(): void {
    const dir = this.options.evidenceDir;
    if (!dir || !this.node) return;
    const credential = this.node.ownerCredential;
    const lines = this.node.output().split("\n").map((line) => line.split(credential).join("<owner credential>"))
      .filter((line) => !/credential|token|secret|api.?key|setup.?code|password|pairing|abps_/i.test(line));
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, `${this.name}-node-output-${++this.outputs}.log`), `${lines.join("\n")}\n`);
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

  /** One owner REST call (the launch credential is attached to this process's requests to the node). */
  async rest(method: string, route: string, body?: Json): Promise<{ status: number; body: any }> {
    const response = await fetch(`${this.url}/rest${route}`, {
      method, ...(body === undefined ? {} : { headers: { "content-type": "application/json" }, body: JSON.stringify(body) }),
      signal: AbortSignal.timeout(1_200_000),
    });
    const text = await response.text();
    let parsed: any = null;
    try { parsed = text ? JSON.parse(text) : null; } catch { parsed = text.slice(0, 300); }
    return { status: response.status, body: parsed };
  }

  /**
   * The user's New computer (the Computers tab's route). Without a usable engine it is refused with the code and text of
   * the Computer Engine's state; an agent has no computer tool then (autobyteus-961).
   */
  async newComputerRefusal(): Promise<{ status: number; code: string | null; message: string | null }> {
    const answered = await this.rest("POST", "/computers", { name: "Refusal check", kind: "plain", folders: [] });
    return { status: answered.status, code: answered.body?.code ?? null, message: answered.body?.message ?? null };
  }

  private tools(): Json[] {
    return fs.existsSync(this.toolLog) ? fs.readFileSync(this.toolLog, "utf8").split("\n").filter(Boolean).map((line) => JSON.parse(line)) : [];
  }

  /** The evaluator calls one tool for real (`CALL_TOOL:`); the result or refusal is the one the agent got. */
  async callTool(name: string, args: Json): Promise<ToolOutcome> {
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

  /** Every call the node made to a PATH `docker` (the recording one answers as a host without Docker). */
  hostDockerCalls(): string[] { return dockerCallsOf(this.shim); }

  dispose(): void { for (const dir of [this.home, this.fixtures]) fs.rmSync(dir, { recursive: true, force: true }); }
}

/** The node's engine as a test reads it: its own `docker` and `limactl`, its processes, and its machine's logs. */
export const engineOf = (node: EngineTestNode, evidenceDir = "") => {
  const platform = ENGINE_TEST_PLATFORM;
  if (!platform) throw new Error("The test engine needs an Apple silicon Mac or Linux x86_64");
  const endpoint = (): EngineEndpoint => ({
    dockerCommand: path.join(node.extensionFolder, "data", "docker", "docker"),
    dockerHost: `unix://${path.join(node.shortDir, "c", "sock", "docker.sock")}`,
    dockerConfig: path.join(node.extensionFolder, "data", "docker-config"),
  });
  const docker = (...args: string[]) => engineDocker(endpoint())(...args);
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
  const virtualMachineCount = (): number => {
    const commands = execFileSync("ps", ["-axww", "-o", "args="], { encoding: "utf8" }).split("\n");
    if (platform.id === "darwin-arm64") return commands.filter((line) => line.includes("com.apple.Virtualization.VirtualMachine")).length;
    const machine = path.join(node.shortDir, "c") + path.sep;
    return commands.filter((line) => /^\s*(?:\S*\/)?qemu-system-x86_64\s/.test(line) && line.includes(machine)).length;
  };
  /** Keeps the machine's own logs (Lima's host agent and the serial console, their last 400 lines) in the evidence folder. */
  const keepMachineLogs = (label: string) => {
    if (!evidenceDir) return;
    fs.mkdirSync(evidenceDir, { recursive: true });
    for (const file of ["ha.stderr.log", "ha.stdout.log", platform.serialLog]) {
      const source = path.join(node.shortDir, "c", file);
      if (!fs.existsSync(source)) continue;
      const lines = fs.readFileSync(source, "utf8").split("\n").slice(-400).join("\n");
      fs.writeFileSync(path.join(evidenceDir, `${label}-${file}`), lines);
    }
  };
  /** Raw findmnt escapes spaces and other unsafe bytes as \xNN. Split the columns before decoding. */
  const vmMounts = async () => {
    const result = await limactl("shell", "--workdir", "/", "c", "findmnt", "-rn", "-t", platform.mountType, "-o", "SOURCE,TARGET,OPTIONS");
    if (result.code !== 0) throw new Error(`Could not read the machine's ${platform.mountType} mounts (exit ${result.code})`);
    const exports = platform.id === "linux-x64" ? qemuShares(node.shortDir, machineProcesses()) : null;
    const mounts = result.stdout.trim().split("\n").filter(Boolean).map((line) => {
      const [tag, encoded, options] = line.split(/\s+/);
      const modes = options?.split(",").filter((flag) => flag === "ro" || flag === "rw");
      if (!encoded || modes?.length !== 1) throw new Error("Missing target or ambiguous access in findmnt result");
      const target = encoded.replace(/(?:\\x[0-9a-fA-F]{2})+/g, (bytes) =>
        Buffer.from(bytes.replaceAll("\\x", ""), "hex").toString("utf8"));
      if (!exports) return { target, readOnly: modes[0] === "ro" };
      const source = exports.get(tag!);
      if (!source) throw new Error(`No unique QEMU export for ${tag}`);
      exports.delete(tag!);
      return { target, source, readOnly: modes[0] === "ro" };
    }).sort((a, b) => a.target.localeCompare(b.target));
    if (exports?.size) throw new Error("QEMU exported additional folders");
    return mounts;
  };
  return { endpoint, docker, limactl, machineProcesses, virtualMachineCount, keepMachineLogs, vmMounts };
};

/** The package description and files from the extensions repository's folder, as `scripts/pack.mjs` packs them. */
const packageFiles = (packageDir: string): { description: TestDescription; files: Record<string, string>; serverSource: string } => {
  const description = JSON.parse(fs.readFileSync(path.join(packageDir, "extension.json"), "utf8")) as TestDescription;
  const files: Record<string, string> = {};
  const walk = (dir: string, prefix: string) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.isDirectory()) walk(path.join(dir, entry.name), `${prefix}${entry.name}/`);
      else files[`${prefix}${entry.name}`] = fs.readFileSync(path.join(dir, entry.name), "utf8");
    }
  };
  for (const folder of ["ui", "skills"]) walk(path.join(packageDir, folder), `${folder}/`);
  return { description, files, serverSource: fs.readFileSync(path.join(packageDir, "server", "index.mjs"), "utf8") };
};

/** The engine's package as `version`; `serverSource` may be changed (a test package with other pins). */
export const enginePackage = async (packageDir: string, version: string, changeServer: (source: string) => string = (source) => source) => {
  const { description, files, serverSource } = packageFiles(packageDir);
  const versioned = { ...description, version };
  return { description: versioned, built: await buildTestPackage({ description: versioned, serverSource: changeServer(serverSource), files }) };
};
