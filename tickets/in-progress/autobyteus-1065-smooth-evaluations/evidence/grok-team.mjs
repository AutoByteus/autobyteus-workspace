// AC-013 on real Grok, in a Team member: an AutoByteus tool call and a silent command. The built server of the worktree
// starts an evaluation instance; the skill's instance.mjs runs the Team and waits. The evaluator that calls the start
// tool is a local stand-in model. Only invented text reaches the provider.
// usage: node grok-team.mjs <superrepo worktree> <skill scripts folder>   (env: GROK_AUTH_PATH)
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
const check = (name, ok, seen) => { if (!ok) failed += 1; console.log(`${ok ? "PASS" : "FAIL"} ${name}${seen === undefined ? "" : `  [${seen}]`}`); };

const toolResults = [];
const model = createServer((request, response) => {
  let body = "";
  request.on("data", (chunk) => { body += chunk; });
  request.on("end", () => {
    const json = (value) => { response.writeHead(200, { "content-type": "application/json" }); response.end(JSON.stringify(value)); };
    if (request.url.endsWith("/models")) return json({ object: "list", data: [{ id: "model-a", object: "model", owned_by: "stand-in" }] });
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

const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "gt1065-")));
const write = (file, content) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, content); };
const pkg = path.join(root, "pkg");
const team = path.join(pkg, "agent-teams", "crew");
write(path.join(team, "team.md"), "---\nname: crew\ndescription: Crew.\n---\n\nDo what is asked.\n");
write(path.join(team, "team-config.json"), JSON.stringify({ coordinatorMemberName: "lead", handoffs: [], avatarUrl: null, defaultLaunchConfig: null,
  members: ["lead", "maker"].map((name) => ({ memberName: name, ref: name, refScope: "team_local" })) }));
for (const name of ["lead", "maker"]) {
  write(path.join(team, "agents", name, "agent.md"), `---\nname: ${name}\ndescription: ${name}.\ncategory: test\n---\nYou do short orders exactly as written. Do nothing you were not asked for.\n`);
  write(path.join(team, "agents", name, "agent-config.json"), JSON.stringify({ toolNames: [] }));
}

const runtimeRoot = path.join(testRuntimeRoot, `gt-1065-${randomUUID().slice(0, 8)}`);
const server = await startBuiltTestServer({ runtimeRoot, environment: { GROK_AUTH_PATH: process.env.GROK_AUTH_PATH } });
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
  console.log(`# instance ${instance.instanceId}; sandbox: ${instance.withoutSandbox ?? "on"}`);
  const run = (...args) => new Promise((resolve) => {
    const child = spawn(instance.nodeJsProgram, [path.join(scripts, "instance.mjs"), ...args, "--instance", instance.answerFile], { cwd: root });
    let out = "";
    child.stdout.on("data", (chunk) => { out += chunk; });
    child.stderr.on("data", (chunk) => { out += chunk; });
    child.on("close", (exit) => { console.log(`\n$ instance.mjs ${args.join(" ")}\n${out.trimEnd()}\n[exit ${exit}]`); resolve({ out, exit }); });
  });
  const word = `TEAM${randomUUID().slice(0, 6).toUpperCase()}`;
  const command = `perl -MTime::HiRes=time -e 'print time' > began.txt && sleep 25 && echo ${word}`;
  let r = await run("run", "--team", instance.teams[0].id, "--to", "/maker", "--runtime", "grok_build", "--model", "grok-4.5", "--minutes", "0.3", "--text",
    `First call the tool get_handoff_rules. Then run this shell command in the foreground and wait for it: \`${command}\`. Then reply with exactly the command's output.`);
  check("the Team member is still working after the short wait", r.exit === 3, r.exit);
  r = await run("wait", "--minutes", "0");
  check("wait --minutes 0 names the command of the member", r.exit === 3 && /^--- maker \(.+?\) works: .*sleep 25.* since \d\d:\d\d:\d\d/m.test(r.out), r.exit);
  r = await run("wait");
  check("the answer comes", r.exit === 0 && r.out.includes(word), r.exit);

  const traces = fs.readdirSync(instance.memoryFolder, { recursive: true }).filter((entry) => /raw_traces_(\d+|active)\.jsonl$/.test(entry))
    .flatMap((entry) => fs.readFileSync(path.join(instance.memoryFolder, entry), "utf8").split("\n").filter(Boolean).map((line) => JSON.parse(line)))
    .sort((a, b) => a.ts - b.ts);
  const began = Number(fs.readFileSync(path.join(instance.workFolder, "began.txt"), "utf8"));
  console.log("\n# the member's tool records, seconds after the command began");
  for (const t of traces.filter((one) => /^tool_/.test(one.trace_type))) {
    console.log(`${(t.ts - began).toFixed(2).padStart(8)} s  ${t.trace_type} ${t.tool_name ?? ""} ${t.trace_type === "tool_call" ? JSON.stringify(t.tool_args ?? {}).slice(0, 110) : ""}`);
  }
  for (const name of ["get_handoff_rules", "run_bash"]) {
    const mine = traces.filter((t) => t.tool_name === name);
    const calls = mine.filter((t) => t.trace_type === "tool_call");
    const results = mine.filter((t) => t.trace_type === "tool_result");
    check(`${name}: one call record, then one result record`, calls.length === 1 && results.length === 1 && calls[0].ts <= results[0].ts, `${calls.length} call, ${results.length} result`);
  }
  const shell = traces.find((t) => t.tool_name === "run_bash" && t.trace_type === "tool_call");
  check("the command is recorded at most 1 s after it began", shell.ts - began <= 1, `${(shell.ts - began).toFixed(2)} s`);
  check("with the command as its argument", shell.tool_args?.command === command);

  await order(`STOP ${instance.instanceId}`);
  check("the stop removed the instance", !fs.existsSync(instance.answerFile));
  instance = null;
} catch (error) {
  failed += 1;
  console.log(`FAIL the run stopped: ${error.stack}\n${server.output().split("\n").slice(-30).join("\n")}`);
} finally {
  await server.stop().catch((error) => console.log(String(error)));
  await removeOwnedTestRuntime(runtimeRoot);
  if (instance) console.log(`instance left to check: ${instance.instanceId}`);
  fs.rmSync(root, { recursive: true, force: true });
  model.closeAllConnections();
  model.close();
}
console.log(`\n${failed ? `${failed} FAILED` : "all checks passed"}`);
process.exit(failed ? 1 : 0);
