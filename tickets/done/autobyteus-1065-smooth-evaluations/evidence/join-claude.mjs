// Join of the built parts of autobyteus-1065 on a real runtime: Claude Agent SDK with the sign-in of this computer.
// Only invented text reaches the provider. The evaluator that calls the start tool is a local stand-in model.
// usage: node join-claude.mjs <superrepo worktree> <skill scripts folder>
import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import fs from "node:fs";
import { createServer } from "node:http";
import os from "node:os";
import path from "node:path";

const [worktree, scripts] = process.argv.slice(2);
const { startBuiltTestServer, removeOwnedTestRuntime, testRuntimeRoot } = await import(path.join(worktree, "test-support/live-e2e/test-runtime-bootstrap.mjs"));
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const RUNTIME = "claude_agent_sdk";
let failed = 0;
const check = (name, ok) => { if (!ok) failed += 1; console.log(`${ok ? "PASS" : "FAIL"} ${name}`); };

const toolResults = [];
const model = createServer((request, response) => {
  let body = "";
  request.on("data", (chunk) => { body += chunk; });
  request.on("end", () => {
    const json = (status, value) => { response.writeHead(status, { "content-type": "application/json" }); response.end(JSON.stringify(value)); };
    if (request.url.endsWith("/models")) return json(200, { object: "list", data: [{ id: "model-a", object: "model", owned_by: "stand-in" }] });
    const last = JSON.parse(body).messages.at(-1);
    const text = typeof last.content === "string" ? last.content : (last.content ?? []).map((part) => part.text ?? "").join("\n");
    const order = /^(START|STOP) (.+)$/m.exec(text);
    let delta;
    if (last.role === "tool") { toolResults.push(text); delta = { role: "assistant", content: "done" }; }
    else if (order) delta = { role: "assistant", tool_calls: [{ index: 0, id: `call_${randomUUID()}`, type: "function", function: order[1] === "START"
      ? { name: "start_evaluation_instance", arguments: JSON.stringify({ agentPackages: [order[2].trim()] }) }
      : { name: "stop_evaluation_instance", arguments: JSON.stringify({ instanceId: order[2].trim() }) } }] };
    else delta = { role: "assistant", content: "ok" };
    response.writeHead(200, { "content-type": "text/event-stream" });
    for (const [part, finish] of [[delta, null], [{}, delta.tool_calls ? "tool_calls" : "stop"]]) {
      response.write(`data: ${JSON.stringify({ id: "x", object: "chat.completion.chunk", created: 1, model: "model-a", choices: [{ index: 0, delta: part, finish_reason: finish }] })}\n\n`);
    }
    response.end("data: [DONE]\n\n");
  });
});
await new Promise((resolve) => model.listen(0, "127.0.0.1", resolve));
const baseUrl = `http://127.0.0.1:${model.address().port}/a/v1`;

const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "j1065c-")));
const write = (file, content) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, content); };
const agent = (folder, name, toolNames = []) => {
  write(path.join(folder, "agent.md"), `---\nname: ${name}\ndescription: ${name} of the join.\ncategory: test\n---\nYou do short test orders. Answer in one short line and do nothing you were not asked for.\n`);
  write(path.join(folder, "agent-config.json"), JSON.stringify({ toolNames }));
};
const pkg = path.join(root, "pkg");
agent(path.join(pkg, "agents", "writer"), "Writer", ["run_bash"]);
const team = path.join(pkg, "agent-teams", "pair");
write(path.join(team, "team.md"), "---\nname: Pair\ndescription: Pair of the join.\n---\n\nWork.\n");
write(path.join(team, "team-config.json"), JSON.stringify({ coordinatorMemberName: "lead", handoffs: [], avatarUrl: null, defaultLaunchConfig: null,
  members: ["lead", "helper"].map((memberName) => ({ memberName, ref: memberName, refType: "agent", refScope: "team_local" })) }));
agent(path.join(team, "agents", "lead"), "Lead");
agent(path.join(team, "agents", "helper"), "Helper");
const org = path.join(pkg, "agent-orgs", "writing-org");
write(path.join(org, "org.md"), "---\nname: Writing Org\ndescription: Org of the join.\n---\n\nWrite.\n");
write(path.join(org, "org-config.json"), JSON.stringify({ handoffs: [], avatarUrl: null, defaultLaunchConfig: null,
  members: [{ memberName: "writer", ref: "agent-org-owned-agent:writing-org:writer", refType: "agent", refScope: "org_local" }] }));
agent(path.join(org, "agents", "writer"), "Org Writer");

