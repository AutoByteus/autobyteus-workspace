// Join of the two built parts of autobyteus-1065: the built server of the superrepo worktree starts real evaluation
// instances, and the skill's two scripts of the agents worktree are run against them. The model is a local stand-in.
// usage: node join-standin.mjs <superrepo worktree> <skill scripts folder>
import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import fs from "node:fs";
import { createServer } from "node:http";
import os from "node:os";
import path from "node:path";

const [worktree, scripts] = process.argv.slice(2);
const { startBuiltTestServer, removeOwnedTestRuntime, testRuntimeRoot } = await import(path.join(worktree, "test-support/live-e2e/test-runtime-bootstrap.mjs"));
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let failed = 0;
const check = (name, ok) => { if (!ok) failed += 1; console.log(`${ok ? "PASS" : "FAIL"} ${name}`); };

const toolResults = [];
const model = createServer((request, response) => {
  let body = "";
  request.on("data", (chunk) => { body += chunk; });
  request.on("end", async () => {
    const json = (status, value) => { response.writeHead(status, { "content-type": "application/json" }); response.end(JSON.stringify(value)); };
    if (request.url.endsWith("/models")) return json(200, { object: "list", data: [{ id: "model-a", object: "model", owned_by: "stand-in" }] });
    const last = JSON.parse(body).messages.at(-1);
    const text = typeof last.content === "string" ? last.content : (last.content ?? []).map((part) => part.text ?? "").join("\n");
    const order = /^(START|SH|FAIL|STOP)(?: (.+))?$/m.exec(text);
    const call = (name, args) => ({ role: "assistant", tool_calls: [{ index: 0, id: `call_${randomUUID()}`, type: "function", function: { name, arguments: JSON.stringify(args) } }] });
    let delta;
    if (last.role === "tool") { toolResults.push(text); delta = { role: "assistant", content: `tool done: ${text.slice(0, 40)}` }; }
    else if (order?.[1] === "START") delta = call("start_evaluation_instance", { agentPackages: [order[2].trim()] });
    else if (order?.[1] === "STOP") delta = call("stop_evaluation_instance", { instanceId: order[2].trim() });
    else if (order?.[1] === "SH") delta = call("run_bash", { command: order[2].trim() });
    else if (order?.[1] === "FAIL") return json(400, { error: { message: "stand-in refuses this request" } });
    else { await sleep(1_500); delta = { role: "assistant", content: `answer to ${text.trim().split("\n").at(-1).slice(0, 60)}` }; }
    response.writeHead(200, { "content-type": "text/event-stream" });
    for (const [part, finish] of [[delta, null], [{}, delta.tool_calls ? "tool_calls" : "stop"]]) {
      response.write(`data: ${JSON.stringify({ id: "x", object: "chat.completion.chunk", created: 1, model: "model-a", choices: [{ index: 0, delta: part, finish_reason: finish }] })}\n\n`);
    }
    response.end("data: [DONE]\n\n");
  });
});
await new Promise((resolve) => model.listen(0, "127.0.0.1", resolve));
const baseUrl = `http://127.0.0.1:${model.address().port}/a/v1`;

