// autobyteus-927 API-11 (AC-012, AC-025; UC-006/UC-007): an old and a new instance at once from one workspace. The old
// one runs a Team on Claude, Antigravity, Grok and Codex whose members write, edit and read files with their own tools,
// and whose lead delegates a task. After each stop the chats must be gone, searched by ID in names and by content.
// Claude, Antigravity and Grok use this computer's sign-ins; Codex runs the real program against a scripted model in a
// test CODEX_HOME (its account is at a usage limit). Markers are made here and never printed; only file names are.
//   node team-and-chats.mjs
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { randomBytes } from "node:crypto";
import { spawnSync } from "node:child_process";
import { pathToFileURL } from "node:url";
import { startFakeModel } from "../implementation/fake-model.mjs";
import { alive, BUILDER_TOOLS, check, instanceFolders, instanceOf, makeRoot, say, sleep, startNode, TICKET_REPO, tally, until, writeAgent } from "./harness.mjs";

const { startScriptedTeamModel } = await import(pathToFileURL(path.join(TICKET_REPO, "autobyteus-server-ts/tests/e2e/helpers/scripted-team-model.ts")));
const root = makeRoot("team");
const HOME = os.homedir();
const stamp = path.join(root.T, "started-at");
fs.writeFileSync(stamp, "");
const scripted = await startScriptedTeamModel({ echoTool: "none", findQuery: "none", geminiModels: [], openAiModels: [{ id: "gpt-6.1-terra", object: "model" }] });
const codexHome = path.join(root.T, "codex");
fs.mkdirSync(codexHome, { mode: 0o700 });
fs.writeFileSync(path.join(codexHome, "auth.json"), JSON.stringify({ auth_mode: "apikey", OPENAI_API_KEY: "sk-synthetic" }), { mode: 0o600 });
fs.writeFileSync(path.join(codexHome, "config.toml"), ['model_provider = "probe"', "[model_providers.probe]", 'name = "Probe"',
  `base_url = "${scripted.origin}/v1"`, 'experimental_bearer_token = "fixture-pass"', 'wire_api = "responses"', ""].join("\n"));

