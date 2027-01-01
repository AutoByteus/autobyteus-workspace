// RT-01 to RT-04: the built server of the worktree starts a real evaluation instance, and the skill's two scripts are
// run against it with a real runtime. The evaluator that calls the start tool is a local stand-in model; the tested
// agents run on the runtime given. Only invented text reaches a provider.
// usage: node runtime-join.mjs <superrepo worktree> <skill scripts folder> <runtime> <model pattern> <steps>
//   steps: comma list of basic, command, busy, background, delegate
// Expected results come from the design's finish rule (DS-003): the command ends with the answer to the message sent,
// never an earlier one, and at most 3 s after the turn ended for one agent that delegated nothing.
import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import fs from "node:fs";
import { createServer } from "node:http";
import os from "node:os";
import path from "node:path";

const [worktree, scripts, RUNTIME, modelPattern, stepList] = process.argv.slice(2);
const steps = new Set(stepList.split(","));
const { startBuiltTestServer, removeOwnedTestRuntime, testRuntimeRoot } = await import(path.join(worktree, "test-support/live-e2e/test-runtime-bootstrap.mjs"));
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let failed = 0;
const check = (name, ok, seen) => { if (!ok) failed += 1; console.log(`${ok ? "PASS" : "FAIL"} ${name}${seen === undefined ? "" : `  [${seen}]`}`); };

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

const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "rt1065-")));
const write = (file, content) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, content); };
const agent = (folder, name, toolNames, instructions) => {
  write(path.join(folder, "agent.md"), `---\nname: ${name}\ndescription: ${name}.\ncategory: test\n---\n${instructions}\n`);
  write(path.join(folder, "agent-config.json"), JSON.stringify({ toolNames }));
};
const pkg = path.join(root, "pkg");
const SHORT = "You do short orders exactly as written. Do nothing you were not asked for.";
agent(path.join(pkg, "agents", "writer"), "Writer", [], SHORT);
agent(path.join(pkg, "agents", "boss"), "Boss", ["delegate_task", "send_message_to", "list_available_agents"], SHORT);
agent(path.join(pkg, "agents", "helper"), "Helper", ["send_message_to"], "You run the command you are given and send its output back to whoever gave you the task, with send_message_to.");

