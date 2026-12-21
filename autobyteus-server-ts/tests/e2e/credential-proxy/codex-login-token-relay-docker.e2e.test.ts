/**
 * Codex on the relay node's ChatGPT login, on a relayed Docker node (autobyteus-19, DEC-006 a): a test-owned pair on
 * this computer. Value-free: no token, account ID, pass, credential or setup code is printed or stored.
 *
 * - Relay node: this worktree's BUILT server (`dist/app.js`), its own data root (database inside it) and throwaway HOME. Its
 *   `CODEX_HOME` is a throwaway folder whose `auth.json` is a symlink to this computer's Codex login
 *   (`~/.codex/auth.json`, TESTING.md "Test-only runtime CLI settings"): read only, per relayed call. The relay node's
 *   PATH holds no `codex`, so it never runs Codex itself (Codex would renew, and so rewrite, the login). Its owner turns
 *   the login-token switch (C2) on in the node's `.env` (the settings page refuses names with TOKEN, FU-003).
 * - Relayed node: a container from CODEX_RELAY_DOCKER_E2E_IMAGE (an image that runs this worktree's server package,
 *   TESTING.md "Docker server nodes"), bound to 127.0.0.1 on a free port, with fresh anonymous volumes, reached as the
 *   desktop app does (access code exchanged for an owner credential). It reaches the relay node at the node's Docker
 *   host alias `http://host.docker.internal:<port>` (`--add-host host.docker.internal:host-gateway`). On Linux that alias
 *   is the docker0 address, where a node bound to 127.0.0.1 does not listen, so the test forwards docker0:<port> to
 *   127.0.0.1:<port> (what Docker Desktop does by itself). The nodes pair in one click (`own`). The container's owner
 *   then sets C1 in the node's `.env` as docker-8001 has it (relay peer, `gemini` API-key relay, `claude_agent_sdk` on
 *   the login token, no `openai` relay) and restarts it.
 * - The container's Codex app-servers get `-c model_auto_compact_token_limit=20000` (CODEX_APP_SERVER_ARGS, TESTING.md
 *   "Forcing compaction early"), so a long input compacts.
 *
 * Cases (in order, one pair):
 * - CRD-01 (AC-001, AC-009, AC-004, REQ-002, QR-001, QR-003, SCN-001a): with C1 as docker-8001 (Codex not listed) Codex
 *   is signed out; the owner adds `codex_app_server` and restarts; Codex is signed in; a Codex agent run answers. The
 *   relay node's activity log has `openai`/`loginToken` lines from the container, all 200, with
 *   `POST /backend-api/codex/responses`, no `ps/` path and no `GET …/codex/responses` (a WebSocket attempt). In the
 *   container: every `auth.json` holds none of the login's values; no process has `OPENAI_API_KEY` or `CODEX_API_KEY`;
 *   the Codex app-server runs with `CODEX_HOME=<data>/codex-relay-home` (0700, `auth.json` 0600, placeholders, its
 *   access token not the login's) and the loopback HTTP relay in its arguments; no certificate or key file was added; a
 *   value scan of its files, volumes, process environments and logs finds none of the login's tokens; the relay node's
 *   logs and activity carry no token or account ID.
 * - CRD-02 (AC-002, REQ-007): the same run: a shell tool turn (the command's output in the run), a long input that
 *   crosses the compaction limit (`COMPACTION_STATUS` `compacted`), then a turn after the compaction.
 * - CRD-03 (AC-003, SCN-003): the relay node's login disappears (symlink removed): the next turn of the same run fails
 *   with "not signed in to Codex" shown in the run, with refusals and no 200 in the activity log; the login is back:
 *   the next turn answers; the relay node's owner sets C2 to `false` and restarts it: the next turn fails with the
 *   login-token-off text; C2 back to `true`.
 * - CRD-04 (AC-005 live): Claude on the login token and a native run on a Gemini model through the `gemini` API-key
 *   relay each answer. Needs AUTOBYTEUS_TEST_VAULT with `provider.anthropic.login-token` and
 *   `provider.google.ai-studio.api-key` for the relay node; skipped otherwise.
 * - CRD-05 (AC-005 routing, without those credentials): Claude's calls (its model listing, and a turn when it lists
 *   models) reach the relay node as `anthropic`/`loginToken` and are refused `RELAY_LOGIN_TOKEN_NOT_SET`; the Gemini model
 *   listing reaches it as `gemini`/`apiKey` (`RELAY_KEY_NOT_SET`). It shows the routing, not an answer; runs when CRD-04
 *   cannot.
 * - CRD-06 (AC-004): after all of it, the login file is unchanged (content and mtime) and still read through the symlink.
 *
 * Gate: RUN_CODEX_RELAY_DOCKER_E2E=1, Linux with Docker, a signed-in Codex on this computer (ChatGPT login), a built
 * server (`pnpm -C autobyteus-server-ts build`) and CODEX_RELAY_DOCKER_E2E_IMAGE, built from the repository root:
 *   docker buildx build -f autobyteus-server-ts/docker/Dockerfile.monorepo --target server-package \
 *     --platform linux/amd64 --load -t <package tag> .
 *   printf 'FROM <package tag> AS pkg\nFROM autobyteus/autobyteus-server:beta\nCOPY --from=pkg / /opt/autobyteus/server-package/\n' \
 *     > <dir>/Dockerfile && docker build -t <image tag> <dir>
 * It spends the Codex login's ChatGPT quota (about six turns, one with ~30K input tokens). Command (repository root,
 * about 10 minutes):
 *   env -i PATH="$PATH" HOME="$HOME" USER="$USER" LOGNAME="$LOGNAME" TMPDIR="${TMPDIR:-/tmp}" \
 *     RUN_CODEX_RELAY_DOCKER_E2E=1 CODEX_RELAY_DOCKER_E2E_IMAGE=<image tag> \
 *     pnpm -C autobyteus-server-ts exec vitest run tests/e2e/credential-proxy/codex-login-token-relay-docker.e2e.test.ts --no-watch
 * Add AUTOBYTEUS_TEST_VAULT=~/.autobyteus-test/vault for CRD-04. CODEX_RELAY_DOCKER_E2E_EVIDENCE_DIR (optional) keeps a
 * value-free JSON summary per case. The container is removed with its volumes, the relay node with its data.
 */