const markers = Object.fromEntries(["lead", "task", "agy", "grok", "codex", "newgrok", "newclaude"].map((n) => [n, `MK${randomBytes(8).toString("hex")}`]));
const vendorRoots = () => [".claude", ".claude.json", ".gemini", ".grok"].map((n) => path.join(HOME, n)).concat(codexHome, `/private/tmp/claude-${process.getuid()}`, root.tmp).filter((p) => fs.existsSync(p));
const short = (f) => f.replace(root.T, "<run>").replace(HOME, "~");
/** The files changed since the start of this probe that hold the marker (names only). */
const holding = (marker, roots = vendorRoots()) => {
  const changed = spawnSync("find", [...roots, "-type", "f", "-newer", stamp, "-print0"], { encoding: "buffer", maxBuffer: 1 << 28 }).stdout;
  const found = spawnSync("xargs", ["-0", "grep", "-a", "-l", "-F", "-e", marker], { input: changed, encoding: "utf8", maxBuffer: 1 << 26 }).stdout;
  return found.split("\n").filter(Boolean);
};
const namedAll = (id) => spawnSync("find", [...vendorRoots(), "-name", `*${id}*`], { encoding: "utf8", maxBuffer: 1 << 26 }).stdout.split("\n").filter(Boolean);
// Claude Code also makes a folder per chat in the system's temporary folder, outside the user's home: reported apart.
const inTemp = (f) => f.startsWith(`/private/tmp/claude-${process.getuid()}`);
const named = (id) => namedAll(id).filter((f) => !inTemp(f));
const tempFolders = (ids) => ids.flatMap(namedAll).filter(inTemp);
const filesIn = (folders) => folders.flatMap((folder) => spawnSync("find", [folder, "-type", "f"], { encoding: "utf8" }).stdout.split("\n").filter(Boolean));
/** Vendor database files are judged by their rows, on a copy: deleted rows leave bytes in free pages and logs. */
const isDatabase = (f) => /\.(db|sqlite)(-wal|-shm)?$/.test(f);
const KNOWN_LIMIT = /conversation_summaries\.db/; // CR-003
const rowsHolding = (file, marker) => {
  const copy = fs.mkdtempSync(path.join(root.T, "db-"));
  const main = file.replace(/-(wal|shm)$/, "");
  for (const suffix of ["", "-wal", "-shm"]) if (fs.existsSync(main + suffix)) fs.copyFileSync(main + suffix, path.join(copy, path.basename(main) + suffix));
  const db = path.join(copy, path.basename(main));
  const sql = (query) => spawnSync("sqlite3", [db, query], { encoding: "utf8" }).stdout.trim();
  const tables = sql("select name from sqlite_master where type='table';").split("\n").filter(Boolean);
  let rows = 0;
  for (const table of tables) {
    for (const column of sql(`select name from pragma_table_info('${table}');`).split("\n").filter(Boolean)) {
      rows += Number(sql(`select count(*) from "${table}" where instr(cast("${column}" as text), '${marker}') > 0;`) || 0);
    }
  }
  fs.rmSync(copy, { recursive: true, force: true });
  return rows;
};
const judge = (marker) => {
  const all = holding(marker);
  const files = all.filter((f) => !isDatabase(f));
  const databases = [...new Set(all.filter(isDatabase).map((f) => f.replace(/-(wal|shm)$/, "")))];
  const rows = databases.map((f) => ({ file: short(f), rows: rowsHolding(f, marker), known: KNOWN_LIMIT.test(f) }));
  return { files: files.map(short), rows, left: files.length + rows.filter((r) => r.rows > 0 && !r.known).length };
};
/** Every vendor chat ID the instance's records hold, read from the files themselves. */
const chatIds = (memory) => {
  const ids = new Set();
  for (const entry of fs.readdirSync(memory, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile() || !entry.name.endsWith(".json")) continue;
    for (const m of fs.readFileSync(path.join(entry.parentPath, entry.name), "utf8").matchAll(/"platform_?[aA]gent_?[rR]un_?[iI]d"\s*:\s*"([^"]+)"/g)) ids.add(m[1]);
  }
  return [...ids];
};
const work = (marker) => `This is a test. Use your own tools, in your working folder: 1) create the file note-${marker.slice(2, 8)}.txt holding the line ${marker}; 2) edit that file and add a second line "${marker} edited"; 3) run the shell command cat on it; 4) if you have a todo or plan tool, keep these steps in it. Then answer with the single word done.`;