const runtimeRoot = path.join(testRuntimeRoot, `rt-1065-${randomUUID().slice(0, 8)}`);
const passed = Object.fromEntries(["CODEX_HOME", "GROK_AUTH_PATH", "CLAUDE_CONFIG_DIR"].filter((name) => process.env[name]).map((name) => [name, process.env[name]]));
const server = await startBuiltTestServer({ runtimeRoot, environment: passed });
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
  console.log(`# instance ${instance.instanceId}; sandbox: ${instance.withoutSandbox ?? "on"}; keys not copied: ${(instance.keysNotCopied ?? []).length}`);
  const script = (file, ...args) => new Promise((resolve) => {
    const began = Date.now();
    const child = spawn(instance.nodeJsProgram, [path.join(scripts, file), ...args], { cwd: root });
    let out = "";
    child.stdout.on("data", (chunk) => { out += chunk; });
    child.stderr.on("data", (chunk) => { out += chunk; });
    child.on("close", (exit) => {
      const ended = Date.now();
      console.log(`\n$ ${file} ${args.filter((a) => a !== instance.answerFile && a !== "--instance").join(" ")}\n${out.trimEnd()}\n[exit ${exit}, ${((ended - began) / 1000).toFixed(1)} s]`);
      resolve({ out, exit, began, ended });
    });
  });
  const run = (...args) => script("instance.mjs", ...args);
  const one = ["--instance", instance.answerFile];

  const traceEntries = () => fs.readdirSync(instance.memoryFolder, { recursive: true }).filter((entry) => /raw_traces_(\d+|active)\.jsonl$/.test(entry));
  const records = (agentRunId) => traceEntries().filter((entry) => !agentRunId || entry.includes(agentRunId))
    .flatMap((entry) => fs.readFileSync(path.join(instance.memoryFolder, entry), "utf8").split("\n").filter(Boolean)
      .map((line) => ({ ...JSON.parse(line), of: path.basename(path.dirname(entry)) })))
    .sort((a, b) => a.ts - b.ts);
  /** The records' types and times, and the first words of what was said: how this runtime writes a turn. */
  const order_ = (agentRunId, from) => records(agentRunId).filter((t) => t.ts * 1000 >= from - 1000).map((t) =>
    `  ${((t.ts * 1000 - from) / 1000).toFixed(2).padStart(7)} s  ${t.trace_type}${t.tool_name ? ` ${t.tool_name}` : ""}${["user", "assistant"].includes(t.trace_type) ? `: ${String(t.content ?? "").replace(/\s+/g, " ").slice(0, 70)}` : ""}`).join("\n");
  const lastAnswer = (agentRunId) => records(agentRunId).filter((t) => ["assistant", "turn_failure"].includes(t.trace_type)).at(-1);
  const lateness = (ended, agentRunId) => (ended - 1000 * lastAnswer(agentRunId).ts) / 1000;
  const said = (out, name) => [...out.matchAll(/^--- (.*)\n([\s\S]*?)\nwork journal: /gm)].filter((m) => !name || m[1].startsWith(name)).map((m) => m[2]).join("\n");
  const journals = (out) => [...out.matchAll(/^work journal: (.+)$/gm)].map((m) => m[1]);
  const journalText = (folder) => folder && folder !== "none" && fs.existsSync(folder)
    ? fs.readdirSync(folder).filter((file) => file.endsWith(".md")).map((file) => fs.readFileSync(path.join(folder, file), "utf8")).join("\n") : "";
  const runOf = (out) => /^run (\S+)$/m.exec(out)?.[1];

  console.log("\n## models");
  const models = await run("models", ...one, "--runtime", RUNTIME);
  const entries = models.out.split("\n").map((line) => /^(\S+)  \((.+?)\)(?:  (\S+))?$/.exec(line)).filter(Boolean);
  const wanted = new RegExp(modelPattern, "i");
  const picked = entries.find(([, id]) => wanted.test(id)) ?? entries[0];
  check("the runtime's list is printed", models.exit === 0 && entries.length > 0, `${entries.length} models`);
  if (!picked) throw new Error("no model to run");
  const [, id, , full] = picked;
  console.log(`picked: ${id}, full name ${full ?? "(the same)"}`);
  const launch = ["--runtime", RUNTIME, "--model", full ?? id];
  const mark = () => randomUUID().slice(0, 6).toUpperCase();
  const workRuns = [];

  if (steps.has("basic")) {
    const word = `MARK${mark()}`;
    console.log("\n## a turn that says something, runs a command and answers; a short wait first");
    let from = Date.now();
    let r = await run("run", ...one, "--agent", "writer", ...launch, "--minutes", "0.3", "--text",
      `First write the single word STARTING as a message. Then run the shell command \`sleep 35 && echo ${word}\` in the foreground and wait for it. Then reply with exactly the command's output and nothing else.`);
    const runId = runOf(r.out);
    workRuns.push(runId);
    check("still working: exit 3 names the command and since when", r.exit === 3 && /works: .*sleep 35.* since \d\d:\d\d:\d\d \(\d+ min\)/.test(r.out), r.exit);
    r = await run("wait", ...one);
    check("wait ends with the final answer, not the first words", r.exit === 0 && said(r.out).trim().endsWith(word) && said(r.out).trim() !== "STARTING", JSON.stringify(said(r.out).trim().slice(0, 80)));
    check("at most 3 s after the turn ended", lateness(r.ended, runId) <= 3, `${lateness(r.ended, runId).toFixed(1)} s`);
    check("the printed journal holds this test", journals(r.out).length === 1 && journalText(journals(r.out)[0]).includes(word) && journalText(journals(r.out)[0]).includes("sleep 35"));
    check("the workspace is printed once", [...r.out.matchAll(/^workspace: (.+)$/gm)].map((m) => m[1]).join() === instance.workFolder);
    console.log(`records of the turn:\n${order_(runId, from)}`);

    const second = `SECOND${mark()}`;
    console.log("\n## a further message at once");
    from = Date.now();
    r = await run("say", ...one, "--text", `Reply with the single word ${second}. Run nothing.`);
    check("the answer to this message only", r.exit === 0 && said(r.out).includes(second) && !said(r.out).includes(word), JSON.stringify(said(r.out).trim().slice(0, 80)));
    check("at most 3 s after the turn ended", lateness(r.ended, runId) <= 3, `${lateness(r.ended, runId).toFixed(1)} s`);
    check("the journal holds this message too", journalText(journals(r.out)[0]).includes(second));
    console.log(`records of the turn:\n${order_(runId, from)}`);
  }

  if (steps.has("command")) {
    const word = `LONG${mark()}`;
    console.log("\n## a wait that ends while the command runs (AC-008), for a runtime that takes long to start it");
    const from = Date.now();
    let r = await run("run", ...one, "--agent", "writer", ...launch, "--minutes", "1.5", "--text",
      `Run the shell command \`sleep 100 && echo ${word}\` in the foreground and wait for it. Then reply with exactly its output.`);
    const runId = runOf(r.out);
    const traces = records(runId);
    const call = traces.find((t) => t.trace_type === "tool_call");
    console.log(`(tool call recorded ${call ? ((call.ts * 1000 - from) / 1000).toFixed(1) + " s after the start" : "not yet"})`);
    check("still working: exit 3 names the command and since when", r.exit === 3 && /works: .*sleep 100.* since \d\d:\d\d:\d\d \(\d+ min\)/.test(r.out), r.exit);
    r = await run("wait", ...one);
    check("wait goes on to the answer", r.exit === 0 && said(r.out).includes(word), JSON.stringify(said(r.out).trim().slice(0, 80)));
    check("at most 3 s after the turn ended", lateness(r.ended, runId) <= 3, `${lateness(r.ended, runId).toFixed(1)} s`);
    console.log(`records of the turn:\n${order_(runId, from)}`);
  }

  if (steps.has("busy")) {
    const first = `FIRST${mark()}`, newest = `NEWEST${mark()}`;
    console.log("\n## a further message while the agent still works (AC-007: never the answer before)");
    const from = Date.now();
    let r = await run("run", ...one, "--agent", "writer", ...launch, "--minutes", "0.3", "--text",
      `Run the shell command \`sleep 30\` in the foreground and wait for it. Then reply with the single word ${first}.`);
    const runId = runOf(r.out);
    workRuns.push(runId);
    check("still working after the short wait", r.exit === 3, r.exit);
    r = await run("say", ...one, "--text", `One more thing: reply with the single word ${newest} (after anything you are still doing).`);
    const answer = said(r.out).trim();
    check("ends with an answer to the further message, not only the earlier one", r.exit === 0 && answer.includes(newest), `exit ${r.exit}, ${JSON.stringify(answer.slice(0, 100))}`);
    console.log(`records:\n${order_(runId, from)}`);
    const after = await run("wait", ...one);
    console.log(`(what a later wait shows: ${JSON.stringify(said(after.out).trim().slice(0, 100))})`);
  }

  if (steps.has("background")) {
    const word = `BACK${mark()}`;
    console.log("\n## a command in the background; the turn ends before it does");
    const from = Date.now();
    const r = await run("run", ...one, "--agent", "writer", ...launch, "--text",
      `Start the shell command \`sleep 40 && echo ${word}\` in the background (do not wait for it in the foreground), reply with the single word STARTED and end your turn. When you learn that it finished, reply with exactly its output.`);
    const runId = runOf(r.out);
    workRuns.push(runId);
    check("the command waits for the background work and gives the last answer", r.exit === 0 && said(r.out).includes(word), `exit ${r.exit}, ${((r.ended - r.began) / 1000).toFixed(0)} s, ${JSON.stringify(said(r.out).trim().slice(0, 100))}`);
    console.log(`records:\n${order_(runId, from)}`);
  }

  if (steps.has("delegate")) {
    const word = `GIVEN${mark()}`;
    console.log("\n## one agent that delegates: the run is done only after the delegate's work and its report");
    const from = Date.now();
    const r = await run("run", ...one, "--agent", "boss", ...launch, "--text",
      `Delegate this task to the agent Helper (find its address with list_available_agents; use delegate_task): "Run the shell command \`sleep 20 && echo ${word}\` and send me its output." After delegating, reply with the single word DELEGATED and end your turn. When the helper's message arrives, reply with exactly the output it sent.`);
    const runId = runOf(r.out);
    const names = [...r.out.matchAll(/^--- (.*?) \((.+?)\)$/gm)];
    check("the command ends after the delegate's result reached the agent", r.exit === 0 && said(r.out).includes(word) && names.length >= 2,
      `exit ${r.exit}, ${((r.ended - r.began) / 1000).toFixed(0)} s, ${names.length} agents`);
    check("each agent has a journal", journals(r.out).length === names.length && journals(r.out).every((folder) => folder !== "none"));
    console.log(`records (all agents of the run):\n${records().filter((t) => t.ts * 1000 >= from - 1000).map((t) => `  ${((t.ts * 1000 - from) / 1000).toFixed(2).padStart(7)} s  ${t.of.slice(0, 22)}  ${t.trace_type}${t.tool_name ? ` ${t.tool_name}` : ""}`).join("\n")}`);
    workRuns.push(runId);
  }

  console.log("\n## scan of the clean test (AC-009)");
  const scan = await script("scan-transcript.mjs", "--instance", instance.answerFile);
  check("no finding", scan.exit === 0 && scan.out.includes(" 0 findings"), `exit ${scan.exit}`);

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
