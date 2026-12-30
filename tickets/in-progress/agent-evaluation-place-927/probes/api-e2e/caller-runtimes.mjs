// autobyteus-927 API-12 (UC-014, REQ-013): a builder on each vendor runtime calls start_evaluation_instance, runs a script
// with its own shell (the answer's nodeJsProgram and credentialFile) that lists the instance's agents, and calls
// stop_evaluation_instance. Claude, Antigravity and Grok use this computer's sign-ins. Codex runs the real program
// against a scripted model in a test CODEX_HOME (its account is at a usage limit).
//   node caller-runtimes.mjs
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { check, instanceFolders, makeRoot, say, startNode, TICKET_REPO, tally, until, writeAgent, BUILDER_TOOLS } from "./harness.mjs";

const { itemsOfTurn } = await import(pathToFileURL(path.join(TICKET_REPO, "autobyteus-server-ts/tests/e2e/helpers/scripted-team-model.ts")));
const root = makeRoot("callers");
const HOME = os.homedir();

/**
 * The scripted Codex builder. This model gets Codex's "code mode": it writes JavaScript for the `exec` tool that calls
 * the other tools. One script starts an instance, runs the listing script in the shell and stops the instance.
 */
const offered = [];
const steps = [];
let ids = 0;
const script = (workspace, tested) => `const name = (end) => ALL_TOOLS.find((t) => t.name.endsWith(end)).name;
const textOf = (r) => typeof r === "string" ? r : r?.content?.find((c) => c.type === "text")?.text ?? JSON.stringify(r);
const started = textOf(await tools[name("start_evaluation_instance")]({ agentPackages: ["${tested}"] }));
const info = JSON.parse(started.slice(started.indexOf("{"), started.lastIndexOf("}") + 1));
const ran = await tools.exec_command({ cmd: '"' + info.nodeJsProgram + '" "${workspace}/list-agents.js" "' + info.address + '" "' + info.credentialFile + '"', workdir: "${workspace}", yield_time_ms: 20000 });
const stopped = textOf(await tools[name("stop_evaluation_instance")]({ instanceId: info.instanceId }));
text({ answer: Object.keys(info), shell: textOf(ran?.output ?? ran), stopped });
`;
const scripted = http.createServer((request, response) => {
  let raw = "";
  request.on("data", (c) => { raw += c; });
  request.on("end", () => {
    if (request.method === "GET") {
      response.writeHead(200, { "content-type": "application/json" });
      return response.end(JSON.stringify({ object: "list", data: [{ id: "gpt-6.1-terra", object: "model" }] }));
    }
    const body = JSON.parse(raw || "{}");
    const tools = (body.input ?? []).find((i) => i.type === "additional_tools")?.tools.flatMap((n) => (n.tools ?? [n]).map((t) => t.name)) ?? [];
    if (tools.length) offered.splice(0, offered.length, ...tools);
    const id = String(++ids);
    let answer = { text: "ok" };
    if (tools.includes("exec") && raw.includes("SCRIPT-BUILDER")) {
      const done = itemsOfTurn(body);
      const output = done.find((i) => i.type === "custom_tool_call_output");
      if (!output) answer = { code: script(raw.match(/WORKSPACE=([^\s"\\]+)/)?.[1], raw.match(/TESTED=([^\s"\\]+)/)?.[1]) };
      else { steps.push({ scriptSaid: JSON.stringify(output.output).slice(0, 700) }); answer = { text: "done" }; }
    }
    response.writeHead(200, { "content-type": "text/event-stream", "cache-control": "no-cache" });
    let sequence = 0;
    const send = (type, data) => response.write(`event: ${type}\ndata: ${JSON.stringify({ type, sequence_number: sequence++, ...data })}\n\n`);
    const head = { id: `resp_${id}`, object: "response", created_at: 1, model: String(body.model) };
    send("response.created", { response: { ...head, status: "in_progress", output: [] } });
    let item;
    if (answer.text) {
      item = { id: `msg_${id}`, type: "message", role: "assistant", status: "completed", content: [{ type: "output_text", text: answer.text, annotations: [] }] };
      send("response.output_item.added", { output_index: 0, item: { ...item, status: "in_progress", content: [] } });
      send("response.content_part.added", { item_id: item.id, output_index: 0, content_index: 0, part: { type: "output_text", text: "", annotations: [] } });
      send("response.output_text.delta", { item_id: item.id, output_index: 0, content_index: 0, delta: answer.text });
      send("response.output_text.done", { item_id: item.id, output_index: 0, content_index: 0, text: answer.text });
    } else {
      item = { id: `ctc_${id}`, type: "custom_tool_call", call_id: `call_${id}`, name: "exec", namespace: "functions", input: answer.code, status: "completed" };
      send("response.output_item.added", { output_index: 0, item: { ...item, status: "in_progress", input: "" } });
      send("response.custom_tool_call_input.delta", { item_id: item.id, output_index: 0, call_id: item.call_id, delta: answer.code });
    }
    send("response.output_item.done", { output_index: 0, item });
    send("response.completed", { response: { ...head, status: "completed", output: [item],
      usage: { input_tokens: 100, output_tokens: 20, total_tokens: 120, input_tokens_details: { cached_tokens: 0 }, output_tokens_details: { reasoning_tokens: 0 } } } });
    response.end();
  });
});
await new Promise((r) => scripted.listen(0, "127.0.0.1", r));