import { dockerNodeSystemLevel } from "../../support/docker-node-system-level.js";
import { execFile, spawn } from "node:child_process";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import WebSocket from "ws";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { openVerifiedTestVault } from "autobyteus-ts/secrets/vault/open-test-vault.js";
import { readSecretEntry } from "autobyteus-ts/secrets/vault/read-secret-entry.js";
import { secretId } from "autobyteus-ts/secrets/vault/secret-id.js";
import { attachOwnerCredential } from "../../../../test-support/node-access/owner-credential-attachment.mjs";
import { capturedTestVaultSetting } from "../../../../test-support/test-vault/test-vault-selection.js";
import {
  builtServerEntry,
  removeOwnedTestRuntime,
  startBuiltTestServer,
  testRuntimeRoot,
} from "../../../../test-support/live-e2e/test-runtime-bootstrap.mjs";
import { readAccessCode } from "../../../src/node-access/domain/access-code.js";
import { agentStreamFramesOf } from "../helpers/agent-stream-frames.js";
import { pairNodes } from "../helpers/pair-nodes.js";
import { sendE2eSendMessageCommand } from "../helpers/websocket-command-helpers.js";

type Json = Record<string, any>;
type Frame = { type: string; payload: Json };
type Relay = Awaited<ReturnType<typeof startBuiltTestServer>>;

const execFileAsync = promisify(execFile);
const GATE = process.env.RUN_CODEX_RELAY_DOCKER_E2E === "1";
const IMAGE = process.env.CODEX_RELAY_DOCKER_E2E_IMAGE?.trim() ?? "";
const EVIDENCE_DIR = process.env.CODEX_RELAY_DOCKER_E2E_EVIDENCE_DIR?.trim() || "";
const VAULT = capturedTestVaultSetting();
const LOGIN_FILE = path.join(os.homedir(), ".codex", "auth.json");
const level = dockerNodeSystemLevel();
const READY = GATE && Boolean(IMAGE) && process.platform === "linux" && fs.existsSync(LOGIN_FILE) && fs.existsSync(builtServerEntry);
const CONTAINER = `api19-codex-relay-${randomBytes(4).toString("hex")}`;
const SUFFIX = randomUUID().slice(0, 8);
const RUNTIME_ROOT = path.join(testRuntimeRoot, `codex-relay-docker-${SUFFIX}`);
const DATA = "/home/autobyteus/data";
const WORKSPACE = "/app/autobyteus-server-ts/workspace";
const RELAY_HOME = `${DATA}/codex-relay-home`;
const C1 = {
  peer: "AUTOBYTEUS_PROVIDER_RELAY_PEER",
  relays: "AUTOBYTEUS_PROVIDER_RELAYS",
  loginTokenRuntimes: "AUTOBYTEUS_PROVIDER_RELAY_LOGIN_TOKEN_RUNTIMES",
} as const;
const C2 = "AUTOBYTEUS_PROVIDER_RELAY_LOGIN_TOKENS";
const NOT_SIGNED_IN = "The relay node is not signed in to Codex: sign in to Codex on the relay node.";
const LOGIN_TOKENS_OFF = "The relay node's login-token setting is off";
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
const freePort = () => new Promise<number>((resolve, reject) => {
  const server = net.createServer();
  server.once("error", reject);
  server.listen(0, "127.0.0.1", () => { const port = (server.address() as net.AddressInfo).port; server.close(() => resolve(port)); });
});
const docker = async (...args: string[]) => (await execFileAsync("docker", args, { maxBuffer: 256 * 1024 * 1024 })).stdout;
const inContainer = async (script: string) => docker("exec", CONTAINER, "sh", "-c", script);
const evidence = (name: string, summary: Json) => {
  if (!EVIDENCE_DIR) return;
  fs.mkdirSync(EVIDENCE_DIR, { recursive: true });
  fs.writeFileSync(path.join(EVIDENCE_DIR, `${name}.json`), `${JSON.stringify(summary, null, 2)}\n`);
};
const sha256 = (buffer: Buffer) => createHash("sha256").update(buffer).digest("hex");

// ---- the login's values, in memory only, for the scans ------------------------------------------------------------
type Needle = { id: string; bytes: Buffer };
const tokenNeedles: Needle[] = [];
const accountNeedles: Needle[] = [];
const loadLoginNeedles = () => {
  const login = JSON.parse(fs.readFileSync(LOGIN_FILE, "utf8")) as { tokens?: Record<string, string> };
  for (const id of ["access_token", "refresh_token", "id_token"]) {
    const value = login.tokens?.[id];
    if (typeof value === "string" && value.length >= 16) tokenNeedles.push({ id, bytes: Buffer.from(value) });
  }
  const account = login.tokens?.account_id;
  if (typeof account === "string" && account.length >= 8) accountNeedles.push({ id: "account_id", bytes: Buffer.from(account) });
};
const hitsIn = (buffer: Buffer, needles: Needle[]) => [...new Set(needles.filter((n) => buffer.indexOf(n.bytes) !== -1).map((n) => n.id))];
/** Streams a command's stdout through the needles, keeping an overlap so a value split between chunks is found. */
const scanCommand = (args: string[], needles: Needle[]) => new Promise<{ hits: string[]; bytes: number }>((resolve, reject) => {
  const overlap = Math.max(...needles.map((n) => n.bytes.length)) - 1;
  const child = spawn("docker", args, { stdio: ["ignore", "pipe", "ignore"] });
  const found = new Set<string>();
  let tail = Buffer.alloc(0);
  let bytes = 0;
  child.stdout.on("data", (chunk: Buffer) => {
    bytes += chunk.length;
    const window = Buffer.concat([tail, chunk]);
    for (const id of hitsIn(window, needles)) found.add(id);
    tail = window.subarray(Math.max(0, window.length - overlap));
  });
  child.once("error", reject);
  child.once("close", () => resolve({ hits: [...found], bytes }));
});

