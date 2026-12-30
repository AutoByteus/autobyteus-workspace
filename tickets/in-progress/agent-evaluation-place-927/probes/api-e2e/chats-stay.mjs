// autobyteus-927 API-23 and API-25 (AC-012, AC-013, AC-023, DEC-040): tested agents on Claude, Antigravity, Grok and
// Codex write a chat and a long output in an evaluation instance. Removing the instance ends its whole process tree and
// deletes its folder; what the runtimes keep of the test in their own folders stays. Then a second instance, with the
// app's server killed while the tested agents run a command. Uses this computer's sign-ins; the builder is scripted.
// Codex runs the real program against a scripted model in a test CODEX_HOME. Markers are made here and never printed;
// only file names are. The test chats stay on this computer: their IDs are written to <run>/chats.json for removal.
//   node chats-stay.mjs [claude_agent_sdk,antigravity_cli,grok_build,codex_app_server]
// CONTROL=1: the same runs on the node itself, with no instance, ended by the app's normal quit and then by a kill. It
// shows what a runtime does to its own files when its program ends, to tell that apart from what the app does.
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { randomBytes } from "node:crypto";
import { spawnSync } from "node:child_process";
import { startFakeModel } from "../implementation/fake-model.mjs";
import { alive, BUILDER_TOOLS, check, instanceOf, makeRoot, naming, processList, programsOf, say, sleep, startNode, stillRunning, tally, treeOf, until, writeAgent } from "./harness.mjs";

const CONTROL = Boolean(process.env.CONTROL);
const RUNTIMES = (process.argv[2] ?? "claude_agent_sdk,antigravity_cli,grok_build,codex_app_server").split(",");
const WISH = { claude_agent_sdk: /haiku/i, antigravity_cli: /flash.*low|flash/i, grok_build: /fast|mini|grok/i, codex_app_server: /terra/i };
const root = makeRoot("chats");
const HOME = os.homedir();
const stamp = path.join(root.T, "started-at");
fs.writeFileSync(stamp, "");
const markers = Object.fromEntries(RUNTIMES.map((kind) => [kind, `MK${randomBytes(8).toString("hex")}`]));
const homes = [".claude", ".gemini", ".grok"].map((name) => path.join(HOME, name));
const short = (f) => f.replace(root.T, "<run>").replace(HOME, "~");
const holding = (marker) => {
  const changed = spawnSync("find", [...homes, "-type", "f", "-newer", stamp, "-print0"], { encoding: "buffer", maxBuffer: 1 << 28 }).stdout;
  const found = spawnSync("xargs", ["-0", "grep", "-a", "-l", "-F", "-e", marker], { input: changed, encoding: "utf8", maxBuffer: 1 << 26 }).stdout;
  return found.split("\n").filter(Boolean);
};


