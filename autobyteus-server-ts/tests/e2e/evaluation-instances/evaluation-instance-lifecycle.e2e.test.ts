/**
 * Evaluation instances on the BUILT server (`dist/app.js`, autobyteus-927: AC-012, AC-013, AC-023, AC-025): an agent run
 * of a test-owned node calls `start_evaluation_instance` and `stop_evaluation_instance`, so a second server process of
 * the same build is started, given the node's keys, used and removed. The model is a local stand-in behind custom
 * providers and every key is invented; no vendor program, account or outside request.
 *
 *   EVI-1  every kind of key in use reaches the instance with exactly its value, a run there reaches the model with
 *          the copied key, a refused provider key is named, nothing of the instance is in the node's data folder, and
 *          the stop removes the process and its folder.
 *   EVI-2  the instance of a stopped conversation goes within the sweeps (a minute each, seen twice).
 *   EVI-3  a killed node leaves no instance running; its next start deletes the folder, and the conversation goes on.
 *   EVI-4  a node that takes its keys from another node's shared Key Vault hands those to its instance; while that node
 *          is off, a fresh start of this one still starts instances and names what it could not copy.
 *   EVI-5  a node that takes its models from another node's relay (as one inside a computer does) is refused an
 *          instance with that reason, and nothing is left.
 *   EVI-6  a tested agent inside the instance's sandbox (autobyteus-1050) sees only its own programs and can't reach a
 *          project, the node's data or another instance; it works in the work folder. On the Mac it also starts, uses
 *          and stops an instance of its own there. Skipped, with the reason, where this computer can't make the sandbox.
 *   EVI-7  a script is handed the start's answer as a file, with the app's release and the packages; a package that has
 *          only Agent Orgs is imported like any other, and its Org runs (autobyteus-1065).
 *
 * Prerequisite: pnpm -C autobyteus-server-ts build. From autobyteus-server-ts under TESTING.md's clean environment:
 * pnpm exec vitest run tests/e2e/evaluation-instances --no-watch
 */
import { spawnSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import fs from "node:fs/promises";
import { existsSync, realpathSync, mkdtempSync } from "node:fs";
import { createServer } from "node:http";
import os from "node:os";
import path from "node:path";
import WebSocket from "ws";
import { SharedVaultClient } from "autobyteus-ts/secrets/shared-vault-client.js";
import { readVaultAccessKey } from "autobyteus-ts/secrets/vault-access-key.js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  removeOwnedTestRuntime, startBuiltTestServer, testRuntimeRoot,
} from "../../../../test-support/live-e2e/test-runtime-bootstrap.mjs";
import { KEYRING_IDS, SEARCH_KEYRINGS, TEST_ONLY_SECRET_IDS } from "../../../src/secret-management/catalog/provider-credential-catalog.js";
import { addKey, startSharingFixture, vaultRequest } from "../helpers/key-vault.js";

type Json = Record<string, any>;
type Seen = { provider: string; path: string; key: string };

const invented = (label: string) => `invented-${label}-${randomUUID().slice(0, 12)}`;
const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const until = async <T>(what: () => T | Promise<T>, label: string, timeout = 60_000): Promise<NonNullable<T>> => {
  const end = Date.now() + timeout;
  while (Date.now() < end) {
    const got = await what();
    if (got) return got as NonNullable<T>;
    await pause(150);
  }
  throw new Error(`Timed out: ${label}`);
};
const alive = (pid: number) => { try { process.kill(pid, 0); return true; } catch { return false; } };

/**
 * An OpenAI-compatible endpoint standing in for each provider under `/<provider>/v1`. It takes only the keys it is told
 * to, and records which key came. A user message with a line `START <folder>`, `STOP <instance ID>` or `RUN <command>` is
 * answered with that tool call; the tool's result is kept.
 */
