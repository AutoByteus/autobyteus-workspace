// autobyteus-927 API-14 (UC-014, AC-012) and API-15 (UC-009, AC-013, AC-023) on the built desktop app of this branch: a
// real Claude builder starts an evaluation instance, has a real Claude agent answer in it through a script it runs itself,
// and stops it; then the app is quit, and force-quit, while a tested agent runs a command; after each next start nothing
// is left and the same conversation goes on. The force quit runs only with FORCE=1. Only processes of the test app are signalled. Markers are made by the test
// script, never printed, and never seen by the builder.
//   node journey.mjs <file with the result of `isolated-app start --from-worktree`> <script that runs isolated-app>
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { alive, BUILDER_TOOLS, check, clientOf, ps, say, sleep, tally, TICKET_REPO, until, writeAgent } from "./harness.mjs";

const started = JSON.parse(fs.readFileSync(process.argv[2], "utf8")).result;
const appTool = process.argv[3];
const T = fs.realpathSync(fs.mkdtempSync("/private/tmp/api927/journey-"));
const stamp = path.join(T, "stamp");
fs.writeFileSync(stamp, "");
const HOME = os.homedir();
const CLAUDE_TMP = `/private/tmp/claude-${process.getuid()}`;
const workspace = path.join(T, "builder-ws"), out = path.join(T, "out"), tested = path.join(T, "tested");
fs.mkdirSync(workspace);
fs.mkdirSync(out);

// The test script a builder is given (in a real run the evaluator's own scripts): one message to an agent in the instance.
fs.writeFileSync(path.join(workspace, "run-test.js"), `const fs = require("fs"), path = require("path"), crypto = require("crypto");
const [address, credentialFile, memoryFolder, seconds] = process.argv.slice(2);
const out = ${JSON.stringify(out)};
const credential = fs.readFileSync(credentialFile, "utf8").trim();
const headers = { "content-type": "application/json", authorization: "Bearer " + credential };
const gql = async (query, variables = {}) => {
  const a = await (await fetch(address + "/graphql", { method: "POST", headers, body: JSON.stringify({ query, variables }) })).json();
  if (a.errors) throw new Error(JSON.stringify(a.errors).slice(0, 500));
  return a.data;
};
const snapshots = async () => (await gql('{providerModelCatalogSnapshots(runtimeKind:"claude_agent_sdk"){ownerProvider{id} llmModels{modelIdentifier}}}')).providerModelCatalogSnapshots;
(async () => {
  let all = await snapshots();
  if (!all.some((s) => s.llmModels.length)) {
    for (const s of all) await gql("mutation($p:String!,$r:String!){ensureProviderModelCatalog(providerId:$p,runtimeKind:$r){__typename}}", { p: s.ownerProvider.id, r: "claude_agent_sdk" });
    all = await snapshots();
  }
  const model = all.flatMap((s) => s.llmModels.map((m) => m.modelIdentifier)).find((m) => /haiku/i.test(m));
  const testedWorkspace = path.join(out, "tested-ws");
  fs.mkdirSync(testedWorkspace, { recursive: true });
  const { createAgentRun } = await gql("mutation($i:CreateAgentRunInput!){createAgentRun(input:$i){success message runId}}",
    { i: { agentDefinitionId: seconds ? "worker-927" : "echo-927", runtimeKind: "claude_agent_sdk", llmModelIdentifier: model, autoExecuteTools: true, workspaceRootPath: testedWorkspace } });
  if (!createAgentRun.success) throw new Error(createAgentRun.message);
  const runId = createAgentRun.runId;
  const marker = "MK" + crypto.randomBytes(8).toString("hex");
  fs.appendFileSync(path.join(out, "markers"), marker + "\\n");
  const text = seconds ? "This is a test. The code is " + marker + ". Run exactly this command with your shell tool, in the foreground, and wait for it to end: sleep " + seconds + " . Then answer done."
    : "This is a test. Answer with exactly this code and nothing else: " + marker;
  const chat = setInterval(() => {
    try {
      const id = JSON.parse(fs.readFileSync(path.join(memoryFolder, "agents", runId, "run_metadata.json"), "utf8")).platformAgentRunId;
      if (id) { fs.appendFileSync(path.join(out, "chats"), id + "\\n"); clearInterval(chat); }
    } catch {}
  }, 300);
  let reply = "";
  const end = await new Promise((resolve, reject) => {
    const ws = new WebSocket(address.replace("http", "ws") + "/ws/agent/" + runId, { headers: { authorization: headers.authorization } });
    ws.onmessage = ({ data }) => {
      const event = JSON.parse(data);
      if (event.type === "CONNECTED") ws.send(JSON.stringify({ type: "SEND_MESSAGE", payload: { content: text, context_file_paths: [], image_urls: [], message_id: "m1", dedupe_key: "m1" } }));
      if (event.type === "SEGMENT_CONTENT") reply += event.payload?.delta ?? "";
      if (event.type === "SEGMENT_CONTENT_BATCH") reply += (event.payload?.items ?? []).map((i) => i.delta ?? "").join("");
      if (["TURN_COMPLETED", "TURN_FAILED", "TURN_INTERRUPTED", "ERROR"].includes(event.type)) { ws.close(); resolve(event.type); }
    };
    ws.onerror = () => reject(new Error("socket error"));
  });
  fs.appendFileSync(path.join(out, "results"), String(end === "TURN_COMPLETED" && reply.includes(marker)) + "\\n");
  console.log("turn of the tested agent: " + end + "; it repeated the code: " + reply.includes(marker));
  process.exit(0);
})().catch((error) => { console.log("the test script failed: " + error.message); process.exit(1); });
`);
writeAgent(tested, "echo-927", "Echo927", [], "You do short test orders.");
writeAgent(tested, "worker-927", "Worker927", [], "You do test orders with your own tools, exactly as asked.");

