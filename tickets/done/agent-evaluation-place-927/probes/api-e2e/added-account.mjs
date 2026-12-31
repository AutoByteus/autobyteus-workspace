// autobyteus-927 API-10 (AC-025): an added account is the account in use in the app, and an evaluation instance uses it.
// Accounts are added with the product's own RuntimeAccounts on the test node's data, then chosen through the node's API.
// Codex: the default account is signed out; the added one has a link to this computer's sign-in. Antigravity: the added
// account has a copy of the token (TESTING.md). Claude and Grok: the default stays signed in and the added account has
// no sign-in, so only the added one can answer "not signed in". Chats must appear in the added folders, and the removal of
// the instance leaves them there (AC-012, DEC-040).
//   node added-account.mjs
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { pathToFileURL } from "node:url";
import { startFakeModel } from "../implementation/fake-model.mjs";
import { alive, BUILDER_TOOLS, check, instanceOf, makeRoot, naming, programsOf, say, SERVER_DIR, sleep, startNode, stillRunning, tally, treeOf, until, writeAgent } from "./harness.mjs";

const root = makeRoot("accounts");
const HOME = os.homedir();
const codexDefault = path.join(root.T, "codex-default");
fs.mkdirSync(codexDefault, { mode: 0o700 });
fs.writeFileSync(path.join(codexDefault, "config.toml"), "");
process.env.CODEX_HOME = codexDefault; // what an added Codex account takes its settings from, as on the node
const configFiles = [".claude/settings.json", ".codex/config.toml", ".gemini/antigravity-cli/settings.json", ".grok/config.toml"].map((f) => path.join(HOME, f));
const sha = (f) => { try { return createHash("sha256").update(fs.readFileSync(f)).digest("hex").slice(0, 12); } catch { return "absent"; } };
const before = configFiles.map(sha);

const data = path.join(root.T, "node");
fs.mkdirSync(data, { mode: 0o700 });
const { RuntimeAccounts } = await import(pathToFileURL(path.join(SERVER_DIR, "dist/runtime-management/runtime-accounts/runtime-accounts.js")));
const accounts = new RuntimeAccounts(data);
const added = {};
for (const kind of ["claude_agent_sdk", "codex_app_server", "grok_build", "antigravity_cli"]) {
  const add = accounts.beginAdd(kind);
  accounts.finishAdd(add);
  added[kind] = { id: add.accountId, folder: path.join(data, "agent-runtime-accounts", kind, add.accountId) };
}
// Claude and Grok: in use, and its sign-in has lapsed (the app's Switch refuses an account that was never signed in).
for (const kind of ["claude_agent_sdk", "grok_build"]) accounts.use(kind, added[kind].id);
fs.symlinkSync(path.join(HOME, ".codex", "auth.json"), path.join(added.codex_app_server.folder, "auth.json"));
const agyOwn = path.join(added.antigravity_cli.folder, ".gemini", "antigravity-cli");
fs.copyFileSync(path.join(HOME, ".gemini", "antigravity-cli", "antigravity-oauth-token"), path.join(agyOwn, "antigravity-oauth-token"));
fs.chmodSync(path.join(agyOwn, "antigravity-oauth-token"), 0o600);