// ---- the two nodes ---------------------------------------------------------------------------------------------------
let relay: Relay | null = null;
let relayUrl = "";
let relayNodeId = "";
let containerUrl = "";
let containerNodeId = "";
let detachContainer: (() => void) | null = null;
let forwarder: net.Server | null = null;
let temp = "";
let relayCodexHome = "";
let loginBefore: { sha: string; mtimeMs: number } | null = null;
let vaultHasAnswerCredentials = false;

const graphqlAt = (url: string) => async <T = Json>(query: string, variables: Json = {}): Promise<T> => {
  const body = await (await fetch(`${url}/graphql`, { method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ query, variables }) })).json() as { data?: T; errors?: Array<{ message: string }> };
  if (!body.data || body.errors?.length) throw new Error(`GraphQL: ${(body.errors ?? []).map((e) => e.message).join("; ").slice(0, 400)}`);
  return body.data;
};
const relayGql = <T = Json>(query: string, variables: Json = {}) => graphqlAt(relayUrl)<T>(query, variables);
const containerGql = <T = Json>(query: string, variables: Json = {}) => graphqlAt(containerUrl)<T>(query, variables);
/**
 * The owner's settings, as a node keeps them: its data folder's `.env`, read at start. The settings page cannot save
 * these two names (`TOKEN` makes a name sensitive there, FU-003), so their owners edit the file, as docker-8001's has it.
 */
const setRelayC2 = (on: boolean) => {
  const file = path.join(RUNTIME_ROOT, ".env");
  const kept = fs.existsSync(file) ? fs.readFileSync(file, "utf8").split("\n").filter((line) => line && !line.startsWith(`${C2}=`)) : [];
  fs.writeFileSync(file, `${[...kept, `${C2}=${on}`].join("\n")}\n`, { mode: 0o600 });
};
let relayEnvironment: Record<string, string> = {};
const startRelay = async (port?: number) => {
  relay = await startBuiltTestServer({ runtimeRoot: RUNTIME_ROOT, testVaultSetting: VAULT ?? undefined,
    environment: relayEnvironment, port });
  relayUrl = `http://127.0.0.1:${relay.port}`;
};
/** The relay node's owner changes C2 and restarts the node (same port, data and pairing). */
const restartRelayWithC2 = async (on: boolean) => {
  const port = relay!.port;
  await relay!.stop();
  setRelayC2(on);
  await startRelay(port);
};
const setContainerEnv = async (values: Record<string, string>) => {
  const drop = Object.keys(values).map((key) => `-e '/^${key}=/d'`).join(" ");
  const add = Object.entries(values).map(([key, value]) => `${key}=${value}`).join("\\n");
  await inContainer(`touch ${DATA}/.env && sed -i ${drop} ${DATA}/.env && printf '${add}\\n' >> ${DATA}/.env`);
};

const activity = (): Json[] => {
  const file = path.join(RUNTIME_ROOT, "provider-relays", "activity.jsonl");
  if (!fs.existsSync(file)) return [];
  return fs.readFileSync(file, "utf8").split("\n").filter(Boolean).map((line) => JSON.parse(line) as Json)
    .filter((line) => line.peerNodeId === containerNodeId);
};
const describeLine = (line: Json) => `${line.relayId}/${line.relayCredentialKind} ${line.method} ${line.path} -> ${line.status ?? line.error}`;

const containerHealthy = () => until(async () => (await fetch(`${containerUrl}/rest/health`)).ok, "the container node's health", 300_000);
const restartContainer = async () => {
  await docker("restart", "-t", "60", CONTAINER);
  await containerHealthy();
};
const runtimeStates = async (): Promise<Record<string, string>> => {
  await containerGql("mutation { checkAgentRuntimes }").catch(() => undefined);
  let states: Json[] = [];
  await until(async () => {
    states = (await containerGql<{ agentRuntimes: Json[] }>("{ agentRuntimes { runtimeKind installed account { state } } }")).agentRuntimes;
    return !states.some((r) => r.account?.state === "CHECKING");
  }, "runtime checks", 120_000);
  return Object.fromEntries(states.map((r) => [r.runtimeKind, r.installed ? r.account?.state : "NOT_INSTALLED"]));
};
const modelsOf = async (runtimeKind: string, providerId?: string): Promise<string[]> => {
  if (providerId) {
    return (await containerGql<{ ensureProviderModelCatalog: Json }>(
      "mutation($p:String!,$r:String){ensureProviderModelCatalog(providerId:$p,runtimeKind:$r){llmModels{modelIdentifier}}}",
      { p: providerId, r: runtimeKind })).ensureProviderModelCatalog.llmModels.map((m: Json) => m.modelIdentifier);
  }
  return (await containerGql<{ providerModelCatalogSnapshots: Json[] }>(
    "query($r:String){providerModelCatalogSnapshots(runtimeKind:$r){llmModels{modelIdentifier}}}", { r: runtimeKind }))
    .providerModelCatalogSnapshots.flatMap((s) => s.llmModels.map((m: Json) => m.modelIdentifier as string));
};
const createRun = async (runtimeKind: string, model: string) => {
  const definitionId = (await containerGql<{ createAgentDefinition: { id: string } }>(
    "mutation($i:CreateAgentDefinitionInput!){createAgentDefinition(input:$i){id}}",
    { i: { name: `codex-relay-${runtimeKind}-${randomUUID().slice(0, 6)}`, role: "assistant", description: "autobyteus-19 relay E2E",
      instructions: "You are a concise assistant. Follow the user's instructions exactly.", toolNames: [], skillNames: [] } })).createAgentDefinition.id;
  return (await containerGql<{ createAgentRun: { success: boolean; message: string; runId: string } }>(
    "mutation($i:CreateAgentRunInput!){createAgentRun(input:$i){success message runId}}",
    { i: { agentDefinitionId: definitionId, workspaceRootPath: WORKSPACE, llmModelIdentifier: model, llmConfig: null,
      autoExecuteTools: true, runtimeKind } })).createAgentRun;
};