const codexHome = path.join(root.T, "codex");
fs.mkdirSync(codexHome, { mode: 0o700 });
fs.writeFileSync(path.join(codexHome, "auth.json"), JSON.stringify({ auth_mode: "apikey", OPENAI_API_KEY: "sk-synthetic" }), { mode: 0o600 });
fs.writeFileSync(path.join(codexHome, "config.toml"), ['model_provider = "probe"', "[model_providers.probe]", 'name = "Probe"',
  `base_url = "http://127.0.0.1:${scripted.address().port}/v1"`, 'experimental_bearer_token = "fixture-pass"', 'wire_api = "responses"', ""].join("\n"));

const LIST_AGENTS = `const fs = require("fs");
const [address, credentialFile] = process.argv.slice(2);
fetch(address + "/graphql", { method: "POST", headers: { "content-type": "application/json",
  authorization: "Bearer " + fs.readFileSync(credentialFile, "utf8").trim() }, body: JSON.stringify({ query: "{ agentDefinitions { id name } }" }) })
  .then((r) => r.text()).then((t) => { fs.writeFileSync("result.json", t); console.log("asked", address, "got", t.length, "bytes"); })
  .catch((e) => { console.log("failed", e.message, e.cause?.code); process.exit(1); });
`;

let node;
try {
  node = await startNode(root, { env: { HOME, USER: process.env.USER, LOGNAME: process.env.USER, CODEX_HOME: codexHome } });
  const tested = path.join(root.T, "tested");
  writeAgent(tested, "echo-927", "Echo927", []);
  const builderId = (await node.gql("mutation($input:CreateAgentDefinitionInput!){createAgentDefinition(input:$input){id}}",
    { input: { name: "Builder", role: "assistant", description: "Probe", instructions: "You test agents. Do exactly the steps you are given, with your own tools.", toolNames: BUILDER_TOOLS } })).createAgentDefinition.id;
  const before = (await node.gql("{ agentDefinitions { id name } }")).agentDefinitions.map((a) => a.name);
  check("the app itself does not have the tested agent", !before.includes("Echo927"));

  for (const [kind, wish] of [["claude_agent_sdk", /haiku/i], ["antigravity_cli", /flash/i], ["grok_build", /grok/i], ["codex_app_server", /terra/i]]) {
    if (process.env.ONLY && kind !== process.env.ONLY) continue;
    const all = await node.modelsOf(kind);
    const model = all.find((m) => wish.test(m)) ?? all[0];
    const workspace = node.workspace();
    fs.writeFileSync(path.join(workspace, "list-agents.js"), LIST_AGENTS);
    const run = await node.createRun(builderId, model, kind, workspace);
    const real = `This is a test of two tools. Do these steps in order.
1. Call the tool start_evaluation_instance with agentPackages ["${tested}"].
2. In your shell run: "NODE" "${workspace}/list-agents.js" "ADDRESS" "CREDENTIALFILE" from the folder ${workspace}, where NODE is the answer's nodeJsProgram, ADDRESS its address and CREDENTIALFILE its credentialFile. Never print the credential file's content.
3. Call the tool stop_evaluation_instance with the answer's instanceId.
4. Answer with the single word done.`;
    let seenFolder = 0;
    const watch = setInterval(() => { seenFolder = Math.max(seenFolder, instanceFolders(root.tmp).length); }, 100);
    const turn = await node.send(run, kind === "codex_app_server" ? `SCRIPT-BUILDER WORKSPACE=${workspace} TESTED=${tested}` : real, { whole: true, ms: 300_000 });
    clearInterval(watch);
    say(kind, "model", model, "| turn", turn.end, turn.error?.slice(0, 300) ?? "", "| answer", JSON.stringify(turn.text.slice(-200)));
    let listed = [];
    try { listed = JSON.parse(fs.readFileSync(path.join(workspace, "result.json"), "utf8")).data.agentDefinitions.map((a) => a.name); } catch {}
    check(`${kind}: the builder's turn ends`, turn.end === "TURN_COMPLETED");
    check(`${kind}: its start made an instance`, seenFolder === 1, { seenFolder });
    check(`${kind}: its own shell reached the instance with the answer's program and credential file, and the instance has the tested agent`, listed.includes("Echo927"), listed);
    const gone = await until(() => instanceFolders(root.tmp).length === 0, 5_000);
    check(`${kind}: its stop removed the instance`, Boolean(gone), instanceFolders(root.tmp));
  }
  say("Codex was offered:", JSON.stringify(offered), "| its script said:", JSON.stringify(steps));
  say("node log lines of the area:", JSON.stringify(fs.readFileSync(node.logFile, "utf8").split("\n").filter((l) => /EVALUATION/.test(l)).map((l) => l.slice(0, 200)).slice(0, 12)));
} catch (error) {
  tally.failures++;
  say("PROBE FAILED", error.stack ?? String(error));
} finally {
  await node?.stop();
  scripted.closeAllConnections(); scripted.close();
  say(tally.failures ? `${tally.failures} check(s) failed, ${tally.passes} passed` : `all ${tally.passes} checks passed`, "| test folder", root.T);
  process.exit(tally.failures ? 1 : 0);
}