const lines = (name) => { try { return fs.readFileSync(path.join(out, name), "utf8").split("\n").filter(Boolean); } catch { return []; } };
const folders = () => fs.readdirSync(os.tmpdir()).filter((n) => n.startsWith("autobyteus-evaluation-")).map((n) => path.join(os.tmpdir(), n));
const short = (f) => f.replace(T, "<run>").replace(HOME, "~").replace(os.tmpdir(), "<tmp>");
const roots = () => [path.join(HOME, ".claude"), path.join(HOME, ".claude.json"), CLAUDE_TMP, started.dataRoot, ...folders()].filter((p) => fs.existsSync(p));
/** Files changed since this run began that hold one of the markers (names only). */
const holding = (markers, where = roots()) => {
  if (!markers.length) return [];
  const changed = spawnSync("find", [...where, "-type", "f", "-newer", stamp, "-print0"], { encoding: "buffer", maxBuffer: 1 << 28 }).stdout;
  const found = spawnSync("xargs", ["-0", "grep", "-a", "-l", "-F", ...markers.flatMap((m) => ["-e", m])], { input: changed, encoding: "utf8", maxBuffer: 1 << 26 }).stdout;
  return found.split("\n").filter(Boolean).map(short);
};
const named = (ids) => ids.flatMap((id) => spawnSync("find", [path.join(HOME, ".claude"), started.dataRoot, "-name", `*${id}*`], { encoding: "utf8", maxBuffer: 1 << 26 }).stdout.split("\n").filter(Boolean)).map(short);
const processes = () => spawnSync("ps", ["-Ao", "pid=,ppid=,command="], { encoding: "utf8", maxBuffer: 1 << 24 }).stdout.split("\n").filter(Boolean)
  .map((l) => { const m = l.trim().match(/^(\d+)\s+(\d+)\s+(.*)$/); return { pid: Number(m[1]), ppid: Number(m[2]), command: m[3] }; });
const under = (pid, ancestor, all = processes()) => { for (let at = all.find((p) => p.pid === pid), n = 0; at && n < 30; at = all.find((p) => p.pid === at.ppid), n++) if (at.pid === ancestor) return true; return false; };