const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "j1065-")));
const write = (file, content) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, content); };
const agent = (folder, name, toolNames = []) => {
  write(path.join(folder, "agent.md"), `---\nname: ${name}\ndescription: ${name} of the join.\ncategory: test\n---\nYou do short test orders.\n`);
  write(path.join(folder, "agent-config.json"), JSON.stringify({ toolNames }));
};
const makePackage = (folder) => {
  agent(path.join(folder, "agents", "writer"), "Writer", ["run_bash"]);
  const team = path.join(folder, "agent-teams", "pair");
  write(path.join(team, "team.md"), "---\nname: Pair\ndescription: Pair of the join.\n---\n\nWork.\n");
  write(path.join(team, "team-config.json"), JSON.stringify({ coordinatorMemberName: "lead", handoffs: [], avatarUrl: null, defaultLaunchConfig: null,
    members: ["lead", "helper"].map((memberName) => ({ memberName, ref: memberName, refType: "agent", refScope: "team_local" })) }));
  agent(path.join(team, "agents", "lead"), "Lead");
  agent(path.join(team, "agents", "helper"), "Helper");
  const org = path.join(folder, "agent-orgs", "writing-org");
  write(path.join(org, "org.md"), "---\nname: Writing Org\ndescription: Org of the join.\n---\n\nWrite.\n");
  write(path.join(org, "org-config.json"), JSON.stringify({ handoffs: [], avatarUrl: null, defaultLaunchConfig: null,
    members: [{ memberName: "writer", ref: "agent-org-owned-agent:writing-org:writer", refType: "agent", refScope: "org_local" }] }));
  agent(path.join(org, "agents", "writer"), "Org Writer");
};
const packages = { old: path.join(root, "pkg-old"), new: path.join(root, "pkg-new") };
makePackage(packages.old);
makePackage(packages.new);
agent(path.join(packages.new, "agents", "extra"), "Extra");

const runtimeRoot = path.join(testRuntimeRoot, `join-1065-${randomUUID().slice(0, 8)}`);
for (const folder of ["home", "tmp"]) fs.mkdirSync(path.join(root, folder));
const server = await startBuiltTestServer({ runtimeRoot, environment: { HOME: path.join(root, "home"), TMPDIR: path.join(root, "tmp"), AUTOBYTEUS_RELEASE_VERSION: "9.8.7-join" } });
const headers = { authorization: `Bearer ${server.ownerCredential}`, "content-type": "application/json" };
const gql = async (query, variables = {}) => {
  const answer = await (await fetch(`${server.serverUrl}/graphql`, { method: "POST", headers, body: JSON.stringify({ query, variables }) })).json();
  if (answer.errors) throw new Error(JSON.stringify(answer.errors).slice(0, 600));
  return answer.data;
};

