// autobyteus-927 API-17/API-18 (UC-002, AC-025, DEC-038): the server in the Linux image of this source (and in the WSL
// layer built on it), with the agent runtimes installed the image's way (by the node, under its data folder). Run INSIDE
// the container. Every program is the one the node installed; only its model is scripted (the helper of the repository's
// real-runtime tests), so no account, no key and no paid inference. Antigravity's account commands are answered by the
// repository's scripted CLI, as in those tests. A builder calls the two tools; an agent runs on each runtime in the
// instance; after the stop what the runtimes keep of the test outside the instance's folder must still be there, the
// node's data folder must hold nothing of it, and no process of the instance may run (AC-012, AC-023, DEC-040). Then a
// second instance, with the node's server killed while the vendor programs run.
//   docker exec <container> node /probe/linux.mjs
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { startFakeModel } from "./fake-model.mjs";
import { BUILDER_TOOLS, check, clientOf, instanceOf, naming, processList, programsOf, say, sleep, stillRunning, tally, treeOf, until, writeAgent } from "./harness.mjs";
import { startScriptedTeamModel } from "./scripted-team-model.ts";

const ADDRESS = "http://127.0.0.1:8000";
const DATA = "/home/autobyteus/data";
const T = fs.mkdtempSync(path.join(os.tmpdir(), "api927-probe-"));
const stamp = path.join(T, "stamp");
fs.writeFileSync(stamp, "");
const alive = (pid) => { try { process.kill(pid, 0); return true; } catch { return false; } };
/**
 * A Docker node is reached the way its user reaches it: an access code from the node's own command, exchanged for an
 * owner credential. The WSL layer's node is started with the desktop's launch credential instead. Neither is printed.
 */
const credentialOfThisNode = async () => {
  if (process.env.PROBE_LAUNCH_CREDENTIAL) return process.env.PROBE_LAUNCH_CREDENTIAL;
  await until(() => fetch(`${ADDRESS}/rest/health`).then((r) => r.ok, () => false), 240_000, 1000);
  const code = execFileSync("node", ["/opt/autobyteus/server-package/dist/node-access-cli.js", "access-code", "--data-dir", DATA, "--address", "127.0.0.1:8000"],
    { encoding: "utf8" }).match(/abps_[A-Za-z0-9_-]+/)[0];
  const { setupCode } = JSON.parse(Buffer.from(code.slice("abps_".length), "base64url").toString("utf8"));
  const issued = await (await fetch(`${ADDRESS}/rest/node-access/setup-exchanges`, { method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ setupCode, desktopName: "probe" }) })).json();
  return issued.credential ?? issued.token ?? issued.secret;
};
const node = clientOf(ADDRESS, await credentialOfThisNode(), T);
const GROK_MODELS = ["grok-4.5"].map((id) => ({ id, object: "model", name: id, context_window: 256_000,
  supports_reasoning_effort: true, reasoning_effort: "high", reasoning_efforts: [{ id: "high", value: "high", label: "high", default: true }] }));
const scripted = await startScriptedTeamModel({ echoTool: "none", findQuery: "none", geminiModels: ["gemini-3.8-flash-low"],
  openAiModels: [...GROK_MODELS, { id: "gpt-6.1-terra", object: "model" }, { id: "local-927", object: "model", name: "local-927", context_window: 128_000 }] });
// The programs' settings name a fixed port (the container's environment is set before this probe runs).
const forward = net.createServer((client) => {
  const upstream = net.connect(Number(new URL(scripted.origin).port), "127.0.0.1");
  client.on("error", () => upstream.destroy()); upstream.on("error", () => client.destroy());
  client.pipe(upstream).pipe(client);
});
await new Promise((r) => forward.listen(18089, "127.0.0.1", r));

const RUNTIMES = [
  ["claude", "claude_agent_sdk", /haiku/i], ["codex", "codex_app_server", /terra/i], ["grok", "grok_build", /grok/i],
  ["agy", "antigravity_cli", /flash/i], ["dsh", "deepseek_harness", /flash/i], ["native", "autobyteus", /local-927/i],
];
// PROBE_SKIP names runtimes a setup cannot point at the scripted model (the WSL layer strips the environment preload).
for (const name of (process.env.PROBE_SKIP ?? "").split(",")) { const i = RUNTIMES.findIndex((r) => r[0] === name); if (i >= 0) RUNTIMES.splice(i, 1); }
const HOME = os.homedir();
const INSTALLED = RUNTIMES.filter(([, kind]) => kind !== "autobyteus");
const builderKey = "invented-" + Math.random().toString(36).slice(2);
const builderModel = await startFakeModel(new Set([builderKey]));
const short = (f) => f.replace(T, "<probe>");
const markers = {};

