import { testClaudeEnv } from "../helpers/test-owned-claude.js";
/**
 * Computers with AutoByteus end to end on this computer (autobyteus-739; the cases began as autobyteus-581's computer
 * nodes): a test-owned BUILT host node (this worktree's `dist/app.js`, the test vault, its own data root and database,
 * remote collaboration on) and real computers from an image that runs this worktree's server package. Real tool calls
 * (the scripted AGY evaluator sends `CALL_TOOL:`), real computers in the test engine (autobyteus-770: a Computer Engine
 * virtual machine, `helpers/test-engine.ts`, which the host reaches through a stand-in provider installed from a
 * test-signed catalog), real pairing over the engine's network, real provider calls through the host's relay. The
 * host's PATH starts with a recording `docker`: it never calls the host's Docker. Value-free: no key, token, credential, pass or setup code is printed or stored.
 *
 * Cases (in order; the first four share one computer):
 * - CMP-01 (AC-003, QR-002; the peer role and relay as autobyteus-581 built them): `create_computer` with `autobyteus.agentPackages` and a
 *   read-only shared folder (autobyteus-808: `{name: "inputs"}`, a folder in the host's AutoByteus-Shared) is ready in ≤ 90 s with data-contract §1.1's result; the host marks the peer `computer`; the
 *   computer answers from the internet, reaches the host and finds it available as a peer; its relayed runtimes are
 *   signed in; one real turn each on native, Claude, Codex and Grok on its node, each with relayed `apiKey` 200 lines in
 *   the host's relay log (exact keys); and the unrelayed host's own native and Claude turns go direct (no relay line).
 *   autobyteus-344 AC-003: the temporary computer's node has `AUTOBYTEUS_TEMPORARY_COMPUTER=1`, install mode NODE, both
 *   agent-runtime switches off, the five runtimes installed from its image, and a store with only its shims and state.
 * - CMP-02 (autobyteus-581 QR-002, kept): time to the first streamed content of the same native model, host direct vs. on the computer's
 *   node, 5 turns each, alternating; the medians differ by ≤ 1 s.
 * - CMP-03 (AC-003 delegation; the value scan kept from autobyteus-581): the evaluator delegates to the computer's imported agent (native, through the relay); it
 *   writes a file and answers the evaluator with it; the answer and the file arrive on the host; the file and the run's
 *   transcript are on the host in the mapped folders; a value scan of everything the computer wrote (`docker diff`
 *   paths and its volumes), its mapped folders, every process's environment and command line, the host's relay log and
 *   the evaluator's tool results finds no test-vault secret and not the host's owner credential.
 * - CMP-04 (AC-004 another run's computer): another run of the host is refused `run_in_computer` and `destroy_computer` (`COMPUTER_NOT_YOURS`);
 *   then the creator destroys it: no container, no anonymous volume, no peer, no record; the folders stay, with the
 *   runs' transcripts.
 * - CMP-05 (autobyteus-581 AC-003, kept): the host removes a running computer's peer; its node's next native turn fails with `RELAY_PEER_UNAVAILABLE`
 *   "not a paired peer" and no relay line is written (nothing reached a provider); destroy still cleans up.
 * - CMP-06 (AC-004 delegated work, DS-009): a delegated run's work on the computer's node is use: the delegated run's
 *   relayed calls, with no `run_in_computer`, move the record's `lastUsedAt` (the idle removal itself runs in-process with a short idle
 *   time: `plain-computer-live.e2e.test.ts`).
 * - CMP-07 (AC-004 node restart; autobyteus-770 DS-006): a computer alive, the host is killed, its record is lost while
 *   it is down; the next start removes its peer and records, folders kept, and the engine's next start (the next
 *   create) removes its container (found by this host's label).
 * - CMP-08 (the shared-folder rule kept): with the home folder shared, creation is refused with its code and nothing is
 *   created. (The limit of four is unit-tested: live tests run one computer at a time.)
 * - CMP-09 (autobyteus-344 AC-003): a kept computer With AutoByteus (`POST /rest/computers`, kind `autobyteus`), reached by
 *   its access code: no temporary flag, both switches on, the five runtimes installed from its image, nothing downloaded
 *   at start; Delete removes it.
 *
 * Gate: RUN_COMPUTER_LIVE_E2E=1 on an Apple silicon Mac or Linux x86_64, the test engine (COMPUTER_LIVE_E2E_DOCKER_HOST and
 * COMPUTER_LIVE_E2E_DOCKER_COMMAND, as `helpers/test-engine-host.mjs` prints them), COMPUTER_LIVE_E2E_PACKAGE (the
 * extensions repository's `computer-engine` folder, whose tools the evaluator gets), AUTOBYTEUS_TEST_VAULT (the relayed
 * calls spend the vault's Anthropic, OpenAI and xAI keys), a built server (`pnpm -C autobyteus-server-ts build`) and
 * COMPUTER_LIVE_E2E_IMAGE: an image in that engine running this worktree's server package (TESTING.md, Computers), for
 * example the newly built image. For package-only tests on an older base, copy the package and the level file from
 * tests/support/docker-node-system-level.ts into the test image together as described in TESTING.md.
 * The evaluator is the scripted AGY (`tests/fixtures/agy-failure-cli.mjs`); each tool result is the one it got, read
 * from its tool log (AGY_FAKE_TOOL_LOG).
 * Command (repository root; about 15 minutes):
 *   env -i PATH="$PATH" HOME="$HOME" USER="$USER" LOGNAME="$LOGNAME" TMPDIR="$TMPDIR" \
 *     AUTOBYTEUS_TEST_VAULT=https://127.0.0.1:29780 RUN_COMPUTER_LIVE_E2E=1 COMPUTER_LIVE_E2E_IMAGE=<tag> \
 *     COMPUTER_LIVE_E2E_DOCKER_HOST=<unix://…> COMPUTER_LIVE_E2E_DOCKER_COMMAND=<docker> \
 *     COMPUTER_LIVE_E2E_PACKAGE=<extensions>/computer-engine \
 *     pnpm -C autobyteus-server-ts exec vitest run tests/e2e/computers/computer-live.e2e.test.ts --no-watch
 * COMPUTER_LIVE_E2E_EVIDENCE_DIR (optional) keeps one value-free JSON summary per case. Afterwards
 * no `autobyteus-cmp_*` container this test created is left (the failsafe removes them by exact name).
 */
import { spawn } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import WebSocket from "ws";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { testSharedVault } from "autobyteus-ts/secrets/test-shared-vault.js";
import { prepareLiveHome } from "../helpers/live-test-home.js";
import { capturedTestVaultSetting } from "../../../../test-support/test-vault/test-vault-selection.js";
import {
  removeOwnedTestRuntime,
  startBuiltTestServer,
  testRuntimeRoot,
} from "../../../../test-support/live-e2e/test-runtime-bootstrap.mjs";
import { disposeHarness } from "../applications/helpers/listing-harness.js";
import {
  COMPUTER_ENGINE_ID,
  TestExtensionCatalog,
  computerEnginePackageFolder,
  dockerCallsOf,
  engineDocker,
  engineSpawn,
  installStandInEngine,
  recordingDockerShim,
  testEngineEndpoint,
} from "./helpers/test-engine.js";

type Json = Record<string, any>;
type Frame = { type: string; payload: Json };
type Host = Awaited<ReturnType<typeof startBuiltTestServer>>;

