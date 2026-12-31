// Shared by the API/E2E probes of autobyteus-927: a test-owned built server (or an isolated app's server), seen through
// its own API with its launch credential. Every server is started with an allowlisted environment, on loopback, on a
// folder of this run under /private/tmp/api927. No credential is printed.
import { spawn, spawnSync } from "node:child_process";
import { randomBytes, randomUUID } from "node:crypto";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";

export const TICKET_REPO = path.resolve(import.meta.dirname, "../../../../..");
export const SERVER_DIR = process.env.PROBE_SERVER_DIR ?? path.join(TICKET_REPO, "autobyteus-server-ts");
export const BASE = process.env.PROBE_BASE ?? (process.platform === "darwin" ? "/private/tmp/api927" : path.join(os.tmpdir(), "api927"));

export const makeRoot = (label) => {
  fs.mkdirSync(BASE, { recursive: true, mode: 0o700 });
  const T = fs.realpathSync(fs.mkdtempSync(path.join(BASE, `${label}-`)));
  const home = path.join(T, "home"), tmp = path.join(T, "tmp");
  for (const folder of [home, tmp]) fs.mkdirSync(folder, { recursive: true, mode: 0o700 });
  return { T, home, tmp };
};

export const t0 = Date.now();
export const say = (...a) => console.log(`${((Date.now() - t0) / 1000).toFixed(1).padStart(6)}s`, ...a);
export const tally = { failures: 0, passes: 0 };
export const check = (name, ok, detail) => {
  if (ok) tally.passes++; else tally.failures++;
  say(ok ? "PASS" : "FAIL", name, detail === undefined ? "" : JSON.stringify(detail).slice(0, 700));
};
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const until = async (what, ms, every = 200) => {
  const end = Date.now() + ms;
  while (Date.now() < end) { const got = await what(); if (got) return got; await sleep(every); }
  return null;
};
export const alive = (pid) => { try { process.kill(pid, 0); return true; } catch { return false; } };
export const freePort = () => new Promise((r) => { const s = net.createServer(); s.listen(0, "127.0.0.1", () => { const { port } = s.address(); s.close(() => r(port)); }); });
export const instanceFolders = (tmp) => fs.readdirSync(tmp).filter((n) => n.startsWith("autobyteus-evaluation-")).map((n) => path.join(tmp, n));
export const ps = (pid, format = "command") => spawnSync("ps", ["-ww", "-o", `${format}=`, "-p", String(pid)], { encoding: "utf8" }).stdout.trim();