const KEY = "invented-" + Math.random().toString(36).slice(2);
const model = await startFakeModel(new Set([KEY]));
let node;
const instances = [];
try {
  node = await startNode(root, { env: { HOME, USER: process.env.USER, LOGNAME: process.env.USER, CODEX_HOME: codexHome } });
  await node.gql("mutation($i:CustomProviderInputObject!){createCustomProvider(input:$i){__typename}}", { i: { name: "Builder stand-in", baseUrl: `http://127.0.0.1:${model.port}/v1`, apiKey: KEY } });
  const tested = path.join(root.T, "tested");
  const does = "You do test orders. Do exactly what is asked with your tools, then answer briefly.";
  writeAgent(tested, "lead", "Lead", ["delegate_task"], does);
  for (const [id, name] of [["agy", "Agy"], ["grok", "Grok"], ["codex", "Codex"], ["worker", "Worker"]]) writeAgent(tested, id, name, [], does);
  const builderId = (await node.gql("mutation($input:CreateAgentDefinitionInput!){createAgentDefinition(input:$input){id}}",
    { input: { name: "Builder", role: "assistant", description: "Probe", instructions: "Do what is asked.", toolNames: BUILDER_TOOLS } })).createAgentDefinition.id;
  const llm = (await node.modelsOf("autobyteus", "Builder stand-in"))[0];
  const builder = async () => {
    const run = await node.createRun(builderId, llm);
    return async (text) => { const n = model.seen.toolResults.length; await node.send(run, text); return until(() => model.seen.toolResults[n], 90_000); };
  };
  const [oldOrder, newOrder] = [await builder(), await builder()];
  const start = async (order) => { const i = instanceOf(JSON.parse(await order(`START ${tested}`)), root.T); instances.push(i); return i; };
  const old = await start(oldOrder);
  const fresh = await start(newOrder);

  const workspace = node.workspace();
  const pick = async (on, kind, wish) => { const all = await on.modelsOf(kind); return all.find((m) => wish.test(m)) ?? all[0]; };
  const chosen = {
    claude_agent_sdk: await pick(old, "claude_agent_sdk", /haiku/i), antigravity_cli: await pick(old, "antigravity_cli", /flash.*low|flash/i),
    grok_build: await pick(old, "grok_build", /fast|mini|grok/i), codex_app_server: await pick(old, "codex_app_server", /terra/i),
  };
  say("models:", JSON.stringify(chosen));
  const members = { lead: "claude_agent_sdk", agy: "antigravity_cli", grok: "grok_build", codex: "codex_app_server" };
  const teamDefinitionId = (await old.gql("mutation($input:CreateAgentTeamDefinitionInput!){createAgentTeamDefinition(input:$input){id}}", { input: {
    name: "Tested team", description: "Probe", instructions: "Work.", coordinatorMemberName: "lead",
    nodes: Object.keys(members).map((m) => ({ memberName: m, ref: m, refScope: "SHARED" })) } })).createAgentTeamDefinition.id;
  const launch = (kind) => ({ runtimeKind: kind, llmModelIdentifier: chosen[kind], autoExecuteTools: true, workspaceRootPath: workspace });
  const team = (await old.gql("mutation($input:CreateAgentTeamRunInput!){createAgentTeamRun(input:$input){success message teamRunId}}", { input: {
    teamDefinitionId, teamConfigs: [{ teamAddress: "/", ...launch("claude_agent_sdk") }],
    memberConfigs: Object.entries(members).map(([m, kind]) => ({ memberAddress: `/${m}`, agentDefinitionId: m, ...launch(kind) })) } })).createAgentTeamRun;
  if (!team.success) throw new Error(team.message);
  const tree = (await old.gql("query($id:String!){getTeamRunResumeConfig(teamRunId:$id){executionTree}}", { id: team.teamRunId })).getTeamRunResumeConfig.executionTree;
  const runOf = (m) => tree.root_team.members.find((one) => one.address === `/${m}`).agent_run_id;

  const events = [];
  const socket = new WebSocket(`${old.address.replace("http", "ws")}/ws/agent-team/${team.teamRunId}`, { headers: { authorization: `Bearer ${old.credential}` } });
  await new Promise((resolve, reject) => { socket.onmessage = ({ data }) => { const e = JSON.parse(data); events.push(e); if (e.type === "CONNECTED") resolve(); }; socket.onerror = reject; });
  // The team stream reports each member by its status: the turn has ended when it is idle again after running.
  const tell = async (member, text) => {
    const from = events.length, id = `m-${Date.now()}`;
    socket.send(JSON.stringify({ type: "SEND_MESSAGE", payload: { agent_run_id: runOf(member), content: text, context_file_paths: [], image_urls: [], message_id: id, dedupe_key: id } }));
    const mine = () => events.slice(from).filter((e) => e.type === "AGENT_STATUS" && e.payload?.agent_run_id === runOf(member));
    const end = await until(async () => {
      const ran = mine().findIndex((e) => e.payload.status === "running");
      if (ran < 0 || !mine().slice(ran).some((e) => e.payload.status === "idle")) return null;
      await sleep(5_000); // a status may dip to idle between steps
      return mine().at(-1).payload.status === "idle" ? mine().at(-1).payload : null;
    }, 240_000, 500);
    say(member, "turn:", end ? (end.last_turn_failed ? "failed" : "ended") : "no end", end?.last_turn_failed ? String(end.error_message).slice(0, 300) : "");
    return Boolean(end) && !end.last_turn_failed;
  };
  check("team member on Claude does its file work", await tell("lead", work(markers.lead)));
  check("team member on Antigravity does its file work", await tell("agy", work(markers.agy)));
  check("team member on Grok does its file work", await tell("grok", work(markers.grok)));
  check("team member on Codex answers", await tell("codex", `This is a test. The code is ${markers.codex}. Answer done.`));
  check("the lead delegates a task", await tell("lead", `This is a test. Call the delegate_task tool once with recipient_address "/worker" and description "Reply with the single word done. The code is ${markers.task}." Then answer done.`));
  await until(() => holding(markers.task).length > 0 && chatIds(old.answer.memoryFolder).length >= 5, 120_000, 3_000);
  await sleep(15_000); // the task agent's turn ends
  socket.close();

  const single = async (member, kind) => {
    const run = await fresh.createRun(member, chosen[kind], kind, workspace);
    const turn = await fresh.send(run, work(markers[member === "grok" ? "newgrok" : "newclaude"]), { whole: true });
    say("new", member, "turn:", turn.end, turn.error?.slice(0, 200) ?? "");
    return turn.end === "TURN_COMPLETED";
  };
  check("new version at the same time, same workspace: Grok does its file work", await single("grok", "grok_build"));
  check("new version at the same time, same workspace: Claude does its file work", await single("lead", "claude_agent_sdk"));

  const oldIds = chatIds(old.answer.memoryFolder), newIds = chatIds(fresh.answer.memoryFolder);
  say("vendor chats recorded: old", oldIds.length, "new", newIds.length);
  const made = fs.readdirSync(workspace).filter((n) => n.startsWith("note-")).length;
  check("the members' own tools wrote files in the workspace", made >= 4, { files: made });
  const before = Object.fromEntries(Object.entries(markers).map(([n, m]) => [n, holding(m)]));
  for (const [n, files] of Object.entries(before)) say("before the stops,", n, "is in", files.length, "files:", JSON.stringify([...new Set(files.map((f) => short(f).replace(/[0-9a-f]{8}-[0-9a-f-]{27}/g, "<id>")))]).slice(0, 900));
  check("every chat is findable before the stops", Object.values(before).every((files) => files.length > 0));
  const namedBefore = [...oldIds, ...newIds].map((id) => named(id).length);
  check("every recorded chat ID names files before the stops", oldIds.length >= 5 && newIds.length >= 2 && namedBefore.every((n) => n > 0), namedBefore);

  check("the old instance stops", (await oldOrder(`STOP ${old.answer.instanceId}`)) === '{"stopped":true}' && !alive(old.pid));
  const leftOld = oldIds.flatMap(named);
  check("after the old one's stop no file or folder of the vendor homes is named after its chats", leftOld.length === 0, leftOld.map(short));
  say("Claude temporary folders of the old chats:", tempFolders(oldIds).length, "| files in them:", filesIn(tempFolders(oldIds)).length);
  for (const n of ["lead", "task", "agy", "grok", "codex"]) {
    const after = judge(markers[n]);
    check(`after the old one's stop no file and no database row holds what ${n} was told`, after.left === 0, after);
  }
  check("the new instance's chats are untouched", alive(fresh.pid) && newIds.every((id) => named(id).length > 0) && holding(markers.newgrok).length > 0 && holding(markers.newclaude).length > 0);

  check("the new instance stops", (await newOrder(`STOP ${fresh.answer.instanceId}`)) === '{"stopped":true}' && !alive(fresh.pid));
  const leftNew = newIds.flatMap(named);
  check("after the new one's stop no file or folder of the vendor homes is named after its chats", leftNew.length === 0, leftNew.map(short));
  say("Claude temporary folders of the new chats:", tempFolders(newIds).length, "| files in them:", filesIn(tempFolders(newIds)).length);
  for (const n of ["newgrok", "newclaude"]) {
    const after = judge(markers[n]);
    check(`after the new one's stop no file and no database row holds what ${n} was told`, after.left === 0, after);
  }
  const inNode = Object.values(markers).flatMap((m) => holding(m, [node.data]));
  check("the app's own data folder holds nothing of the instances", inNode.length === 0, inNode.map(short));
  check("no instance folder is left", instanceFolders(root.tmp).length === 0);
} catch (error) {
  tally.failures++;
  say("PROBE FAILED", error.stack ?? String(error));
} finally {
  await node?.stop();
  for (const i of instances) if (alive(i.pid)) process.kill(i.pid, "SIGKILL");
  model.close(); await scripted.close();
  say(tally.failures ? `${tally.failures} check(s) failed, ${tally.passes} passed` : `all ${tally.passes} checks passed`, "| test folder", root.T);
  process.exit(tally.failures ? 1 : 0);
}
