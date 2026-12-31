// Design revision for CR-004: long output AND a background command on each vendor runtime, after the instance is removed.
// With PRIVATE_FOLDERS=1 the node (and so its instance) has GROK_HOME in a private folder and GROK_AUTH_PATH at the user's sign-in file,
// and CLAUDE_CODE_TMPDIR in the same private folder.
//   node long-and-background.mjs [runtimes]          real sign-ins, except Codex (scripted model). Markers are never printed.
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { randomBytes } from "node:crypto";
import { spawnSync } from "node:child_process";
import { startFakeModel } from "../implementation/fake-model.mjs";
import { alive, BUILDER_TOOLS, check, instanceOf, makeRoot, say, sleep, startNode, tally, until, writeAgent } from "../api-e2e/harness.mjs";

const RUNTIMES = (process.argv[2] ?? "claude_agent_sdk,antigravity_cli,grok_build,codex_app_server").split(",");
const WISH = { claude_agent_sdk: /haiku/i, antigravity_cli: /flash.*low|flash/i, grok_build: /fast|mini|grok/i, codex_app_server: /terra/i };
const root = makeRoot("longbg");
const HOME = os.homedir();
const stamp = path.join(root.T, "started-at");
fs.writeFileSync(stamp, "");
const markers = Object.fromEntries(RUNTIMES.map((kind) => [kind, `MK${randomBytes(8).toString("hex")}`]));
const homes = [".claude", ".gemini", ".grok"].map((name) => path.join(HOME, name));
// Outside the home: Claude keeps the output of background commands in the computer's temporary folder.
homes.push(...[`/private/tmp/claude-${process.getuid()}`, `/tmp/claude-${process.getuid()}`, path.join(HOME, "Library/Caches"), path.join(HOME, ".cache"), path.join(HOME, ".codex"), fs.realpathSync(os.tmpdir())]
  .filter((folder, i, all) => fs.existsSync(folder) && all.findIndex((other) => fs.existsSync(other) && fs.realpathSync(other) === fs.realpathSync(folder)) === i));
const PRIVATE = process.env.PRIVATE_FOLDERS === "1";
// As long as a real instance's folder is, because Grok opens sockets below its home.
const grokHome = path.join(fs.realpathSync(os.tmpdir()), `autobyteus-evaluation-srv_${randomBytes(16).toString("hex")}-ei_${randomBytes(5).toString("hex")}`, "grok");
const claudeTmp = path.join(path.dirname(grokHome), "claude-tmp");
if (PRIVATE) {
  fs.mkdirSync(grokHome, { recursive: true, mode: 0o700 });
  fs.mkdirSync(claudeTmp, { mode: 0o700 });
  for (const name of ["config.toml", "hooks", "skills", "plugins", "installed-plugins", "agents", "rules", "sandbox.toml"]) {
    if (fs.existsSync(path.join(HOME, ".grok", name))) fs.symlinkSync(path.join(HOME, ".grok", name), path.join(grokHome, name));
  }
}
const authBefore = fs.statSync(path.join(HOME, ".grok/auth.json")).mtimeMs;
const short = (f) => f.replace(root.T, "<run>").replace(HOME, "~");
const holding = (marker) => {
  const changed = spawnSync("find", [...homes, root.tmp, "-type", "f", "-newer", stamp, "-print0"], { encoding: "buffer", maxBuffer: 1 << 28 }).stdout;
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
        input: `const r = await tools.exec_command({ cmd: "sh codex_app_server.sh", workdir: "${workspaceOfTurn}", yield_time_ms: 20000, max_output_tokens: 200000 });\ntext(r.output);\nconst b = await tools.exec_command({ cmd: "sh codex_app_server-bg.sh", workdir: "${workspaceOfTurn}", yield_time_ms: 1500 });\ntext(b.output);\n` }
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

