import fs from "node:fs/promises";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { once } from "node:events";
import { randomUUID } from "node:crypto";
import { createServer, type Server } from "node:http";
import { spawn, type ChildProcess } from "node:child_process";
import WebSocket from "ws";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { sendE2eSendMessageCommand } from "../helpers/websocket-command-helpers.js";
import { builtServerLaunchEnvironment } from "../helpers/built-server-launch-credential.js";

// The person's picture on the BUILT server (autobyteus-674: REQ-001, REQ-005, REQ-006; AC-001, AC-004). The server is
// `dist/app.js` as a child process on a synthesized data root with a private HOME and database. Only the model is
// scripted: a test-owned HTTP endpoint answers LM Studio's model list and chat completions (`LMSTUDIO_HOSTS=<origin>`),
// so the real native agent, its prompt, its memory recording and its work journal run.
//   PA-E2E-001 round trip (AC-001): a PNG uploaded through `/rest/upload-file`, saved with `setPersonAvatar`, read back by
//              `personProfile`, kept in `<data root>/person-profile.json` and served by `/rest/files/…` with its bytes; a
//              value is trimmed; a definition-avatar address and `''` clear it (the file keeps `{}`); a restart keeps it.
//   PA-E2E-002 privacy (AC-004): with a picture set, an agent run's turn completes, and its address is in no chat request
//              the model received, in no frame of the run's stream, and in no file of the run's memory (traces, metadata,
//              work journal); only `person-profile.json` names it under the data root (the media file and logs aside).
// Prerequisite: pnpm -C autobyteus-server-ts build (current dist). Run:
//   env -i PATH="$PATH" HOME="$(cd "$(mktemp -d)" && pwd -P)" TMPDIR="$TMPDIR" \
//     pnpm -C autobyteus-server-ts exec vitest run tests/e2e/person-profile/person-avatar-built-server.e2e.test.ts --no-watch
// Optional: PERSON_AVATAR_E2E_EVIDENCE_DIR=<dir> keeps a JSON receipt (addresses, file contents, scan counts).

const ENABLED = existsSync(path.resolve("dist/app.js"));
const EVIDENCE_DIR = process.env.PERSON_AVATAR_E2E_EVIDENCE_DIR?.trim() || "";
const NATIVE = "autobyteus";
const NATIVE_KEY = "pa-native";
/** A synthetic 2×2 PNG (no person). */
const PNG = Buffer.from(
  "89504e470d0a1a0a0000000d4948445200000002000000020802000000fdd49a730000001649444154789c63f8cfc0f09f8181e13f03c3ff0c0c0c00" +
  "2bfc05fb7c3bb0a30000000049454e44ae426082", "hex");

type Json = Record<string, any>;
type Wire = { type: string; payload: Json };
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const until = async (check: () => boolean | Promise<boolean>, label: string, ms = 60_000) => {
  const deadline = Date.now() + ms;
  while (Date.now() < deadline) { if (await check()) return; await wait(100); }
  throw new Error(`Timed out: ${label}`);
};
/** Every file under `dir`, recursively (a missing folder is empty). */
const filesUnder = (dir: string): string[] => {
  const found: string[] = [];
  const walk = (current: string) => {
    let names: string[] = [];
    try { names = readdirSync(current); } catch { return; }
    for (const name of names) {
      const full = path.join(current, name);
      if (statSync(full).isDirectory()) walk(full); else found.push(full);
    }
  };
  walk(dir);
  return found;
};