/** A node as its own user's client sees it. */
export const clientOf = (address, credential, workspaces) => {
  const headers = { "content-type": "application/json", authorization: `Bearer ${credential}` };
  const gql = async (query, variables = {}) => {
    const r = await fetch(`${address}/graphql`, { method: "POST", headers, body: JSON.stringify({ query, variables }) });
    const answer = await r.json();
    if (answer.errors) throw new Error(JSON.stringify(answer.errors).slice(0, 900));
    return answer.data;
  };
  const vault = async (route, method = "GET", body) => {
    const r = await fetch(`${address}/rest/vault${route}`, { method, headers: body ? headers : { authorization: headers.authorization }, ...(body ? { body: JSON.stringify(body) } : {}) });
    return { status: r.status, body: await r.json() };
  };
  const snapshots = async (runtimeKind) => (await gql("query($k:String){providerModelCatalogSnapshots(runtimeKind:$k){ownerProvider{id name} llmModels{modelIdentifier}}}", { k: runtimeKind })).providerModelCatalogSnapshots;
  const modelsOf = async (runtimeKind, providerName) => {
    let all = await snapshots(runtimeKind);
    const mine = () => providerName ? all.filter((s) => s.ownerProvider.name === providerName) : all;
    if (!mine().some((s) => s.llmModels.length)) {
      for (const s of mine()) await gql("mutation($p:String!,$r:String!){ensureProviderModelCatalog(providerId:$p,runtimeKind:$r){__typename}}", { p: s.ownerProvider.id, r: runtimeKind });
      all = await snapshots(runtimeKind);
    }
    return mine().flatMap((s) => s.llmModels.map((m) => m.modelIdentifier));
  };
  const workspace = () => fs.mkdtempSync(path.join(workspaces, "ws-"));
  const createRun = async (agentDefinitionId, llmModelIdentifier, runtimeKind = "autobyteus", workspaceRootPath = workspace()) => {
    const { createAgentRun } = await gql("mutation($i:CreateAgentRunInput!){createAgentRun(input:$i){success message runId}}",
      { i: { agentDefinitionId, runtimeKind, llmModelIdentifier, autoExecuteTools: true, workspaceRootPath } });
    if (!createAgentRun.success) throw new Error(createAgentRun.message);
    return createAgentRun.runId;
  };
  /** Sends one message on the run's stream. With `whole`, listens to the turn's end and returns what came. */
  const send = (runId, text, { whole = false, ms = 240_000, stream = "agent" } = {}) => new Promise((resolve, reject) => {
    const ws = new WebSocket(`${address.replace("http", "ws")}/ws/${stream}/${runId}`, { headers: { authorization: headers.authorization } });
    const id = `m-${randomUUID()}`;
    const got = { text: "", types: new Set(), end: null, error: null };
    const done = () => { clearTimeout(timer); ws.close(); resolve(got); };
    const timer = setTimeout(done, whole ? ms : 2_000);
    ws.onmessage = ({ data: raw }) => {
      const event = JSON.parse(raw);
      got.types.add(event.type);
      if (event.type === "CONNECTED") ws.send(JSON.stringify({ type: "SEND_MESSAGE",
        payload: { content: text, context_file_paths: [], image_urls: [], message_id: id, dedupe_key: id } }));
      if (!whole) return;
      if (event.type === "SEGMENT_CONTENT") got.text += event.payload?.delta ?? "";
      if (event.type === "SEGMENT_CONTENT_BATCH") got.text += (event.payload?.items ?? []).map((item) => item.delta ?? "").join("");
      if (event.type === "ERROR" || event.type === "TURN_FAILED") got.error = JSON.stringify(event.payload).slice(0, 900);
      if (["TURN_COMPLETED", "TURN_FAILED", "TURN_INTERRUPTED"].includes(event.type)) { got.end = event.type; done(); }
      if (event.type === "ERROR") setTimeout(done, 3_000);
    };
    ws.onerror = () => { clearTimeout(timer); reject(new Error("socket error")); };
  });
  return { address, credential, gql, vault, modelsOf, createRun, send, workspace };
};

/** A built server this probe owns. `env` adds to the allowlist. `start` again is the same node on the same data. */
export const startNode = async (root, { name = "node", env = {}, envFile = "" } = {}) => {
  const data = path.join(root.T, name);
  fs.mkdirSync(data, { recursive: true, mode: 0o700 });
  const port = await freePort();
  const credential = "own_" + randomBytes(32).toString("base64url");
  const address = `http://127.0.0.1:${port}`;
  fs.writeFileSync(path.join(data, ".env"), `AUTOBYTEUS_SERVER_HOST=${address}\n${envFile}`);
  const logFile = path.join(root.T, `${name}.log`);
  const node = { data, port, address, credential, logFile, ...clientOf(address, credential, root.T) };
  node.start = async () => {
    const log = fs.openSync(logFile, "a");
    node.child = spawn(process.execPath, [path.join(SERVER_DIR, "dist/app.js"), "--host", "127.0.0.1", "--port", String(port), "--data-dir", data], {
      cwd: SERVER_DIR, stdio: ["ignore", log, log, "ipc"],
      env: { PATH: process.env.PATH, HOME: root.home, TMPDIR: root.tmp, LANG: "en_US.UTF-8", AUTOBYTEUS_SERVER_HOST: address,
        AUTOBYTEUS_LAUNCH_OWNER_CREDENTIAL: credential, ENABLE_UPDATE_CHECKS: "false", AUTO_UPDATE_AGENT_RUNTIMES: "false",
        CHECKPOINT_DISABLE: "1", ...env },
    });
    fs.closeSync(log);
    const healthy = await until(() => fetch(`${address}/rest/health`).then((r) => r.ok, () => false), 120_000);
    if (!healthy) throw new Error(`The node did not start: ${logFile}`);
    return node;
  };
  node.stop = async () => {
    const child = node.child;
    if (!child || child.exitCode !== null || child.signalCode !== null) return;
    const ended = new Promise((resolve) => child.once("exit", resolve));
    child.send("autobyteus.embedded-server.shutdown.v1:request");
    const timer = setTimeout(() => child.kill("SIGKILL"), 30_000);
    await ended;
    clearTimeout(timer);
  };
  node.kill = async () => {
    const child = node.child;
    const ended = new Promise((resolve) => child.once("exit", resolve));
    child.kill("SIGKILL");
    await ended;
  };
  await node.start();
  return node;
};