type Turn = { ok: boolean; text: string; errors: string[]; frames: Frame[]; ms: number; lines: Json[] };
/** One user turn on the container's run, through its agent WebSocket, as the app sends it. */
const turn = async (runId: string, content: string, label: string, ms = 360_000): Promise<Turn> => {
  const frames: Frame[] = [];
  const before = activity().length;
  const socket = new WebSocket(`${containerUrl.replace(/^http/, "ws")}/ws/agent/${runId}`);
  socket.on("message", (raw: unknown) => {
    try {
      for (const frame of agentStreamFramesOf(JSON.parse(String(raw)) as never) as unknown as Frame[]) {
        if (typeof frame.type === "string") frames.push({ type: frame.type, payload: frame.payload && typeof frame.payload === "object" ? frame.payload : {} });
      }
    } catch { /* not a frame */ }
  });
  await new Promise<void>((resolve, reject) => { socket.once("open", () => resolve()); socket.once("error", reject); });
  await until(() => frames.some((f) => f.type === "CONNECTED"), `${label}: CONNECTED`, 120_000);
  const started = Date.now();
  const mark = frames.length;
  sendE2eSendMessageCommand(socket, { agent_run_id: runId, content });
  const fatal = (f: Frame) => f.type === "ERROR" && f.payload.error_effect !== "diagnostic";
  await until(() => frames.slice(mark).some((f) => f.type === "TURN_COMPLETED" || fatal(f)), `${label}: the turn ended`, ms);
  await wait(1500);
  socket.close();
  const mine = frames.slice(mark);
  return {
    ok: mine.some((f) => f.type === "TURN_COMPLETED") && !mine.some(fatal),
    text: mine.filter((f) => f.type === "SEGMENT_CONTENT").map((f) => String(f.payload.delta ?? "")).join(""),
    errors: mine.filter((f) => f.type === "ERROR").map((f) => `${f.payload.code ?? ""}: ${String(f.payload.message ?? "")}`.slice(0, 600)),
    frames: mine,
    ms: Date.now() - started,
    lines: activity().slice(before),
  };
};
/** A turn that must answer. ChatGPT's plan limit is the login owner's quota, not a product verdict: labelled ENVIRONMENT. */
const expectAnswered = (t: Turn, label: string) => {
  const limit = t.errors.find((e) => /usage limit/i.test(e));
  if (limit) throw new Error(`ENVIRONMENT (not a product verdict): ${label}: the relay node's ChatGPT plan is at its usage limit, forwarded through the relay: ${limit}`);
  expect(t.ok, `${label}: ${t.errors.join(" | ")}`).toBe(true);
};
const turnSummary = (t: Turn) => ({ ok: t.ok, ms: t.ms, text: t.text.slice(0, 400), errors: t.errors,
  frameTypes: [...new Set(t.frames.map((f) => f.type))], relayLines: t.lines.map(describeLine) });

const loginFileState = () => ({ sha: sha256(fs.readFileSync(LOGIN_FILE)), mtimeMs: fs.statSync(LOGIN_FILE).mtimeMs });
const loginLink = () => path.join(relayCodexHome, "auth.json");

