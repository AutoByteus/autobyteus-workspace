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
 * to, and records which key came. A user message with a line `START <folder>` or `STOP <instance ID>` is answered with
 * that tool call; the tool's result is kept.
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
      const order = /^(START|STOP) (.+)$/m.exec(text);
      let delta: Json = { role: "assistant", content: "stand-in answers" };
      if (last.role === "tool") { toolResults.push(text); delta = { role: "assistant", content: "done" }; }
      // The order is a line of the message: after a restart the app puts its notice ahead of what was sent.
      else if (order?.[1] === "START") delta = call("start_evaluation_instance", { agentPackages: [order[2]!.trim()] });
      else if (order?.[1] === "STOP") delta = call("stop_evaluation_instance", { instanceId: order[2]!.trim() });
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
  instanceId: string; address: string; credentialFile: string; nodeJsProgram: string; memoryFolder: string;
  agents?: { id: string; name: string }[]; keysNotCopied?: { key: string; reason: string }[];
};
type Instance = { answer: Answer; folder: string; pid: number; credential: string; client: ReturnType<typeof clientOf> };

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
    get client() { return client; },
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

const builderRun = async (on: Node, providerName: string) => {
  const workspace = mkdtempSync(path.join(root, "ws-"));
  const runId = await on.client.createRun(on.builder, await on.client.modelOf(providerName), workspace);
  /** Sends an order and gives the next tool result the model was handed. */
  const order = async (text: string): Promise<string> => {
    const before = model.toolResults.length;
    const close = await on.client.send(runId, text);
    try { return await until(() => model.toolResults[before], `a tool result for ${text.split(" ")[0]}`, 90_000); }
    finally { close(); }
  };
  return { runId, order };
};
type Builder = Awaited<ReturnType<typeof builderRun>>;

const startInstance = async (builder: Builder): Promise<Instance> => {
  const result = await builder.order(`START ${testedPackage}`);
  expect(result, result).toContain('"instanceId"');
  const answer = JSON.parse(result) as Answer;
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
    own = await node("own");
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
    expect(answer.keysNotCopied?.map((one) => one.key)).toEqual(["Stand-in B"]);
    expect(JSON.stringify(answer)).not.toContain(keyB);
    expect(JSON.stringify(answer)).not.toContain(credential.trim());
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
    const echoRun = await instance.client.createRun("echo", await instance.client.modelOf("Stand-in A"), mkdtempSync(path.join(root, "ws-")));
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
});