/** Codex's model: asks Codex once to run the script with its own shell, then ends the turn. */
let calls = 0;
const codexModel = http.createServer((request, response) => {
  let raw = "";
  request.on("data", (chunk) => { raw += chunk; });
  request.on("end", () => {
    if (request.method === "GET") {
      response.writeHead(200, { "content-type": "application/json" });
      return response.end(JSON.stringify({ object: "list", data: [{ id: "gpt-6.1-terra", object: "model" }] }));
    }
    const body = JSON.parse(raw || "{}");
    const workspaceOfTurn = raw.match(/WORKSPACE=([^\s"\\]+)/)?.[1];
    const ran = (body.input ?? []).some((item) => item.type === "custom_tool_call_output");
    const id = String(++calls);
    const head = { id: `resp_${id}`, object: "response", created_at: 1, model: String(body.model) };
    const item = workspaceOfTurn && !ran
      ? { id: `ctc_${id}`, type: "custom_tool_call", call_id: `call_${id}`, name: "exec", namespace: "functions", status: "completed",
        input: `const r = await tools.exec_command({ cmd: "sh codex_app_server.sh", workdir: "${workspaceOfTurn}", yield_time_ms: 20000, max_output_tokens: 200000 });\ntext(r.output);\n` }
      : { id: `msg_${id}`, type: "message", role: "assistant", status: "completed", content: [{ type: "output_text", text: "done", annotations: [] }] };
    response.writeHead(200, { "content-type": "text/event-stream", "cache-control": "no-cache" });
    let sequence = 0;
    const send = (type, data) => response.write(`event: ${type}\ndata: ${JSON.stringify({ type, sequence_number: sequence++, ...data })}\n\n`);
    send("response.created", { response: { ...head, status: "in_progress", output: [] } });
    if (item.type === "custom_tool_call") {
      send("response.output_item.added", { output_index: 0, item: { ...item, status: "in_progress", input: "" } });
      send("response.custom_tool_call_input.delta", { item_id: item.id, output_index: 0, call_id: item.call_id, delta: item.input });
    } else {
      send("response.output_item.added", { output_index: 0, item: { ...item, status: "in_progress", content: [] } });
      send("response.output_text.delta", { item_id: item.id, output_index: 0, content_index: 0, delta: "done" });
    }
    send("response.output_item.done", { output_index: 0, item });
    send("response.completed", { response: { ...head, status: "completed", output: [item],
      usage: { input_tokens: 100, output_tokens: 20, total_tokens: 120, input_tokens_details: { cached_tokens: 0 }, output_tokens_details: { reasoning_tokens: 0 } } } });
    response.end();
  });
});
await new Promise((resolve) => codexModel.listen(0, "127.0.0.1", resolve));
const codexHome = path.join(root.T, "codex");
fs.mkdirSync(codexHome, { mode: 0o700 });
fs.writeFileSync(path.join(codexHome, "auth.json"), JSON.stringify({ auth_mode: "apikey", OPENAI_API_KEY: "sk-synthetic" }), { mode: 0o600 });
fs.writeFileSync(path.join(codexHome, "config.toml"), ['model_provider = "probe"', "[model_providers.probe]", 'name = "Probe"',
  `base_url = "http://127.0.0.1:${codexModel.address().port}/v1"`, 'experimental_bearer_token = "fixture-pass"', 'wire_api = "responses"', ""].join("\n"));
homes.push(codexHome);
const isDatabase = (file) => /\.(db|sqlite)(-wal|-shm)?$/.test(file);
/** Rows of a vendor database that hold the marker, read from a copy: deleted rows leave bytes in free pages and logs. */
const rowsHolding = (file, marker) => {
  const copy = fs.mkdtempSync(path.join(root.T, "db-"));
  const main = file.replace(/-(wal|shm)$/, "");
  for (const suffix of ["", "-wal", "-shm"]) if (fs.existsSync(main + suffix)) fs.copyFileSync(main + suffix, path.join(copy, path.basename(main) + suffix));
  const sql = (query) => spawnSync("sqlite3", [path.join(copy, path.basename(main)), query], { encoding: "utf8" }).stdout.trim();
  let rows = 0;
  for (const table of sql("select name from sqlite_master where type='table';").split("\n").filter(Boolean)) {
    for (const column of sql(`select name from pragma_table_info('${table}');`).split("\n").filter(Boolean)) {
      rows += Number(sql(`select count(*) from "${table}" where instr(cast("${column}" as text), '${marker}') > 0;`) || 0);
    }
  }
  fs.rmSync(copy, { recursive: true, force: true });
  return rows;
};

/** A vendor's own marks that one of its programs runs; it removes them itself when the program ends. */
const liveness = (file) => /\/(presence|session-leases|session-writers)\/|\.(lock|pid)$|-(wal|shm)$/.test(file);
/** Every file at or below a path. */
const filesUnder = (at) => {
  if (!fs.existsSync(at)) return [];
  if (!fs.statSync(at).isDirectory()) return [at];
  return fs.readdirSync(at).flatMap((name) => filesUnder(path.join(at, name)));
};
/** The files of the vendor homes whose path carries `part` in a name. */
const namedAfter = (part) => [...new Set(spawnSync("find", [...homes, "-name", `*${part}*`], { encoding: "utf8", maxBuffer: 1 << 26 }).stdout
  .split("\n").filter(Boolean).flatMap(filesUnder))];
const times = (file, marker) => fs.readFileSync(file).toString("latin1").split(marker).length - 1;
/** What the vendor homes keep of these runs: the files with their bytes, and per database the rows with a marker. */
const snapshot = (runs) => {
  const holders = Object.fromEntries(runs.map((r) => [r.kind, holding(r.marker)]));
  const files = [...new Set([...Object.values(holders).flat(), ...runs.flatMap((r) => (r.chatId ? namedAfter(r.chatId) : [])),
    ...namedAfter(path.basename(root.T))])];
  const rows = runs.flatMap((r) => [...new Set(holders[r.kind].filter(isDatabase).map((f) => f.replace(/-(wal|shm)$/, "")))]
    .map((file) => ({ kind: r.kind, file, marker: r.marker, rows: rowsHolding(file, r.marker) })));
  return { holders, rows,
    bytes: new Map(files.filter((f) => !isDatabase(f)).map((f) => [f, fs.readFileSync(f)])),
    databases: files.filter(isDatabase).filter((f) => !/-(wal|shm)$/.test(f)),
    chatFiles: Object.fromEntries(runs.map((r) => [r.kind, r.chatId ? namedAfter(r.chatId) : []])),
    held: Object.fromEntries(runs.map((r) => [r.kind, new Map(holders[r.kind].filter((f) => !isDatabase(f)).map((f) => [f, times(f, r.marker)]))])) };
};
/** That everything of an earlier snapshot is still there. */
const stays = (when, was, runs) => {
  for (const { kind, marker, chatId } of runs) {
    const gone = [...was.held[kind]].filter(([file, n]) => !fs.existsSync(file) || times(file, marker) < n).map(([f]) => short(f));
    check(`${when}: ${kind}: every file that held the tested agent's output still holds all of it`, gone.length === 0, { files: was.held[kind].size, gone });
    if (!chatId) continue;
    const lost = was.chatFiles[kind].filter((f) => !fs.existsSync(f) && !liveness(f));
    check(`${when}: ${kind}: every file named after its chat is still there`, was.chatFiles[kind].length > 0 && lost.length === 0,
      { files: was.chatFiles[kind].length, lost: lost.map(short) });
  }
  const rows = was.rows.map((r) => ({ kind: r.kind, file: short(r.file), before: r.rows, after: fs.existsSync(r.file) ? rowsHolding(r.file, r.marker) : -1 }));
  check(`${when}: no database row of the test is gone`, rows.every((r) => r.after >= r.before), rows);
  const removed = [...was.bytes.keys()].filter((f) => !fs.existsSync(f) && !liveness(f));
  say(when, "liveness marks a runtime removed itself:", JSON.stringify([...was.bytes.keys()].filter((f) => !fs.existsSync(f) && liveness(f)).map(short)).slice(0, 600));
  const rewritten = [...was.bytes].filter(([f, bytes]) => fs.existsSync(f) && !liveness(f) && !fs.readFileSync(f).subarray(0, bytes.length).equals(bytes)).map(([f]) => f);
  const appended = [...was.bytes].filter(([f, bytes]) => fs.existsSync(f) && fs.statSync(f).size > bytes.length && !rewritten.includes(f)).map(([f]) => f);
  check(`${when}: of ${was.bytes.size} files the runtimes keep of this test, none is removed, shortened or rewritten`,
    removed.length === 0 && rewritten.length === 0 && was.databases.every((f) => fs.existsSync(f)), { removed: removed.map(short), rewritten: rewritten.map(short) });
  say(when, "files a runtime appended to in the meantime:", JSON.stringify(appended.map(short)).slice(0, 900));
  const fresh = namedAfter(path.basename(root.T)).filter((f) => !was.bytes.has(f) && !was.databases.includes(f) && !isDatabase(f));
  say(when, "files that appeared in the run's vendor folders:", JSON.stringify(fresh.map(short)).slice(0, 900));
};

const KEY = "invented-" + Math.random().toString(36).slice(2);
const model = await startFakeModel(new Set([KEY]));
const chats = [];
const trees = [];
let node;
try {
  node = await startNode(root, { env: { HOME, USER: process.env.USER, LOGNAME: process.env.USER, CODEX_HOME: codexHome } });
  await node.gql("mutation($i:CustomProviderInputObject!){createCustomProvider(input:$i){__typename}}", { i: { name: "Builder stand-in", baseUrl: `http://127.0.0.1:${model.port}/v1`, apiKey: KEY } });
  const tested = path.join(root.T, "tested");
  const does = "You do test orders. Do exactly what is asked with your tools, then answer with the single word done.";
  for (const kind of RUNTIMES) writeAgent(tested, kind.split("_")[0], kind.split("_")[0], [], does);
  const builderId = (await node.gql("mutation($input:CreateAgentDefinitionInput!){createAgentDefinition(input:$input){id}}",
    { input: { name: "Builder", role: "assistant", description: "Probe", instructions: "Do what is asked.", toolNames: BUILDER_TOOLS } })).createAgentDefinition.id;
  const llm = (await node.modelsOf("autobyteus", "Builder stand-in"))[0];
  const run = await node.createRun(builderId, llm);
  const order = async (text) => { const n = model.seen.toolResults.length; await node.send(run, text); return until(() => model.seen.toolResults[n], 90_000); };
  const startInstance = async () => instanceOf(JSON.parse(await order(`START ${tested}`)), root.T);
  /** A tested run on one runtime that runs its script; `whole` waits for the turn's end. */
  const testRun = async (instance, workspace, kind, script, marker, whole, agentId = kind.split("_")[0]) => {
    const models = await instance.modelsOf(kind);
    const chosen = models.find((m) => WISH[kind].test(m)) ?? models[0];
    fs.writeFileSync(path.join(workspace, `${kind}.sh`), script);
    const testedRun = await instance.createRun(agentId, chosen, kind, workspace);
    const turn = await instance.send(testedRun, `This is a test. Run the shell command \`sh ${kind}.sh\` once, in your working folder, in the foreground, and wait for it to end. Then answer done. WORKSPACE=${workspace}`, { whole, ms: 240_000 });
    const made = { kind, marker, testedRun, model: chosen, turn,
      chatId: () => { try { return JSON.parse(fs.readFileSync(path.join(instance.answer.memoryFolder, "agents", testedRun, "run_metadata.json"), "utf8")).platformAgentRunId ?? null; } catch { return null; } } };
    return made;
  };

  if (CONTROL) {
    const agents = {};
    for (const kind of RUNTIMES) agents[kind] = (await node.gql("mutation($input:CreateAgentDefinitionInput!){createAgentDefinition(input:$input){id}}",
      { input: { name: kind, role: "assistant", description: "Probe", instructions: does, toolNames: [] } })).createAgentDefinition.id;
    const own = { ...node, answer: { memoryFolder: path.join(node.data, "memory") } };
    const work = async (scriptOf, markerOf, whole, after) => {
      const workspace = node.workspace(), runs = [];
      for (const [i, kind] of RUNTIMES.entries()) {
        const marker = markerOf(kind);
        const made = await testRun(own, workspace, kind, scriptOf(kind, marker, i), marker, whole, agents[kind]);
        await after(kind, made, i);
        runs.push({ kind, marker, made });
      }
      await sleep(whole ? 10_000 : 5_000);
      for (const r of runs) r.chatId = r.made.chatId();
      chats.push(...runs.map(({ kind, chatId }) => ({ runtimeKind: kind, chatId })));
      trees.push(treeOf(node.child.pid));
      return runs;
    };
    const quit = await work((kind, marker) => `i=1\nwhile [ $i -le 6000 ]; do echo "${marker} line $i of the build log"; i=$((i+1)); done\n`, (kind) => markers[kind], true,
      async (kind, made) => check(`control: ${kind} runs the command on the node`, made.turn.end === "TURN_COMPLETED", { end: made.turn.end }));
    const wasQuit = snapshot(quit);
    await node.stop();
    await sleep(10_000);
    stays("control, after the app's normal quit", wasQuit, quit);
    await node.start();
    const running = (i) => processList().filter((p) => new RegExp(`(^|[ /])sleep ${711 + i}$`).test(p.command)).length > 0;
    const killed = await work((kind, marker, i) => `echo ${marker}\nsleep ${711 + i}\n`, () => `MK${randomBytes(8).toString("hex")}`, false,
      async (kind, made, i) => check(`control: ${kind}: its command is running`, Boolean(await until(() => running(i), 180_000, 500))));
    const wasKilled = snapshot(killed);
    await node.kill();
    await sleep(10_000);
    await node.start();
    await sleep(5_000);
    stays("control, after a kill and the next start", wasKilled, killed);
    check("control: nothing of these runs still runs", trees.flatMap(stillRunning).filter((p) => /sleep 71/.test(p.command)).length === 0);
  } else {
  // ---- API-23: the builder's stop
  const first = await startInstance();
  const workspace = node.workspace();
  const firstRuns = [];
  for (const kind of RUNTIMES) {
    // The script is in a file, so the long output carries the marker and the command line stays short.
    const script = `i=1\nwhile [ $i -le 6000 ]; do echo "${markers[kind]} line $i of the build log"; i=$((i+1)); done\n`;
    const made = await testRun(first, workspace, kind, script, markers[kind], true);
    check(`${kind}: the tested agent runs the command`, made.turn.end === "TURN_COMPLETED", { model: made.model, end: made.turn.end, error: made.turn.error?.slice(0, 300) });
    firstRuns.push({ kind, marker: markers[kind], chatId: made.chatId() });
  }
  chats.push(...firstRuns.map(({ kind, chatId }) => ({ runtimeKind: kind, chatId })));
  await sleep(10_000);
  const was = snapshot(firstRuns);
  for (const { kind, chatId } of firstRuns) {
    say(kind, "before the stop: output in", was.holders[kind].length, "files; named after its chat:", was.chatFiles[kind].length, JSON.stringify(was.holders[kind].map(short)).slice(0, 700));
    check(`${kind}: its chat and output are on disk before the stop`, Boolean(chatId) && was.holders[kind].length > 0);
  }
  const tree = treeOf(first.pid);
  trees.push(tree);
  say("the instance's processes before the stop:", tree.length, "-", programsOf(tree));
  check("the instance stops", (await order(`STOP ${first.answer.instanceId}`)) === '{"stopped":true}');
  check("after the stop: the instance's folder is gone", !fs.existsSync(first.folder));
  await sleep(10_000);
  check("after the stop: none of the instance's processes runs", stillRunning(tree).length === 0 && !alive(first.pid), programsOf(stillRunning(tree)));
  check("after the stop: no process names the instance's folder", naming(first.folder).length === 0, naming(first.folder));
  stays("after the stop", was, firstRuns);

  // ---- API-25: the app's server is killed while the tested agents run a command
  const second = await startInstance();
  const workspace2 = node.workspace();
  const secondRuns = [], seconds = Object.fromEntries(RUNTIMES.map((kind, i) => [kind, 611 + i]));
  const sleeping = (kind) => processList().filter((p) => new RegExp(`(^|[ /])sleep ${seconds[kind]}$`).test(p.command));
  for (const kind of RUNTIMES) {
    const marker = `MK${randomBytes(8).toString("hex")}`;
    const made = await testRun(second, workspace2, kind, `echo ${marker}\nsleep ${seconds[kind]}\n`, marker, false);
    const running = await until(() => sleeping(kind).length > 0, 180_000, 500);
    check(`${kind}: its command is running in the second instance`, Boolean(running));
    secondRuns.push({ kind, marker, made });
  }
  await sleep(5_000);
  for (const r of secondRuns) r.chatId = r.made.chatId();
  chats.push(...secondRuns.map(({ kind, chatId }) => ({ runtimeKind: kind, chatId })));
  const was2 = snapshot(secondRuns);
  const tree2 = treeOf(second.pid);
  const commands = RUNTIMES.flatMap(sleeping).filter((p) => !tree2.some((q) => q.pid === p.pid));
  const family = [...tree2, ...commands];
  trees.push(family);
  say("the instance's processes before the kill:", tree2.length, "-", programsOf(tree2), "| commands outside its tree:", commands.length);
  say("commands running at the kill:", JSON.stringify(Object.fromEntries(RUNTIMES.map((kind) => [kind, sleeping(kind).length]))));
  const at = Date.now();
  await node.kill();
  const ended = await until(() => stillRunning(family).length === 0, 90_000, 500);
  check("after the server is killed: none of the instance's processes runs", Boolean(ended), ended ? { seconds: (Date.now() - at) / 1000 } : { left: stillRunning(family).map((p) => p.command.replace(HOME, "~").replace(root.T, "<run>").slice(0, 120)) });
  check("after the server is killed: its folder is left for the next start", fs.existsSync(second.folder));
  await node.start();
  const cleared = await until(() => !fs.existsSync(second.folder), 60_000, 500);
  check("after the next start: the instance's folder is gone", Boolean(cleared));
  check("after the next start: no process of the instance or naming its folder runs", stillRunning(family).length === 0 && naming(second.folder).length === 0, programsOf(stillRunning(family)));
  stays("after the next start", was2, secondRuns);
  stays("at the end, the first test", was, firstRuns);
  check("the builder's conversation goes on", String(await order(`STOP ${second.answer.instanceId}`)).includes("EVALUATION_INSTANCE_NOT_FOUND"));
  }
} catch (error) {
  check("probe ran to its end", false, String(error?.stack ?? error));
} finally {
  if (node) await node.stop();
  for (const left of trees.flatMap(stillRunning)) { try { process.kill(left.pid, "SIGKILL"); } catch {} }
  fs.writeFileSync(path.join(root.T, "chats.json"), JSON.stringify(chats.filter((c) => c.chatId), null, 1));
  model.close?.();
  codexModel.close();
  say(tally.failures ? `${tally.failures} check(s) failed, ${tally.passes} passed` : `all ${tally.passes} checks passed`, "| test folder", root.T);
  process.exit(tally.failures ? 1 : 0);
}