const GATE = process.env.RUN_COMPUTER_LIVE_E2E === "1";
const IMAGE = process.env.COMPUTER_LIVE_E2E_IMAGE?.trim() ?? "";
const EVIDENCE_DIR = process.env.COMPUTER_LIVE_E2E_EVIDENCE_DIR?.trim() || "";
const VAULT = capturedTestVaultSetting();
const ENGINE = testEngineEndpoint();
const PACKAGE = computerEnginePackageFolder();
const READY = GATE && Boolean(IMAGE) && Boolean(VAULT) && ENGINE !== null && PACKAGE !== null;
const FIXTURE = path.resolve(import.meta.dirname, "../../fixtures/agy-failure-cli.mjs");
const SUFFIX = randomUUID().slice(0, 8);
const RUNTIME_ROOT = path.join(testRuntimeRoot, `computer-live-${SUFFIX}`);
const CASE_TIMEOUT = 900_000;

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const until = async (check: () => boolean | Promise<boolean>, label: string, ms = 180_000) => {
  const deadline = Date.now() + ms;
  let last: unknown;
  while (Date.now() < deadline) {
    try { if (await check()) return; } catch (error) { last = error; }
    await wait(500);
  }
  throw new Error(`Timed out: ${label}${last ? ` (${String(last).slice(0, 300)})` : ""}`);
};
const docker = ENGINE ? engineDocker(ENGINE) : async (..._args: string[]) => ({ code: 1, stdout: "", stderr: "no test engine" });
const evidence = (name: string, summary: Json) => {
  if (!EVIDENCE_DIR) return;
  fs.mkdirSync(EVIDENCE_DIR, { recursive: true });
  fs.writeFileSync(path.join(EVIDENCE_DIR, `${name}.json`), `${JSON.stringify(summary, null, 2)}\n`);
};
const median = (values: number[]) => { const s = [...values].sort((a, b) => a - b); return s[Math.floor(s.length / 2)]!; };

// ---- secrets for the scans (memory only; never printed) ------------------------------------------------------------
type Needle = { id: string; bytes: Buffer };
const needles: Needle[] = [];
const loadVaultNeedles = async () => {
  const vault = testSharedVault(VAULT!);
  const view = await vault.list();
  if (view.state !== "READY") throw new Error("Cannot scan for leaked values: " + view.state);
  for (const { id, inUse, organizations } of view.keyrings) {
    if (!organizations.find((org) => org.id === inUse)?.key) continue;
    const value = (await vault.resolve(id)).value.revealToTrustedConsumer();
    for (const form of new Set([value, Buffer.from(value).toString("base64"), Buffer.from(value).toString("base64url")])) {
      needles.push({ id, bytes: Buffer.from(form) });
    }
  }
};
const addNeedle = (id: string, value: string) => { needles.push({ id, bytes: Buffer.from(value) }); };
const hitsIn = (buffer: Buffer): string[] => [...new Set(needles.filter((n) => buffer.indexOf(n.bytes) !== -1).map((n) => n.id))];
/** Streams the test engine's `docker` stdout through every needle, keeping an overlap so a value split between chunks is found. */
const scanCommand = (args: string[]) => new Promise<{ hits: string[]; bytes: number }>((resolve, reject) => {
  const overlap = Math.max(...needles.map((n) => n.bytes.length)) - 1;
  const { command, env } = engineSpawn(ENGINE!);
  const child = spawn(command, args, { stdio: ["ignore", "pipe", "ignore"], env });
  const found = new Set<string>();
  let tail = Buffer.alloc(0);
  let bytes = 0;
  child.stdout.on("data", (chunk: Buffer) => {
    bytes += chunk.length;
    const window = Buffer.concat([tail, chunk]);
    for (const id of hitsIn(window)) found.add(id);
    tail = Buffer.from(window.subarray(Math.max(0, window.length - overlap)));
    window.fill(0);
  });
  child.once("error", reject);
  child.once("close", () => { tail.fill(0); resolve({ hits: [...found], bytes }); });
});
const scanFolder = (root: string): { hits: Record<string, string[]>; files: number; links: number } => {
  const hits: Record<string, string[]> = {};
  let files = 0;
  let links = 0;
  const walk = (p: string) => {
    const st = fs.lstatSync(p);
    if (st.isSymbolicLink()) { links += 1; return; }
    if (st.isDirectory()) { for (const entry of fs.readdirSync(p)) walk(path.join(p, entry)); return; }
    if (!st.isFile()) return;
    files += 1;
    const buffer = fs.readFileSync(p);
    const found = hitsIn(buffer);
    buffer.fill(0);
    if (found.length) hits[path.relative(root, p)] = found;
  };
  walk(root);
  return { hits, files, links };
};

// ---- host, GraphQL, turns, tools ------------------------------------------------------------------------------------
const home = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "computer-live-home-")));
const fixtures = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "computer-live-fixtures-")));
let host: Host | null = null;
let hostUrl = "";
/** The host node's ID, read from `/rest/remote-access/status` once the host runs; the failsafe cleanup and the sweep checks use it. */
let hostNodeId = "";
const catalog = new TestExtensionCatalog();
/** The host's PATH `docker`: records each call and answers as a Mac without Docker (computers never call it). */
const hostDocker = recordingDockerShim(path.join(fixtures, "docker-bin"));
let claudeEnv: Awaited<ReturnType<typeof testClaudeEnv>>;
const hostEnvironment = () => ({
  ...claudeEnv,
  PATH: `${hostDocker}:${process.env.PATH ?? "/usr/bin:/bin"}`,
  ...catalog.nodeEnvironment(),
  AUTOBYTEUS_COMPUTER_NODE_IMAGE: IMAGE,
  ANTIGRAVITY_CLI_COMMAND: FIXTURE,
  AGY_FAKE_CASE: "linked_skills",
  AGY_FAKE_TOOL_LOG: TOOL_LOG,
});
const startHost = async () => {
  host = await startBuiltTestServer({
    runtimeRoot: RUNTIME_ROOT, testVaultSetting: VAULT, environment: hostEnvironment(),
  });
  hostUrl = `http://127.0.0.1:${host.port}`;
};

const gql = async (url: string, query: string, variables: Json = {}, credential: string | null = null): Promise<Json> => {
  const response = await fetch(`${url}/graphql`, {
    method: "POST",
    headers: { "content-type": "application/json", ...(credential ? { authorization: `Bearer ${credential}` } : {}) },
    body: JSON.stringify({ query, variables }),
  });
  const body = await response.json() as Json;
  if (body.errors?.length) throw new Error(`GraphQL: ${body.errors.map((e: Json) => e.message).join("; ").slice(0, 400)}`);
  return body.data;
};

