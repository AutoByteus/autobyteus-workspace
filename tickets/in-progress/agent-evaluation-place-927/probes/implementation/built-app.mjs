// Probe for autobyteus-927 on a built desktop app: a test instance of this worktree's build, started with
// `pnpm isolated-app start`. A real agent run of that app (AutoByteus runtime, fake model) calls the two tools; agents
// in the evaluation instance then run one short turn on each ready runtime with this computer's own accounts; then the
// app is closed, killed and crashed. Only processes of the test instance are signalled. No credential is printed.
// Start the test app with USER in the environment: without it `claude` finds no sign-in on macOS.
//   node built-app.mjs <result of `isolated-app start` as JSON> <repository root> [--vendors=claude_agent_sdk,...]
import { execFileSync, spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { startFakeModel } from "./fake-model.mjs";

const started = JSON.parse(fs.readFileSync(process.argv[2], "utf8")).result;
const repo = path.resolve(process.argv[3]);
const vendors = (process.argv.find((a) => a.startsWith("--vendors="))?.slice(10) ?? "").split(",").filter(Boolean);
const T = fs.realpathSync(fs.mkdtempSync("/private/tmp/927b-"));
const t0 = Date.now();
const say = (...a) => console.log(`${((Date.now() - t0) / 1000).toFixed(1).padStart(6)}s`, ...a);
let failures = 0;
const check = (name, ok, detail) => { if (!ok) failures++; say(ok ? "PASS" : "FAIL", name, detail === undefined ? "" : JSON.stringify(detail).slice(0, 500)); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (what, ms) => { const end = Date.now() + ms; while (Date.now() < end) { const got = await what(); if (got) return got; await sleep(200); } return null; };
const alive = (pid) => { try { process.kill(pid, 0); return true; } catch { return false; } };
const ps = (pid, format, env = false) => spawnSync("ps", [env ? "-wwE" : "-ww", "-o", `${format}=`, "-p", String(pid)], { encoding: "utf8" }).stdout.trim();
const isolatedApp = (...args) => JSON.parse(execFileSync(process.execPath, [path.join(repo, "autobyteus-web/scripts/isolated-app/cli.mjs"), ...args], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }));

say("instance fields of isolated-app:", Object.keys(started).join(", "));
let app;
/** The test app's main process, its embedded server and that server's launch credential (never printed). */
const attach = async (result) => {
  const port = Number(new URL(result.backendUrl ?? `http://127.0.0.1:${result.serverPort}`).port);
  const found = await until(() => {
    const pid = Number(spawnSync("lsof", ["-nP", `-iTCP:${port}`, "-sTCP:LISTEN", "-t"], { encoding: "utf8" }).stdout.trim().split("\n")[0]);
    return pid || null;
  }, 90_000);
  if (!found) throw new Error("No server listens on " + port);
  const credential = ps(found, "command", true).match(/(?:^|\s)AUTOBYTEUS_LAUNCH_OWNER_CREDENTIAL=(\S+)/)?.[1];
  if (!credential) throw new Error("The server's environment has no launch credential");
  const address = `http://127.0.0.1:${port}`;
  await until(() => fetch(`${address}/rest/health`).then((r) => r.ok, () => false), 90_000);
  app = { address, credential, serverPid: found, mainPid: Number(ps(found, "ppid")), id: result.instanceId };
  say("test app: main pid", app.mainPid, "server pid", app.serverPid, "address", address);
};

const gqlAt = async (address, cred, query, variables = {}) => {
  const r = await fetch(`${address}/graphql`, { method: "POST", headers: { "content-type": "application/json", authorization: `Bearer ${cred}` },
    body: JSON.stringify({ query, variables }) });
  const answer = await r.json();
  if (answer.errors) throw new Error(JSON.stringify(answer.errors).slice(0, 500));
  return answer.data;
};
const gql = (query, variables) => gqlAt(app.address, app.credential, query, variables);

const modelsOf = async (address, cred, runtimeKind, providerName) => {
  const snapshots = async () => (await gqlAt(address, cred, `{providerModelCatalogSnapshots(runtimeKind:"${runtimeKind}"){ownerProvider{id name} llmModels{modelIdentifier}}}`)).providerModelCatalogSnapshots;
  let all = await snapshots();
  const mine = () => providerName ? all.filter((s) => s.ownerProvider.name === providerName) : all;
  if (!mine().some((s) => s.llmModels.length)) {
    for (const s of mine()) {
      await gqlAt(address, cred, "mutation($p:String!,$r:String!){ensureProviderModelCatalog(providerId:$p,runtimeKind:$r){__typename}}", { p: s.ownerProvider.id, r: runtimeKind });
    }
    all = await snapshots();
  }
  return mine().flatMap((s) => s.llmModels.map((m) => m.modelIdentifier));
};

const createRun = async (address, cred, agentDefinitionId, llmModelIdentifier, runtimeKind = "autobyteus") => {
  const workspace = fs.mkdtempSync(path.join(T, "ws-"));
  const { createAgentRun } = await gqlAt(address, cred, "mutation($i:CreateAgentRunInput!){createAgentRun(input:$i){success message runId}}",
    { i: { agentDefinitionId, runtimeKind, llmModelIdentifier, autoExecuteTools: true, workspaceRootPath: workspace } });
  if (!createAgentRun.success) throw new Error(createAgentRun.message);
  return createAgentRun.runId;
};

/** Sends one message. With `whole`, listens to the turn's end and returns what came. */
const sayTo = (address, cred, runId, text, whole = false) => new Promise((resolve, reject) => {
  const ws = new WebSocket(`${address.replace("http", "ws")}/ws/agent/${runId}`, { headers: { authorization: `Bearer ${cred}` } });
  const id = "m" + Date.now();
  const got = { text: "", types: new Set(), end: null, error: null };
  const done = () => { clearTimeout(timer); ws.close(); resolve(got); };
  const timer = setTimeout(done, whole ? 150_000 : 2_000);
  ws.onmessage = ({ data: raw }) => {
    const event = JSON.parse(raw);
    got.types.add(event.type);
    if (event.type === "CONNECTED") ws.send(JSON.stringify({ type: "SEND_MESSAGE",
      payload: { content: text, context_file_paths: [], image_urls: [], message_id: id, dedupe_key: id } }));
    if (!whole) return;
    if (event.type === "SEGMENT_CONTENT") got.text += event.payload?.delta ?? "";
    if (event.type === "SEGMENT_CONTENT_BATCH") got.text += (event.payload?.items ?? []).map((item) => item.delta ?? "").join("");
    if (event.type === "ERROR" || event.type === "TURN_FAILED") got.error = JSON.stringify(event.payload).slice(0, 400);
    if (["TURN_COMPLETED", "TURN_FAILED", "TURN_INTERRUPTED"].includes(event.type)) { got.end = event.type; done(); }
    if (event.type === "ERROR") setTimeout(done, 3_000);
  };
  ws.onerror = () => { clearTimeout(timer); reject(new Error("socket error")); };
});

const KEY_A = "fake-a-" + randomBytes(9).toString("hex"), KEY_B = "fake-b-" + randomBytes(9).toString("hex");
const accepted = new Set([KEY_A, KEY_B]);
const model = await startFakeModel(accepted);

/** Sends the order to the builder and gives the next tool result the model was handed. */
const order = async (runId, text, ms = 90_000) => {
  const before = model.seen.toolResults.length;
  const began = Date.now();
  await sayTo(app.address, app.credential, runId, text);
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

const agent = (root, id, name, toolNames) => {
  const folder = path.join(root, "agents", id);
  fs.mkdirSync(folder, { recursive: true });
  fs.writeFileSync(path.join(folder, "agent.md"), `---\nname: ${name}\ndescription: ${name} of the probe.\ncategory: test\n---\nYou do short test orders. Answer in one word when asked to.\n`);
  fs.writeFileSync(path.join(folder, "agent-config.json"), JSON.stringify({ toolNames }));
};
const tested = path.join(T, "tested"), builderPackage = path.join(T, "builder");
agent(tested, "echo", "Echo", []);
agent(builderPackage, "builder", "Builder", ["start_evaluation_instance", "stop_evaluation_instance"]);

const VENDOR_HOMES = [".claude", ".codex", ".gemini", ".grok"].map((n) => path.join(os.homedir(), n)).filter((f) => fs.existsSync(f));
const chatFiles = (chatId) => spawnSync("find", [...VENDOR_HOMES, "-name", `*${chatId}*`], { encoding: "utf8", maxBuffer: 1 << 24 }).stdout.split("\n").filter(Boolean).map((f) => f.replace(os.homedir(), "~"));
/** Lines of Grok's per-folder prompt histories that belong to one chat: a file name search does not see them. */
const promptLines = (chatId) => {
  const sessions = path.join(os.homedir(), ".grok", "sessions");
  if (!fs.existsSync(sessions)) return 0;
  return fs.readdirSync(sessions).map((folder) => path.join(sessions, folder, "prompt_history.jsonl")).filter((file) => fs.existsSync(file))
    .flatMap((file) => fs.readFileSync(file, "utf8").split("\n")).filter((line) => line.includes(`"session_id":"${chatId}"`)).length;
};
const cheapest = (runtimeKind, models) => {
  const wishes = { claude_agent_sdk: [/haiku/i], codex_app_server: [/mini|luna|nano/i], antigravity_cli: [/flash.*low/i, /flash/i], grok_build: [/fast|mini/i] }[runtimeKind] ?? [];
  return wishes.map((w) => models.find((m) => w.test(m))).find(Boolean) ?? models[0];
};

try {
  await attach(started);
  const existing = (await gql("{agentDefinitions{id}}")).agentDefinitions.map((d) => d.id);
  say("the test app's own agents before the probe:", existing.length);
  await gql("mutation($i:CustomProviderInputObject!){createCustomProvider(input:$i){__typename}}", { i: { name: "Fake A", baseUrl: `http://127.0.0.1:${model.port}/v1`, apiKey: KEY_A } });
  await gql("mutation($i:CustomProviderInputObject!){createCustomProvider(input:$i){__typename}}", { i: { name: "Fake B", baseUrl: `http://127.0.0.1:${model.port}/v1`, apiKey: KEY_B } });
  accepted.delete(KEY_B);
  await gql("mutation($i:ImportAgentPackageInput!){importAgentPackage(input:$i){__typename}}", { i: { sourceKind: "LOCAL_PATH", source: builderPackage } });
  const [builderModel] = await modelsOf(app.address, app.credential, "autobyteus", "Fake A");
  const builder = await createRun(app.address, app.credential, "builder", builderModel);

  const first = await startInstance(builder);
  const a = first.answer;
  say("start took", first.seconds.toFixed(1), "s; answer", JSON.stringify(a));
  check("start from the built app answers with the tested agent", /^ei_[0-9a-f]{10}$/.test(a.instanceId) && JSON.stringify(a.agents) === '[{"id":"echo","name":"Echo"}]');
  check("the refused key is named, without the key", a.keysNotCopied?.length === 1 && a.keysNotCopied[0].key === "Fake B" && !JSON.stringify(a).includes(KEY_B), a.keysNotCopied);
  const own = fs.readFileSync(a.credentialFile, "utf8");
  const program = ps(first.pid, "command");
  const names = [...ps(first.pid, "command", true).matchAll(/(?:^|\s)([A-Z][A-Z0-9_]*)=/g)].map((m) => m[1]);
  say("instance program:", program.split(" --")[0]);
  check("the instance is the app's own program run as Node", program.includes(".app/Contents/") && names.includes("ELECTRON_RUN_AS_NODE"));
  const script = path.join(T, "say.mjs");
  fs.writeFileSync(script, 'process.stdout.write("node program ran " + process.argv[2])');
  check("nodeJsProgram runs a script", spawnSync(a.nodeJsProgram, [script, "ok"], { encoding: "utf8", env: {} }).stdout === "node program ran ok");
  check("no model key and no parent credential in the instance's command or environment", !ps(first.pid, "command", true).includes(KEY_A) && !ps(first.pid, "command", true).includes(app.credential));

  const chats = [];
  const turn = async (address, cred, runtimeKind, chosen) => {
    const run = await createRun(address, cred, "echo", chosen, runtimeKind);
    const answer = await sayTo(address, cred, run, "Reply with the single word ready.", true);
    const ok = answer.end === "TURN_COMPLETED" && /ready/i.test(answer.text) && !answer.types.has("TOOL_APPROVAL_REQUESTED");
    return { run, ok, seen: { end: answer.end, text: answer.text.slice(0, 60), error: answer.error?.match(/"code":"([A-Z_]+)"/)?.[1] ?? null } };
  };
  if (vendors.length) await gql("mutation($i:ImportAgentPackageInput!){importAgentPackage(input:$i){__typename}}", { i: { sourceKind: "LOCAL_PATH", source: tested } });
  for (const runtimeKind of vendors) {
    const availability = (await gqlAt(a.address, own, `{runtimeAvailability(runtimeKind:"${runtimeKind}"){enabled reason}}`)).runtimeAvailability;
    if (!availability.enabled) { say("NOT READY in the instance:", runtimeKind, availability.reason); continue; }
    try {
      const models = await modelsOf(a.address, own, runtimeKind);
      const chosen = cheapest(runtimeKind, models);
      say(runtimeKind, "models in the instance:", models.join(" "), "| chosen", chosen);
      const control = await turn(app.address, app.credential, runtimeKind, chosen);
      const inInstance = await turn(a.address, own, runtimeKind, chosen);
      check(`${runtimeKind} (${chosen}): the app itself answers (control)`, control.ok, control.seen);
      check(`${runtimeKind} (${chosen}): a run in the instance answers without asking`, inInstance.ok, inInstance.seen);
      const record = JSON.parse(fs.readFileSync(path.join(a.memoryFolder, "agents", inInstance.run, "run_metadata.json"), "utf8"));
      if (record.platformAgentRunId) chats.push({ runtimeKind, chatId: record.platformAgentRunId });
    } catch (error) {
      check(`${runtimeKind}: a run in the instance`, false, String(error.message ?? error));
    }
  }
  for (const chat of chats) {
    const found = chatFiles(chat.chatId);
    say(chat.runtimeKind, "keeps this chat in the home folders:", found.length, JSON.stringify(found.map((f) => f.split(chat.chatId).join("<id>"))).slice(0, 700));
  }

  const stopped = await order(builder, `STOP ${a.instanceId}`);
  check("stop answers {stopped:true}; process and folder are gone", stopped.result === '{"stopped":true}' && !alive(first.pid) && !fs.existsSync(first.folder), { result: stopped.result, seconds: stopped.seconds });
  for (const chat of chats) {
    const left = chatFiles(chat.chatId);
    check(`${chat.runtimeKind}: nothing of its test chat is left in the home folders`, left.length === 0, left);
    if (chat.runtimeKind === "grok_build") check("grok_build: no prompt history holds a line of the test chat", promptLines(chat.chatId) === 0, promptLines(chat.chatId));
  }

  // ---- the app is closed (quit): its instances go with it
  const second = await startInstance(builder);
  let at = Date.now();
  process.kill(app.mainPid, "SIGTERM");
  check("quitting the app removes its instance", Boolean(await until(() => !alive(second.pid) && !fs.existsSync(second.folder), 40_000)), { seconds: (Date.now() - at) / 1000, pidAlive: alive(second.pid), folder: fs.existsSync(second.folder) });
  const quit = await until(() => !alive(app.mainPid) && !alive(app.serverPid), 30_000);
  say("app and server gone after the quit:", Boolean(quit), "after", (Date.now() - at) / 1000, "s");

  // ---- the app's main process is killed: the embedded server loses its parent channel
  await attach(isolatedApp("restart", app.id).result);
  const builder2 = await createRun(app.address, app.credential, "builder", (await modelsOf(app.address, app.credential, "autobyteus", "Fake A"))[0]);
  const third = await startInstance(builder2);
  at = Date.now();
  const killedServer = app.serverPid;
  process.kill(app.mainPid, "SIGKILL");
  check("after the app is killed its server ends by itself", Boolean(await until(() => !alive(killedServer), 40_000)), { seconds: (Date.now() - at) / 1000 });
  check("and the instance with it", Boolean(await until(() => !alive(third.pid), 40_000)), { seconds: (Date.now() - at) / 1000, folderLeft: fs.existsSync(third.folder) });

  await attach(isolatedApp("restart", app.id).result);
  check("after the next start nothing of that instance is left", Boolean(await until(() => !fs.existsSync(third.folder), 40_000)));

  // ---- app and server die together (a crash): the instance ends itself, the next start deletes the rest
  const builder3 = await createRun(app.address, app.credential, "builder", (await modelsOf(app.address, app.credential, "autobyteus", "Fake A"))[0]);
  const fourth = await startInstance(builder3);
  at = Date.now();
  process.kill(app.serverPid, "SIGKILL");
  process.kill(app.mainPid, "SIGKILL");
  check("after a crash of both the instance's server ends by itself", Boolean(await until(() => !alive(fourth.pid), 30_000)), { seconds: (Date.now() - at) / 1000 });
  check("its folder is left", fs.existsSync(fourth.folder));
  await attach(isolatedApp("restart", app.id).result);
  check("the next start of the app deletes the left folder", Boolean(await until(() => !fs.existsSync(fourth.folder), 40_000)));
} catch (error) {
  failures++;
  say("PROBE FAILED", error.stack ?? String(error));
} finally {
  model.close();
  say(failures ? `${failures} check(s) failed` : "all checks passed", "| test folder", T);
  process.exit(failures ? 1 : 0);
}