const KEY = "invented-" + Math.random().toString(36).slice(2);
const model = await startFakeModel(new Set([KEY]));
const walk = (folder, match) => fs.existsSync(folder) ? spawnSync("find", [folder, "-name", match], { encoding: "utf8" }).stdout.split("\n").filter(Boolean) : [];
let node, instance;
try {
  node = await startNode(root, { env: { HOME, USER: process.env.USER, LOGNAME: process.env.USER, CODEX_HOME: codexDefault } });
  await node.gql("mutation($i:CustomProviderInputObject!){createCustomProvider(input:$i){__typename}}", { i: { name: "Builder stand-in", baseUrl: `http://127.0.0.1:${model.port}/v1`, apiKey: KEY } });
  for (const [kind, account] of Object.entries(added).filter(([kind]) => ["codex_app_server", "antigravity_cli"].includes(kind))) {
    const answer = (await node.gql("mutation($k:String!,$a:String!){useAgentRuntimeAccount(runtimeKind:$k,accountId:$a){code agentsNotStopped}}", { k: kind, a: account.id })).useAgentRuntimeAccount;
    say("use added account", kind, JSON.stringify(answer));
  }
  const tested = path.join(root.T, "tested");
  writeAgent(tested, "echo", "Echo", ["run_bash"], "You do short test orders. Do what is asked and answer briefly.");
  const builderEcho = (await node.gql("mutation($input:CreateAgentDefinitionInput!){createAgentDefinition(input:$input){id}}",
    { input: { name: "Control", role: "assistant", description: "Probe", instructions: "Answer briefly.", toolNames: [] } })).createAgentDefinition.id;
  const builderId = (await node.gql("mutation($input:CreateAgentDefinitionInput!){createAgentDefinition(input:$input){id}}",
    { input: { name: "Builder", role: "assistant", description: "Probe", instructions: "Do what is asked.", toolNames: BUILDER_TOOLS } })).createAgentDefinition.id;
  const builder = await node.createRun(builderId, (await node.modelsOf("autobyteus", "Builder stand-in"))[0]);
  const order = async (text) => { const n = model.seen.toolResults.length; await node.send(builder, text); return until(() => model.seen.toolResults[n], 90_000); };
  instance = instanceOf(JSON.parse(await order(`START ${tested}`)), root.T);
  const env = spawnSync("ps", ["-wwE", "-o", "command=", "-p", String(instance.pid)], { encoding: "utf8" }).stdout;
  const value = (name) => env.match(new RegExp(`(?:^|\\s)${name}=(\\S+)`))?.[1] ?? "unset";
  const folderOf = (kind) => added[kind].folder;
  check("the instance has the added Claude folder as CLAUDE_CONFIG_DIR", value("CLAUDE_CONFIG_DIR") === folderOf("claude_agent_sdk"), value("CLAUDE_CONFIG_DIR").replace(root.T, "<run>"));
  check("the instance has the added Codex folder as CODEX_HOME", value("CODEX_HOME") === folderOf("codex_app_server"), value("CODEX_HOME").replace(root.T, "<run>"));
  check("the instance has the added Grok sign-in file as GROK_AUTH_PATH", value("GROK_AUTH_PATH") === path.join(folderOf("grok_build"), "auth.json"), value("GROK_AUTH_PATH").replace(root.T, "<run>"));
  const script = value("ANTIGRAVITY_CLI_COMMAND");
  check("the instance starts Antigravity through its own script", script.startsWith(instance.folder) && fs.existsSync(script) && (fs.statSync(script).mode & 0o100) !== 0, script.replace(instance.folder, "<instance>"));
  say("the script:", JSON.stringify(fs.readFileSync(script, "utf8").replaceAll(root.T, "<run>").replaceAll(HOME, "~").split("\n").filter(Boolean)));
  check("the instance's own HOME stays the user's", value("HOME") === HOME);

  const turn = async (kind, pick, text, on = instance) => {
    const models = await on.modelsOf(kind).catch((error) => { say(kind, "models:", String(error.message).slice(0, 200)); return []; });
    try {
      const run = await on.createRun(on === instance ? "echo" : builderEcho, models.find((m) => pick.test(m)) ?? models[0] ?? "default", kind);
      const got = await on.send(run, text, { whole: true, ms: 180_000 });
      const record = JSON.parse(fs.readFileSync(path.join(on === instance ? instance.answer.memoryFolder : path.join(data, "memory"), "agents", run, "run_metadata.json"), "utf8"));
      return { ...got, chatId: record.platformAgentRunId ?? null };
    } catch (error) { return { end: null, text: "", error: String(error.message), chatId: null }; }
  };
  const codex = await turn("codex_app_server", /terra|luna|mini/i, "Reply with the single word ready.");
  // A usage limit is the provider's answer to a signed-in request: it counts as reaching it with that account.
  const limit = /usage limit/i;
  const signedIn = (got) => (got.end === "TURN_COMPLETED" && /ready/i.test(got.text)) || limit.test(String(got.error));
  check("Codex: a run in the instance reaches the provider signed in as the added account (the default one is signed out)", signedIn(codex), { end: codex.end, text: codex.text.slice(0, 60), error: codex.error?.slice(100, 300) });
  if (codex.end !== "TURN_COMPLETED") {
    const control = await turn("codex_app_server", /terra|luna|mini/i, "Reply with the single word ready.", node);
    check("control: the app itself gets the same answer for Codex with that account", limit.test(String(control.error)) === limit.test(String(codex.error)), { end: control.end, error: control.error?.slice(100, 300) });
  }
  const agy = await turn("antigravity_cli", /flash.*low|flash/i, 'Run the shell command printf %s "$HOME" and reply with its output only.');
  check("Antigravity: a run in the instance answers with the added account", agy.end === "TURN_COMPLETED" && agy.text.length > 0, { end: agy.end, text: agy.text.replaceAll(HOME, "~").slice(0, 120), error: agy.error?.slice(0, 200) });
  check("Antigravity: a command of the tested agent sees the user's HOME, not the account folder", agy.text.includes(HOME) && !agy.text.includes("agent-runtime-accounts"), agy.text.replaceAll(HOME, "~").replaceAll(root.T, "<run>").slice(0, 160));
  for (const [kind, label] of [["claude_agent_sdk", "Claude"], ["grok_build", "Grok"]]) {
    const got = await turn(kind, /haiku|fast|mini|grok/i, "Reply with the single word ready.");
    check(`${label}: the added account in use has no sign-in, and the instance says not signed in, though the default account is signed in`,
      got.end !== "TURN_COMPLETED" && /sign(ed)? ?in|SignedIn/i.test(String(got.error)), String(got.error).slice(0, 300));
  }

  const places = {
    codex: () => walk(path.join(folderOf("codex_app_server"), "sessions"), `*${codex.chatId}*`),
    agy: () => walk(path.join(folderOf("antigravity_cli"), ".gemini"), `*${agy.chatId}*`),
  };
  const usual = () => [...walk(path.join(HOME, ".codex", "sessions"), `*${codex.chatId}*`), ...walk(path.join(HOME, ".gemini", "antigravity-cli"), `*${agy.chatId}*`)];
  check("the chats are kept in the added accounts' folders", Boolean(codex.chatId && agy.chatId) && places.codex().length > 0 && places.agy().length > 0, { codex: places.codex().length, antigravity: places.agy().length });
  check("and not in the default accounts' folders", usual().length === 0, usual().map((f) => f.replace(HOME, "~")));

  // The vendors' own marks of a running program go when it ends; they are no part of a chat.
  const chatFiles = [...places.codex(), ...places.agy()].filter((f) => !/\/presence\/|\.lock$|-(wal|shm)$/.test(f));
  const tree = treeOf(instance.pid);
  say("the instance's processes before the stop:", tree.length, "-", programsOf(tree));
  check("the instance stops", (await order(`STOP ${instance.answer.instanceId}`)) === '{"stopped":true}' && !alive(instance.pid));
  await sleep(10_000);
  check("after the stop no process of the instance runs, none names its folder, and the folder is gone",
    stillRunning(tree).length === 0 && naming(instance.folder).length === 0 && !fs.existsSync(instance.folder), programsOf(stillRunning(tree)));
  check("after the stop the chats are still in the added accounts' folders", chatFiles.length >= 2 && chatFiles.every((f) => fs.existsSync(f)),
    { files: chatFiles.length, lost: chatFiles.filter((f) => !fs.existsSync(f)).map((f) => f.replace(root.T, "<run>")) });
  check("the sign-in in the added folders is still there", fs.existsSync(path.join(folderOf("codex_app_server"), "auth.json")) && fs.existsSync(path.join(agyOwn, "antigravity-oauth-token")));
  check("the user's CLI settings files are unchanged", JSON.stringify(configFiles.map(sha)) === JSON.stringify(before), configFiles.map((f, i) => [f.replace(HOME, "~"), before[i], sha(f)]));
} catch (error) {
  tally.failures++;
  say("PROBE FAILED", error.stack ?? String(error));
} finally {
  await node?.stop();
  if (instance && alive(instance.pid)) process.kill(instance.pid, "SIGKILL");
  model.close();
  fs.rmSync(path.join(agyOwn, "antigravity-oauth-token"), { force: true });
  say(tally.failures ? `${tally.failures} check(s) failed, ${tally.passes} passed` : `all ${tally.passes} checks passed`, "| test folder", root.T);
  process.exit(tally.failures ? 1 : 0);
}