type Turn = { completed: boolean; frames: Frame[]; firstContentMs: number | null; errors: string[] };
const turn = async (url: string, runId: string, content: string, credential: string, timeoutMs = 300_000): Promise<Turn> => {
  const frames: Frame[] = [];
  const ws = new WebSocket(`${url.replace("http", "ws")}/ws/agent/${runId}?access_token=${encodeURIComponent(credential)}`);
  let sentAt = 0;
  let firstContentMs: number | null = null;
  ws.on("message", (data) => {
    try {
      const frame = JSON.parse(String(data)) as Frame;
      frames.push(frame);
      if (firstContentMs === null && sentAt && /^SEGMENT_CONTENT/.test(frame.type)) firstContentMs = Date.now() - sentAt;
    } catch { /* not a frame */ }
  });
  await new Promise((resolve, reject) => { ws.once("open", resolve); ws.once("error", reject); });
  const id = `cmp-${randomUUID()}`;
  sentAt = Date.now();
  ws.send(JSON.stringify({ type: "SEND_MESSAGE", payload: { message_id: id, dedupe_key: `agent_run_input:cmp:${id}`,
    context_file_paths: [], image_urls: [], content } }));
  const deadline = Date.now() + timeoutMs;
  const finished = () => frames.some((f) => f.type === "TURN_COMPLETED" || (f.type === "ERROR" && f.payload?.error_effect !== "diagnostic"));
  while (!finished() && Date.now() < deadline) await wait(200);
  ws.close();
  return {
    completed: frames.some((f) => f.type === "TURN_COMPLETED"),
    frames,
    firstContentMs,
    errors: frames.filter((f) => f.type === "ERROR").map((f) => `${f.payload?.code}: ${String(f.payload?.message ?? "")}`),
  };
};

const createDefinition = async (url: string, name: string, toolNames: string[], credential: string | null = null,
  extensionIds: string[] = []) =>
  (await gql(url, "mutation($input: CreateAgentDefinitionInput!) { createAgentDefinition(input: $input) { id } }", {
    input: { name: `${name}-${randomUUID().slice(0, 6)}`, role: "assistant", description: "computer live e2e",
      instructions: "Answer in one short line.", category: "test", toolNames, skillNames: [], extensionIds } }, credential)).createAgentDefinition.id as string;
const createRun = async (url: string, definitionId: string, runtimeKind: string, model: string, workspace: string,
  credential: string | null = null): Promise<string> => {
  const created = (await gql(url, "mutation($input: CreateAgentRunInput!) { createAgentRun(input: $input) { success message runId } }", {
    input: { agentDefinitionId: definitionId, workspaceRootPath: workspace, llmModelIdentifier: model,
      autoExecuteTools: true, runtimeKind, llmConfig: null } }, credential)).createAgentRun;
  if (!created.success) throw new Error(`${runtimeKind} run refused: ${String(created.message).slice(0, 300)}`);
  return created.runId as string;
};

/** A scripted evaluator run on the host (AGY fixture) with Computer Engine ticked: its computer tools. */
const evaluatorRun = async (): Promise<string> => {
  const id = await createDefinition(hostUrl, "evaluator", [], null, [COMPUTER_ENGINE_ID]);
  return await createRun(hostUrl, id, "antigravity_cli", "gemini-3.8-flash-low", home);
};
type ToolOutcome = { ok: boolean; result: Json | null; code: string | null; message: string | null; text: string };
/** The scripted AGY's log of each tool call it made and the exact MCP result it got (AGY_FAKE_TOOL_LOG). */
const TOOL_LOG = path.join(fixtures, "agy-tool-calls.jsonl");
const toolLog = (): Json[] => (fs.existsSync(TOOL_LOG)
  ? fs.readFileSync(TOOL_LOG, "utf8").split("\n").filter(Boolean).map((line) => JSON.parse(line)) : []);
const outcomeOf = (entry: Json | undefined, frames: Frame[] = []): ToolOutcome => {
  const mcp = entry?.result ?? null;
  let structured: Json | null = mcp?.structuredContent ?? null;
  if (!structured && typeof mcp?.content?.[0]?.text === "string") { try { structured = JSON.parse(mcp.content[0].text); } catch { structured = null; } }
  const code = structured?.error?.code ?? (entry?.error ? "MCP_CALL_ERROR" : null);
  const message = structured?.error?.message ?? entry?.error?.message ?? null;
  const ok = Boolean(mcp) && !mcp.isError && !code;
  return { ok, result: ok ? structured : null, code, message, text: JSON.stringify(entry ?? frames) };
};
/** The evaluator calls one tool for real (`CALL_TOOL:`); its result or refusal is the one the agent got. */
/** Every computer this test created (the failsafe removes exactly these). */
const createdIds = new Set<string>();
const callTool = async (runId: string, name: string, args: Json): Promise<ToolOutcome> => {
  const before = toolLog().length;
  const answer = await turn(hostUrl, runId, `CALL_TOOL:${JSON.stringify({ name, arguments: args })}`, host!.ownerCredential);
  const outcome = outcomeOf(toolLog().slice(before).filter((entry) => entry.name === name).at(-1), answer.frames);
  if (name === "create_computer" && outcome.ok) createdIds.add(outcome.result!.computerId);
  return outcome;
};

const records = (): Json[] => {
  const file = path.join(RUNTIME_ROOT, "computer-lists", "computers.json");
  return fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")).computers : [];
};
const activity = (): Json[] => {
  const file = path.join(RUNTIME_ROOT, "provider-relays", "activity.jsonl");
  return fs.existsSync(file) ? fs.readFileSync(file, "utf8").trim().split("\n").filter(Boolean).map((line) => JSON.parse(line)) : [];
};
const hostPeers = async (): Promise<Json[]> => (await gql(hostUrl, "{ peerNodes { nodeId name paired relation computer } }")).peerNodes;
/** Whether this test's computer's container still exists (by its exact name). */
const containerExists = async (computerId: string) => (await docker("container", "inspect", "--format", "{{.Name}}", `autobyteus-${computerId}`)).code === 0;
const containersOf = async (filter: string) => (await docker("ps", "-a", "--filter", filter, "--format", "{{.Names}}")).stdout.trim().split("\n").filter(Boolean);

/** The computer node's own owner credential, from its setup code over `docker exec` (memory only). */
const SETUP = 'const s=require("net").createConnection(process.argv[1],()=>s.write("access-code\\n"));s.setTimeout(5000,()=>process.exit(1));let d="";s.setEncoding("utf8");s.on("data",(c)=>{d+=c});s.on("end",()=>{let r={};try{r=JSON.parse(d)}catch{}if(!r.setupCode)process.exit(1);process.stdout.write(r.setupCode)});s.on("error",()=>process.exit(1))';
const nodeCredential = async (computerId: string, nodePort: number): Promise<string> => {
  const code = (await docker("exec", `autobyteus-${computerId}`, "node", "-e", SETUP, "/home/autobyteus/data/node-access/local-control.sock")).stdout.trim();
  const issued = await (await fetch(`http://127.0.0.1:${nodePort}/rest/node-access/setup-exchanges`, {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ setupCode: code, desktopName: "computer live e2e" }),
  })).json() as Json;
  if (typeof issued.credential !== "string") throw new Error("no computer credential");
  return issued.credential;
};
const RUNTIME_COMMANDS = ["agy", "claude", "codex", "dsh", "grok"];
/**
 * autobyteus-344 AC-003: what a computer's node does with its agent runtimes at first start: its install mode and
 * switches, the five rows after a check, the temporary flag in the container, and the store (state and folders; a
 * downloaded copy or the private Node would be a folder there).
 */
