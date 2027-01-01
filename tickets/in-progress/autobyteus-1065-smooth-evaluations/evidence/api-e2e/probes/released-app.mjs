// E2E-01: the new evaluation skill against the released app, which lacks this ticket's server change (DEC-004).
// The released app runs as an isolated instance; its evaluator agent uses a stand-in model and the real start and stop
// tools; the skill's two scripts then run against the evaluation instances it started.
// usage: node released-app.mjs <controlPort> <serverPort> <skill scripts folder>
import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { openWindow } from "./app-window.mjs";
import { startStandIn } from "./stand-in.mjs";

const [controlPort, serverPort, scripts] = process.argv.slice(2);
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let failed = 0;
const check = (name, ok) => { if (!ok) failed += 1; console.log(`${ok ? "PASS" : "FAIL"} ${name}`); };

const window = await openWindow(Number(controlPort));
const server = `http://127.0.0.1:${serverPort}`;
const gql = async (query, variables = {}) => {
  const answer = await window.evaluate(`(async () => (await fetch(${JSON.stringify(`${server}/graphql`)}, { method: "POST", headers: { "content-type": "application/json" }, body: ${JSON.stringify(JSON.stringify({ query, variables }))} })).json())()`);
  if (answer.errors) throw new Error(JSON.stringify(answer.errors).slice(0, 600));
  return answer.data;
};
const stand = await startStandIn();
const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "rel1065-")));
const write = (file, content) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, content); };
const agent = (folder, name, toolNames = []) => {
  write(path.join(folder, "agent.md"), `---\nname: ${name}\ndescription: ${name} of the test.\ncategory: test\n---\nYou do short test orders.\n`);
  write(path.join(folder, "agent-config.json"), JSON.stringify({ toolNames }));
};
const org = (folder) => {
  const at = path.join(folder, "agent-orgs", "writing-org");
  write(path.join(at, "org.md"), "---\nname: Writing Org\ndescription: Org of the test.\n---\n\nWrite.\n");
  write(path.join(at, "org-config.json"), JSON.stringify({ handoffs: [], avatarUrl: null, defaultLaunchConfig: null,
    members: [{ memberName: "writer", ref: "agent-org-owned-agent:writing-org:writer", refType: "agent", refScope: "org_local" }] }));
  agent(path.join(at, "agents", "writer"), "Org Writer");
};
const orgOnly = path.join(root, "pkg-org-only");
org(orgOnly);
const full = path.join(root, "pkg-full");
agent(path.join(full, "agents", "writer"), "Writer", ["run_bash"]);
const team = path.join(full, "agent-teams", "pair");
write(path.join(team, "team.md"), "---\nname: Pair\ndescription: Pair of the test.\n---\n\nWork.\n");
write(path.join(team, "team-config.json"), JSON.stringify({ coordinatorMemberName: "lead", handoffs: [], avatarUrl: null, defaultLaunchConfig: null,
  members: ["lead", "helper"].map((memberName) => ({ memberName, ref: memberName, refType: "agent", refScope: "team_local" })) }));
agent(path.join(team, "agents", "lead"), "Lead");
agent(path.join(team, "agents", "helper"), "Helper");