beforeAll(async () => {
  if (!READY) return;
  loadLoginNeedles();
  loginBefore = loginFileState();
  if (VAULT) {
    const vault = await openVerifiedTestVault(VAULT);
    try {
      let found = 0;
      for (const id of ["provider.anthropic.login-token", "provider.google.ai-studio.api-key"]) {
        try { (await readSecretEntry(vault.store, vault.rootKey, vault.metadata, secretId(id))).revealToTrustedConsumer(); found += 1; } catch { /* missing */ }
      }
      vaultHasAnswerCredentials = found === 2;
    } finally { vault.close(); }
  }

  // Relay node: throwaway HOME and CODEX_HOME (the login by symlink), no `codex` on its PATH.
  temp = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "api19-codex-relay-")));
  const home = path.join(temp, "relay-home");
  relayCodexHome = path.join(temp, "relay-codex-home");
  fs.mkdirSync(path.join(home, "claude-config"), { recursive: true });
  fs.mkdirSync(relayCodexHome, { recursive: true });
  fs.symlinkSync(LOGIN_FILE, loginLink());
  const relayPath = (process.env.PATH ?? "").split(path.delimiter).filter((dir) => dir && !fs.existsSync(path.join(dir, "codex"))).join(path.delimiter);
  relayEnvironment = { HOME: home, CODEX_HOME: relayCodexHome, CLAUDE_CONFIG_DIR: path.join(home, "claude-config"), PATH: relayPath };
  // The relay node's owner turns the login-token switch (C2) on in the node's settings file (the settings page refuses
  // names with TOKEN as sensitive, FU-003), before the node starts.
  fs.mkdirSync(RUNTIME_ROOT, { recursive: true, mode: 0o700 });
  setRelayC2(true);
  await startRelay();
  relayNodeId = ((await (await fetch(`${relayUrl}/rest/remote-access/status`)).json()) as { nodeId: string }).nodeId;

  // docker0:<relay port> -> 127.0.0.1:<relay port>, so `host.docker.internal:<port>` reaches the relay node.
  const gateway = (JSON.parse(await docker("network", "inspect", "bridge", "--format", "{{json .IPAM.Config}}")) as Array<{ Gateway?: string }>)
    .find((c) => c.Gateway)?.Gateway;
  if (!gateway) throw new Error("No docker0 gateway address");
  forwarder = net.createServer((client) => {
    const upstream = net.connect(relay!.port, "127.0.0.1");
    client.pipe(upstream).pipe(client);
    client.on("error", () => upstream.destroy());
    upstream.on("error", () => client.destroy());
  });
  await new Promise<void>((resolve, reject) => { forwarder!.once("error", reject); forwarder!.listen(relay!.port, gateway, () => resolve()); });

  // Relayed node: a test-owned container, reached as the desktop app reaches a Docker node.
  const port = await freePort();
  containerUrl = `http://127.0.0.1:${port}`;
  await docker("run", "-d", "--name", CONTAINER, "--cap-add", "SYS_ADMIN", "--security-opt", "seccomp=unconfined",
    "-p", `127.0.0.1:${port}:8000`, "-e", `AUTOBYTEUS_SERVER_HOST=${containerUrl}`, "--add-host", "host.docker.internal:host-gateway",
    "-e", "CODEX_APP_SERVER_ARGS=app-server -c model_auto_compact_token_limit=20000",
    "-v", DATA, "-v", "/root", "-v", WORKSPACE, "-v", "/home/vncuser/.config/chromium", "-v", "/home/autobyteus/server-packages", ...level.mount(), IMAGE);
  await containerHealthy();
  const printed = await docker("exec", CONTAINER, "node", "/opt/autobyteus/server-package/dist/node-access-cli.js", "access-code",
    "--data-dir", DATA, "--address", new URL(containerUrl).host);
  const setupCode = readAccessCode(/Access code: (\S+)/.exec(printed)?.[1] ?? "")?.setupCode;
  if (!setupCode) throw new Error("The container node printed no access code");
  const exchange = await fetch(`${containerUrl}/rest/node-access/setup-exchanges`, { method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ setupCode, desktopName: "api19 relay E2E" }) });
  if (exchange.status !== 201) throw new Error(`Setup exchange: ${exchange.status}`);
  detachContainer = attachOwnerCredential(containerUrl, ((await exchange.json()) as { credential: string }).credential);
  containerNodeId = ((await (await fetch(`${containerUrl}/rest/remote-access/status`)).json()) as { nodeId: string }).nodeId;
}, 900_000);

afterAll(async () => {
  if (!READY) return;
  detachContainer?.();
  await execFileAsync("docker", ["rm", "-f", "-v", CONTAINER]).catch(() => undefined);
  level.dispose();
  if (forwarder) await new Promise<void>((resolve) => forwarder!.close(() => resolve()));
  if (relay) {
    await relay.stop().catch(() => undefined);
    await removeOwnedTestRuntime(relay.runtimeRoot).catch(() => undefined);
  }
  if (temp) fs.rmSync(temp, { recursive: true, force: true });
  for (const needle of [...tokenNeedles, ...accountNeedles]) needle.bytes.fill(0);
}, 120_000);