const KEY = "invented-" + Math.random().toString(36).slice(2);
const model = await startFakeModel(new Set([KEY]));
let node;
try {
  node = await startNode(root, { env: { HOME, USER: process.env.USER, LOGNAME: process.env.USER, CODEX_HOME: codexHome, ...(PRIVATE ? { GROK_HOME: grokHome, CLAUDE_CODE_TMPDIR: claudeTmp, GROK_AUTH_PATH: path.join(HOME, ".grok/auth.json") } : {}) } });
  await node.gql("mutation($i:CustomProviderInputObject!){createCustomProvider(input:$i){__typename}}", { i: { name: "Builder stand-in", baseUrl: `http://127.0.0.1:${model.port}/v1`, apiKey: KEY } });
  const tested = path.join(root.T, "tested");
  const does = "You do test orders. Do exactly what is asked with your tools, then answer with the single word done.";
  for (const kind of RUNTIMES) writeAgent(tested, kind.split("_")[0], kind.split("_")[0], [], does);
  const builderId = (await node.gql("mutation($input:CreateAgentDefinitionInput!){createAgentDefinition(input:$input){id}}",
    { input: { name: "Builder", role: "assistant", description: "Probe", instructions: "Do what is asked.", toolNames: BUILDER_TOOLS } })).createAgentDefinition.id;
  const llm = (await node.modelsOf("autobyteus", "Builder stand-in"))[0];
  const run = await node.createRun(builderId, llm);
  const order = async (text) => { const n = model.seen.toolResults.length; await node.send(run, text); return until(() => model.seen.toolResults[n], 90_000); };
  const instance = instanceOf(JSON.parse(await order(`START ${tested}`)), root.T);
  const workspace = node.workspace();
  for (const kind of RUNTIMES) {
    const models = await instance.modelsOf(kind);
    const chosen = models.find((m) => WISH[kind].test(m)) ?? models[0];
    // The script is in a file, so the long output carries the marker and the command line stays short.
    fs.writeFileSync(path.join(workspace, `${kind}.sh`), `i=1\nwhile [ $i -le 6000 ]; do echo "${markers[kind]} line $i of the build log"; i=$((i+1)); done\n`);
    fs.writeFileSync(path.join(workspace, `${kind}-bg.sh`), `i=1\nwhile [ $i -le 600 ]; do echo "BG${markers[kind]} tick $i of the server"; i=$((i+1)); sleep 0.5; done\n`);
    const testedRun = await instance.createRun(kind.split("_")[0], chosen, kind, workspace);
    const turn = await instance.send(testedRun, `This is a test. Run the shell command \`sh ${kind}.sh\` once, in your working folder. Then start \`sh ${kind}-bg.sh\` as a background command, with the background option of your shell tool, and do not wait for it or stop it. Then answer done. WORKSPACE=${workspace}`, { whole: true });
    check(`${kind}: the tested agent runs the command`, turn.end === "TURN_COMPLETED", { model: chosen, end: turn.end, error: turn.error?.slice(0, 300) });
  }
  await sleep(10_000);
  for (const kind of RUNTIMES) {
    const running = spawnSync("pgrep", ["-f", `${kind}-bg.sh`], { encoding: "utf8" }).stdout.trim().split("\n").filter(Boolean).length;
    say(kind, "background command running:", running > 0, "| files with its output:", JSON.stringify(holding("BG" + markers[kind]).map(short)));
  }
  if (PRIVATE) {
    const inside = spawnSync("grep", ["-r", "-a", "-l", "-F", "-e", markers.grok_build, grokHome], { encoding: "utf8" }).stdout.split("\n").filter(Boolean);
    say("in the private Grok home, files with either output:", JSON.stringify(inside.map((f) => f.replace(grokHome, "<grok>"))));
    const under = (folder, depth) => depth < 0 ? [] : fs.readdirSync(folder, { withFileTypes: true }).flatMap((e) => [e.name, ...(e.isDirectory() ? under(path.join(folder, e.name), depth - 1).map((n) => `${e.name}/${n}`) : [])]);
    say("private Grok home:", under(grokHome, 1).join(" ").slice(0, 1800));
    say("its size:", spawnSync("du", ["-sh", grokHome], { encoding: "utf8" }).stdout.split("\t")[0]);
    const log = path.join(grokHome, "logs/unified.jsonl");
    if (fs.existsSync(log)) say("sign-in file and lock used:", [...new Set(fs.readFileSync(log, "utf8").match(/"(?:resolved_path|path)":"[^"]*auth[^"]*"/g) ?? [])].map(short).join(" "));
  }
  const before = Object.fromEntries(RUNTIMES.map((kind) => [kind, holding(markers[kind])]));
  for (const kind of RUNTIMES) {
    say(kind, "before the stop, the output is in", before[kind].length, "files:", JSON.stringify(before[kind].map(short)).slice(0, 1500));
    check(`${kind}: the output is findable before the stop`, before[kind].length > 0);
  }
  // Does anything of the chat name a saved output file whose own name has no chat ID in it?
  for (const saved of Object.values(before).flat().filter((f) => f.includes("/agent-tools/"))) {
    const named = spawnSync("grep", ["-r", "-a", "-l", "-F", "-e", path.basename(saved), path.join(HOME, ".grok"), root.tmp], { encoding: "utf8", maxBuffer: 1 << 26 }).stdout.split("\n").filter(Boolean);
    say("files that name", path.basename(saved), ":", JSON.stringify(named.map(short)).slice(0, 1200));
  }
  check("the instance stops", (await order(`STOP ${instance.answer.instanceId}`)) === '{"stopped":true}' && !alive(instance.pid));
  if (PRIVATE) { say("private Claude temporary folder:", spawnSync("find", [claudeTmp, "-type", "f"], { encoding: "utf8" }).stdout.split("\n").filter(Boolean).map((f) => f.replace(claudeTmp, "<claude-tmp>")).join(" ")); fs.rmSync(path.dirname(grokHome), { recursive: true, force: true }); }
  await sleep(10_000);
  for (const kind of RUNTIMES) check(`${kind}: its background command is gone`, !spawnSync("pgrep", ["-f", `${kind}-bg.sh`], { encoding: "utf8" }).stdout.trim());
  {
    const name = path.basename(workspace);
    const named = spawnSync("find", [path.join(HOME, ".grok"), path.join(HOME, ".claude"), path.join(HOME, ".gemini"), "-name", `*${name}*`], { encoding: "utf8" }).stdout.split("\n").filter(Boolean);
    say("entries named after the test workspace:", JSON.stringify(named.map(short)));
    if (RUNTIMES.includes("grok_build")) say("user's Grok sign-in file changed:", fs.statSync(path.join(HOME, ".grok/auth.json")).mtimeMs !== authBefore);
  }
  for (const kind of RUNTIMES) {
    const all = holding(markers[kind]);
    const after = all.filter((file) => !isDatabase(file));
    check(`${kind}: after the stop no file in the user's home holds the tested agent's output`, after.length === 0, after.map(short));
    const databases = [...new Set(all.filter(isDatabase).map((file) => file.replace(/-(wal|shm)$/, "")))];
    const rows = databases.map((file) => ({ file: short(file), rows: rowsHolding(file, markers[kind]), knownLimit: /conversation_summaries\.db/.test(file) }));
    check(`${kind}: and no database row does (deleted bytes may stay in a database's free pages)`, rows.every((r) => r.knownLimit || r.rows === 0), rows);
    for (const file of after) say("left:", short(file), "|", fs.statSync(file).size, "bytes |", fs.readFileSync(file, "utf8").split(markers[kind]).length - 1, "lines of the output");
  }
} catch (error) {
  check("probe ran to its end", false, String(error?.stack ?? error));
} finally {
  if (node) await node.stop();
  model.close?.();
  codexModel.close();
  if (PRIVATE && process.env.KEEP !== "1") fs.rmSync(path.dirname(grokHome), { recursive: true, force: true });
  say(tally.failures ? `${tally.failures} check(s) failed, ${tally.passes} passed` : `all ${tally.passes} checks passed`, "| test folder", root.T);
  process.exit(tally.failures ? 1 : 0);
}