/** A stand-in for LM Studio: model list on GET, a streamed chat completion on POST; it records every request body. */
const startFakeLmStudio = async () => {
  const requests: string[] = [];
  const server: Server = createServer(async (req, res) => {
    if (req.method === "GET") {
      res.setHeader("content-type", "application/json");
      res.end(JSON.stringify({ models: [{ key: NATIVE_KEY, max_context_length: 32768, loaded_instances: [{ config: { context_length: 32768 } }] }] }));
      return;
    }
    let raw = "";
    for await (const chunk of req) raw += chunk;
    requests.push(raw);
    const body = JSON.parse(raw) as Json;
    const chunk = (delta: Json, finish: string | null) => ({ id: `pa-${requests.length}`, object: "chat.completion.chunk", created: 1, model: body.model, choices: [{ index: 0, delta, finish_reason: finish }] });
    res.writeHead(200, { "content-type": "text/event-stream" });
    res.end(`data: ${JSON.stringify(chunk({ role: "assistant", content: "Noted, here is the plan." }, null))}\n\ndata: ${JSON.stringify(chunk({}, "stop"))}\n\ndata: [DONE]\n\n`);
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const origin = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
  return { origin, requests, close: () => { server.closeAllConnections(); return new Promise<void>((resolve) => server.close(() => resolve())); } };
};

describe.runIf(ENABLED)("the person's picture on the built server (autobyteus-674)", () => {
  let root = "";
  let child: ChildProcess;
  let origin = "";
  let logs = "";
  let lm: Awaited<ReturnType<typeof startFakeLmStudio>>;
  let nativeModel = "";
  let serverEnv: NodeJS.ProcessEnv = {};
  const runIds: string[] = [];
  const receipt: Json = {};
  const profileFile = () => path.join(root, "person-profile.json");

  const gql = async <T = any>(query: string, variables?: Record<string, unknown>): Promise<T> => {
    const response = await fetch(`${origin}/graphql`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ query, variables }) });
    const body = await response.json() as { data?: T; errors?: unknown[] };
    if (!response.ok || !body.data || body.errors?.length) throw new Error(JSON.stringify(body.errors ?? body));
    return body.data;
  };
  const PROFILE = "query { personProfile { avatarUrl } }";
  const SET = "mutation($avatarUrl: String) { setPersonAvatar(avatarUrl: $avatarUrl) { avatarUrl } }";
  const profile = async () => (await gql<{ personProfile: { avatarUrl: string | null } }>(PROFILE)).personProfile.avatarUrl;
  const setAvatar = async (avatarUrl: string | null) => (await gql<{ setPersonAvatar: { avatarUrl: string | null } }>(SET, { avatarUrl })).setPersonAvatar.avatarUrl;
  const upload = async () => {
    const form = new FormData();
    form.append("file", new Blob([PNG], { type: "image/png" }), "me.png");
    const response = await fetch(`${origin}/rest/upload-file`, { method: "POST", body: form });
    expect(response.status).toBe(200);
    return (await response.json() as { fileUrl: string }).fileUrl;
  };

  const launchServer = async () => {
    logs = "";
    child = spawn(process.execPath, [path.resolve("dist/app.js"), "--data-dir", root, "--host", "127.0.0.1", "--port", "0"], { env: { ...serverEnv, ...builtServerLaunchEnvironment() }, stdio: ["ignore", "pipe", "pipe"] });
    child.stdout!.on("data", (data: Buffer) => { logs += data.toString(); });
    child.stderr!.on("data", (data: Buffer) => { logs += data.toString(); });
    await until(() => {
      if (child.exitCode !== null) throw new Error(`server exited: ${logs.slice(-3000)}`);
      return logs.includes("Server listening on 127.0.0.1:0");
    }, "server ready", 90_000);
    origin = [...logs.matchAll(/Server listening at (http:\/\/127\.0\.0\.1:\d+)/g)].at(-1)![1]!;
    // The LM Studio provider is loaded on demand: ask for it, as the Settings page does.
    await gql("mutation($providerId: String!, $runtimeKind: String) { reloadProviderModelCatalog(providerId: $providerId, runtimeKind: $runtimeKind) { llmModels { modelIdentifier } } }", { providerId: "LMSTUDIO", runtimeKind: NATIVE });
  };
  const stopServer = async () => {
    if (child.exitCode !== null) return;
    const exited = once(child, "exit");
    child.kill("SIGTERM");
    const force = setTimeout(() => child.kill("SIGKILL"), 15_000);
    try { await exited; } finally { clearTimeout(force); }
  };

  beforeAll(async () => {
    root = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), "person-avatar-")));
    await fs.mkdir(path.join(root, "home"));
    await fs.writeFile(path.join(root, ".env"), "APP_ENV=test\nAUTOBYTEUS_SERVER_HOST=http://127.0.0.1:8000\n");
    lm = await startFakeLmStudio();
    serverEnv = Object.fromEntries(["PATH", "USER", "LANG", "LC_ALL", "TMPDIR", "SHELL", "TERM"].flatMap((key) => process.env[key] === undefined ? [] : [[key, process.env[key]]]));
    Object.assign(serverEnv, { HOME: path.join(root, "home"), DATABASE_URL: `file:${path.join(root, "db", "production.db")}`, AUTOBYTEUS_AGENT_PACKAGE_ROOTS: "", LMSTUDIO_HOSTS: lm.origin });
    await launchServer();
    const models = (await gql<{ providerModelCatalogSnapshots: Array<{ llmModels: Array<{ modelIdentifier: string }> }> }>(
      "query($runtimeKind: String) { providerModelCatalogSnapshots(runtimeKind: $runtimeKind) { llmModels { modelIdentifier } } }", { runtimeKind: NATIVE }))
      .providerModelCatalogSnapshots.flatMap((snapshot) => snapshot.llmModels.map((model) => model.modelIdentifier));
    nativeModel = models.find((id) => id.startsWith(`${NATIVE_KEY}:`)) ?? "";
    expect(nativeModel, `native models: ${models.join(", ")}`).not.toBe("");
  }, 180_000);

  afterAll(async () => {
    if (child && child.exitCode === null) {
      for (const runId of runIds) await gql("mutation($id: String!) { terminateAgentRun(agentRunId: $id) { success } }", { id: runId }).catch(() => undefined);
      await stopServer();
    }
    if (lm) await lm.close();
    if (EVIDENCE_DIR) {
      await fs.mkdir(EVIDENCE_DIR, { recursive: true });
      const text = JSON.stringify(receipt, null, 2).split(root).join("<data-root>");
      await fs.writeFile(path.join(EVIDENCE_DIR, "person-avatar-built-server.json"), `${text}\n`);
    }
    if (root) await fs.rm(root, { recursive: true, force: true });
  }, 60_000);

  it("PA-E2E-001: an uploaded picture is saved, read back, kept in person-profile.json, served with its bytes and kept over a restart; '' and a definition-avatar address clear it", async () => {
    expect(await profile(), "no picture on a new node").toBeNull();
    expect(existsSync(profileFile()), "nothing is written before a save").toBe(false);

    const address = await upload();
    expect(address).toMatch(/^\/rest\/files\/images\/[0-9a-f-]+\.png$/);
    expect(await setAvatar(`  ${address}  `), "a value is trimmed").toBe(address);
    expect(await profile()).toBe(address);
    expect(JSON.parse(readFileSync(profileFile(), "utf8"))).toEqual({ avatarUrl: address });
    expect(readdirSync(root).filter((name) => name.startsWith("person-profile") && name !== "person-profile.json"), "no temporary file").toEqual([]);
    const served = await fetch(`${origin}${address}`);
    expect(served.status).toBe(200);
    expect(Buffer.from(await served.arrayBuffer()).equals(PNG), "the picture's bytes").toBe(true);
    receipt.roundTrip = { address, file: JSON.parse(readFileSync(profileFile(), "utf8")), servedStatus: served.status, servedType: served.headers.get("content-type") };

    await stopServer(); await launchServer();
    expect(await profile(), "a restart keeps the picture").toBe(address);

    expect(await setAvatar("/rest/definition-avatars/agent/writer?v=1"), "a definition's picture is never the person's").toBeNull();
    expect(JSON.parse(readFileSync(profileFile(), "utf8"))).toEqual({});
    expect(await setAvatar(address)).toBe(address);
    expect(await setAvatar(""), "'' removes it").toBeNull();
    expect(await profile()).toBeNull();
    expect(JSON.parse(readFileSync(profileFile(), "utf8"))).toEqual({});
    expect(await setAvatar(address)).toBe(address);
    expect(await setAvatar(null), "null removes it").toBeNull();
  }, 240_000);

  it("PA-E2E-002: with a picture set, an agent's turn never carries its address: not to the model, not on the stream, not in the run's memory or work journal", async () => {
    const address = await upload();
    expect(await setAvatar(address)).toBe(address);
    const fileName = path.basename(address);

    const agentDefinitionId = (await gql<{ createAgentDefinition: { id: string } }>(
      "mutation($input: CreateAgentDefinitionInput!) { createAgentDefinition(input: $input) { id } }",
      { input: { name: `pa writer ${randomUUID().slice(0, 6)}`, role: "assistant", description: "person avatar privacy E2E", instructions: "Reply briefly.", category: "person-avatar-e2e", toolNames: [] } })).createAgentDefinition.id;
    const workspace = path.join(root, "workspace");
    await fs.mkdir(workspace, { recursive: true });
    const created = (await gql<{ createAgentRun: { success: boolean; message: string; runId: string | null } }>(
      "mutation($input: CreateAgentRunInput!) { createAgentRun(input: $input) { success message runId } }",
      { input: { agentDefinitionId, workspaceRootPath: workspace, llmModelIdentifier: nativeModel, llmConfig: null, autoExecuteTools: true, runtimeKind: NATIVE } })).createAgentRun;
    expect(created.success, created.message).toBe(true);
    const runId = created.runId!;
    runIds.push(runId);

    const frames: Wire[] = [];
    const rawFrames: string[] = [];
    const socket = new WebSocket(`ws://127.0.0.1:${new URL(origin).port}/ws/agent/${runId}`);
    socket.on("message", (raw: unknown) => {
      rawFrames.push(String(raw));
      try { const parsed = JSON.parse(String(raw)) as Wire; if (typeof parsed.type === "string") frames.push(parsed); } catch { /* diagnostic rows only */ }
    });
    await new Promise<void>((resolve, reject) => { socket.once("open", () => resolve()); socket.once("error", reject); });
    await until(() => frames.some((frame) => frame.type === "CONNECTED"), "CONNECTED", 120_000);
    const before = lm.requests.length;
    sendE2eSendMessageCommand(socket, { agent_run_id: runId, content: "PA-TURN: please draft the plan." });
    await until(() => frames.some((frame) => frame.type === "TURN_COMPLETED" || frame.type === "ERROR"), "turn end", 120_000);
    expect(frames.filter((frame) => frame.type === "ERROR").map((frame) => frame.payload)).toEqual([]);
    await wait(1500);
    socket.close();

    const turnRequests = lm.requests.slice(before);
    expect(turnRequests.length, "the model received the turn").toBeGreaterThan(0);
    expect(turnRequests.some((request) => request.includes("PA-TURN: please draft the plan.")), "the user's text reached the model").toBe(true);
    const memoryDir = path.join(root, "memory");
    const memoryFiles = filesUnder(memoryDir).filter((file) => file.includes(runId));
    expect(memoryFiles.some((file) => file.endsWith("raw_traces_active.jsonl")), "the run recorded its turn").toBe(true);
    const memoryText = memoryFiles.map((file) => readFileSync(file, "utf8"));
    expect(memoryText.join("\n")).toContain("PA-TURN: please draft the plan.");

    const holding = (texts: readonly string[]) => texts.filter((text) => text.includes(fileName) || text.includes(address)).length;
    expect(holding(turnRequests), "chat requests holding the picture's address").toBe(0);
    expect(holding(rawFrames), "stream frames holding the picture's address").toBe(0);
    expect(holding(memoryText), "memory files holding the picture's address").toBe(0);
    // Under the whole data root only the profile names it (the uploaded media file and the server's logs aside).
    const mediaRoot = path.join(root, "media");
    const named = filesUnder(root)
      .filter((file) => !file.startsWith(mediaRoot) && !file.startsWith(path.join(root, "logs")) && !file.startsWith(path.join(root, "home")) && !file.endsWith(".db") && !file.includes(`${path.sep}db${path.sep}`))
      .filter((file) => { try { return readFileSync(file, "utf8").includes(fileName); } catch { return false; } })
      .map((file) => path.relative(root, file));
    expect(named).toEqual(["person-profile.json"]);
    receipt.privacy = {
      address, runId, chatRequests: turnRequests.length, streamFrames: rawFrames.length,
      memoryFiles: memoryFiles.map((file) => path.relative(root, file)), journalFiles: memoryFiles.filter((file) => file.includes("work_journal")).map((file) => path.relative(root, file)),
      holding: { chatRequests: holding(turnRequests), streamFrames: holding(rawFrames), memoryFiles: holding(memoryText) }, dataRootFilesNamingIt: named,
    };
  }, 300_000);
});