const runtimeRoot = path.join(testRuntimeRoot, `join-1065c-${randomUUID().slice(0, 8)}`);
const server = await startBuiltTestServer({ runtimeRoot, environment: {} });
const headers = { authorization: `Bearer ${server.ownerCredential}`, "content-type": "application/json" };
const gql = async (query, variables = {}) => {
  const answer = await (await fetch(`${server.serverUrl}/graphql`, { method: "POST", headers, body: JSON.stringify({ query, variables }) })).json();
  if (answer.errors) throw new Error(JSON.stringify(answer.errors).slice(0, 600));
  return answer.data;
};

let instance;
try {
  await gql("mutation($i:CustomProviderInputObject!){createCustomProvider(input:$i){__typename}}", { i: { name: "Stand-in A", baseUrl, apiKey: "invented-join-key" } });
  const snapshots = async () => (await gql('{providerModelCatalogSnapshots(runtimeKind:"autobyteus"){ownerProvider{id name} llmModels{modelIdentifier}}}')).providerModelCatalogSnapshots;
  let provider = (await snapshots()).find((one) => one.ownerProvider.name === "Stand-in A");
  if (!provider.llmModels.length) {
    await gql('mutation($p:String!){ensureProviderModelCatalog(providerId:$p,runtimeKind:"autobyteus"){__typename}}', { p: provider.ownerProvider.id });
    provider = (await snapshots()).find((one) => one.ownerProvider.name === "Stand-in A");
  }
  const evaluator = (await gql("mutation($input:CreateAgentDefinitionInput!){createAgentDefinition(input:$input){id}}", { input: {
    name: "Evaluator", role: "assistant", description: "Join", instructions: "Do what is asked.", toolNames: ["start_evaluation_instance", "stop_evaluation_instance"] } })).createAgentDefinition.id;
  const evaluatorRun = (await gql("mutation($i:CreateAgentRunInput!){createAgentRun(input:$i){success message runId}}", { i: {
    agentDefinitionId: evaluator, runtimeKind: "autobyteus", llmModelIdentifier: provider.llmModels[0].modelIdentifier, autoExecuteTools: true, workspaceRootPath: root } })).createAgentRun;
  const order = async (content) => {
    const before = toolResults.length;
    const socket = new WebSocket(`${server.serverUrl.replace("http", "ws")}/ws/agent/${evaluatorRun.runId}`, { headers });
    const id = `join-${randomUUID()}`;
    socket.onmessage = ({ data }) => {
      if (JSON.parse(data).type === "CONNECTED") socket.send(JSON.stringify({ type: "SEND_MESSAGE", payload: { content, context_file_paths: [], image_urls: [], message_id: id, dedupe_key: id } }));
    };
    for (let waited = 0; toolResults.length === before; waited += 200) {
      if (waited > 180_000) throw new Error(`no tool result for ${content}`);
      await sleep(200);
    }
    socket.close();
    return toolResults[before];
  };

  instance = JSON.parse(await order(`START ${pkg}`));
  console.log(`# instance: ${JSON.stringify(instance)}`);
  console.log(`release in the answer: ${instance.appVersion ?? "(none, a server from source)"}`);
  const script = (file, ...args) => new Promise((resolve) => {
    const began = Date.now();
    const child = spawn(instance.nodeJsProgram, [path.join(scripts, file), ...args], { cwd: root });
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
  const one = ["--instance", instance.answerFile];
  const records = () => fs.readdirSync(instance.memoryFolder, { recursive: true }).filter((entry) => /raw_traces_(\d+|active)\.jsonl$/.test(entry))
    .flatMap((entry) => fs.readFileSync(path.join(instance.memoryFolder, entry), "utf8").split("\n").filter(Boolean).map((line) => JSON.parse(line)));
  const late = (ended) => (ended - 1000 * Math.max(...records().filter((t) => t.trace_type === "assistant").map((t) => t.ts))) / 1000;
  /** The model identifiers the runs of this instance were launched with, as the run records name them. */
  const launched = () => new Set(fs.readdirSync(instance.memoryFolder, { recursive: true }).filter((entry) => entry.endsWith(".json"))
    .flatMap((entry) => [...fs.readFileSync(path.join(instance.memoryFolder, entry), "utf8").matchAll(/"llmModelIdentifier"\s*:\s*"([^"]+)"/g)].map((m) => m[1])));

  const journals = (out) => [...out.matchAll(/^work journal: (.+)$/gm)].map((m) => m[1]);
  const spaces = (out) => [...out.matchAll(/^workspace: (.+)$/gm)].map((m) => m[1]);
  const said = (out) => [...out.matchAll(/^--- .*\n([\s\S]*?)\nwork journal: /gm)].map((m) => m[1]).join("\n");
  const journalText = (folder) => folder && folder !== "none" && fs.existsSync(folder)
    ? fs.readdirSync(folder).filter((file) => file.endsWith(".md")).map((file) => fs.readFileSync(path.join(folder, file), "utf8")).join("\n") : "";
  /** Run details with one workspace, and the journals that are there hold the words. */
  const details = (r, ...words) => /^run details$/m.test(r.out) && JSON.stringify(spaces(r.out)) === JSON.stringify([instance.workFolder])
    && journals(r.out).some((folder) => words.every((word) => journalText(folder).includes(word)));

  console.log("\n## D1 models");
  const models = await run("models", ...one, "--runtime", RUNTIME);
  const haiku = models.out.split("\n").map((line) => /^(\S+)  \((.+?)\)(?:  (\S+))?$/.exec(line)).filter(Boolean)
    .find(([, id, , full]) => /haiku/i.test(id) && full);
  check("the list names a Haiku with its full name", models.exit === 0 && Boolean(haiku));
  const [, id, , full] = haiku;
  console.log(`haiku: listed as ${id}, full name ${full}`);
  const launch = ["--runtime", RUNTIME, "--model", full];

  console.log("\n## D2 an agent, by the full name");
  let r = await run("run", ...one, "--agent", "writer", ...launch, "--text", "Reply with the single word ready.");
  check("answers", r.exit === 0 && /ready/i.test(said(r.out)));
  check("run details: the workspace, and the journal holds the job and the answer", details(r, "single word ready"));
  console.log(`ended ${late(r.ended).toFixed(1)} s after the answer was recorded`);
  check("ends at most 3 s after the turn ended", late(r.ended) <= 3);
  check("the run was launched with the listed ID", launched().has(id) && !launched().has(full));

  console.log("\n## D3 a further message at once");
  r = await run("say", ...one, "--text", "Reply with the single word second.");
  check("the new answer only", r.exit === 0 && /second/i.test(said(r.out)) && !/\bready\b/i.test(said(r.out)));
  check("run details again on say", details(r, "single word second"));
  check("ends at most 3 s after the turn ended", late(r.ended) <= 3);

  console.log("\n## D4 a Team, its member by the full name too");
  r = await run("run", ...one, "--team", "pair", ...launch, "--members", JSON.stringify({ helper: { llmModelIdentifier: full } }), "--text", "Reply with the single word team. Send no message to anyone.");
  check("the coordinator answers", r.exit === 0 && /team/i.test(said(r.out)));
  check("run details of a Team: one journal, none for the member that has not worked", details(r, "single word team") && journals(r.out).length === 2 && journals(r.out).filter((line) => line === "none").length === 1);
  check("launched with the listed ID only", launched().has(id) && !launched().has(full));

  console.log("\n## D5 an Org, by the full name");
  r = await run("run", ...one, "--org", "writing-org", "--to", "/writer", ...launch, "--text", "Reply with the single word org. Send no message to anyone.");
  check("the Org's agent answers", r.exit === 0 && /org/i.test(said(r.out)));
  check("run details of an Org", details(r, "single word org"));
  check("launched with the listed ID only", launched().has(id) && !launched().has(full));

  console.log("\n## D6 still working");
  r = await run("run", ...one, "--agent", "writer", ...launch, "--text", "Run the shell command `sleep 45` in the foreground, wait for it to finish, then reply done.", "--minutes", "0.25");
  check("exit 3 names the command and its start", r.exit === 3 && /works: \S+ "sleep 45.*" since \d\d:\d\d:\d\d \(\d+ min\)/.test(r.out));
  r = await run("wait", ...one);
  check("wait goes on to the answer", r.exit === 0 && /done/i.test(said(r.out)));
  check("the later wait's run details: the journal shows the command", details(r, "sleep 45"));
  check("ends at most 3 s after the turn ended", late(r.ended) <= 3);

  console.log("\n## D7 an unknown name");
  r = await run("run", ...one, "--agent", "writer", "--runtime", RUNTIME, "--model", "claude-no-such-model", "--text", "x");
  check("refused, naming IDs and full names", r.exit === 1 && r.out.includes("offers no model claude-no-such-model") && r.out.includes(full));

  console.log("\n## D8 scan of the clean test");
  const scan = await script("scan-transcript.mjs", "--instance", instance.answerFile);
  check("no finding", scan.exit === 0 && scan.out.includes(" 0 findings"));

  await order(`STOP ${instance.instanceId}`);
  check("the stop removed the instance", !fs.existsSync(instance.answerFile));
} catch (error) {
  failed += 1;
  console.log(`FAIL the join stopped: ${error.stack}\n${server.output().split("\n").slice(-30).join("\n")}`);
} finally {
  await server.stop().catch((error) => console.log(String(error)));
  await removeOwnedTestRuntime(runtimeRoot);
  fs.rmSync(root, { recursive: true, force: true });
  model.closeAllConnections();
  model.close();
}
if (instance) console.log(`instance of this run: ${instance.instanceId}`);
console.log(`\n${failed ? `${failed} FAILED` : "all checks passed"}`);
process.exit(failed ? 1 : 0);