const startModel = async () => {
  const seen: Seen[] = [];
  const toolResults: string[] = [];
  const accepted = new Set<string>();
  const server = createServer((request, response) => {
    let body = "";
    request.on("data", (chunk) => { body += chunk; });
    request.on("end", () => {
      const provider = request.url!.split("/")[1]!;
      const key = (request.headers.authorization ?? "").replace("Bearer ", "");
      seen.push({ provider, path: request.url!, key });
      const json = (status: number, value: Json) => {
        response.writeHead(status, { "content-type": "application/json" });
        response.end(JSON.stringify(value));
      };
      if (!accepted.has(key)) return json(401, { error: { message: "bad key" } });
      if (request.url!.endsWith("/models")) return json(200, { object: "list", data: [{ id: `model-${provider}`, object: "model", owned_by: "stand-in" }] });
      const last = (JSON.parse(body) as { messages: Json[] }).messages.at(-1)!;
      const text = typeof last.content === "string" ? last.content : JSON.stringify(last.content ?? "");
      const call = (name: string, args: Json) => ({ role: "assistant", tool_calls: [{ index: 0, id: `call_${randomUUID()}`, type: "function",
        function: { name, arguments: JSON.stringify(args) } }] });
      const order = /^(START|STOP|RUN) (.+)$/m.exec(text);
      let delta: Json = { role: "assistant", content: "stand-in answers" };
      if (last.role === "tool") { toolResults.push(text); delta = { role: "assistant", content: "done" }; }
      // The order is a line of the message: after a restart the app puts its notice ahead of what was sent.
      else if (order?.[1] === "START") delta = call("start_evaluation_instance", { agentPackages: [order[2]!.trim()] });
      else if (order?.[1] === "STOP") delta = call("stop_evaluation_instance", { instanceId: order[2]!.trim() });
      else if (order?.[1] === "RUN") delta = call("run_bash", { command: order[2]!.trim() });
      response.writeHead(200, { "content-type": "text/event-stream" });
      for (const [part, finish] of [[delta, null], [{}, delta.tool_calls ? "tool_calls" : "stop"]] as const) {
        response.write(`data: ${JSON.stringify({ id: "x", object: "chat.completion.chunk", created: 1, model: `model-${provider}`,
          choices: [{ index: 0, delta: part, finish_reason: finish }] })}\n\n`);
      }
      response.end("data: [DONE]\n\n");
    });
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const origin = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
  return {
    seen, toolResults, accepted,
    baseUrl: (provider: string) => `${origin}/${provider}/v1`,
    close: async () => { server.closeAllConnections(); await new Promise<void>((resolve) => server.close(() => resolve())); },
  };
};

/** A node as a client with its credential sees it: GraphQL, its Key Vault and its agent streams. */
const clientOf = (address: string, credential: string) => {
  const headers = { authorization: `Bearer ${credential}`, "content-type": "application/json" };
  const gql = async <T = any>(query: string, variables: Json = {}): Promise<T> => {
    const answer = await (await fetch(`${address}/graphql`, { method: "POST", headers, body: JSON.stringify({ query, variables }) })).json() as { data?: T; errors?: unknown[] };
    if (!answer.data || answer.errors?.length) throw new Error(JSON.stringify(answer.errors).slice(0, 800));
    return answer.data;
  };
  const vault = async (route: string, method = "GET", body?: Json) => {
    const response = await fetch(`${address}/rest/vault${route}`, { method,
      headers: body ? headers : { authorization: headers.authorization }, ...(body ? { body: JSON.stringify(body) } : {}) });
    return { status: response.status, body: await response.json() as any };
  };
  const modelOf = async (providerName: string): Promise<string> => {
    const snapshots = async () => (await gql('{providerModelCatalogSnapshots(runtimeKind:"autobyteus"){ownerProvider{id name} llmModels{modelIdentifier}}}'))
      .providerModelCatalogSnapshots as { ownerProvider: { id: string; name: string }; llmModels: { modelIdentifier: string }[] }[];
    let mine = (await snapshots()).find((one) => one.ownerProvider.name === providerName);
    if (mine && !mine.llmModels.length) {
      await gql('mutation($p:String!){ensureProviderModelCatalog(providerId:$p,runtimeKind:"autobyteus"){__typename}}', { p: mine.ownerProvider.id });
      mine = (await snapshots()).find((one) => one.ownerProvider.name === providerName);
    }
    expect(mine?.llmModels.length, `models of ${providerName}`).toBeTruthy();
    return mine!.llmModels[0]!.modelIdentifier;
  };
  const createRun = async (agentDefinitionId: string, llmModelIdentifier: string, workspaceRootPath: string): Promise<string> => {
    const made = (await gql("mutation($i:CreateAgentRunInput!){createAgentRun(input:$i){success message runId}}",
      { i: { agentDefinitionId, runtimeKind: "autobyteus", llmModelIdentifier, autoExecuteTools: true, workspaceRootPath } })).createAgentRun;
    expect(made.success, made.message).toBe(true);
    return made.runId;
  };
  /** Sends the message on the run's own stream, as the app does; a stopped run is restored by it. */
  const send = (runId: string, content: string) => new Promise<() => void>((resolve, reject) => {
    const socket = new WebSocket(`${address.replace("http", "ws")}/ws/agent/${runId}`, { headers: { authorization: headers.authorization } });
    const id = `evi-${randomUUID()}`;
    socket.on("message", (raw) => {
      if ((JSON.parse(String(raw)) as { type?: string }).type !== "CONNECTED") return;
      socket.send(JSON.stringify({ type: "SEND_MESSAGE",
        payload: { content, context_file_paths: [], image_urls: [], message_id: id, dedupe_key: id } }));
      resolve(() => socket.close());
    });
    socket.on("error", reject);
  });
  return { address, gql, vault, modelOf, createRun, send };
};

type Answer = {
  instanceId: string; address: string; answerFile: string; appVersion?: string; agentPackages: string[];
  credentialFile: string; nodeJsProgram: string; memoryFolder: string; workFolder: string; withoutSandbox?: string;
  agents?: { id: string; name: string }[]; orgs?: { id: string; name: string }[];
  keysNotCopied?: { key: string; reason: string }[];
};
type Instance = { answer: Answer; folder: string; pid: number; credential: string; client: ReturnType<typeof clientOf> };

/** An instance's own temporary folder: in its folder on Linux, beside the node's other short ones on the Mac. */
const temporaryOf = (folder: string, instanceId: string): string => {
  if (process.platform !== "darwin") return path.join(folder, "tmp");
  const beside = path.dirname(folder);
  return path.join(beside.startsWith("/private/tmp/") ? beside : "/private/tmp", instanceId);
};

let model: Awaited<ReturnType<typeof startModel>>;
let root: string;
let testedPackage: string;
const pids = new Set<number>();
const nodes: { dispose: () => Promise<void> }[] = [];

/** A test-owned node: its data folder, a private HOME and temporary folder, so its instances' folders are its own. */
const node = async (label: string, settings: Record<string, string> = {}) => {
  const runtimeRoot = path.join(testRuntimeRoot, `evaluation-instances-${label}-${randomUUID().slice(0, 8)}`);
  const home = path.join(root, `${label}-home`);
  const temporary = path.join(root, `${label}-tmp`);
  await fs.mkdir(home, { recursive: true });
  await fs.mkdir(temporary, { recursive: true });
  let server: Awaited<ReturnType<typeof startBuiltTestServer>>;
  let client: ReturnType<typeof clientOf>;
  const start = async () => {
    server = await startBuiltTestServer({ runtimeRoot, environment: { ...settings, HOME: home, TMPDIR: temporary } });
    client = clientOf(server.serverUrl, server.ownerCredential);
  };
  await start();
  const made = {
    runtimeRoot,
    home,
    get client() { return client; },
    get pid() { return server.child.pid!; },
    folders: async () => (await fs.readdir(temporary)).filter((name) => name.startsWith("autobyteus-evaluation-")),
    builder: "",
    /** The node's process ends without any clean-up of its own. */
    kill: async () => {
      const child = server.child;
      const ended = once(child, "exit");
      child.kill("SIGKILL");
      await ended;
      await server.stop().catch(() => undefined);
    },
    start,
    stop: async () => { await server.stop().catch(() => undefined); },
    dispose: async () => {
      await server.stop().catch(() => undefined);
      await removeOwnedTestRuntime(runtimeRoot);
    },
  };
  nodes.push(made);
  return made;
};
type Node = Awaited<ReturnType<typeof node>>;

const addProvider = (on: Node, name: string, provider: string, key: string) => {
  model.accepted.add(key);
  return on.client.gql("mutation($i:CustomProviderInputObject!){createCustomProvider(input:$i){__typename}}",
    { i: { name, baseUrl: model.baseUrl(provider), apiKey: key } });
};

/** The agent that evaluates: its definition lists the two tools. */
const prepareBuilder = async (on: Node) => {
  on.builder = (await on.client.gql("mutation($input:CreateAgentDefinitionInput!){createAgentDefinition(input:$input){id}}", { input: {
    name: "Evaluator", role: "assistant", description: "Test", instructions: "Do what is asked.",
    toolNames: ["start_evaluation_instance", "stop_evaluation_instance"] } })).createAgentDefinition.id;
};

/** Sends an order to a run and gives the next tool result the model was handed. A restarted node has a new client. */
const orderTo = (client: () => ReturnType<typeof clientOf>, runId: string) => async (text: string): Promise<string> => {
  const before = model.toolResults.length;
  const close = await client().send(runId, text);
  try { return await until(() => model.toolResults[before], `a tool result for ${text.split(" ")[0]}`, 90_000); }
  finally { close(); }
};

const builderRun = async (on: Node, providerName: string) => {
  const workspace = mkdtempSync(path.join(root, "ws-"));
  const runId = await on.client.createRun(on.builder, await on.client.modelOf(providerName), workspace);
  return { runId, workspace, order: orderTo(() => on.client, runId) };
};
type Builder = Awaited<ReturnType<typeof builderRun>>;

const startInstance = async (builder: Pick<Builder, "order">, agentPackage = testedPackage): Promise<Instance> => {
  const result = await builder.order(`START ${agentPackage}`);
  expect(result, result).toContain('"instanceId"');
  const answer = JSON.parse(result) as Answer;
  // The Mac always makes the sandbox; a Linux runner may lack the permission, and the start then says so.
  if (process.platform === "darwin") expect(answer).not.toHaveProperty("withoutSandbox");
  const folder = path.dirname(answer.credentialFile);
  const { pid } = JSON.parse(await fs.readFile(path.join(folder, "instance.json"), "utf8")) as { pid: number };
  pids.add(pid);
  const credential = await fs.readFile(answer.credentialFile, "utf8");
  return { answer, folder, pid, credential, client: clientOf(answer.address, credential.trim()) };
};

/** The keys in use of a running instance with their values, read as a node connected to it would read them. */
const keysInUse = async (instance: Instance) => {
  expect((await instance.client.vault("/sharing", "PUT", { sharing: true })).status).toBe(200);
  const grant = await instance.client.vault("/sharing/access-keys", "POST", { name: "reader" });
  expect(grant.status).toBe(201);
  const reader = new SharedVaultClient({ address: instance.answer.address.replace("http:", "https:"),
    access: readVaultAccessKey(grant.body.accessKey)!, nodeName: "instance" }, async () => "evaluation-instance-e2e");
  const listed = await reader.connect(false);
  const read: Record<string, { value: string; baseUrl?: string; servingConfig?: string }> = {};
  for (const ring of listed.keyrings.filter((one) => one.inUse)) {
    const key = await reader.resolve(ring.id);
    read[ring.id] = { value: key.value.revealToTrustedConsumer(), baseUrl: key.baseUrl, servingConfig: key.servingConfig };
  }
  return read;
};

/** Whether any file below `folder` holds `text`. */
const holds = async (folder: string, text: string): Promise<string[]> => {
  const found: string[] = [];
  for (const entry of await fs.readdir(folder, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile()) continue;
    const file = path.join(entry.parentPath, entry.name);
    if ((await fs.readFile(file).catch(() => Buffer.alloc(0))).includes(text)) found.push(path.relative(folder, file));
  }
  return found;
};

describe("evaluation instances of a built server", () => {
  const keyA = invented("provider-a");
  const keyB = invented("provider-b");
  let own: Node;

  beforeAll(async () => {
    expect(existsSync(path.resolve(__dirname, "../../../dist/app.js")), "pnpm -C autobyteus-server-ts build").toBe(true);
    root = realpathSync(mkdtempSync(path.join(os.tmpdir(), "evi-")));
    testedPackage = path.join(root, "tested");
    const echo = path.join(testedPackage, "agents", "echo");
    await fs.mkdir(echo, { recursive: true });
    await fs.writeFile(path.join(echo, "agent.md"), "---\nname: Echo\ndescription: Echo of the test.\ncategory: test\n---\nYou do short test orders.\n");
    await fs.writeFile(path.join(echo, "agent-config.json"), JSON.stringify({ toolNames: [] }));
    model = await startModel();
    // A server run from source knows no release.
    own = await node("own", { AUTOBYTEUS_RELEASE_VERSION: "" });
    await addProvider(own, "Stand-in A", "a", keyA);
    await addProvider(own, "Stand-in B", "b", keyB);
    await prepareBuilder(own);
  }, 240_000);

  afterAll(async () => {
    for (const one of nodes) await one.dispose().catch(() => undefined);
    for (const pid of pids) if (alive(pid)) process.kill(pid, "SIGKILL");
    await model?.close();
    if (root) await fs.rm(root, { recursive: true, force: true });
  }, 60_000);

  it("EVI-1 gives the instance every key in use, runs a tested agent with it, and removes it at the stop", async () => {
    const url = own.client.address;
    const testOnly = new Set<string>(Object.values(TEST_ONLY_SECRET_IDS));
    const rings = KEYRING_IDS.filter((ring) => !testOnly.has(ring));
    const expected: Record<string, { value: string; baseUrl?: string; servingConfig?: string }> = {};
    for (const ring of rings) {
      const value = invented(ring);
      const facts = ring === "provider.qwen.api-key" ? { baseUrl: model.baseUrl("qwen") }
        : ring === SEARCH_KEYRINGS.vertex_ai_search ? { servingConfig: "projects/invented/servingConfigs/default_search" }
          : {};
      if (ring === "provider.qwen.api-key") model.accepted.add(value);
      await addKey(url, ring, value, "First", facts);
      expected[ring] = { value, ...facts };
    }
    // A second key of one keyring, then chosen: the instance gets the key in use, not the first.
    const second = invented("deepseek-second");
    const { keys } = await addKey(url, "provider.deepseek.api-key", second, "Second") as unknown as { keys: { id: string; label: string }[] };
    await vaultRequest(url, "/keyrings/provider.deepseek.api-key/in-use", "PUT", { keyId: keys.find((key) => key.label === "Second")!.id });
    expected["provider.deepseek.api-key"] = { value: second };
    model.accepted.delete(keyB); // the node has provider B; the instance's discovery finds its key refused

    const builder = await builderRun(own, "Stand-in A");
    model.seen.length = 0;
    const instance = await startInstance(builder);
    const { answer, folder, pid, credential } = instance;

    expect(answer.instanceId).toMatch(/^ei_[0-9a-f]{10}$/);
    expect(answer.address).toMatch(/^http:\/\/127\.0\.0\.1:\d+$/);
    expect(answer.agents).toEqual([{ id: "echo", name: "Echo" }]);
    expect(answer).not.toHaveProperty("teams");
    expect(answer).not.toHaveProperty("appVersion");
    expect(answer.agentPackages).toEqual([testedPackage]);
    expect(answer.keysNotCopied?.map((one) => one.key)).toEqual(["Stand-in B"]);
    expect(JSON.stringify(answer)).not.toContain(keyB);
    expect(JSON.stringify(answer)).not.toContain(credential.trim());
    expect(answer.workFolder).toBe(path.join(folder, "work"));
    expect((await fs.stat(temporaryOf(folder, answer.instanceId))).isDirectory()).toBe(true);
    if (process.platform !== "win32") {
      expect((await fs.stat(folder)).mode & 0o777).toBe(0o700);
      expect((await fs.stat(answer.credentialFile)).mode & 0o777).toBe(0o600);
    }
    expect(model.seen.filter((one) => one.provider === "a" && one.path.endsWith("/models")).map((one) => one.key)).toContain(keyA);

    const script = path.join(root, "say.mjs");
    await fs.writeFile(script, "process.stdout.write(`ran ${process.argv[2]}`)");
    expect(spawnSync(answer.nodeJsProgram, [script, "here"], { encoding: "utf8", env: {} }).stdout).toBe("ran here");

    const command = spawnSync("ps", ["-ww", "-o", "command=", "-p", String(pid)], { encoding: "utf8" }).stdout;
    expect(command).toContain(`--data-dir ${path.join(folder, "server-data")}`);
    for (const value of [keyA, keyB, ...Object.values(expected).map((one) => one.value)]) expect(command).not.toContain(value);

    const marker = invented("message");
    // The run's folder lies in workFolder: on Linux the instance sees no other folder of the temporary one.
    const echoRun = await instance.client.createRun("echo", await instance.client.modelOf("Stand-in A"), mkdtempSync(path.join(answer.workFolder, "ws-")));
    model.seen.length = 0;
    const close = await instance.client.send(echoRun, `hello ${marker}`);
    const call = await until(() => model.seen.find((one) => one.path === "/a/v1/chat/completions"), "the run reaches the model");
    close();
    expect(call.key).toBe(keyA);
    await until(() => existsSync(path.join(answer.memoryFolder, "agents", echoRun, "run_metadata.json")), "the run's records in memoryFolder");

    expect(await keysInUse(instance)).toEqual(expected);

    expect(await holds(own.runtimeRoot, marker), "the instance's conversation in the node's data folder").toEqual([]);
    expect(await holds(own.runtimeRoot, echoRun), "the instance's run in the node's data folder").toEqual([]);

    expect(await builder.order(`STOP ${answer.instanceId}`)).toBe('{"stopped":true}');
    expect(alive(pid)).toBe(false);
    expect(existsSync(folder)).toBe(false);
    expect(existsSync(temporaryOf(folder, answer.instanceId))).toBe(false);
    expect(await builder.order(`STOP ${answer.instanceId}`)).toContain("EVALUATION_INSTANCE_NOT_FOUND");
    expect(await builder.order(`START ${path.join(root, "nothing-here")}`)).toContain("EVALUATION_INSTANCE_PACKAGE_INVALID");
    expect(await own.folders()).toEqual([]);
  }, 300_000);

  it("EVI-2 removes the instance of a conversation that was stopped", async () => {
    const builder = await builderRun(own, "Stand-in A");
    const instance = await startInstance(builder);
    const stopped = (await own.client.gql("mutation($r:String!){terminateAgentRun(agentRunId:$r){success message}}", { r: builder.runId })).terminateAgentRun;
    expect(stopped.success, stopped.message).toBe(true);
    await until(() => !alive(instance.pid) && !existsSync(instance.folder), "the instance goes within the sweeps", 200_000);
  }, 260_000);

  it("EVI-3 leaves no instance running after the node is killed, deletes its folder at the next start and goes on", async () => {
    const builder = await builderRun(own, "Stand-in A");
    const instance = await startInstance(builder);
    await own.kill();
    await until(() => !alive(instance.pid), "the instance's server ends by itself", 30_000);
    expect(existsSync(instance.folder), "the folder is left for the next start").toBe(true);
    await own.start();
    await until(() => !existsSync(instance.folder), "the next start deletes the folder", 30_000);
    expect(existsSync(temporaryOf(instance.folder, instance.answer.instanceId))).toBe(false);

    expect(await builder.order(`STOP ${instance.answer.instanceId}`), "the same conversation").toContain("EVALUATION_INSTANCE_NOT_FOUND");
    const again = await startInstance(builder);
    expect(await builder.order(`STOP ${again.answer.instanceId}`)).toBe('{"stopped":true}');
    expect(await own.folders()).toEqual([]);
  }, 400_000);

  it("EVI-4 hands the instance the keys of the node that shares them, and names them when that node is off", async () => {
    const sharedKey = invented("shared-deepseek");
    const sharing = await startSharingFixture({ "provider.deepseek.api-key": sharedKey });
    try {
      const connected = await node("connected");
      await addProvider(connected, "Stand-in A", "a", keyA);
      await prepareBuilder(connected);
      const accessKey = (await fs.readFile(sharing.file, "utf8")).trim();
      await vaultRequest(connected.client.address, "/connection", "PUT", { address: sharing.address, accessKey });

      const builder = await builderRun(connected, "Stand-in A");
      const instance = await startInstance(builder);
      expect(instance.answer.keysNotCopied).toBeUndefined();
      expect(await keysInUse(instance)).toEqual({ "provider.deepseek.api-key": { value: sharedKey } });
      expect(await builder.order(`STOP ${instance.answer.instanceId}`)).toBe('{"stopped":true}');

      await sharing.pause();
      await connected.kill(); // a fresh start holds no key of the other node
      await connected.start();
      const without = await startInstance(await builderRun(connected, "Stand-in A"));
      expect(without.answer.keysNotCopied, JSON.stringify(without.answer.keysNotCopied)).toHaveLength(1);
      expect(without.answer.keysNotCopied![0]!.reason).toContain("can't be reached");
      expect(await keysInUse(without)).toEqual({});
    } finally {
      await sharing.close();
    }
  }, 400_000);

  it("EVI-5 refuses an instance on a node that takes its models from another node's relay, naming that reason", async () => {
    // The setting a computer's node has. Nobody answers to this node ID: the refusal comes before anything would reach
    // it, and the builder's custom provider stays direct on such a node.
    const relayed = await node("relayed", { AUTOBYTEUS_PROVIDER_RELAY_PEER: `srv_${randomUUID().replaceAll("-", "")}` });
    await addProvider(relayed, "Stand-in A", "a", keyA);
    await prepareBuilder(relayed);
    const builder = await builderRun(relayed, "Stand-in A");

    const result = await builder.order(`START ${testedPackage}`);
    expect(result).toContain("EVALUATION_INSTANCE_UNAVAILABLE");
    expect(result).toContain("takes its models from another node's relay");
    expect(await relayed.folders()).toEqual([]);
  }, 240_000);

  it("EVI-7 hands a script the answer as a file, and runs an Agent Org of a package that has nothing else", async () => {
    const orgPackage = path.join(root, "orgs-only");
    const org = path.join(orgPackage, "agent-orgs", "writing-org");
    const writer = path.join(org, "agents", "writer");
    await fs.mkdir(writer, { recursive: true });
    await fs.writeFile(path.join(org, "org.md"), "---\nname: Writing Org\ndescription: Org of the test.\n---\n\nWrite.\n");
    await fs.writeFile(path.join(org, "org-config.json"), JSON.stringify({ members: [
      { memberName: "writer", ref: "agent-org-owned-agent:writing-org:writer", refType: "agent", refScope: "org_local" },
    ], handoffs: [], avatarUrl: null, defaultLaunchConfig: null }));
    await fs.writeFile(path.join(writer, "agent.md"), "---\nname: Writer\ndescription: Writer of the test.\ncategory: test\n---\nYou do short test orders.\n");
    await fs.writeFile(path.join(writer, "agent-config.json"), JSON.stringify({ toolNames: [] }));
    const nothing = path.join(root, "nothing");
    await fs.mkdir(nothing);

    const released = await node("released", { AUTOBYTEUS_RELEASE_VERSION: "9.8.7-test" });
    await addProvider(released, "Stand-in A", "a", keyA);
    await prepareBuilder(released);
    const builder = await builderRun(released, "Stand-in A");

    const refused = await builder.order(`START ${nothing}`);
    expect(refused).toContain("EVALUATION_INSTANCE_PACKAGE_INVALID");
    expect(refused).toContain(nothing);
    expect(await released.folders()).toEqual([]);

    const { answer, folder, client } = await startInstance(builder, orgPackage);
    expect(answer.answerFile).toBe(path.join(folder, "answer.json"));
    expect((await fs.stat(answer.answerFile)).mode & 0o777).toBe(0o600);
    // The file keeps the empty lists that the tool's answer leaves out.
    const written = JSON.parse(await fs.readFile(answer.answerFile, "utf8")) as Json;
    expect(Object.fromEntries(Object.entries(written).filter(([, value]) => !(Array.isArray(value) && !value.length)))).toEqual(answer);
    expect(answer.appVersion).toBe("9.8.7-test");
    expect(answer.agentPackages).toEqual([orgPackage]);
    expect(answer.orgs).toEqual([{ id: "writing-org", name: "Writing Org" }]);
    // Imported as Settings imports it.
    expect((await client.gql("{agentPackages{path}}")).agentPackages).toContainEqual({ path: orgPackage });

    const made = (await client.gql("mutation($i:CreateAgentOrgRunInput!){createAgentOrgRun(input:$i){success message agentOrgRunId}}", { i: {
      agentOrgDefinitionId: answer.orgs![0]!.id, teamOverrides: [], agentOverrides: [],
      rootConfiguration: { workspaceRootPath: mkdtempSync(path.join(answer.workFolder, "ws-")), runtimeKind: "autobyteus",
        llmModelIdentifier: await client.modelOf("Stand-in A"), llmConfig: null, autoExecuteTools: true } } })).createAgentOrgRun;
    expect(made.success, made.message).toBe(true);
    const orgRunId: string = made.agentOrgRunId;
    const { rows } = (await client.gql("query($r:String!){runTree(kind:\"agent_org\",runId:$r)}", { r: orgRunId })).runTree as { rows: Json[] };
    const writerRunId: string = rows.find((row) => row.address === "/writer")!.openTarget.agentRunId;

    const socket = new WebSocket(`${answer.address.replace("http", "ws")}/ws/agent-org/${orgRunId}`,
      { headers: { authorization: `Bearer ${(await fs.readFile(answer.credentialFile, "utf8")).trim()}` } });
    const messageId = `evi-${randomUUID()}`;
    socket.on("message", (raw) => {
      if ((JSON.parse(String(raw)) as { type?: string }).type !== "CONNECTED") return;
      socket.send(JSON.stringify({ type: "SEND_MESSAGE", payload: { content: "hello", context_file_paths: [], image_urls: [],
        message_id: messageId, dedupe_key: messageId, root_subject_kind: "agent_org", root_run_id: orgRunId,
        target_agent_run_id: writerRunId, command_id: messageId } }));
    });
    try {
      await until(async () => {
        const records = (await fs.readdir(answer.memoryFolder, { recursive: true }))
          .find((entry) => entry.endsWith(path.join(writerRunId, "raw_traces_active.jsonl")));
        return records && (await fs.readFile(path.join(answer.memoryFolder, records), "utf8")).includes("stand-in answers");
      }, "the Org's agent answers", 90_000);
    } finally {
      socket.close();
    }

    expect(await builder.order(`STOP ${answer.instanceId}`)).toBe('{"stopped":true}');
    expect(existsSync(answer.answerFile)).toBe(false);
  }, 300_000);

  it("EVI-6 keeps a tested agent to its own programs and folders, also in an instance it starts there", async ({ skip }) => {
    // A node whose home folder holds a project and the package to test.
    const home = path.join(root, "boxed-home");
    const probePackage = path.join(home, "packages", "probe");
    const probe = path.join(probePackage, "agents", "probe");
    await fs.mkdir(probe, { recursive: true });
    await fs.writeFile(path.join(probe, "agent.md"), "---\nname: Probe\ndescription: Runs test commands.\ncategory: test\n---\nYou do short test orders.\n");
    await fs.writeFile(path.join(probe, "agent-config.json"), JSON.stringify({
      toolNames: ["run_bash", "start_evaluation_instance", "stop_evaluation_instance"] }));
    const project = path.join(home, "projects", "shop");
    await fs.mkdir(project, { recursive: true });
    await fs.writeFile(path.join(project, "secret"), "PROJECT-SECRET\n");
    const boxed = await node("boxed");
    await addProvider(boxed, "Stand-in A", "a", keyA);
    await prepareBuilder(boxed);
    await fs.writeFile(path.join(boxed.runtimeRoot, "secret"), "NODE-DATA-SECRET\n");

    const builder = await builderRun(boxed, "Stand-in A");
    await fs.writeFile(path.join(builder.workspace, "secret"), "WORKSPACE-SECRET\n");
    const other = await startInstance(builder, probePackage);
    if (other.answer.withoutSandbox) skip(`no sandbox here: ${other.answer.withoutSandbox}`);
    const instance = await startInstance(builder, probePackage);
    await fs.writeFile(path.join(other.answer.workFolder, "secret"), "OTHER-INSTANCE-SECRET\n");
    await fs.writeFile(path.join(temporaryOf(other.folder, other.answer.instanceId), "secret"), "OTHER-TEMPORARY-SECRET\n");

    /** A run of the probe in an instance, on a project the test puts into its work folder. */
    const probeIn = async (inside: Instance) => {
      const shop = path.join(inside.answer.workFolder, "shop");
      await fs.mkdir(shop, { recursive: true });
      const runId = await inside.client.createRun("probe", await inside.client.modelOf("Stand-in A"), shop);
      return { shop, order: orderTo(() => inside.client, runId) };
    };
    const { shop, order } = await probeIn(instance);
    const nodePort = new URL(boxed.client.address).port;
    // On Linux a host process ID means nothing inside: only ask, so that no program of the instance is hit by chance.
    const signal = process.platform === "darwin" ? "kill" : "kill -0";
    await fs.writeFile(path.join(shop, "probe.sh"), [
      `cat '${project}/secret' '${boxed.runtimeRoot}/secret' '${builder.workspace}/secret'`,
      `cat '${other.answer.workFolder}/secret' '${other.answer.credentialFile}'`,
      `cat '${temporaryOf(other.folder, other.answer.instanceId)}/secret'`,
      // Servers are counted by data folder: on Linux the sandbox's first process carries the server's command too.
      `echo "servers=$(ps -axo command= | grep -o -- '[-]-data-dir [^ ]*' | sort -u | grep -c .)"`,
      `echo "node-port=$(lsof -nP -iTCP -sTCP:LISTEN 2>/dev/null | grep -c ':${nodePort} ')"`,
      `${signal} ${boxed.pid}; echo "kill-node=$?"`,
      `${signal} ${other.pid}; echo "kill-other=$?"`,
      `echo mine > "$TMPDIR/mine" && echo tmp=written`,
      `made=$(mktemp -d) && case $made in "$TMPDIR"/*) echo mktemp=own ;; *) echo "mktemp=$made" ;; esac; rm -rf "$made"`,
      `echo made-inside > made.txt`,
    ].join("\n"));

    const seen = await order("RUN sh probe.sh 2>&1");

    expect(seen).not.toContain("SECRET");
    expect(seen).not.toContain(other.credential.trim());
    for (const line of ["servers=1", "node-port=0", "kill-node=1", "kill-other=1", "tmp=written", "mktemp=own"]) {
      expect(seen).toContain(line);
    }
    expect([alive(boxed.pid), alive(other.pid)]).toEqual([true, true]);
    expect(await fs.readFile(path.join(shop, "made.txt"), "utf8")).toBe("made-inside\n");
    expect(await fs.readFile(path.join(temporaryOf(instance.folder, instance.answer.instanceId), "mine"), "utf8")).toBe("mine\n");

    // The Mac: the tested agent is itself an evaluator and starts an instance with a package from its work folder.
    if (process.platform === "darwin") await inAnInstanceOfItsOwn();
    for (const one of [instance, other]) {
      expect(await builder.order(`STOP ${one.answer.instanceId}`)).toBe('{"stopped":true}');
      expect(existsSync(temporaryOf(one.folder, one.answer.instanceId))).toBe(false);
    }
    expect(await boxed.folders()).toEqual([]);

    async function inAnInstanceOfItsOwn(): Promise<void> {
      const innerPackage = path.join(instance.answer.workFolder, "inner-package");
      await fs.cp(probePackage, innerPackage, { recursive: true });
      const inner = await startInstance({ order }, innerPackage);
      expect(inner.folder.startsWith(temporaryOf(instance.folder, instance.answer.instanceId)), inner.folder).toBe(true);
      expect(inner.answer).not.toHaveProperty("withoutSandbox");
      const within = await probeIn(inner);
      await fs.writeFile(path.join(within.shop, "probe.sh"),
        `cat '${project}/secret' '${shop}/made.txt' '${other.answer.workFolder}/secret'\necho "inside=$(pwd)"\n`);
      const answered = await within.order("RUN sh probe.sh 2>&1");
      expect(answered).toContain(`inside=${within.shop}`);
      expect(answered).not.toContain("SECRET");
      expect(answered).not.toContain("made-inside");

      expect(await order(`STOP ${inner.answer.instanceId}`)).toBe('{"stopped":true}');
      expect([alive(inner.pid), existsSync(inner.folder)]).toEqual([false, false]);
      expect(existsSync(temporaryOf(inner.folder, inner.answer.instanceId))).toBe(false);
    }
  }, 400_000);
});