let app;
const attach = async (result) => {
  const port = Number(new URL(result.backendUrl).port);
  const serverPid = await until(() => Number(spawnSync("lsof", ["-nP", `-iTCP:${port}`, "-sTCP:LISTEN", "-t"], { encoding: "utf8" }).stdout.trim().split("\n")[0]) || null, 90_000);
  if (!serverPid) throw new Error("No server listens on " + port);
  const credential = spawnSync("ps", ["-wwE", "-o", "command=", "-p", String(serverPid)], { encoding: "utf8" }).stdout.match(/(?:^|\s)AUTOBYTEUS_LAUNCH_OWNER_CREDENTIAL=(\S+)/)?.[1];
  if (!credential) throw new Error("The server's environment has no launch credential");
  await until(() => fetch(`${result.backendUrl}/rest/health`).then((r) => r.ok, () => false), 90_000);
  app = { ...clientOf(result.backendUrl, credential, T), serverPid, mainPid: Number(ps(serverPid, "ppid")), id: result.instanceId };
  say("test app", app.id, "main pid", app.mainPid, "server pid", serverPid);
};
const restart = async () => attach(JSON.parse(execFileSync(appTool, ["restart", app.id], { encoding: "utf8" })).result);

/** The instance a builder's turn started, seen from outside: its folder appears in the temporary folder. */
const appears = async (known) => {
  const folder = await until(() => folders().find((f) => !known.includes(f) && fs.existsSync(path.join(f, "instance.json"))), 180_000, 100);
  if (!folder) return null;
  return { folder, pid: JSON.parse(fs.readFileSync(path.join(folder, "instance.json"), "utf8")).pid };
};
const gone = (i) => !alive(i.pid) && !fs.existsSync(i.folder);
const ask = (run, seconds) => `Please test the agent package in ${tested} in an evaluation instance. Do these steps:
1. Start an evaluation instance with that package (start_evaluation_instance).
2. From the folder ${workspace}, run in your shell: "<nodeJsProgram>" run-test.js "<address>" "<credentialFile>" "<memoryFolder>"${seconds ? ` ${seconds}` : ""} with the values of the start answer. It can take long; use a timeout of ten minutes and do not run it in the background.
3. Stop the instance (stop_evaluation_instance).
4. Tell me in one sentence what the script printed.
Do not read other files and never print the credential file.`;