describe.skipIf(!READY)("Codex on the relay node's ChatGPT login, on a relayed Docker node (DEC-006 a)", () => {
  let codexRunId = "";
  let shellOutput = "";

  it("CRD-01: Codex not listed is signed out; listed, a Codex run answers through the relay node's login; the container holds no Codex credential", async () => {
    const summary: Json = { relayNodeId: relayNodeId.slice(0, 12), containerNodeId: containerNodeId.slice(0, 12) };
    try {
      // One-click pairing: the container grants, the relay node asks (both are this test's own nodes).
      const peer = await pairNodes({ granter: { gql: containerGql, address: containerUrl }, asker: { gql: relayGql, address: relayUrl },
        granterName: "relayed-docker", askerName: "relay-node" });
      const containerPeers = (await containerGql<{ peerNodes: Json[] }>("{ peerNodes { nodeId name address } }")).peerNodes;
      summary.pairing = { relaySeesContainerAt: peer.address, containerSeesRelayAt: containerPeers.find((p) => p.nodeId === relayNodeId)?.address ?? null };
      expect(summary.pairing.containerSeesRelayAt, "the container reaches the relay node").toBeTruthy();

      summary.relayC2 = fs.readFileSync(path.join(RUNTIME_ROOT, ".env"), "utf8").split("\n").filter((l) => l.startsWith(C2));

      // docker-8001's configuration today (its `.env`): Codex is not listed.
      await setContainerEnv({ [C1.peer]: relayNodeId, [C1.relays]: "gemini", [C1.loginTokenRuntimes]: "claude_agent_sdk" });
      await restartContainer();
      summary.statesBefore = await runtimeStates();
      expect(summary.statesBefore.codex_app_server, "Codex signed out while not listed").not.toBe("SIGNED_IN");

      // The owner lists Codex for the login token and restarts the node.
      await setContainerEnv({ [C1.loginTokenRuntimes]: "claude_agent_sdk,codex_app_server" });
      summary.c1After = (await inContainer(`grep -E '^AUTOBYTEUS_PROVIDER_RELAY(S|_LOGIN_TOKEN_RUNTIMES)=' ${DATA}/.env`)).trim().split("\n");
      summary.c1PeerSet = (await inContainer(`grep -c '^${C1.peer}=' ${DATA}/.env`)).trim();
      await restartContainer();
      summary.statesAfter = await runtimeStates();
      expect(summary.statesAfter.codex_app_server).toBe("SIGNED_IN");

      const models = await modelsOf("codex_app_server");
      summary.codexModels = models;
      // TESTING.md "Live Codex model": gpt-6.1-terra.
      const model = models.find((m) => m === "gpt-6.1-terra") ?? models.find((m) => /terra/i.test(m)) ?? models[0];
      expect(model, "the relayed Codex lists models").toBeTruthy();
      summary.model = model;
      const created = await createRun("codex_app_server", model!);
      expect(created.success, created.message).toBe(true);
      codexRunId = created.runId;

      const first = await turn(codexRunId, "Reply with exactly this text and nothing else: RELAY19-DOCKER-OK", "CRD-01 turn 1");
      summary.turn1 = turnSummary(first);
      summary.turn1PromptTokens = first.frames.filter((f) => f.type === "TOKEN_USAGE_UPDATED").map((f) => f.payload.latest_prompt_tokens ?? null);
      expectAnswered(first, "CRD-01 turn 1");
      expect(first.text).toContain("RELAY19-DOCKER-OK");

      // The relay node's activity for this peer: Codex's calls on the login token, all forwarded with 200.
      const lines = activity();
      summary.activity = { count: lines.length, distinct: [...new Set(lines.map(describeLine))].sort() };
      expect(lines.length).toBeGreaterThan(0);
      expect(lines.every((l) => l.relayId === "openai" && l.relayCredentialKind === "loginToken" && l.status === 200), summary.activity.distinct.join("\n")).toBe(true);
      expect(lines.some((l) => l.method === "POST" && l.path === "/backend-api/codex/responses")).toBe(true);
      expect(lines.some((l) => String(l.path).includes("/ps/"))).toBe(false);
      expect(lines.some((l) => l.method === "GET" && l.path === "/backend-api/codex/responses"), "no WebSocket attempt").toBe(false);

      // Inside the container.
      // Every file system, the data and home volumes included (they are mounts, which `-xdev` would skip).
      const authFiles = (await inContainer("find / \\( -path /proc -o -path /sys -o -path /dev \\) -prune -o -name auth.json -type f -print 2>/dev/null || true"))
        .trim().split("\n").filter(Boolean);
      summary.authFiles = [];
      for (const file of authFiles) {
        const content = Buffer.from(await docker("exec", CONTAINER, "cat", file), "utf8");
        summary.authFiles.push({ file, tokenHits: hitsIn(content, tokenNeedles), accountHits: hitsIn(content, accountNeedles) });
        content.fill(0);
      }
      expect(summary.authFiles.map((f: Json) => f.file)).toContain(`${RELAY_HOME}/auth.json`);
      expect(summary.authFiles.flatMap((f: Json) => [...f.tokenHits, ...f.accountHits])).toEqual([]);
      const placeholder = JSON.parse(await docker("exec", CONTAINER, "cat", `${RELAY_HOME}/auth.json`)) as Json;
      summary.placeholder = { auth_mode: placeholder.auth_mode, OPENAI_API_KEY: placeholder.OPENAI_API_KEY, account_id: placeholder.tokens?.account_id,
        refresh_token: placeholder.tokens?.refresh_token, last_refresh: placeholder.last_refresh, keys: Object.keys(placeholder.tokens ?? {}).sort(),
        accessTokenIsLogin: tokenNeedles.some((n) => n.id === "access_token" && n.bytes.equals(Buffer.from(String(placeholder.tokens?.access_token)))) };
      placeholder.tokens.access_token = "";
      expect(summary.placeholder).toMatchObject({ auth_mode: "chatgpt", OPENAI_API_KEY: null, account_id: "autobyteus-relay",
        refresh_token: "autobyteus-relay", last_refresh: "2099-01-01T00:00:00Z", accessTokenIsLogin: false });
      summary.modes = (await inContainer(`stat -c '%a %n' ${RELAY_HOME} ${RELAY_HOME}/auth.json`)).trim().split("\n");
      expect(summary.modes).toEqual([`700 ${RELAY_HOME}`, `600 ${RELAY_HOME}/auth.json`]);
      summary.keyVariables = (await inContainer("for p in /proc/[0-9]*; do tr '\\0' '\\n' < $p/environ 2>/dev/null | grep -E '^(OPENAI_API_KEY|CODEX_API_KEY)=' | cut -d= -f1; done | sort | uniq -c")).trim();
      expect(summary.keyVariables).toBe("");
      const appServers = (await inContainer("for p in /proc/[0-9]*; do c=$(tr '\\0' ' ' < $p/cmdline 2>/dev/null); case \"$c\" in *app-server*) echo \"$(tr '\\0' '\\n' < $p/environ 2>/dev/null | grep '^CODEX_HOME=') :: $c\";; esac; done"))
        .trim().split("\n").filter((l) => l.includes("model_provider"));
      summary.appServers = appServers.map((l) => l.replace(/[A-Za-z0-9_\-.]{48,}/g, "<long>"));
      expect(appServers.length).toBeGreaterThan(0);
      for (const line of appServers) {
        expect(line).toContain(`CODEX_HOME=${RELAY_HOME}`);
        expect(line).toMatch(/base_url="http:\/\/127\.0\.0\.1:\d+\/relay\/openai\/backend-api\/codex"/);
        expect(line).toMatch(/chatgpt_base_url="http:\/\/127\.0\.0\.1:\d+\/relay\/openai\/backend-api\/"/);
        expect(line).toContain("supports_websockets=false");
        expect(line).not.toMatch(/https:/);
      }
      summary.addedKeyOrCertificateFiles = (await docker("diff", CONTAINER)).split("\n")
        .filter((l) => /^A /.test(l) && /\.(pem|crt|cer|key|p12)$/i.test(l));
      expect(summary.addedKeyOrCertificateFiles).toEqual([]);
      // Value scans: the container's files (changed paths and volumes), every process environment and command line, its logs.
      summary.scans = {
        files: await scanCommand(["exec", CONTAINER, "sh", "-c",
          `find ${DATA} /root ${WORKSPACE} /tmp /home/autobyteus/server-packages -xdev -type f -size -100M -print0 2>/dev/null | xargs -0 cat 2>/dev/null`], tokenNeedles),
        processes: await scanCommand(["exec", CONTAINER, "sh", "-c", "cat /proc/[0-9]*/environ /proc/[0-9]*/cmdline 2>/dev/null"], tokenNeedles),
        containerLogs: await scanCommand(["logs", CONTAINER], [...tokenNeedles, ...accountNeedles]),
      };
      const relayLog = Buffer.from(relay!.output());
      const activityFile = fs.readFileSync(path.join(RUNTIME_ROOT, "provider-relays", "activity.jsonl"));
      summary.relaySide = { relayNodeLogHits: hitsIn(relayLog, [...tokenNeedles, ...accountNeedles]), activityHits: hitsIn(activityFile, [...tokenNeedles, ...accountNeedles]),
        activityKeys: [...new Set(activity().flatMap((l) => Object.keys(l)))].sort() };
      expect(summary.scans.files.hits).toEqual([]);
      expect(summary.scans.processes.hits).toEqual([]);
      expect(summary.scans.containerLogs.hits).toEqual([]);
      expect(summary.relaySide.relayNodeLogHits).toEqual([]);
      expect(summary.relaySide.activityHits).toEqual([]);
      // Account-ID appearances outside auth.json and logs are recorded, not failed (Codex may cache its account list; N-5).
      summary.accountIdInContainerFiles = (await scanCommand(["exec", CONTAINER, "sh", "-c",
        `find ${DATA} /root ${WORKSPACE} /tmp -xdev -type f -size -100M -print0 2>/dev/null | xargs -0 cat 2>/dev/null`], accountNeedles)).hits;
    } finally {
      evidence("CRD-01", summary);
    }
  }, CASE_TIMEOUT);

  it("CRD-02: the same run takes a shell tool call, compacts a long conversation and answers after it", async () => {
    expect(codexRunId, "CRD-01 created the run").toBeTruthy();
    const summary: Json = {};
    try {
      const shell = await turn(codexRunId, "Use your shell tool to run exactly this command: echo relay19-shell-$((6*7)) . Then reply with only the command's output.", "CRD-02 shell");
      const tools = shell.frames.filter((f) => f.type.startsWith("TOOL_"));
      summary.shell = { ...turnSummary(shell), toolFrames: tools.map((f) => f.type),
        toolOutputHasValue: tools.some((f) => JSON.stringify(f.payload).includes("relay19-shell-42")) };
      expectAnswered(shell, "CRD-02 shell");
      expect(tools.some((f) => f.type === "TOOL_EXECUTION_SUCCEEDED")).toBe(true);
      expect(summary.shell.toolOutputHasValue).toBe(true);
      expect(shell.text).toContain("relay19-shell-42");
      shellOutput = "relay19-shell-42";

      const dump = `Data dump for later. Do not analyze it. Reply with exactly: OK DUMP\n${Array.from({ length: 1100 }, (_, i) =>
        `Record ${i}: the quick brown fox ${i * 7} jumps over lazy dog ${i * 13}; checksum ${(i * 2654435761) % 1000003}.`).join("\n")}`;
      const long = await turn(codexRunId, dump, "CRD-02 long input");
      summary.long = turnSummary(long);
      expectAnswered(long, "CRD-02 long input");
      const after = await turn(codexRunId, "What exactly did the shell command print earlier in this conversation? Reply with only that text.", "CRD-02 after compaction");
      summary.after = turnSummary(after);
      const compactions = [...long.frames, ...after.frames].filter((f) => f.type === "COMPACTION_STATUS").map((f) => f.payload.status);
      summary.compactionStatuses = compactions;
      summary.recalledShellOutput = after.text.includes(shellOutput);
      summary.promptTokens = [...long.frames, ...after.frames].filter((f) => f.type === "TOKEN_USAGE_UPDATED")
        .map((f) => ({ call: f.payload.reports_model_call, prompt: f.payload.latest_prompt_tokens }));
      expect(compactions).toContain("compacted");
      expectAnswered(after, "CRD-02 after compaction");
      expect(after.text.trim().length).toBeGreaterThan(0);
      const lines = [...shell.lines, ...long.lines, ...after.lines];
      expect(lines.every((l) => l.relayId === "openai" && l.relayCredentialKind === "loginToken" && l.status === 200), lines.map(describeLine).join("\n")).toBe(true);
    } finally {
      evidence("CRD-02", summary);
    }
  }, CASE_TIMEOUT);

  it("CRD-03: the relay node's refusals reach the owner in the run (login missing, then back; C2 off), and nothing is forwarded", async () => {
    expect(codexRunId, "CRD-01 created the run").toBeTruthy();
    const summary: Json = {};
    try {
      fs.rmSync(loginLink());
      const missing = await turn(codexRunId, "Reply with exactly: RELAY19-MISSING", "CRD-03 login missing");
      summary.missing = turnSummary(missing);
      expect(missing.ok).toBe(false);
      expect(missing.errors.join(" | ")).toContain(NOT_SIGNED_IN);
      expect(missing.lines.length).toBeGreaterThan(0);
      expect(missing.lines.some((l) => l.status === 200)).toBe(false);
      expect(missing.lines.some((l) => l.error === "RELAY_LOGIN_TOKEN_NOT_SET")).toBe(true);

      fs.symlinkSync(LOGIN_FILE, loginLink());
      const back = await turn(codexRunId, "Reply with exactly this text and nothing else: RELAY19-BACK", "CRD-03 login back");
      summary.back = turnSummary(back);
      expectAnswered(back, "CRD-03 login back");
      expect(back.text).toContain("RELAY19-BACK");

      await restartRelayWithC2(false);
      const off = await turn(codexRunId, "Reply with exactly: RELAY19-OFF", "CRD-03 C2 off");
      summary.off = turnSummary(off);
      expect(off.ok).toBe(false);
      expect(off.errors.join(" | ")).toContain(LOGIN_TOKENS_OFF);
      expect(off.lines.some((l) => l.status === 200)).toBe(false);
      expect(off.lines.some((l) => l.error === "RELAY_LOGIN_TOKENS_OFF")).toBe(true);
    } finally {
      if (relay && fs.readFileSync(path.join(RUNTIME_ROOT, ".env"), "utf8").includes(`${C2}=false`)) {
        summary.c2On = await restartRelayWithC2(true).then(() => "restarted with C2 true").catch((error) => String(error));
      }
      if (!fs.existsSync(loginLink())) fs.symlinkSync(LOGIN_FILE, loginLink());
      evidence("CRD-03", summary);
    }
  }, CASE_TIMEOUT);

  it("CRD-04 / CRD-05: Claude on the login token and Gemini on the API-key relay (answers with the test vault's credentials, else the routing)", async () => {
    const summary: Json = { mode: vaultHasAnswerCredentials ? "answers (CRD-04)" : "routing only (CRD-05): no test vault with both credentials" };
    try {
      // Claude Agent SDK on the login token: its model listing already goes through the relay.
      const beforeClaude = activity().length;
      let claudeModels: string[] = [];
      try { claudeModels = await modelsOf("claude_agent_sdk"); } catch (error) { summary.claudeCatalogError = String(error).slice(0, 300); }
      summary.claudeCatalogLines = activity().slice(beforeClaude).map(describeLine);
      const claudeModel = claudeModels.find((m) => /haiku/i.test(m)) ?? claudeModels[0];
      summary.claudeModel = claudeModel ?? null;
      let claude: Turn | null = null;
      if (claudeModel) {
        const claudeRun = await createRun("claude_agent_sdk", claudeModel);
        expect(claudeRun.success, claudeRun.message).toBe(true);
        claude = await turn(claudeRun.runId, "Reply with exactly: RELAY19-CLAUDE", "Claude");
        summary.claude = turnSummary(claude);
      }
      const claudeLines = activity().slice(beforeClaude);
      expect(claudeLines.length).toBeGreaterThan(0);
      expect(claudeLines.every((l) => l.relayId === "anthropic" && l.relayCredentialKind === "loginToken"), claudeLines.map(describeLine).join("\n")).toBe(true);

      // Native (AutoByteus) on a Gemini model through the `gemini` API-key relay.
      const before = activity().length;
      let geminiModels: string[] = [];
      try { geminiModels = await modelsOf("autobyteus", "GEMINI"); } catch (error) { summary.geminiCatalogError = String(error).slice(0, 300); }
      summary.geminiModels = geminiModels.slice(0, 10);
      summary.geminiCatalogLines = activity().slice(before).map(describeLine);

      // A native run on a Gemini model: its turn goes through the `gemini` API-key relay.
      const geminiModel = geminiModels.find((m) => /flash/i.test(m)) ?? geminiModels[0];
      expect(geminiModel, "Gemini lists models").toBeTruthy();
      const geminiRun = await createRun("autobyteus", geminiModel!);
      expect(geminiRun.success, geminiRun.message).toBe(true);
      const gemini = await turn(geminiRun.runId, "Reply with exactly: RELAY19-GEMINI", "Gemini");
      summary.gemini = turnSummary(gemini);
      const geminiLines = activity().slice(before);
      expect(geminiLines.length).toBeGreaterThan(0);
      expect(geminiLines.every((l) => l.relayId === "gemini" && l.relayCredentialKind === "apiKey"), geminiLines.map(describeLine).join("\n")).toBe(true);

      if (vaultHasAnswerCredentials) {
        expect(claude?.ok, claude?.errors.join(" | ")).toBe(true);
        expect(claudeLines.some((l) => l.status === 200)).toBe(true);
        expect(gemini.ok, gemini.errors.join(" | ")).toBe(true);
        expect(geminiLines.some((l) => l.status === 200)).toBe(true);
      } else {
        expect(claude?.ok ?? false).toBe(false);
        expect(claudeLines.some((l) => l.error === "RELAY_LOGIN_TOKEN_NOT_SET")).toBe(true);
        expect(claudeLines.some((l) => l.status === 200)).toBe(false);
        // The native runtime shows a provider refusal as an ERROR frame and still completes its turn.
        expect(gemini.errors.join(" | ")).toContain("RELAY_KEY_NOT_SET");
        expect(gemini.text).not.toContain("RELAY19-GEMINI");
        expect(geminiLines.some((l) => l.error === "RELAY_KEY_NOT_SET")).toBe(true);
        expect(geminiLines.some((l) => l.status === 200)).toBe(false);
      }
    } finally {
      evidence(vaultHasAnswerCredentials ? "CRD-04" : "CRD-05", summary);
    }
  }, CASE_TIMEOUT);

  it("CRD-06 (AC-004): after every relayed call, the relay node's Codex login file is unchanged (content and mtime)", () => {
    const after = loginFileState();
    const summary = { unchanged: after.sha === loginBefore!.sha && after.mtimeMs === loginBefore!.mtimeMs, stillSymlink: fs.lstatSync(loginLink()).isSymbolicLink(),
      relayedCallsSeen: activity().length };
    evidence("CRD-06", summary);
    expect(summary.relayedCallsSeen).toBeGreaterThan(0);
    expect(summary.stillSymlink).toBe(true);
    // The user's own Codex may renew this file during the run; that would show here and is not AutoByteus's write.
    expect(summary.unchanged, "the login file changed: check whether the user's own Codex renewed it during the run").toBe(true);
  });
});