export const writeAgent = (packageRoot, id, name, toolNames, instructions = "You do short test orders.") => {
  const folder = path.join(packageRoot, "agents", id);
  fs.mkdirSync(folder, { recursive: true });
  fs.writeFileSync(path.join(folder, "agent.md"), `---\nname: ${name}\ndescription: ${name} of the probe.\ncategory: test\n---\n${instructions}\n`);
  fs.writeFileSync(path.join(folder, "agent-config.json"), JSON.stringify({ toolNames }));
};

export const BUILDER_TOOLS = ["start_evaluation_instance", "stop_evaluation_instance"];

/** An instance as the builder has it: the tool's answer, its folder, process and a client with its credential. */
export const instanceOf = (answer, workspaces) => {
  const folder = path.dirname(answer.credentialFile);
  const record = JSON.parse(fs.readFileSync(path.join(folder, "instance.json"), "utf8"));
  const credential = fs.readFileSync(answer.credentialFile, "utf8").trim();
  return { answer, folder, record, pid: record.pid, ...clientOf(answer.address, credential, workspaces) };
};

const psLines = (args) => spawnSync("ps", args, { encoding: "utf8", maxBuffer: 1 << 26 }).stdout.split("\n").map((l) => l.trim()).filter(Boolean);
/** Every process of this computer (or container) with its parent. */
export const processList = () => psLines(["-A", "-ww", "-o", "pid=,ppid=,command="])
  .map((line) => line.match(/^(\d+)\s+(\d+)\s+(.*)$/)).filter(Boolean)
  .map(([, pid, ppid, command]) => ({ pid: Number(pid), ppid: Number(ppid), command }));
/** A process and everything under it, as it runs now. */
export const treeOf = (rootPid) => {
  const all = processList();
  const found = new Map(all.filter((p) => p.pid === rootPid).map((p) => [p.pid, p]));
  for (let added = found.size > 0; added;) {
    added = false;
    for (const p of all) if (!found.has(p.pid) && found.has(p.ppid)) { found.set(p.pid, p); added = true; }
  }
  return [...found.values()];
};
/** Those of `tree` that still run: the same PID with the same command. */
export const stillRunning = (tree) => {
  const now = new Map(processList().map((p) => [p.pid, p.command]));
  return tree.filter((p) => now.get(p.pid) === p.command);
};
/** PIDs whose command line or environment names `text`. Only PIDs: an environment holds keys and is never printed. */
export const naming = (text) => psLines(process.platform === "darwin" ? ["-A", "-ww", "-E", "-o", "pid=,command="] : ["axeww", "-o", "pid=,command="])
  .filter((line) => line.includes(text)).map((line) => Number(line.split(/\s+/)[0])).filter((pid) => pid !== process.pid);
/** How a process list reads in a log: the program and how many of it. */
export const programsOf = (tree) => Object.entries(tree.reduce((count, p) => {
  const name = path.basename(p.command.split(" ")[0]);
  return { ...count, [name]: (count[name] ?? 0) + 1 };
}, {})).map(([name, n]) => `${name}×${n}`).join(", ");