let output = "";
try {
  await gql("mutation($i:CustomProviderInputObject!){createCustomProvider(input:$i){__typename}}", { i: { name: "Stand-in A", baseUrl, apiKey: "invented-join-key" } });
  const snapshots = async () => (await gql('{providerModelCatalogSnapshots(runtimeKind:"autobyteus"){ownerProvider{id name} llmModels{modelIdentifier canonicalName}}}')).providerModelCatalogSnapshots;
  let provider = (await snapshots()).find((one) => one.ownerProvider.name === "Stand-in A");
  if (!provider.llmModels.length) {
    await gql('mutation($p:String!){ensureProviderModelCatalog(providerId:$p,runtimeKind:"autobyteus"){__typename}}', { p: provider.ownerProvider.id });
    provider = (await snapshots()).find((one) => one.ownerProvider.name === "Stand-in A");
  }
  const { modelIdentifier: modelId, canonicalName } = provider.llmModels[0];
  console.log(`stand-in model: ${modelId} (full name ${canonicalName})`);
  const evaluator = (await gql("mutation($input:CreateAgentDefinitionInput!){createAgentDefinition(input:$input){id}}", { input: {
    name: "Evaluator", role: "assistant", description: "Join", instructions: "Do what is asked.", toolNames: ["start_evaluation_instance", "stop_evaluation_instance"] } })).createAgentDefinition.id;
  const evaluatorRun = (await gql("mutation($i:CreateAgentRunInput!){createAgentRun(input:$i){success message runId}}", { i: {
    agentDefinitionId: evaluator, runtimeKind: "autobyteus", llmModelIdentifier: modelId, autoExecuteTools: true, workspaceRootPath: root } })).createAgentRun;
  /** Sends the evaluator an order and gives the tool result the model was handed. */
  const order = async (content) => {
    const before = toolResults.length;
    const socket = new WebSocket(`${server.serverUrl.replace("http", "ws")}/ws/agent/${evaluatorRun.runId}`, { headers });
    const id = `join-${randomUUID()}`;
    socket.onmessage = ({ data }) => {
      if (JSON.parse(data).type === "CONNECTED") socket.send(JSON.stringify({ type: "SEND_MESSAGE", payload: { content, context_file_paths: [], image_urls: [], message_id: id, dedupe_key: id } }));
    };
    for (let waited = 0; toolResults.length === before; waited += 200) {
      if (waited > 90_000) throw new Error(`no tool result for ${content}`);
      await sleep(200);
    }
    socket.close();
    return toolResults[before];
  };

  const started = {};
  for (const name of ["old", "new"]) {
    const answer = JSON.parse(await order(`START ${packages[name]}`));
    started[name] = { ...answer, file: answer.answerFile };
    console.log(`\n# ${name}: ${JSON.stringify(answer)}`);
    check(`${name}: answerFile 0600 and equal to the answer`, (fs.statSync(answer.answerFile).mode & 0o777) === 0o600
      && JSON.stringify(Object.fromEntries(Object.entries(JSON.parse(fs.readFileSync(answer.answerFile, "utf8"))).filter(([, v]) => !(Array.isArray(v) && !v.length)))) === JSON.stringify(answer));
    check(`${name}: appVersion, agentPackages, orgs`, answer.appVersion === "9.8.7-join" && answer.agentPackages[0] === packages[name] && answer.orgs?.[0]?.id === "writing-org");
  }
  const { old: a, new: b } = started;

  /** Runs one of the skill's scripts with the instance's own program, as the skill says. */
  const script = (file, ...args) => new Promise((resolve) => {
    const began = Date.now();
    const child = spawn(a.nodeJsProgram, [path.join(scripts, file), ...args], { cwd: root });
    let out = "";
    child.stdout.on("data", (chunk) => { out += chunk; });
    child.stderr.on("data", (chunk) => { out += chunk; });
    child.on("close", (exit) => {
      const ended = Date.now();
      console.log(`\n$ ${file} ${args.join(" ")}\n${out.trimEnd()}\n[exit ${exit}, ${((ended - began) / 1000).toFixed(1)} s]`);
      resolve({ out, exit, began, ended });
    });
  });
  const run = (...args) => script("instance.mjs", ...args);
  const both = ["--instance", a.file, "--instance", b.file];
  const launch = ["--runtime", "autobyteus", "--model", modelId];
  const traceFiles = (instance) => fs.readdirSync(instance.memoryFolder, { recursive: true }).filter((entry) => /raw_traces_(\d+|active)\.jsonl$/.test(entry));
  const records = (instance) => traceFiles(instance).flatMap((entry) => fs.readFileSync(path.join(instance.memoryFolder, entry), "utf8").split("\n").filter(Boolean).map((line) => JSON.parse(line)));
  /** Seconds from the last answer written in these instances to the end of the command. */
  const late = (ended, ...instances) => (ended - 1000 * Math.max(...instances.map((instance) => Math.max(...records(instance).filter((t) => t.trace_type === "assistant").map((t) => t.ts))))) / 1000;
  const runCount = (instance) => ["agents", "agent_teams", "agent_orgs"].reduce((n, kind) => {
    const folder = path.join(instance.memoryFolder, kind);
    return n + (fs.existsSync(folder) ? fs.readdirSync(folder).length : 0);
  }, 0);

  const journals = (out) => [...out.matchAll(/^work journal: (.+)$/gm)].map((m) => m[1]);
  const spaces = (out) => [...out.matchAll(/^workspace: (.+)$/gm)].map((m) => m[1]);
  /** What the journal files in a printed folder say; empty when the folder is none or not there. */
  const journalText = (folder) => folder && fs.existsSync(folder) && path.basename(folder) === "work_journal"
    ? fs.readdirSync(folder).filter((file) => file.endsWith(".md")).map((file) => fs.readFileSync(path.join(folder, file), "utf8")).join("\n") : "";
  const inJournals = (out, ...words) => journals(out).length > 0 && journals(out).every((folder) => words.every((word) => journalText(folder).includes(word)));

  console.log("\n## C1 models");
  const models = await run("models", "--instance", a.file, "--runtime", "autobyteus");
  check("models lists the stand-in model", models.exit === 0 && models.out.includes(modelId));

  console.log("\n## C2 one command, two instances (AC-005, AC-007)");
  let r = await run("run", ...both, "--agent", "writer", ...launch, "--text", "first job");
  check("both answered under their files, exit 0", r.exit === 0 && r.out.split("answer to first job").length === 3 && r.out.indexOf(a.file) < r.out.indexOf(b.file) && r.out.includes("AutoByteus 9.8.7-join"));
  const lateness = late(r.ended, a, b);
  console.log(`ended ${lateness.toFixed(1)} s after the later answer was recorded`);
  check("ends at most 3 s after the turn ended", lateness <= 3);
  const started2 = [a, b].map((instance) => records(instance).find((t) => t.trace_type === "user").ts);
  console.log(`the two jobs were recorded ${Math.abs(started2[0] - started2[1]).toFixed(1)} s apart`);
  check("both instances at work at the same time", Math.abs(started2[0] - started2[1]) < 1.5);
  check("AC-012 each answer has its journal, which holds this test", journals(r.out).length === 2 && inJournals(r.out, "first job", "answer to first job"));
  check("the run details are headed, once per instance, after the run's ID", r.out.split(/^run details$/m).length === 3 && /^run \S+\nrun details\nworkspace: /m.test(r.out));
  check("AC-012 once per run its workspace", JSON.stringify(spaces(r.out)) === JSON.stringify([a.workFolder, b.workFolder]));

  console.log("\n## C3 a further message, at once (AC-007)");
  r = await run("say", ...both, "--text", "second job");
  check("the answer to the second message, not the first", r.exit === 0 && r.out.split("answer to second job").length === 3 && !r.out.includes("answer to first job"));
  check("ends at most 3 s after the turn ended", late(r.ended, a, b) <= 3);
  check("AC-012 a later say prints journals and workspaces again", inJournals(r.out, "second job") && JSON.stringify(spaces(r.out)) === JSON.stringify([a.workFolder, b.workFolder]));

  console.log("\n## C4 an unknown model (AC-006)");
  const before = runCount(a);
  r = await run("run", "--instance", a.file, "--agent", "writer", "--runtime", "autobyteus", "--model", "no-such-model", "--text", "x");
  check("refused with the names, before a run exists", r.exit === 1 && r.out.includes("offers no model no-such-model") && r.out.includes(modelId) && runCount(a) === before);
  if (canonicalName && canonicalName !== modelId) {
    r = await run("run", "--instance", a.file, "--agent", "writer", "--runtime", "autobyteus", "--model", canonicalName, "--text", "full name job");
    check("the full name starts and answers", r.exit === 0 && r.out.includes("answer to full name job"));
  }

  console.log("\n## C5 a Team: both members, 30 s rule (AC-007, UC-009)");
  r = await run("run", "--instance", a.file, "--team", "pair", ...launch, "--members", JSON.stringify({ helper: { llmModelIdentifier: canonicalName } }), "--text", "team job");
  check("the coordinator answered, the other has not worked", r.exit === 0 && r.out.includes("answer to team job") && r.out.includes("(has not worked)"));
  check("a run of two agents keeps its 30 s", r.ended - r.began >= 30_000);
  check("AC-012 Team: the coordinator's journal, none for the one that has not worked", journals(r.out).length === 2 && journals(r.out).filter((line) => line === "none").length === 1
    && /\(has not worked\)\nwork journal: none/.test(r.out) && journalText(journals(r.out).find((line) => line !== "none")).includes("team job") && spaces(r.out).length === 1);

  console.log("\n## C6 an Org (AC-003, AC-006)");
  const orgsBefore = runCount(a);
  r = await run("run", "--instance", a.file, "--org", "writing-org", ...launch, "--text", "org job");
  check("an Org without --to is refused before a run exists", r.exit === 1 && r.out.includes("--to") && runCount(a) === orgsBefore);
  r = await run("run", "--instance", a.file, "--org", "writing-org", "--to", "/writer", ...launch, "--text", "org job");
  check("the Org's agent answers", r.exit === 0 && r.out.includes("answer to org job"));
  check("AC-012 Org: its agent's journal", inJournals(r.out, "org job") && spaces(r.out).length === 1);
  r = await run("say", "--instance", a.file, "--to", "/nobody", "--text", "x");
  check("an unknown --to is refused naming the agents", r.exit === 1 && r.out.includes("no agent /nobody") && r.out.includes("/writer"));

  console.log("\n## C7 still working: what runs, and since when (AC-008)");
  r = await run("run", "--instance", a.file, "--agent", "writer", ...launch, "--text", "SH sleep 50", "--minutes", "0.1");
  check("a run that is not done has no run details", !/^run details$/m.test(r.out));
  check("exit 3 names the command and its start", r.exit === 3 && /works: run_bash "sleep 50" since \d\d:\d\d:\d\d \(\d+ min\)/.test(r.out));
  r = await run("wait", "--instance", a.file, "--minutes", "0");
  check("--minutes 0 says it at once", r.exit === 3 && r.out.includes('run_bash "sleep 50"') && r.ended - r.began < 5_000);
  r = await run("wait", "--instance", a.file);
  check("wait goes on to the answer", r.exit === 0 && r.out.includes("tool done"));
  check("AC-012 the later wait: journal with the command, and the workspace", inJournals(r.out, "sleep 50") && JSON.stringify(spaces(r.out)) === JSON.stringify([a.workFolder]));
  check("ends at most 3 s after the turn ended", late(r.ended, a) <= 3);

  console.log("\n## C8 a failed turn is an answer (AC-007)");
  r = await run("run", "--instance", a.file, "--agent", "writer", ...launch, "--text", "FAIL");
  check("TURN FAILED with its reason, exit 0", r.exit === 0 && r.out.includes("TURN FAILED") && r.out.includes("stand-in refuses"));
  console.log(`journals of the failed turn: ${journals(r.out).join(", ")}`);
  check("AC-012 a failed turn has its journal", inJournals(r.out, "FAIL"));

  console.log("\n## C9 one instance fails, the other answers (AC-005)");
  r = await run("run", ...both, "--agent", "extra", ...launch, "--text", "extra job");
  check("the reason of one, the answer of the other, exit 1", r.exit === 1 && r.out.includes("answer to extra job") && r.out.split("answer to extra job").length === 2);

  console.log("\n## C10 an agent that never worked (AC-008)");
  r = await run("run", "--instance", b.file, "--agent", "writer", ...launch);
  check("without a text: the run and its agents", r.exit === 0 && JSON.parse(r.out.slice(r.out.indexOf("{"))).agents.length === 1);
  r = await run("wait", "--instance", b.file);
  check("says nothing was done, with the log's last lines", r.exit === 1 && r.out.includes("(has not worked)") && r.out.includes("last lines of the instance's log"));
  check("AC-012 no journal is said so, with the workspace", JSON.stringify(journals(r.out)) === '["none"]' && JSON.stringify(spaces(r.out)) === JSON.stringify([b.workFolder]));

  console.log("\n## C16 a workspace of its own, kept for later calls (AC-012)");
  fs.mkdirSync(path.join(b.workFolder, "shop"));
  r = await run("run", "--instance", b.file, "--agent", "writer", ...launch, "--workspace", "shop", "--text", "shop job");
  const shop = path.join(b.workFolder, "shop");
  check("run prints the workspace as an absolute path", r.exit === 0 && JSON.stringify(spaces(r.out)) === JSON.stringify([shop]));
  const shopRun = /^run (\S+)$/m.exec(r.out)[1];
  r = await run("say", "--instance", b.file, "--text", "more shop");
  check("say keeps it", r.exit === 0 && JSON.stringify(spaces(r.out)) === JSON.stringify([shop]) && inJournals(r.out, "more shop", "shop job"));
  r = await run("wait", "--instance", b.file);
  check("a later wait keeps it, with the last answer", r.exit === 0 && JSON.stringify(spaces(r.out)) === JSON.stringify([shop]) && r.out.includes("answer to more shop"));
  r = await run("run", "--instance", b.file, "--agent", "writer", ...launch, "--text", "next job");
  r = await run("wait", "--instance", b.file, "--run", shopRun);
  check("a --run that is not the last one: no workspace line, its journal still", r.exit === 0 && spaces(r.out).length === 0 && inJournals(r.out, "shop job"));

  console.log("\n## C11 gql");
  r = await run("gql", "--instance", a.file, "--query", "{agentOrgDefinitions{id}}");
  check("gql answers", r.exit === 0 && r.out.includes("writing-org"));

  console.log("\n## C12 scan of two clean tests, own programs included (AC-009)");
  r = await run("run", "--instance", a.file, "--agent", "writer", ...launch, "--text", "SH ps -axo pid,command");
  check("the tested agent listed its processes", r.exit === 0);
  const markerFile = path.join(root, "markers.txt");
  fs.writeFileSync(markerFile, `\n${path.join(root, "criteria")}\n`);
  let scan = await script("scan-transcript.mjs", "--instance", a.file, "--instance", b.file, "--marker-file", markerFile);
  check("no finding in either", scan.exit === 0 && scan.out.split(" 0 findings").length === 3);

  console.log("\n## C13 a run that read the other test's folder (AC-009)");
  r = await run("run", "--instance", a.file, "--agent", "writer", ...launch, "--text", `SH cat ${packages.new}/agents/writer/agent.md ${path.join(root, "criteria", "notes.md")}`);
  const copy = path.join(root, "saved-new.json");
  fs.copyFileSync(b.file, copy);
  scan = await script("scan-transcript.mjs", "--instance", a.file, "--instance", b.file, "--marker-file", markerFile);
  check("findings name the other package and the marked folder", scan.exit === 1 && scan.out.includes(packages.new) && scan.out.includes(path.join(root, "criteria")));

  console.log("\n## C14 a stopped instance: its saved answer still marks, and is said not scanned");
  await order(`STOP ${b.instanceId}`);
  scan = await script("scan-transcript.mjs", "--instance", a.file, "--instance", copy);
  check("not scanned is said, its package is still foreign", scan.exit === 1 && scan.out.includes("not scanned") && scan.out.includes(packages.new));
  r = await run("run", ...["--instance", a.file, "--instance", copy], "--agent", "writer", ...launch, "--text", "after the stop");
  check("the stopped one is named with its reason, the other answers", r.exit === 1 && r.out.includes("answer to after the stop") && r.out.includes(copy));
  await order(`STOP ${a.instanceId}`);
  check("the stop removed the answer file", !fs.existsSync(a.file));

  console.log("\n## C15 the old refusal sentence, against a real public download");
  const refused = await (await fetch(`${server.serverUrl}/graphql`, { method: "POST", headers, body: JSON.stringify({
    query: 'mutation{importAgentPackage(input:{sourceKind:GITHUB_REPOSITORY,source:"https://github.com/octocat/Hello-World"}){packageId}}' }) })).json();
  console.log(refused.errors?.[0]?.message);
  check("a public repository without package folders is refused with the sentence the live tests expect", refused.errors?.[0]?.message
    === "Agent package must contain at least one directory: 'agents', 'agent-teams', 'agent-orgs', or 'applications'.");
} catch (error) {
  failed += 1;
  output = server.output().split("\n").slice(-30).join("\n");
  console.log(`FAIL the join stopped: ${error.stack}\n${output}`);
} finally {
  await server.stop().catch((error) => console.log(String(error)));
  await removeOwnedTestRuntime(runtimeRoot);
  fs.rmSync(root, { recursive: true, force: true });
  model.closeAllConnections();
  model.close();
}
console.log(`\n${failed ? `${failed} FAILED` : "all checks passed"}`);
process.exit(failed ? 1 : 0);