try {
  say("the node runs as:", spawnSync("sh", ["-c", "for p in /proc/[0-9]*; do tr '\\0' ' ' < $p/cmdline 2>/dev/null | grep -q 'dist/app.js' && stat -c '%u' $p; done | head -1"], { encoding: "utf8" }).stdout.trim(), "| the probe as:", process.getuid(), HOME);
  check("the node answers", Boolean(await until(() => fetch(`${ADDRESS}/rest/health`).then((r) => r.ok, () => false), 240_000, 1000)));
  say("system:", spawnSync("sh", ["-c", "uname -srm; . /etc/os-release; echo $PRETTY_NAME; node -v; cat /opt/autobyteus/system-level; cat /opt/autobyteus/computer-marker 2>/dev/null | head -2; ls /opt/autobyteus"], { encoding: "utf8" }).stdout.replace(/\n/g, " | "));
  const mode = (await node.gql("{agentRuntimeInstallMode}")).agentRuntimeInstallMode;
  check("the image node installs its runtimes itself", mode === "NODE", mode);

  // ---- the image's way of installing runtimes
  const read = async () => (await node.gql("{agentRuntimes{runtimeKind installed installedVersion operation{kind state error step}}}")).agentRuntimes;
  say("runtimes before:", JSON.stringify((await read()).map((r) => [r.runtimeKind, r.installedVersion])));
  await node.gql("mutation{checkAgentRuntimes}");
  for (const [, kind] of INSTALLED) {
    try { await node.gql("mutation($k:String!){updateAgentRuntime(runtimeKind:$k)}", { k: kind }); }
    catch (error) { say("install of", kind, "not started:", error.message.slice(0, 200)); }
    await until(async () => { const r = (await read()).find((x) => x.runtimeKind === kind); return r && r.operation?.state !== "RUNNING" && !r.operation?.state?.includes("QUEUE") && r.installed; }, 600_000, 3000);
    const r = (await read()).find((x) => x.runtimeKind === kind);
    check(`${kind} is installed by the node`, r.installed, { version: r.installedVersion, operation: r.operation });
  }
  say("installed under the data folder:", spawnSync("sh", ["-c", `ls ${DATA}/agent-runtimes ${DATA}/agent-runtimes/* | head -30`], { encoding: "utf8" }).stdout.replace(/\n/g, " "));

  // ---- each program's own test settings, in this container's own home
  fs.mkdirSync(path.join(HOME, ".codex"), { recursive: true });
  fs.writeFileSync(path.join(HOME, ".codex/auth.json"), JSON.stringify({ auth_mode: "apikey", OPENAI_API_KEY: "sk-synthetic" }), { mode: 0o600 });
  fs.writeFileSync(path.join(HOME, ".codex/config.toml"), ['model_provider = "probe"', "[model_providers.probe]", 'name = "Probe"',
    'base_url = "http://127.0.0.1:18089/v1"', 'experimental_bearer_token = "fixture-pass"', 'wire_api = "responses"', ""].join("\n"));
  const custom = (name, baseUrl, apiKey) => node.gql("mutation($i:CustomProviderInputObject!){createCustomProvider(input:$i){__typename}}", { i: { name, baseUrl, apiKey } });
  await custom("Builder stand-in", `http://127.0.0.1:${builderModel.port}/v1`, builderKey);
  await custom("Local 927", "http://127.0.0.1:18089/v1", "invented-native-" + builderKey);
  const added = await node.vault("/keyrings/provider.deepseek.api-key/keys", "POST", { label: "probe", value: "sk-invented-" + builderKey });
  say("DeepSeek key added to the node:", added.status);

  const tested = path.join(T, "tested");
  writeAgent(tested, "echo-927", "Echo927", [], "You do short test orders.");
  await node.gql("mutation($i:ImportAgentPackageInput!){importAgentPackage(input:$i){__typename}}", { i: { sourceKind: "LOCAL_PATH", source: tested } });

  /** One turn of the tested agent on a runtime of a node, answered by the scripted model. */
  let seq = 0;
  const turn = async (on, label, name, kind, wish) => {
    const availability = (await on.gql("query($k:String!){runtimeAvailability(runtimeKind:$k){enabled reason}}", { k: kind })).runtimeAvailability;
    if (!availability.enabled) return { ok: false, why: `not available: ${availability.reason}` };
    let models = [];
    await until(async () => (models = await on.modelsOf(kind, kind === "autobyteus" ? "Local 927" : undefined)).some((m) => wish.test(m)), 90_000, 3000);
    const model = models.find((m) => wish.test(m)) ?? models[0];
    if (!model) return { ok: false, why: "no model listed" };
    const marker = `MK${label}${Math.random().toString(36).slice(2, 12)}`;
    const number = ++seq;
    const run = await on.createRun("echo-927", model, kind);
    const got = await on.send(run, `SCRIPT-${name}-say-${number} The code is ${marker}. Answer briefly.`, { whole: true, ms: 180_000 });
    const reached = scripted.requests.some((r) => JSON.stringify(r.body).includes(marker));
    const ok = got.end === "TURN_COMPLETED" && got.text.includes(`REPLY-${name}-${number}`) && reached;
    return { ok, run, model, marker, why: ok ? "" : JSON.stringify({ end: got.end, text: got.text.slice(-200), error: got.error?.slice(0, 400), reached }) };
  };

  for (const [name, kind, wish] of RUNTIMES) {
    try {
      const control = await turn(node, "node", name, kind, wish);
      check(`control: ${kind} answers on the node itself`, control.ok, control.ok ? control.model : control.why);
    } catch (error) { check(`control: ${kind} answers on the node itself`, false, String(error.message).slice(0, 400)); }
  }

  // ---- the builder starts an instance
  const builderId = (await node.gql("mutation($input:CreateAgentDefinitionInput!){createAgentDefinition(input:$input){id}}",
    { input: { name: "Builder 927", role: "assistant", description: "Probe", instructions: "Do what is asked.", toolNames: BUILDER_TOOLS } })).createAgentDefinition.id;
  const builder = await node.createRun(builderId, (await node.modelsOf("autobyteus", "Builder stand-in"))[0]);
  const order = async (text) => { const n = builderModel.seen.toolResults.length; await node.send(builder, text); return until(() => builderModel.seen.toolResults[n], 120_000); };
  const startedAt = Date.now();
  const answer = await order(`START ${tested}`);
  let instance;
  try { instance = instanceOf(JSON.parse(answer), T); } catch { throw new Error("the start did not answer with an instance: " + answer); }
  check("the builder's start answers with an instance", alive(instance.pid), { seconds: (Date.now() - startedAt) / 1000, keysNotCopied: instance.answer.keysNotCopied });

  const chats = [];
  for (const [name, kind, wish] of RUNTIMES) {
    try {
      const inside = await turn(instance, "in", name, kind, wish);
      check(`in the instance: ${kind} answers`, inside.ok, inside.ok ? inside.model : inside.why);
      if (inside.marker) markers[kind] = inside.marker;
      if (inside.run) {
        const id = JSON.parse(fs.readFileSync(path.join(instance.answer.memoryFolder, "agents", inside.run, "run_metadata.json"), "utf8")).platformAgentRunId;
        if (id) chats.push({ kind, id });
      }
    } catch (error) { check(`in the instance: ${kind} answers`, false, String(error.message).slice(0, 400)); }
  }

  const places = [HOME, DATA, os.tmpdir()];
  const allNamedAfter = (id) => spawnSync("find", [...places, "-name", `*${id}*`], { encoding: "utf8", maxBuffer: 1 << 26 }).stdout.split("\n").filter((f) => f && !f.startsWith(T));
  // Grok keeps lock slots named after a chat in the system's temporary folder, outside the home folders: reported apart.
  const lockSlot = (f) => f.startsWith(path.join(os.tmpdir(), "grok-file-lock-"));
  const namedAfter = (id) => allNamedAfter(id).filter((f) => !lockSlot(f));
  const holding = (marker) => {
    const changed = spawnSync("find", [...places, "-type", "f", "-newer", stamp, "-print0"], { encoding: "buffer", maxBuffer: 1 << 28 }).stdout;
    const found = spawnSync("xargs", ["-0", "grep", "-a", "-l", "-F", "-e", marker], { input: changed, encoding: "utf8", maxBuffer: 1 << 26 }).stdout;
    return found.split("\n").filter((f) => f && !f.startsWith(T));
  };
  /** A database file is judged by its rows, on a copy. */
  const rows = (file, marker) => {
    const copy = fs.mkdtempSync(path.join(T, "db-"));
    const main = file.replace(/-(wal|shm)$/, "");
    for (const suffix of ["", "-wal", "-shm"]) if (fs.existsSync(main + suffix)) fs.copyFileSync(main + suffix, path.join(copy, path.basename(main) + suffix));
    const db = new DatabaseSync(path.join(copy, path.basename(main)));
    let count = 0;
    for (const { name } of db.prepare("select name from sqlite_master where type='table'").all()) {
      try { for (const row of db.prepare(`select * from "${name}"`).all()) if (Object.values(row).some((v) => String(v instanceof Uint8Array ? Buffer.from(v).toString("utf8") : v).includes(marker))) count++; } catch {}
    }
    db.close();
    return count;
  };
  const outside = (files) => files.filter((f) => !f.startsWith(instance.folder));
  const isDatabase = (f) => /\.(db|sqlite)(-wal|-shm)?$/.test(f);
  const marks = Object.entries(markers).map(([kind, marker]) => {
    const all = outside(holding(marker));
    return { kind, marker, files: all.filter((f) => !isDatabase(f)),
      databases: [...new Set(all.filter(isDatabase).map((f) => f.replace(/-(wal|shm)$/, "")))].map((f) => ({ f, rows: rows(f, marker) })) };
  });
  // A vendor's own marks of a running program go when it ends; they are no part of a chat.
  const liveness = (f) => /\/(presence|session-leases|session-writers)\/|\.(lock|pid)$|-(wal|shm)$/.test(f);
  const named = chats.map((chat) => ({ ...chat, files: outside(namedAfter(chat.id)).filter((f) => !liveness(f)) }));
  for (const m of marks) say("before the stop,", m.kind, "code is outside the instance's folder in", m.files.length, "files and", m.databases.length, "databases:", JSON.stringify(m.files.map(short)).slice(0, 500));
  for (const chat of named) say("before the stop,", chat.kind, "names", chat.files.length, "files outside the instance's folder");
  const tree = treeOf(instance.pid);
  say("the instance's processes before the stop:", tree.length, "-", programsOf(tree));

  check("the builder's stop answers {stopped:true}", (await order(`STOP ${instance.answer.instanceId}`)) === '{"stopped":true}');
  check("the instance's process and folder are gone", !alive(instance.pid) && !fs.existsSync(instance.folder));
  await sleep(10_000);
  check("none of the instance's processes runs and none names its folder", stillRunning(tree).length === 0 && naming(instance.folder).length === 0, programsOf(stillRunning(tree)));
  for (const chat of named) check(`${chat.kind}: every file named after the test chat is still there`, chat.files.every((f) => fs.existsSync(f)), { files: chat.files.length, lost: chat.files.filter((f) => !fs.existsSync(f)) });
  for (const { kind, marker, files, databases } of marks) {
    const lost = files.filter((f) => !fs.existsSync(f) || !fs.readFileSync(f).includes(marker));
    const rowsNow = databases.map(({ f, rows: was }) => ({ file: short(f), before: was, after: fs.existsSync(f) ? rows(f, marker) : -1 }));
    check(`${kind}: what held the test run's code outside the instance's folder still does`, lost.length === 0 && rowsNow.every((d) => d.after >= d.before), { files: files.length, lost: lost.map(short), databases: rowsNow });
    const inData = holding(marker).filter((f) => f.startsWith(DATA));
    check(`${kind}: the node's data folder holds nothing of the test run`, inData.length === 0, inData.map(short));
  }

  // ---- the node's server is killed while the vendor programs of an instance run
  const second = instanceOf(JSON.parse(await order(`START ${tested}`)), T);
  for (const [name, kind, wish] of RUNTIMES) {
    try { const got = await turn(second, "kill", name, kind, wish); check(`in the second instance: ${kind} answers`, got.ok, got.ok ? got.model : got.why); }
    catch (error) { check(`in the second instance: ${kind} answers`, false, String(error.message).slice(0, 400)); }
  }
  const tree2 = treeOf(second.pid);
  say("the second instance's processes before the kill:", tree2.length, "-", programsOf(tree2));
  const servers = processList().filter((p) => p.command.includes("dist/app.js") && p.command.includes(`--data-dir ${DATA}`));
  check("the node's own server process is found", servers.length === 1, servers.map((p) => p.pid));
  const at = Date.now();
  process.kill(servers[0].pid, "SIGKILL");
  const ended = await until(() => stillRunning(tree2).length === 0, 90_000, 500);
  check("after the server is killed: none of the instance's processes runs", Boolean(ended), ended ? { seconds: (Date.now() - at) / 1000 } : { left: stillRunning(tree2).map((p) => p.command.slice(0, 120)) });
  const back = await until(() => !fs.existsSync(second.folder), 240_000, 1000);
  check("the node's supervisor starts it again, and that start deletes the instance's folder", Boolean(back) && naming(second.folder).length === 0, { seconds: (Date.now() - at) / 1000, folder: fs.existsSync(second.folder) });
  say("server log lines of the area:", JSON.stringify(spawnSync("sh", ["-c", `grep -h EVALUATION /var/log/supervisor/autobyteus_server*.log ${DATA}/logs/server.log 2>/dev/null | cut -c1-200 | head -12`], { encoding: "utf8" }).stdout.split("\n").filter(Boolean)));
  say("requests the stand-in could not serve:", JSON.stringify([...new Set(scripted.unhandled)].slice(0, 10)));
} catch (error) {
  tally.failures++;
  say("PROBE FAILED", error.stack ?? String(error));
} finally {
  forward.close(); builderModel.close(); await scripted.close();
  say(tally.failures ? `${tally.failures} check(s) failed, ${tally.passes} passed` : `all ${tally.passes} checks passed`);
  process.exit(tally.failures ? 1 : 0);
}