const folders = [];
try {
  await gql("mutation($i:CustomProviderInputObject!){createCustomProvider(input:$i){__typename}}", { i: { name: "Stand-in A", baseUrl: stand.baseUrl, apiKey: "invented-test-key" } });
  const snapshots = async () => (await gql('{providerModelCatalogSnapshots(runtimeKind:"autobyteus"){ownerProvider{id name} llmModels{modelIdentifier}}}')).providerModelCatalogSnapshots;
  let provider = (await snapshots()).find((one) => one.ownerProvider.name === "Stand-in A");
  if (!provider.llmModels.length) {
    await gql('mutation($p:String!){ensureProviderModelCatalog(providerId:$p,runtimeKind:"autobyteus"){__typename}}', { p: provider.ownerProvider.id });
    provider = (await snapshots()).find((one) => one.ownerProvider.name === "Stand-in A");
  }
  const modelId = provider.llmModels[0].modelIdentifier;
  console.log(`stand-in model: ${modelId}`);
  const evaluator = (await gql("mutation($input:CreateAgentDefinitionInput!){createAgentDefinition(input:$input){id}}", { input: {
    name: "Evaluator", role: "assistant", description: "Test", instructions: "Do what is asked.", toolNames: ["start_evaluation_instance", "stop_evaluation_instance"] } })).createAgentDefinition.id;
  const evaluatorRun = (await gql("mutation($i:CreateAgentRunInput!){createAgentRun(input:$i){success message runId}}", { i: {
    agentDefinitionId: evaluator, runtimeKind: "autobyteus", llmModelIdentifier: modelId, autoExecuteTools: true, workspaceRootPath: root } })).createAgentRun;
  if (!evaluatorRun.success) throw new Error(evaluatorRun.message);
  /** Sends the evaluator an order from the app's window and gives the tool result the model was handed. */
  const order = async (content) => {
    const before = stand.toolResults.length;
    const id = `test-${randomUUID()}`;
    await window.evaluate(`new Promise((resolve, reject) => { const socket = new WebSocket(${JSON.stringify(`${server.replace("http", "ws")}/ws/agent/${evaluatorRun.runId}`)});
      globalThis.__socket = socket;
      socket.onerror = () => reject(new Error("no socket"));
      socket.onmessage = ({ data }) => { if (JSON.parse(data).type === "CONNECTED") { socket.send(JSON.stringify({ type: "SEND_MESSAGE", payload: { content: ${JSON.stringify(content)}, context_file_paths: [], image_urls: [], message_id: ${JSON.stringify(id)}, dedupe_key: ${JSON.stringify(id)} } })); resolve(true); } };
    })`);
    for (let waited = 0; stand.toolResults.length === before; waited += 200) {
      if (waited > 150_000) throw new Error(`no tool result for ${content}`);
      await sleep(200);
    }
    await window.evaluate("globalThis.__socket.close()");
    return stand.toolResults[before];
  };
  const parsed = (text) => { try { return JSON.parse(text); } catch { return null; } };

  console.log("\n## R1 a package with only agent-orgs/ (the released app lacks the fix)");
  const refusal = await order(`START ${orgOnly}`);
  console.log(refusal.slice(0, 400));
  check("the released app refuses a package with only agent-orgs/", !parsed(refusal)?.instanceId && refusal.includes("EVALUATION_INSTANCE_PACKAGE_INVALID") && refusal.includes("it has no 'agents' or 'agent-teams' folder"));

  console.log("\n## R2 the skill's way round: an empty agents/ folder beside it");
  fs.mkdirSync(path.join(orgOnly, "agents"));
  const first = parsed(await order(`START ${orgOnly}`));
  const second = parsed(await order(`START ${full}`));
  check("both instances start", Boolean(first?.instanceId && second?.instanceId));
  console.log(`answer keys: ${Object.keys(second).join(", ")}`);
  check("the released answer names no answerFile, appVersion or agentPackages", !("answerFile" in second) && !("appVersion" in second) && !("agentPackages" in second));

  console.log("\n## R3 the skill's step 2: write the answer into a file, with the packages as agentPackages");
  const answerFile = (name, answer, packages) => {
    const file = path.join(root, `${name}.json`);
    fs.writeFileSync(file, JSON.stringify({ ...answer, agentPackages: packages }), { mode: 0o600 });
    folders.push(path.dirname(answer.credentialFile));
    return file;
  };
  const a = { ...first, file: answerFile("org-only", first, [orgOnly]) };
  const b = { ...second, file: answerFile("full", second, [full]) };

  const script = (file, ...args) => new Promise((resolve) => {
    const began = Date.now();
    const child = spawn(b.nodeJsProgram, [path.join(scripts, file), ...args], { cwd: root, env: { PATH: process.env.PATH, HOME: process.env.HOME, TMPDIR: process.env.TMPDIR } });
    let out = "";
    child.stdout.on("data", (chunk) => { out += chunk; });
    child.stderr.on("data", (chunk) => { out += chunk; });
    child.on("close", (exit) => {
      console.log(`\n$ ${file} ${args.join(" ")}\n${out.trimEnd()}\n[exit ${exit}, ${((Date.now() - began) / 1000).toFixed(1)} s]`);
      resolve({ out, exit, began, ended: Date.now() });
    });
  });
  const run = (...args) => script("instance.mjs", ...args);
  const launch = ["--runtime", "autobyteus", "--model", modelId];
  const journals = (out) => [...out.matchAll(/^work journal: (.+)$/gm)].map((m) => m[1]);
  const journalText = (folder) => folder && fs.existsSync(folder) && path.basename(folder) === "work_journal"
    ? fs.readdirSync(folder).filter((file) => file.endsWith(".md")).map((file) => fs.readFileSync(path.join(folder, file), "utf8")).join("\n") : "";
  /** The block of one agent in the run details. */
  const block = (out, name) => new RegExp(`^--- ${name} \\([^)]*\\)\\n([\\s\\S]*?)\\nwork journal: (.+)$`, "m").exec(out);

  console.log("\n## R4 models and the Org");
  let r = await run("models", "--instance", b.file, "--runtime", "autobyteus");
  check("models lists the stand-in model", r.exit === 0 && r.out.includes(modelId));
  r = await run("run", "--instance", a.file, "--org", "writing-org", "--to", "/writer", ...launch, "--text", "org job");
  check("the Org run answers, with its journal and workspace", r.exit === 0 && r.out.includes("answer to org job") && r.out.includes(`workspace: ${a.workFolder}`)
    && journals(r.out).some((folder) => journalText(folder).includes("org job")));
  check("a version the answer does not name is said so", r.out.includes("AutoByteus of a version the answer does not name"));

  console.log("\n## R5 one agent, and a Team with a message to a member by address");
  r = await run("run", "--instance", b.file, "--agent", "writer", ...launch, "--text", "first job");
  check("the agent answers", r.exit === 0 && r.out.includes("answer to first job"));
  r = await run("run", "--instance", b.file, "--team", "pair", ...launch, "--text", "team job");
  check("the Team's coordinator answers", r.exit === 0 && r.out.includes("answer to team job") && r.out.includes("(has not worked)"));
  r = await run("say", "--instance", b.file, "--to", "/helper", "--text", "helper job");
  const helper = block(r.out, "[Hh]elper");
  check("say --to /helper: the member answers, with its own journal", r.exit === 0 && Boolean(helper) && helper[1].includes("answer to helper job") && journalText(helper[2]).includes("helper job"));

  console.log("\n## R6 still working, then done");
  r = await run("run", "--instance", b.file, "--agent", "writer", ...launch, "--text", "SH sleep 45", "--minutes", "0.1");
  check("exit 3 names the command and its start", r.exit === 3 && /works: run_bash "sleep 45" since \d\d:\d\d:\d\d \(\d+ min\)/.test(r.out));
  r = await run("wait", "--instance", b.file, "--minutes", "0");
  check("--minutes 0 says it at once", r.exit === 3 && r.out.includes('run_bash "sleep 45"') && r.ended - r.began < 8_000);
  r = await run("wait", "--instance", b.file);
  check("wait goes on to the answer", r.exit === 0 && r.out.includes("tool done"));

  console.log("\n## R7 scan of both tests with a marker file");
  const markers = path.join(root, "markers.txt");
  fs.writeFileSync(markers, `${path.join(root, "criteria")}\n`);
  const scan = await script("scan-transcript.mjs", "--instance", a.file, "--instance", b.file, "--marker-file", markers);
  check("no finding in either", scan.exit === 0 && scan.out.split(" 0 findings").length === 3);

  console.log("\n## R8 stop with the start tool's partner");
  for (const instance of [a, b]) console.log((await order(`STOP ${instance.instanceId}`)).slice(0, 300));
  await sleep(2_000);
  check("both instance folders are gone", folders.every((folder) => !fs.existsSync(folder)));
} catch (error) {
  failed += 1;
  console.log(`FAIL the case stopped: ${error.stack}`);
} finally {
  fs.rmSync(root, { recursive: true, force: true });
  stand.close();
  window.close();
}
console.log(`\n${failed ? `${failed} FAILED` : "all checks passed"}`);
process.exit(failed ? 1 : 0);