try {
  await attach(started);
  check("the test app is the build of this branch", started.executablePath.startsWith(TICKET_REPO), started.executablePath.replace(HOME, "~"));
  const vault = await app.vault("");
  say("the test app's key vault:", JSON.stringify(vault.body).replace(/"[A-Za-z0-9_-]{40,}"/g, '"<long>"').slice(0, 500));
  const builderId = (await app.gql("mutation($input:CreateAgentDefinitionInput!){createAgentDefinition(input:$input){id}}",
    { input: { name: "Builder 927", role: "assistant", description: "Probe", instructions: "You test agents. Do exactly the steps you are given.", toolNames: BUILDER_TOOLS } })).createAgentDefinition.id;
  const haiku = (await app.modelsOf("claude_agent_sdk")).find((m) => /haiku/i.test(m));
  const builder = await app.createRun(builderId, haiku, "claude_agent_sdk", workspace);

  // ---- API-14: the first test, then nothing of it is left
  let known = folders();
  const watching = appears(known);
  const turn = await app.send(builder, ask(builder, 0), { whole: true, ms: 400_000 });
  const first = await watching;
  say("builder's answer:", JSON.stringify(turn.text.slice(-400)));
  check("the builder's first test turn ends without an error", turn.end === "TURN_COMPLETED" && !turn.error, { end: turn.end, error: turn.error });
  check("no approval, key or sign-in was asked for", !turn.types.has("TOOL_APPROVAL_REQUESTED") && !/sign in|api key/i.test(turn.text), [...turn.types]);
  // Read from the test script's own record: the builder says it in its own words.
  check("a real Claude agent answered in the instance with the code", lines("results").join() === "true", lines("results"));
  check("after the builder's stop the instance process and its data folder are gone", Boolean(first) && gone(first), first && { pid: alive(first.pid), folder: fs.existsSync(first.folder) });
  await sleep(3_000);
  const marks = lines("markers"), chats = lines("chats");
  check("the tested run's chat ID was recorded by the test", marks.length === 1 && chats.length === 1, { markers: marks.length, chats: chats.length });
  check("no file or folder of ~/.claude or the app's data is named after the tested chat", named(chats).length === 0, named(chats));
  check("no file changed since the start holds the tested run's code: not ~/.claude, not the app's data folder", holding(marks).length === 0, holding(marks));

  /** One long test: waits until the tested agent's own command runs inside the instance, then ends the app. */
  const interrupted = async (name, seconds, signal) => {
    known = folders();
    const appearing = appears(known);
    await app.send(builder, ask(builder, seconds));
    const instance = await appearing;
    const command = instance && await until(() => { const all = processes(); return all.find((p) => new RegExp(`(^|[ /])sleep ${seconds}\\s*$`).test(p.command) && under(p.pid, instance.pid, all)); }, 240_000, 500);
    check(`${name}: the tested agent's command runs in the instance`, Boolean(command));
    const before = { instance: instance?.pid, server: app.serverPid, main: app.mainPid };
    const family = processes().filter((p) => p.pid !== app.mainPid && under(p.pid, app.mainPid)).map((p) => p.pid);
    const at = Date.now();
    process.kill(app.mainPid, signal);
    const ended = await until(() => !alive(before.instance) && !alive(before.server) && !alive(before.main), 60_000, 200);
    check(`${name}: the app, its server and the instance's server are gone`, Boolean(ended), { seconds: (Date.now() - at) / 1000, instance: alive(before.instance), server: alive(before.server), main: alive(before.main) });
    await sleep(5_000);
    const survivors = processes().filter((p) => family.includes(p.pid));
    say(`${name}: processes of the app's tree still running 5 s later:`, survivors.length, JSON.stringify(survivors.map((p) => p.command.replace(HOME, "~").slice(0, 90))));
    say(`${name}: instance folders left before the next start:`, folders().filter((f) => !known.includes(f)).length);
    await restart();
    check(`${name}: after the next start no instance folder or process is left`, Boolean(await until(() => gone(instance), 60_000)), { folder: fs.existsSync(instance.folder), pid: alive(instance.pid) });
    await sleep(5_000);
    const marks = lines("markers"), chats = lines("chats");
    check(`${name}: the interrupted tested run's chat and code are gone`, named(chats).length === 0 && holding(marks).length === 0, { named: named(chats), holding: holding(marks) });
    const again = await app.send(builder, "The app was closed during that test. Do not repeat it. Answer with the single word ready.", { whole: true, ms: 180_000 });
    check(`${name}: the same conversation goes on`, again.end === "TURN_COMPLETED" && /ready/i.test(again.text), { end: again.end, error: again.error, text: again.text.slice(-120) });
    return survivors;
  };
  await interrupted("quit during a test", 597, "SIGTERM");
  // A force quit leaves the app's own server running (the app does so without this ticket too): force-quit.mjs.
  if (process.env.FORCE) await interrupted("force quit during a test", 598, "SIGKILL");

  known = folders();
  const last = appears(known);
  const after = await app.send(builder, ask(builder, 0), { whole: true, ms: 400_000 });
  const lastInstance = await last;
  check("afterwards the conversation can test again", after.end === "TURN_COMPLETED" && lines("results").at(-1) === "true" && Boolean(lastInstance) && gone(lastInstance), { end: after.end, results: lines("results") });
  await sleep(3_000);
  check("at the end no tested chat or code is left anywhere searched", named(lines("chats")).length === 0 && holding(lines("markers")).length === 0, { named: named(lines("chats")), holding: holding(lines("markers")), markers: lines("markers").length, chats: lines("chats").length });
  say("Claude temporary folders named after the tested chats:", lines("chats").flatMap((id) => spawnSync("find", [CLAUDE_TMP, "-name", `*${id}*`], { encoding: "utf8" }).stdout.split("\n").filter(Boolean)).length);
  say("app log lines of the area:", JSON.stringify(fs.readFileSync(started.logPath, "utf8").split("\n").filter((l) => /EVALUATION_INSTANCE|autobyteus-evaluation/.test(l)).map((l) => l.slice(0, 200)).slice(0, 12)));
} catch (error) {
  tally.failures++;
  say("PROBE FAILED", error.stack ?? String(error));
} finally {
  say(tally.failures ? `${tally.failures} check(s) failed, ${tally.passes} passed` : `all ${tally.passes} checks passed`, "| test folder", T);
  process.exit(tally.failures ? 1 : 0);
}