const agentRuntimesOf = async (computerId: string, nodeUrl: string, nodeCredentialValue: string): Promise<Json> => {
  const container = `autobyteus-${computerId}`;
  const read = async () => await gql(nodeUrl, "{ agentRuntimeInstallMode updateAutomationSettings { checksAgentRuntimes automaticUpdates { agentRuntimes } } "
    + "agentRuntimes { runtimeKind installed installedVersion updates { state } operation { kind state } } }", {}, nodeCredentialValue);
  const state = async () => JSON.parse((await docker("exec", container, "cat", "/home/autobyteus/data/agent-runtimes/state.json")).stdout || "{}") as Json;
  await until(async () => { const current = await state(); return RUNTIME_COMMANDS.every((command) => Boolean(current.runtimes?.[command]?.active)); },
    "the store references the five image copies", 120_000);
  const firstState = await state();
  const store = (await docker("exec", container, "sh", "-c", "ls -A /home/autobyteus/data/agent-runtimes; ls -A /home/autobyteus/data/agent-runtimes/.staging 2>/dev/null"))
    .stdout.split("\n").filter(Boolean).sort();
  await gql(nodeUrl, "mutation { checkAgentRuntimes }", {}, nodeCredentialValue);
  let rows: Json = {};
  await until(async () => { rows = await read(); return (rows.agentRuntimes as Json[]).every((row) => row.installedVersion); }, "the five rows checked", 180_000);
  const flag = (await docker("exec", container, "printenv", "AUTOBYTEUS_TEMPORARY_COMPUTER")).stdout.trim() || null;
  return { mode: rows.agentRuntimeInstallMode, settings: rows.updateAutomationSettings, rows: rows.agentRuntimes, flag, store, state: firstState };
};
const expectImageCopiesOnly = (runtimes: Json) => {
  expect(runtimes.mode).toBe("NODE");
  expect((runtimes.rows as Json[]).map((row) => [row.runtimeKind, row.installed])).toEqual([
    ["codex_app_server", true], ["claude_agent_sdk", true], ["antigravity_cli", true], ["grok_build", true], ["deepseek_harness", true]]);
  for (const command of RUNTIME_COMMANDS) expect(runtimes.state.runtimes[command].active.source, command).toBe("image");
  // No copy, no private Node, nothing staged at first start: the store holds only the shims and the state.
  expect(runtimes.store).toEqual(["bin", "state.json"]);
};
const nativeModel = async (url: string, credential: string | null, provider = "ANTHROPIC", wanted = /haiku/i): Promise<string> => {
  const models = (await gql(url, "mutation($p: String!, $r: String) { ensureProviderModelCatalog(providerId: $p, runtimeKind: $r) { llmModels { modelIdentifier } } }",
    { p: provider, r: "autobyteus" }, credential)).ensureProviderModelCatalog.llmModels as Json[];
  const model = models.find((m) => wanted.test(m.modelIdentifier)) ?? models[0];
  if (!model) throw new Error(`no ${provider} model`);
  return model.modelIdentifier;
};
const runtimeModel = async (url: string, credential: string | null, runtimeKind: string, wanted: RegExp): Promise<string> => {
  const snapshots = (await gql(url, "query($r: String) { providerModelCatalogSnapshots(runtimeKind: $r) { llmModels { modelIdentifier } } }",
    { r: runtimeKind }, credential)).providerModelCatalogSnapshots as Json[];
  const models = snapshots.flatMap((s) => s.llmModels);
  const model = models.find((m: Json) => wanted.test(m.modelIdentifier)) ?? models[0];
  if (!model) throw new Error(`no ${runtimeKind} model`);
  return model.modelIdentifier;
};

// ---- fixtures -------------------------------------------------------------------------------------------------------
const writePackage = (name: string, agentName: string, defaultLaunchConfig: Json | null) => {
  const dir = path.join(fixtures, name);
  const agentDir = path.join(dir, "agents", agentName.toLowerCase().replace(/\s+/g, "-"));
  fs.mkdirSync(agentDir, { recursive: true });
  fs.writeFileSync(path.join(agentDir, "agent.md"), `---\nname: ${agentName}\ndescription: Does one small task and reports it.\n`
    + "category: test\nrole: worker\n---\n\nDo the task you are given exactly. Use your tools for files and messages.\n");
  fs.writeFileSync(path.join(agentDir, "agent-config.json"), JSON.stringify({ toolNames: ["write_file"], skillNames: [], defaultLaunchConfig }));
  return dir;
};

