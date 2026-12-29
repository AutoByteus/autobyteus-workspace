// Probe for autobyteus-927: the built server's own start_evaluation_instance and stop_evaluation_instance, called by a
// real agent run on the AutoByteus runtime with a fake model. No vendor account, no model cost, nothing of the user's.
//   node joined-run.mjs <built autobyteus-server-ts folder>     (macOS or Linux)
import { spawn, spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { startFakeModel } from "./fake-model.mjs";

const serverDir = path.resolve(process.argv[2]);
// A short path on macOS, where the temporary folder of the user is long.
const T = fs.realpathSync(fs.mkdtempSync(path.join(process.platform === "darwin" ? "/private/tmp" : os.tmpdir(), "927j-")));
const home = path.join(T, "home"), tmp = path.join(T, "tmp"), data = path.join(T, "node");
for (const folder of [home, tmp, data]) fs.mkdirSync(folder, { recursive: true, mode: 0o700 });
const t0 = Date.now();
const say = (...a) => console.log(`${((Date.now() - t0) / 1000).toFixed(1).padStart(6)}s`, ...a);
let failures = 0;
const check = (name, ok, detail) => { if (!ok) failures++; say(ok ? "PASS" : "FAIL", name, detail === undefined ? "" : JSON.stringify(detail).slice(0, 400)); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (what, ms) => { const end = Date.now() + ms; while (Date.now() < end) { const got = await what(); if (got) return got; await sleep(200); } return null; };
const alive = (pid) => { try { process.kill(pid, 0); return true; } catch { return false; } };
const freePort = () => new Promise((r) => { const s = net.createServer(); s.listen(0, "127.0.0.1", () => { const { port } = s.address(); s.close(() => r(port)); }); });
const instanceFolders = () => fs.readdirSync(tmp).filter((n) => n.startsWith("autobyteus-evaluation-")).map((n) => path.join(tmp, n));

const KEY_A = "fake-a-" + randomBytes(9).toString("hex"), KEY_B = "fake-b-" + randomBytes(9).toString("hex");
const accepted = new Set([KEY_A, KEY_B]);
const model = await startFakeModel(accepted);
const port = await freePort();
const credential = "own_" + randomBytes(32).toString("base64url");
fs.writeFileSync(path.join(data, ".env"), `AUTOBYTEUS_SERVER_HOST=http://127.0.0.1:${port}\n`);

const agent = (root, id, name, toolNames) => {
  const folder = path.join(root, "agents", id);
  fs.mkdirSync(folder, { recursive: true });
  fs.writeFileSync(path.join(folder, "agent.md"), `---\nname: ${name}\ndescription: ${name} of the probe.\ncategory: test\n---\nYou do short test orders.\n`);
  fs.writeFileSync(path.join(folder, "agent-config.json"), JSON.stringify({ toolNames }));
};
const tested = path.join(T, "tested"), builderPackage = path.join(T, "builder");
agent(tested, "echo", "Echo", []);
agent(builderPackage, "builder", "Builder", ["start_evaluation_instance", "stop_evaluation_instance"]);

let parent;
const startParent = async () => {
  const log = fs.openSync(path.join(T, "parent.log"), "a");
  parent = spawn(process.execPath, [path.join(serverDir, "dist/app.js"), "--host", "127.0.0.1", "--port", String(port), "--data-dir", data], {
    cwd: serverDir, stdio: ["ignore", log, log, "ipc"],
    env: { PATH: process.env.PATH, HOME: home, TMPDIR: tmp, AUTOBYTEUS_SERVER_HOST: `http://127.0.0.1:${port}`,
      AUTOBYTEUS_LAUNCH_OWNER_CREDENTIAL: credential, MARKER_OF_THE_NODE: "node-environment", ENABLE_UPDATE_CHECKS: "false" },
  });
  fs.closeSync(log);
  const healthy = await until(() => fetch(`http://127.0.0.1:${port}/rest/health`).then((r) => r.ok, () => false), 90_000);
  if (!healthy) throw new Error("The node did not start: " + path.join(T, "parent.log"));
};

const gqlAt = async (address, cred, query, variables = {}) => {
  const r = await fetch(`${address}/graphql`, { method: "POST", headers: { "content-type": "application/json", authorization: `Bearer ${cred}` },
    body: JSON.stringify({ query, variables }) });
  const answer = await r.json();
  if (answer.errors) throw new Error(JSON.stringify(answer.errors).slice(0, 500));
  return answer.data;
};
const gql = (query, variables) => gqlAt(`http://127.0.0.1:${port}`, credential, query, variables);

const modelOf = async (address, cred, providerName) => {
  const snapshots = async () => (await gqlAt(address, cred, '{providerModelCatalogSnapshots(runtimeKind:"autobyteus"){ownerProvider{id name isCustom} llmModels{modelIdentifier}}}')).providerModelCatalogSnapshots;
  let mine = (await snapshots()).find((s) => s.ownerProvider.name === providerName);
  if (!mine?.llmModels.length) {
    await gqlAt(address, cred, 'mutation($p:String!){ensureProviderModelCatalog(providerId:$p,runtimeKind:"autobyteus"){__typename}}', { p: mine.ownerProvider.id });
    mine = (await snapshots()).find((s) => s.ownerProvider.name === providerName);
  }
  return mine.llmModels[0].modelIdentifier;
};

const createRun = async (address, cred, agentDefinitionId, llmModelIdentifier) => {
  const workspace = fs.mkdtempSync(path.join(T, "ws-"));
  const { createAgentRun } = await gqlAt(address, cred, "mutation($i:CreateAgentRunInput!){createAgentRun(input:$i){success message runId}}",
    { i: { agentDefinitionId, runtimeKind: "autobyteus", llmModelIdentifier, autoExecuteTools: true, workspaceRootPath: workspace } });
  if (!createAgentRun.success) throw new Error(createAgentRun.message);
  return createAgentRun.runId;
};

const sayTo = (address, cred, runId, text) => new Promise((resolve, reject) => {
  const ws = new WebSocket(`${address.replace("http", "ws")}/ws/agent/${runId}`, { headers: { authorization: `Bearer ${cred}` } });
  const id = "m" + Date.now();
  const timer = setTimeout(() => { ws.close(); resolve(); }, 2_000);
  ws.onmessage = ({ data: raw }) => {
    const event = JSON.parse(raw);
    if (event.type === "CONNECTED") ws.send(JSON.stringify({ type: "SEND_MESSAGE",
      payload: { content: text, context_file_paths: [], image_urls: [], message_id: id, dedupe_key: id } }));
  };
  ws.onerror = () => { clearTimeout(timer); reject(new Error("socket error")); };
});

/** Sends the order to the builder and gives the next tool result the model was handed. */
const order = async (runId, text, ms = 90_000) => {
  const before = model.seen.toolResults.length;
  const began = Date.now();
  await sayTo(`http://127.0.0.1:${port}`, credential, runId, text);
  const result = await until(() => model.seen.toolResults[before], ms);
  return { result, seconds: (Date.now() - began) / 1000 };
};
const parsed = (text) => { try { return JSON.parse(text); } catch { return null; } };
const startInstance = async (runId) => {
  const { result, seconds } = await order(runId, `START ${tested}`);
  const answer = parsed(result);
  if (!answer?.instanceId) throw new Error("No instance: " + result);
  const folder = path.dirname(answer.credentialFile);
  const record = JSON.parse(fs.readFileSync(path.join(folder, "instance.json"), "utf8"));
  return { answer, folder, pid: record.pid, record, seconds };
};

try {
  await startParent();
  say("node ready on", port, "| test folder", T);
  await gql("mutation($i:CustomProviderInputObject!){createCustomProvider(input:$i){__typename}}", { i: { name: "Fake A", baseUrl: `http://127.0.0.1:${model.port}/v1`, apiKey: KEY_A } });
  await gql("mutation($i:CustomProviderInputObject!){createCustomProvider(input:$i){__typename}}", { i: { name: "Fake B", baseUrl: `http://127.0.0.1:${model.port}/v1`, apiKey: KEY_B } });
  const ds = await fetch(`http://127.0.0.1:${port}/rest/vault/keyrings/provider.deepseek.api-key/keys`, { method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${credential}` }, body: JSON.stringify({ label: "probe", value: "not-a-real-key" }) });
  check("a keyring key is added to the node", ds.status === 201, ds.status);
  accepted.delete(KEY_B); // the node has Fake B; an instance will find its key refused
  await gql("mutation($i:ImportAgentPackageInput!){importAgentPackage(input:$i){__typename}}", { i: { sourceKind: "LOCAL_PATH", source: builderPackage } });
  const builderModel = await modelOf(`http://127.0.0.1:${port}`, credential, "Fake A");

  // ---- the tool: start, use, stop
  const builder = await createRun(`http://127.0.0.1:${port}`, credential, "builder", builderModel);
  const first = await startInstance(builder);
  const a = first.answer;
  say("start took", first.seconds.toFixed(1), "s; answer", JSON.stringify(a));
  check("instance ID, address, only the tested package's agent, no empty list", /^ei_[0-9a-f]{10}$/.test(a.instanceId) && /^http:\/\/127\.0\.0\.1:\d+$/.test(a.address)
    && JSON.stringify(a.agents) === '[{"id":"echo","name":"Echo"}]' && !("teams" in a));
  check("the refused provider key is named, without the key", a.keysNotCopied?.length === 1 && a.keysNotCopied[0].key === "Fake B" && !JSON.stringify(a).includes(KEY_B), a.keysNotCopied);
  check("folder owner-only, credential file 0600", (fs.statSync(first.folder).mode & 0o777) === 0o700 && (fs.statSync(a.credentialFile).mode & 0o777) === 0o600);
  const own = fs.readFileSync(a.credentialFile, "utf8");
  check("the answer carries no credential", !JSON.stringify(a).includes(own));
  const script = path.join(T, "say.mjs");
  fs.writeFileSync(script, 'process.stdout.write("node program ran " + process.argv[2])');
  check("nodeJsProgram runs a script", spawnSync(a.nodeJsProgram, [script, "ok"], { encoding: "utf8", env: {} }).stdout === "node program ran ok");

  const command = process.platform === "linux"
    ? ["cmdline", "environ"].map((f) => fs.readFileSync(`/proc/${first.pid}/${f}`, "utf8").split("\0").join(" ")).join(" ")
    : spawnSync("ps", ["-wwE", "-o", "command=", "-p", String(first.pid)], { encoding: "utf8" }).stdout;
  const names = [...command.matchAll(/(?:^|\s)([A-Z][A-Z0-9_]*)=/g)].map((m) => m[1]);
  check("instance runs on 127.0.0.1 with its own data folder", command.includes("--host 127.0.0.1") && command.includes(`--data-dir ${path.join(first.folder, "server-data")}`));
  check("the node's environment went along", names.includes("MARKER_OF_THE_NODE"));
  check("of the app's own names only the two it sets", JSON.stringify(names.filter((n) => n.startsWith("AUTOBYTEUS_")).sort()) === JSON.stringify(["AUTOBYTEUS_LAUNCH_OWNER_CREDENTIAL", "AUTOBYTEUS_SERVER_HOST"]), names.filter((n) => n.startsWith("AUTOBYTEUS_")));
  check("visibility and update switches are off", ["PRIVATE_NETWORK_VISIBLE=false", "OWNER_RUN_NETWORK_VISIBLE=false", "LOCAL_NETWORK_VISIBLE=false", "ENABLE_UPDATE_CHECKS=false", "AUTO_UPDATE_AGENT_RUNTIMES=false"].every((e) => command.includes(e)));
  check("no model key in the instance's command or environment", !command.includes(KEY_A) && !command.includes(KEY_B) && !command.includes("not-a-real-key"));

  say("instance log, socket lines:", JSON.stringify(fs.readFileSync(path.join(first.folder, "server.log"), "utf8").split("\n").filter((l) => /socket/i.test(l) && /not opened|longer than/i.test(l)).map((l) => l.slice(0, 120))));
  const inInstance = (q, v) => gqlAt(a.address, own, q, v);
  const rings = await (await fetch(`${a.address}/rest/vault`, { headers: { authorization: `Bearer ${own}` } })).json();
  check("the instance's Key Vault has the node's keyring key in use", JSON.stringify(rings).includes("provider.deepseek.api-key"), rings.keyrings?.map((r) => [r.id, Boolean(r.inUse)]));
  const agents = (await inInstance("{agentDefinitions{id}}")).agentDefinitions.map((d) => d.id);
  check("the instance has the tested agent and not the builder", agents.includes("echo") && !agents.includes("builder"), agents);
  const echoModel = await modelOf(a.address, own, "Fake A");
  const requestsBefore = model.seen.requests.length;
  const echoRun = await createRun(a.address, own, "echo", echoModel);
  await sayTo(a.address, own, echoRun, "hello");
  const answered = await until(() => model.seen.requests.slice(requestsBefore).find((r) => r.url.endsWith("/chat/completions")), 30_000);
  check("a run in the instance reaches the model with the copied key", answered?.key === KEY_A.slice(0, 6), answered);
  const recordFile = path.join(a.memoryFolder, "agents", echoRun, "run_metadata.json");
  check("its records are in memoryFolder", Boolean(await until(() => fs.existsSync(recordFile), 10_000)));
  check("nothing of the instance is in the node's data folder", spawnSync("grep", ["-rl", a.instanceId, path.join(data, "db"), path.join(data, "secrets")], { encoding: "utf8" }).stdout === "");

  const stopped = await order(builder, `STOP ${a.instanceId}`);
  check("stop answers {stopped:true}", stopped.result === '{"stopped":true}', stopped.result);
  check("process and folder are gone when stop answers", !alive(first.pid) && instanceFolders().length === 0, { seconds: stopped.seconds, folders: instanceFolders() });
  const again = await order(builder, `STOP ${a.instanceId}`);
  check("a second stop says not found", String(again.result).includes("EVALUATION_INSTANCE_NOT_FOUND"), again.result);
  const bad = await order(builder, `START ${path.join(T, "nothing-here")}`);
  check("a wrong package folder is refused and leaves nothing", String(bad.result).includes("EVALUATION_INSTANCE_PACKAGE_INVALID") && instanceFolders().length === 0, bad.result);

  // ---- the conversation is stopped: the minute sweep removes the instance
  const second = await startInstance(builder);
  const terminated = (await gql("mutation($r:String!){terminateAgentRun(agentRunId:$r){success message}}", { r: builder })).terminateAgentRun;
  const stoppedAt = Date.now();
  check("the builder's run is stopped", terminated.success, terminated);
  const gone = await until(() => !alive(second.pid) && instanceFolders().length === 0, 200_000);
  check("its instance goes within the sweeps", Boolean(gone), { seconds: (Date.now() - stoppedAt) / 1000 });

  // ---- the node is killed: the instance ends itself, the next start deletes the rest
  const builder2 = await createRun(`http://127.0.0.1:${port}`, credential, "builder", builderModel);
  const third = await startInstance(builder2);
  parent.kill("SIGKILL");
  const killedAt = Date.now();
  check("the instance's server ends by itself when the node is killed", Boolean(await until(() => !alive(third.pid), 30_000)), { seconds: (Date.now() - killedAt) / 1000 });
  check("its folder is left", fs.existsSync(third.folder));
  await startParent();
  check("the next start deletes the left folder", Boolean(await until(() => !fs.existsSync(third.folder), 30_000)));

  // ---- the node closes: its instances go with it
  const builder3 = await createRun(`http://127.0.0.1:${port}`, credential, "builder", builderModel);
  const fourth = await startInstance(builder3);
  const fifth = await startInstance(builder3);
  const exited = new Promise((resolve) => parent.once("exit", resolve));
  const closingAt = Date.now();
  parent.send("autobyteus.embedded-server.shutdown.v1:request");
  const code = await exited;
  check("the node closes cleanly", code === 0, { code, seconds: (Date.now() - closingAt) / 1000 });
  check("both instances are gone with it", !alive(fourth.pid) && !alive(fifth.pid) && instanceFolders().length === 0, instanceFolders());

  const logs = fs.readFileSync(path.join(T, "parent.log"), "utf8");
  check("the node's log carries no model key or instance credential", !logs.includes(KEY_A) && !logs.includes(KEY_B) && !logs.includes(own));
  say("node log lines of the area:", JSON.stringify(logs.split("\n").filter((l) => l.includes("EVALUATION_INSTANCE")).slice(0, 8)));
} catch (error) {
  failures++;
  say("PROBE FAILED", error.stack ?? String(error));
} finally {
  if (parent && parent.exitCode === null && parent.signalCode === null) parent.kill("SIGKILL");
  model.close();
  say(failures ? `${failures} check(s) failed` : "all checks passed", "| test folder", T);
  process.exit(failures ? 1 : 0);
}