describe.skipIf(!READY)("computers with AutoByteus end to end (autobyteus-739)", () => {
  let evaluator = "";
  let computer: Json | null = null;
  let record: Json | null = null;
  let credential = "";
  let packageDir = "";
  let sharedDir = "";
  let hostModel = "";

  beforeAll(async () => {
    claudeEnv = await testClaudeEnv(home);
    prepareLiveHome(home);
    await loadVaultNeedles();
    if (needles.length === 0) throw new Error("no test-vault secret to scan for");
    await catalog.start();
    await startHost();
    await installStandInEngine(hostUrl, catalog, ENGINE!, PACKAGE!);
    hostNodeId = (await (await fetch(`${hostUrl}/rest/remote-access/status`)).json() as Json).nodeId;
    addNeedle("host.owner-credential", host!.ownerCredential);
    hostModel = await nativeModel(hostUrl, null);
    packageDir = writePackage("package", "Computer Worker", { runtimeKind: "autobyteus", llmModelIdentifier: hostModel, llmConfig: null });
    // autobyteus-808: an agent shares a folder of the Shared folders list; "inputs" is a folder in the host's
    // AutoByteus-Shared ("Read" by default), asked for by its name.
    sharedDir = path.join(home, "AutoByteus-Shared", "inputs");
    fs.mkdirSync(sharedDir, { recursive: true });
    fs.writeFileSync(path.join(sharedDir, "input.txt"), "shared input\n");
    evaluator = await evaluatorRun();
  }, 300_000);

  afterAll(async () => {
    // Failsafe: only the computers this test created, by exact name, whatever a failed case left.
    for (const id of new Set([...createdIds, ...records().map((r) => r.computerId as string)])) {
      if (await containerExists(id)) await docker("rm", "-f", "-v", `autobyteus-${id}`);
    }
    if (host) { await host.stop().catch(() => undefined); await removeOwnedTestRuntime(host.runtimeRoot).catch(() => undefined); }
    await catalog.stop().catch(() => undefined);
    await disposeHarness().catch(() => undefined);
    evidence("CMP-host-docker", { hostDockerCalls: dockerCallsOf(hostDocker) });
    for (const dir of [home, fixtures]) fs.rmSync(dir, { recursive: true, force: true });
    for (const n of needles) n.bytes.fill(0);
  }, 300_000);

  it("CMP-01 (AC-003, QR-002): create, peer role, network, sign-ins, one relayed turn per runtime, direct turns on the host", async () => {
    const started = Date.now();
    const created = await callTool(evaluator, "create_computer", {
      autobyteus: { agentPackages: [packageDir] }, sharedFolders: [{ name: "inputs" }] });
    const readyMs = Date.now() - started;
    expect(created.ok, `${created.code}: ${created.message ?? created.text.slice(0, 600)}`).toBe(true);
    record = records()[0]!;
    expect(record).toMatchObject({ state: "ready", owner: { kind: "run", runId: evaluator }, image: IMAGE });
    computer = created.result;
    // data-contract §1.1's fields; `teams` is empty here and the platform's tool result rule leaves out empty fields
    // (agent-tools-mcp-structured-json-result.ts: "no empty fields").
    expect(Object.keys(computer ?? {}).sort()).toEqual(["computerId", "node", "sharedFolders", "workspaceFolder"]);
    expect(Object.keys(computer!.node ?? {}).sort()).toEqual(["agents", "peerName", "runMemoryFolder"]);
    expect(computer).toMatchObject({ computerId: record!.computerId, workspaceFolder: record!.workspaceFolder,
      sharedFolders: [{ name: "inputs", pathInComputer: "/home/autobyteus/shared/inputs", access: "read" }],
      node: { peerName: record!.computerId, runMemoryFolder: record!.node.runMemoryFolder } });
    expect(computer!.node.agents.map((a: Json) => a.name)).toEqual(["Computer Worker"]);
    expect(readyMs, "QR-002: ready in at most 90 s").toBeLessThanOrEqual(90_000);
    const container = `autobyteus-${record!.computerId}`;
    const labels = JSON.parse((await docker("inspect", container, "--format", "{{json .Config.Labels}}")).stdout);
    expect(labels["autobyteus.computer.host"]).toBe(hostNodeId);
    const limits = (await docker("inspect", container, "--format", "{{.HostConfig.Memory}} {{.HostConfig.NanoCpus}} {{.HostConfig.NetworkMode}}")).stdout.trim();
    expect(limits).toBe(`${6 * 1024 ** 3} ${4 * 1e9} bridge`);

    const peers = await hostPeers();
    expect(peers.filter((p) => p.computer === true)).toEqual([expect.objectContaining({ name: record!.computerId, paired: true, nodeId: record!.node.nodeId })]);

    credential = await nodeCredential(record!.computerId, record!.node.port);
    // autobyteus-344 AC-003 (a temporary computer): its node runs its image's five agent runtimes, downloads none at
    // start and checks or updates nothing on its own.
    const runtimes = await agentRuntimesOf(record!.computerId, `http://127.0.0.1:${record!.node.port}`, credential);
    evidence("CMP-01-agent-runtimes", runtimes);
    expect(runtimes.flag).toBe("1");
    expect(runtimes.settings).toEqual({ checksAgentRuntimes: false, automaticUpdates: { agentRuntimes: false } });
    expectImageCopiesOnly(runtimes);
    const internet = await callTool(evaluator, "run_in_computer", { computerId: record!.computerId, timeoutSeconds: 60,
      argv: ["node", "-e", `Promise.all([fetch("https://example.com").then((r) => "internet " + r.status), fetch("http://host.docker.internal:${host!.port}/rest/health").then((r) => "host " + r.status)]).then((a) => console.log(a.join(" ")), (e) => { console.log("failed " + e.message); process.exit(1); })`] });
    expect(internet.ok, internet.text.slice(0, 400)).toBe(true);
    expect(internet.result).toMatchObject({ exitCode: 0 });
    expect(String(internet.result!.stdout)).toMatch(/internet 200 host \d{3}/);
    const computerPeers = (await gql(`http://127.0.0.1:${record!.node.port}`, "{ peerNodes { nodeId name paired relation computer } }", {}, credential)).peerNodes as Json[];
    expect(computerPeers).toEqual([expect.objectContaining({ name: "host", paired: true, relation: "own", computer: false })]);
    const availability = (await gql(`http://127.0.0.1:${record!.node.port}`, "query($n: String!) { peerNodeAvailability(nodeId: $n) { available refusalCode } }",
      { n: computerPeers[0]!.nodeId }, credential)).peerNodeAvailability;
    expect(availability).toEqual({ available: true, refusalCode: null });

    const nodeUrl = `http://127.0.0.1:${record!.node.port}`;
    await gql(nodeUrl, "mutation { checkAgentRuntimes }", {}, credential).catch(() => undefined);
    let states: Json[] = [];
    await until(async () => {
      states = (await gql(nodeUrl, "{ agentRuntimes { runtimeKind installed accounts { state } } }", {}, credential)).agentRuntimes;
      return !states.some((r) => r.accounts[0]?.state === "CHECKING");
    }, "computer runtime states", 60_000);
    const stateOf = Object.fromEntries(states.map((r) => [r.runtimeKind, r.installed ? r.accounts[0]?.state : "NOT_INSTALLED"]));
    expect(stateOf).toMatchObject({ claude_agent_sdk: "SIGNED_IN", codex_app_server: "SIGNED_IN", grok_build: "SIGNED_IN", antigravity_cli: "SIGNED_IN" });

    const before = activity().length;
    const turns: Json = {};
    const plan: Array<[string, () => Promise<string>]> = [
      ["autobyteus", () => nativeModel(nodeUrl, credential)],
      ["claude_agent_sdk", () => runtimeModel(nodeUrl, credential, "claude_agent_sdk", /haiku/i)],
      ["codex_app_server", () => runtimeModel(nodeUrl, credential, "codex_app_server", /terra|mini|luna/i)],
      ["antigravity_cli", () => runtimeModel(nodeUrl, credential, "antigravity_cli", /flash/i)],
      ["grok_build", () => runtimeModel(nodeUrl, credential, "grok_build", /fast|mini|non-reasoning/i)],
    ];
    for (const [runtimeKind, model] of plan) {
      const definition = await createDefinition(nodeUrl, `turn-${runtimeKind}`, [], credential);
      const modelId = await model();
      const runId = await createRun(nodeUrl, definition, runtimeKind, modelId, "/home/autobyteus/workspace", credential);
      const answer = await turn(nodeUrl, runId, "Reply with one short word.", credential, 240_000);
      turns[runtimeKind] = { model: modelId, completed: answer.completed, errors: answer.errors.map((e) => e.slice(0, 160)) };
      expect(answer.completed, `${runtimeKind}: ${answer.errors.join(" | ").slice(0, 300)}`).toBe(true);
    }
    const relayed = activity().slice(before);
    const byRelay: Json = {};
    for (const line of relayed) { const key = `${line.relayId}/${line.relayCredentialKind}/${line.status ?? line.error}`; byRelay[key] = (byRelay[key] ?? 0) + 1; }
    for (const relayId of ["anthropic", "openai", "xai", "gemini"]) {
      expect(relayed.some((l) => l.relayId === relayId && l.relayCredentialKind === "apiKey" && l.status === 200), `${relayId} 200`).toBe(true);
    }
    expect(relayed.every((l) => l.peerNodeId === record!.node.nodeId)).toBe(true);
    expect([...new Set(relayed.flatMap((l) => Object.keys(l)))].sort())
      .toEqual(["at", "durationMs", "method", "path", "peerNodeId", "relayCredentialKind", "relayId", "status"]);

    // (581 AC-002, kept) The unrelayed host's own runtimes call their providers directly (no relay log line).
    const direct: Json = {};
    const beforeDirect = activity().length;
    for (const [runtimeKind, model] of [["autobyteus", hostModel], ["claude_agent_sdk", await runtimeModel(hostUrl, null, "claude_agent_sdk", /haiku/i)]] as const) {
      const definition = await createDefinition(hostUrl, `direct-${runtimeKind}`, []);
      const runId = await createRun(hostUrl, definition, runtimeKind, model, home);
      const answer = await turn(hostUrl, runId, "Reply with one short word.", host!.ownerCredential, 240_000);
      direct[runtimeKind] = { model, completed: answer.completed };
      expect(answer.completed, `${runtimeKind} direct: ${answer.errors.join(" | ").slice(0, 300)}`).toBe(true);
    }
    // The relay node logs only calls a peer relayed to it; lines written meanwhile are the computer's own late calls.
    const duringDirect = activity().slice(beforeDirect);
    expect(duringDirect.every((line) => line.peerNodeId === record!.node.nodeId)).toBe(true);
    evidence("CMP-01", { readyMs, resultKeys: Object.keys(computer!).sort(), agents: computer!.node.agents, sharedFolders: computer!.sharedFolders,
      limits, hostPeers: peers.map((p) => ({ name: p.name, paired: p.paired, relation: p.relation, computer: p.computer })), network: internet.result!.stdout.trim(),
      computerPeers: computerPeers.map((p) => ({ name: p.name, paired: p.paired })), availability, runtimeStates: stateOf, turns,
      relayedLines: byRelay, relayedPaths: relayed.map((l) => `${l.relayId}/${l.relayCredentialKind} ${l.method} ${l.path} -> ${l.status ?? l.error}`),
      directTurns: direct, c5LinesDuringDirectTurns: duringDirect.map((l) => ({ fromComputer: l.peerNodeId === record!.node.nodeId, relay: l.relayId, path: l.path, status: l.status })) });
  }, CASE_TIMEOUT);

  it("CMP-02 (581 QR-002): the relay adds at most 1 s to the time to the first streamed content", async () => {
    expect(record, "CMP-01 created the computer").not.toBeNull();
    const nodeUrl = `http://127.0.0.1:${record!.node.port}`;
    const nodeModel = await nativeModel(nodeUrl, credential);
    expect(nodeModel).toBe(hostModel);
    const hostRun = await createRun(hostUrl, await createDefinition(hostUrl, "latency-host", []), "autobyteus", hostModel, home);
    const nodeRun = await createRun(nodeUrl, await createDefinition(nodeUrl, "latency-computer", [], credential), "autobyteus",
      nodeModel, "/home/autobyteus/workspace", credential);
    const direct: number[] = [];
    const relayed: number[] = [];
    for (let i = 0; i < 5; i += 1) {
      const a = await turn(hostUrl, hostRun, `Say the number ${i} and nothing else.`, host!.ownerCredential, 120_000);
      const b = await turn(nodeUrl, nodeRun, `Say the number ${i} and nothing else.`, credential, 120_000);
      expect(a.completed && b.completed).toBe(true);
      direct.push(a.firstContentMs!);
      relayed.push(b.firstContentMs!);
    }
    const added = median(relayed) - median(direct);
    evidence("CMP-02", { model: hostModel, directFirstContentMs: direct, relayedFirstContentMs: relayed,
      directMedianMs: median(direct), relayedMedianMs: median(relayed), addedMedianMs: added });
    expect(added).toBeLessThanOrEqual(1_000);
  }, CASE_TIMEOUT);

  it("CMP-03 (AC-003): delegation into the computer; the answer and its file arrive; folders, transcript; nothing leaked", async () => {
    expect(record, "CMP-01 created the computer").not.toBeNull();
    const token = `report-${randomUUID().slice(0, 8)}`;
    const address = computer!.node.agents[0].address as string;
    const delegated = await callTool(evaluator, "delegate_task", {
      recipient_address: address, node: record!.computerId,
      description: `Write a file at /home/autobyteus/workspace/${token}.md whose whole content is the single line ${token}. `
        + "Then reply to the run that delegated this task with send_message_to, with the content 'done' and that file's path "
        + "in reference_files. Do nothing else.",
    });
    expect(delegated.ok, delegated.text.slice(0, 600)).toBe(true);
    let message: Json | null = null;
    await until(async () => {
      const page = (await gql(hostUrl, "query($k: String!, $r: String!, $a: String!) { collaborationParticipantMessages(rootKind: $k, rootRunId: $r, agentRunId: $a) }",
        { k: "agent", r: evaluator, a: evaluator })).collaborationParticipantMessages as Json;
      message = page.messages.find((m: Json) => m.receiverAgentRunId === evaluator && m.referenceFiles.some((f: string) => f.includes(token))) ?? null;
      return message !== null;
    }, "the computer agent's answer with its file", 300_000);
    const reference = message!.referenceFiles.find((f: string) => f.includes(token)) as string;
    const referenceId = createHash("sha256").update(`${message!.messageId}\0${reference}`).digest("hex");
    const content = await fetch(`${hostUrl}/rest/collaboration-messages/agent/${evaluator}/messages/${message!.messageId}/references/${referenceId}/content`);
    expect(content.status).toBe(200);
    expect((await content.text()).trim()).toBe(token);
    // The evaluator reads the results from the mapped folders on the host.
    const written = path.join(record!.workspaceFolder, `${token}.md`);
    expect(fs.lstatSync(written).isFile()).toBe(true);
    expect(fs.readFileSync(written, "utf8").trim()).toBe(token);
    expect(fs.statSync(written).uid).toBe(process.getuid!());
    // The run memory as the host sees it (relative paths, depth 4), and every transcript in it.
    const tree: string[] = [];
    const list = (dir: string, depth: number) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const rel = path.relative(record!.node.runMemoryFolder, path.join(dir, entry.name));
        tree.push(entry.isDirectory() ? `${rel}/` : rel);
        if (entry.isDirectory() && depth < 4) list(path.join(dir, entry.name), depth + 1);
      }
    };
    list(record!.node.runMemoryFolder, 1);
    const transcripts = tree.filter((rel) => rel.endsWith("raw_traces_active.jsonl"));
    evidence("CMP-03-run-memory-layout", { tree, transcripts });
    // Soft: a missing transcript is recorded and the case goes on to the leak scan.
    expect.soft(transcripts.length, `run memory: ${tree.slice(0, 40).join(", ")}`).toBeGreaterThan(0);
    expect.soft(transcripts.some((rel) => fs.readFileSync(path.join(record!.node.runMemoryFolder, rel), "utf8").includes(token))).toBe(true);
    // The skill's documented layout (§ 4): an agent run under agents/<runId>/.
    expect.soft(transcripts.some((rel) => /^agents\/[^/]+\/raw_traces_active\.jsonl$/.test(rel)), `transcripts at: ${transcripts.join(", ")}`).toBe(true);
    // A read-only shared folder (DEC-113).
    const shared = await callTool(evaluator, "run_in_computer", { computerId: record!.computerId,
      argv: ["sh", "-c", "cat /home/autobyteus/shared/inputs/input.txt; touch /home/autobyteus/shared/inputs/x; echo touch=$?"] });
    expect(String(shared.result?.stdout)).toMatch(/shared input\ntouch=1/);
    expect(fs.existsSync(path.join(sharedDir, "x"))).toBe(false);

    // The value scan (581 AC-010, kept). What the computer wrote: `docker diff` paths and its mounts (volumes and mapped folders).
    const container = `autobyteus-${record!.computerId}`;
    const changed = (await docker("diff", container)).stdout.split("\n").filter((l) => /^[AC] /.test(l)).map((l) => l.slice(2));
    const mounts = (JSON.parse((await docker("inspect", container, "--format", "{{json .Mounts}}")).stdout) as Json[]).map((m) => m.Destination as string);
    const roots = [...new Set([...changed, ...mounts])].filter((p) => p && !/^\/(proc|sys|dev)(\/|$)/.test(p)).sort();
    const collapsed = roots.filter((p) => !roots.some((q) => q !== p && p.startsWith(`${q}/`)));
    const files = await scanCommand(["exec", container, "tar", "-cf", "-", "--ignore-failed-read", "-C", "/", ...collapsed.map((p) => p.slice(1))]);
    const processes = await scanCommand(["exec", container, "sh", "-c",
      "for p in /proc/[0-9]*; do cat $p/environ 2>/dev/null; printf '\\n'; cat $p/cmdline 2>/dev/null; printf '\\n'; done"]);
    const processCount = Number((await docker("exec", container, "sh", "-c", "ls -d /proc/[0-9]* | wc -l")).stdout.trim());
    const workspace = scanFolder(record!.workspaceFolder);
    const runMemory = scanFolder(record!.node.runMemoryFolder);
    const c5 = fs.readFileSync(path.join(RUNTIME_ROOT, "provider-relays", "activity.jsonl"));
    const c5Hits = hitsIn(c5);
    c5.fill(0);
    const toolResults = hitsIn(Buffer.from(delegated.text + shared.text));
    const env = (await docker("inspect", container, "--format", "{{json .Config.Env}}")).stdout;
    const envHits = hitsIn(Buffer.from(env));
    evidence("CMP-03", { delegatedTo: address, answer: { content: message!.content, referenceFiles: message!.referenceFiles.length },
      referenceContentMatches: true, workspaceFile: path.basename(written), transcripts,
      sharedReadOnly: String(shared.result?.stdout).trim(),
      leakScan: { needleIds: [...new Set(needles.map((n) => n.id))].length, computerFiles: { roots: collapsed, bytes: files.bytes, hits: files.hits },
        processes: { count: processCount, bytes: processes.bytes, hits: processes.hits }, containerEnv: envHits,
        workspace, runMemory, c5Log: c5Hits, toolResults } });
    expect(files.bytes).toBeGreaterThan(1_000_000);
    expect(processCount).toBeGreaterThan(3);
    expect(files.hits).toEqual([]);
    expect(processes.hits).toEqual([]);
    expect(envHits).toEqual([]);
    expect(workspace.hits).toEqual({});
    expect(runMemory.hits).toEqual({});
    expect(c5Hits).toEqual([]);
    expect(toolResults).toEqual([]);
  }, CASE_TIMEOUT);

  it("CMP-04 (AC-004): another run is refused; the creator's destroy leaves nothing but the folders", async () => {
    expect(record, "CMP-01 created the computer").not.toBeNull();
    const other = await evaluatorRun();
    const exec = await callTool(other, "run_in_computer", { computerId: record!.computerId, argv: ["true"] });
    const destroy = await callTool(other, "destroy_computer", { computerId: record!.computerId });
    expect([exec.code, destroy.code]).toEqual(["COMPUTER_NOT_YOURS", "COMPUTER_NOT_YOURS"]);
    expect(await containersOf(`label=autobyteus.computer=${record!.computerId}`)).toHaveLength(1);
    const container = `autobyteus-${record!.computerId}`;
    const volumes = (JSON.parse((await docker("inspect", container, "--format", "{{json .Mounts}}")).stdout) as Json[])
      .filter((m) => m.Type === "volume").map((m) => m.Name as string);
    expect(volumes.length).toBeGreaterThanOrEqual(3);
    const destroyed = await callTool(evaluator, "destroy_computer", { computerId: record!.computerId });
    expect(destroyed.ok, destroyed.text.slice(0, 300)).toBe(true);
    expect(destroyed.result).toEqual({ removed: true, foldersKept: true });
    const volumesLeft: string[] = [];
    for (const volume of volumes) if ((await docker("volume", "inspect", volume)).code === 0) volumesLeft.push(volume);
    const after = { containers: await containersOf(`label=autobyteus.computer=${record!.computerId}`), volumesLeft,
      computerPeers: (await hostPeers()).filter((p) => p.computer === true || p.nodeId === record!.node.nodeId).length,
      records: records().length, workspaceKept: fs.existsSync(record!.workspaceFolder), runMemoryKept: fs.existsSync(record!.node.runMemoryFolder),
      // The runs' transcripts outlive the computer (they are on the host, not in its removed volumes).
      transcriptsKept: fs.existsSync(path.join(record!.node.runMemoryFolder, "agents"))
        && fs.readdirSync(path.join(record!.node.runMemoryFolder, "agents")).some((id) => fs.existsSync(path.join(record!.node.runMemoryFolder, "agents", id, "raw_traces_active.jsonl"))) };
    evidence("CMP-04", { otherRunCodes: [exec.code, destroy.code], anonymousVolumes: volumes.length, destroyResult: destroyed.result, after });
    expect(after).toEqual({ containers: [], volumesLeft: [], computerPeers: 0, records: 0, workspaceKept: true, runMemoryKept: true, transcriptsKept: true });
  }, CASE_TIMEOUT);

  it("CMP-05 (581 AC-003): the host unpairs a running computer; its next call is refused before any provider call", async () => {
    const created = await callTool(evaluator, "create_computer", { autobyteus: { agentPackages: [packageDir] } });
    expect(created.ok, `${created.code}: ${created.message}`).toBe(true);
    const own = created.result!;
    const entry = records().find((r) => r.computerId === own.computerId)!;
    const cred = await nodeCredential(own.computerId, entry.node.port);
    const nodeUrl = `http://127.0.0.1:${entry.node.port}`;
    const runId = await createRun(nodeUrl, await createDefinition(nodeUrl, "unpaired", [], cred), "autobyteus",
      await nativeModel(nodeUrl, cred), "/home/autobyteus/workspace", cred);
    const first = await turn(nodeUrl, runId, "Reply with one short word.", cred, 120_000);
    expect(first.completed).toBe(true);
    await gql(hostUrl, "mutation($n: String!) { unpairPeerNode(nodeId: $n) }", { n: entry.node.nodeId });
    const before = activity().length;
    const refused = await turn(nodeUrl, runId, "Reply with one short word.", cred, 120_000);
    const text = JSON.stringify(refused.frames);
    const destroyed = await callTool(evaluator, "destroy_computer", { computerId: own.computerId });
    evidence("CMP-05", { firstTurn: first.completed, afterUnpair: { completed: refused.completed, errors: refused.errors.map((e) => e.slice(0, 200)),
      refusedAsNotPaired: text.includes("RELAY_PEER_UNAVAILABLE") }, c5LinesAfterUnpair: activity().length - before,
      destroy: destroyed.result, containersLeft: (await containersOf(`label=autobyteus.computer=${own.computerId}`)).length });
    // The run shows the refusal: an ERROR frame with the relay's code (the native turn then ends normally).
    // autobyteus-661 T-3: the host's Unpair is told to the computer (signed `unpaired`), so the computer no longer holds the
    // host as a peer and refuses the call itself, before sending it.
    expect(refused.errors.some((e) => e.includes("RELAY_PEER_UNAVAILABLE") && e.includes("is not a paired peer of this node")),
      refused.errors.join(" | ").slice(0, 400)).toBe(true);
    expect(activity().length).toBe(before);
    expect(destroyed.result).toEqual({ removed: true, foldersKept: true });
    expect(await containersOf(`label=autobyteus.computer=${own.computerId}`)).toEqual([]);
  }, CASE_TIMEOUT);

  it("CMP-06 (AC-004, DS-009): a delegated run working on the computer's node is use, with no run_in_computer", async () => {
    const created = await callTool(evaluator, "create_computer", { autobyteus: { agentPackages: [packageDir] } });
    expect(created.ok, `${created.code}: ${created.message}`).toBe(true);
    const own = created.result!;
    // Past both one-a-minute throttles (the use write per computer, the peer note per node) since creation and pairing.
    await wait(65_000);
    const usedBefore = records().find((r) => r.computerId === own.computerId)!.lastUsedAt as string;
    const callsBefore = toolLog().filter((e) => e.name === "run_in_computer").length;
    const token = `in-use-${randomUUID().slice(0, 8)}`;
    const delegated = await callTool(evaluator, "delegate_task", {
      recipient_address: own.node.agents[0].address, node: own.computerId,
      description: `Reply to the run that delegated this task with send_message_to, with the content ${token}. Do nothing else.` });
    expect(delegated.ok, delegated.text.slice(0, 600)).toBe(true);
    await until(async () => {
      const page = (await gql(hostUrl, "query($k: String!, $r: String!, $a: String!) { collaborationParticipantMessages(rootKind: $k, rootRunId: $r, agentRunId: $a) }",
        { k: "agent", r: evaluator, a: evaluator })).collaborationParticipantMessages as Json;
      return page.messages.some((m: Json) => m.receiverAgentRunId === evaluator && String(m.content).includes(token));
    }, "the delegated run's answer", 300_000);
    let usedAfter = usedBefore;
    await until(() => {
      usedAfter = records().find((r) => r.computerId === own.computerId)!.lastUsedAt as string;
      return Date.parse(usedAfter) > Date.parse(usedBefore);
    }, "lastUsedAt moved by the delegated run", 30_000).catch(() => undefined);
    const runInComputerCalls = toolLog().filter((e) => e.name === "run_in_computer").length - callsBefore;
    const destroyed = await callTool(evaluator, "destroy_computer", { computerId: own.computerId });
    evidence("CMP-06", { delegatedAnswer: true, lastUsedAtAdvancedMs: Date.parse(usedAfter) - Date.parse(usedBefore),
      runInComputerCalls, destroy: destroyed.result });
    expect(Date.parse(usedAfter)).toBeGreaterThan(Date.parse(usedBefore));
    expect(runInComputerCalls).toBe(0);
    expect(destroyed.result).toEqual({ removed: true, foldersKept: true });
  }, CASE_TIMEOUT);

  it("CMP-07 (AC-004 restart): after a host crash with a computer alive and its record lost, the next start removes it", async () => {
    const created = await callTool(evaluator, "create_computer", { autobyteus: { agentPackages: [packageDir] } });
    expect(created.ok, `${created.code}: ${created.message}`).toBe(true);
    const own = created.result!;
    const nodeId = records().find((r) => r.computerId === own.computerId)!.node.nodeId as string;
    expect(hostNodeId, "CMP-01 read the host node ID").not.toBe("");
    host!.child.kill("SIGKILL");
    await new Promise((resolve) => host!.child.once("exit", resolve));
    // The record is lost while the host is down: the start sweep finds the container by this host's label alone.
    const file = path.join(RUNTIME_ROOT, "computer-lists", "computers.json");
    const stored = JSON.parse(fs.readFileSync(file, "utf8"));
    stored.computers = stored.computers.filter((r: Json) => r.computerId !== own.computerId);
    fs.writeFileSync(file, JSON.stringify(stored));
    const aliveWhileDown = await containerExists(own.computerId);
    await startHost();
    await until(async () => (await hostPeers()).filter((p) => p.computer === true).length === 0 && records().length === 0, "start sweep", 120_000);
    const peers = await hostPeers();
    const foldersKept = fs.existsSync(own.workspaceFolder) && fs.existsSync(own.node.runMemoryFolder);
    // The stand-in's stop leaves the test engine running, so the container is still there: the engine's next start
    // (the next create) removes the containers this host left in it (DS-006).
    const aliveAfterStart = await containerExists(own.computerId);
    evaluator = await evaluatorRun();
    const next = await callTool(evaluator, "create_computer", {});
    expect(next.ok, `${next.code}: ${next.message}`).toBe(true);
    const removedAtEngineStart = !(await containerExists(own.computerId));
    const destroyed = await callTool(evaluator, "destroy_computer", { computerId: next.result!.computerId });
    evidence("CMP-07", { aliveWhileDown, recordsBeforeRestart: 0, afterStart: { computerPeers: 0, records: 0,
      peersOfThatNode: peers.filter((p) => p.nodeId === nodeId).length, foldersKept, container: aliveAfterStart },
      afterNextCreate: { container: !removedAtEngineStart } });
    expect(aliveWhileDown).toBe(true);
    expect(peers.filter((p) => p.nodeId === nodeId)).toEqual([]);
    expect(foldersKept).toBe(true);
    expect(removedAtEngineStart).toBe(true);
    expect(destroyed.ok).toBe(true);
  }, CASE_TIMEOUT);

  it("CMP-08: sharing the home folder is refused and creates nothing", async () => {
    // The host node's own home folder (its HOME), which the rule protects; the test process's may be another folder.
    // The limit of four (COMPUTER_LIMIT_REACHED) is checked by the manager's unit tests: live tests run one computer at
    // a time (TESTING.md, Computers).
    const homeShared = await callTool(evaluator, "create_computer", { autobyteus: { agentPackages: [packageDir] }, sharedFolders: [{ path: home, name: "home" }] });
    const left = { records: records().length, computerPeers: (await hostPeers()).filter((p) => p.computer === true).length };
    evidence("CMP-08", { homeFolderShared: homeShared.code, left });
    expect(homeShared.code).toBe("COMPUTER_SHARED_FOLDER_INVALID");
    expect(left).toEqual({ records: 0, computerPeers: 0 });
    // autobyteus-770 REQ-006: in all these cases the host never called a PATH `docker` (the host's Docker).
    expect(dockerCallsOf(hostDocker)).toEqual([]);
  }, CASE_TIMEOUT);

  it("CMP-09 (autobyteus-344 AC-003): a kept computer With AutoByteus starts with its image's five agent runtimes and updates them itself", async () => {
    const rest = async (method: string, route: string, body?: Json) => {
      const response = await fetch(`${hostUrl}/rest${route}`, { method,
        headers: body === undefined ? {} : { "content-type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body) });
      const text = await response.text();
      return { status: response.status, body: text ? JSON.parse(text) as Json : null };
    };
    const created = await rest("POST", "/computers", { name: "Kept344", kind: "autobyteus", folders: [] });
    expect(created.status, JSON.stringify(created.body)).toBe(201);
    const keptId = String(created.body!.computerId);
    createdIds.add(keptId);
    try {
      await until(async () => ((await rest("GET", "/computers")).body!.computers as Json[]).find((entry) => entry.computerId === keptId)?.state === "ready",
        "the kept computer is ready", 900_000);
      const code = await rest("POST", `/computers/${keptId}/access-code`);
      const fields = JSON.parse(Buffer.from(String(code.body?.accessCode).slice("abps_".length), "base64url").toString("utf8")) as Json;
      const issued = await (await fetch(`http://${fields.address}/rest/node-access/setup-exchanges`, { method: "POST",
        headers: { "content-type": "application/json" }, body: JSON.stringify({ setupCode: fields.setupCode, desktopName: "computer live e2e" }) })).json() as Json;
      fields.setupCode = "";
      expect(typeof issued.credential).toBe("string");
      const runtimes = await agentRuntimesOf(keptId, `http://${fields.address}`, String(issued.credential));
      evidence("CMP-09-agent-runtimes", runtimes);
      expect(runtimes.flag).toBeNull();
      expect(runtimes.settings).toEqual({ checksAgentRuntimes: true, automaticUpdates: { agentRuntimes: true } });
      expectImageCopiesOnly(runtimes);
    } finally {
      const deleted = await rest("DELETE", `/computers/${keptId}`);
      evidence("CMP-09-delete", { status: deleted.status, containerLeft: await containerExists(keptId) });
    }
    expect(await containerExists(keptId)).toBe(false);
  }, CASE_TIMEOUT);
});
