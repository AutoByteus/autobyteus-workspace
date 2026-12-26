// API-11 (--case=org): a team inside an Org is edited; a member stopped alone and a stopped Org run are told the new
// text. API-14 (--case=agy): an application is replaced while an agent's turn is held by a process runtime (the scripted
// AGY CLI); no agent process of the old version is left. Built server of <server checkout>, test data only.
// Usage: node api11-api14.mjs <worktree> <server checkout> --case=org|agy
import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";

const [W, SERVER_CHECKOUT, caseArg] = process.argv.slice(2);
const which = caseArg.split("=")[1];
const bootstrap = await import(path.join(W, "test-support/live-e2e/test-runtime-bootstrap.mjs"));
const { attachOwnerCredential, createTestOwnerCredential } = await import(path.join(W, "test-support/node-access/owner-credential-attachment.mjs"));
const { buildConfigurationProbePackage, CONFIGURATION_PROBE_APPLICATION_ID } =
  await import(path.join(W, "autobyteus-server-ts/tests/fixtures/application-configuration/build-package.mjs"));
const require = createRequire(path.join(W, "autobyteus-server-ts/package.json"));
const { create } = require("tar");
const WebSocket = require("ws");

const out = (...parts) => console.log(which === "org" ? "API11" : "API14", ...parts.map((part) => typeof part === "string" ? part : JSON.stringify(part)));
let failures = 0;
const check = (name, ok, observed) => { if (!ok) failures += 1; out(ok ? "PASS" : "FAIL", name, "|", observed); };
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const waitUntil = async (label, read, accept, timeoutMs = 90_000) => {
  const deadline = Date.now() + timeoutMs;
  let last;
  while (Date.now() < deadline) { last = await read(); if (accept(last)) return last; await sleep(100); }
  throw new Error(`Timed out waiting for ${label}; last value: ${JSON.stringify(last)?.slice(0, 1500)}`);
};
const alive = (pid) => { try { process.kill(pid, 0); return true; } catch { return false; } };

const requests = [];
const textOf = (message) => typeof message.content === "string" ? message.content : JSON.stringify(message.content ?? null);
const standIn = http.createServer(async (request, response) => {
  if (request.method === "GET") {
    response.setHeader("content-type", "application/json");
    response.end(JSON.stringify({ models: [{ key: "stand-in-model", max_context_length: 32768, loaded_instances: [{ config: { context_length: 32768 } }] }] }));
    return;
  }
  let raw = "";
  for await (const chunk of request) raw += chunk;
  const body = JSON.parse(raw);
  const users = (body.messages ?? []).filter((message) => message.role === "user");
  requests.push({ lastUser: users.length ? textOf(users.at(-1)) : "", system: body.messages.filter((message) => message.role === "system").map(textOf).join("\n") });
  response.writeHead(200, { "content-type": "text/event-stream" });
  const chunk = (delta, finish) => JSON.stringify({ id: `s-${requests.length}`, object: "chat.completion.chunk", created: 1, model: body.model, choices: [{ index: 0, delta, finish_reason: finish }] });
  response.end(`data: ${chunk({ role: "assistant", content: "OK." }, null)}\n\ndata: ${chunk({}, "stop")}\n\ndata: [DONE]\n\n`);
});
await new Promise((resolve) => standIn.listen(0, "127.0.0.1", resolve));

const owned = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "abt87-api1x-")));
const home = path.join(owned, "home");
const workspace = path.join(owned, "workspace");
fs.mkdirSync(home);
fs.mkdirSync(workspace);
const runtimeRoot = path.join(bootstrap.testRuntimeRoot, `api1x-${process.pid}-${Date.now()}`);
const port = await bootstrap.reserveLoopbackPort();
const processLog = path.join(owned, "agy-processes.jsonl");
const environment = () => bootstrap.createSanitizedTestEnvironment({ HOME: home, OLLAMA_HOSTS: "http://127.0.0.1:9",
  LMSTUDIO_HOSTS: `http://127.0.0.1:${standIn.address().port}`,
  ...(which === "agy" ? { ANTIGRAVITY_CLI_COMMAND: path.join(W, "autobyteus-server-ts/tests/fixtures/agy-failure-cli.mjs"), AGY_FAKE_CASE: "linked_skills", AGY_FAKE_PROCESS_LOG: processLog } : {}) });

let server = null;
const startServer = async () => {
  const materialized = bootstrap.materializeTestRuntime({ runtimeRoot, serverUrlOverride: `http://127.0.0.1:${port}` });
  const credential = createTestOwnerCredential();
  const serverRoot = path.join(SERVER_CHECKOUT, "autobyteus-server-ts");
  const child = spawn(process.execPath, [path.join(serverRoot, "dist", "app.js"), "--host", "127.0.0.1", "--port", String(port), "--data-dir", materialized.runtimeRoot], {
    cwd: serverRoot, stdio: "pipe",
    env: bootstrap.createSanitizedTestEnvironment({ ...environment(), ...bootstrap.builtTestServerProcessEnvironment(), AUTOBYTEUS_LAUNCH_OWNER_CREDENTIAL: credential }),
  });
  let output = "";
  child.stdout.on("data", (data) => { output += data; });
  child.stderr.on("data", (data) => { output += data; });
  const detach = attachOwnerCredential(`http://127.0.0.1:${port}`, credential);
  server = { child, credential, serverUrl: `http://127.0.0.1:${port}`, async stop() { detach(); child.kill("SIGTERM"); await waitUntil("the server gone", () => child.exitCode !== null || child.signalCode !== null, Boolean, 30_000); } };
  await waitUntil("the server listening", () => { if (child.exitCode !== null) throw new Error(`server exited: ${output.slice(-2000)}`); return output; }, (text) => text.includes(`Server listening on 127.0.0.1:${port}`), 240_000);
};
const graphql = async (query, variables = {}) => {
  const body = await (await fetch(`${server.serverUrl}/graphql`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ query, variables }) })).json();
  if (body.errors?.length) throw new Error(`GraphQL: ${body.errors.map((entry) => entry.message).join(" | ")}`);
  return body.data;
};
const rest = async (method, route, body) => {
  const response = await fetch(`${server.serverUrl}/rest${route}`, { method, headers: body === undefined ? {} : { "content-type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await response.text();
  return { status: response.status, body: text ? JSON.parse(text) : null };
};
let marks = 0;
const all = (text, pattern) => [...new Set([...text.matchAll(pattern)].map((match) => match[0]))].join() || null;
const createAgent = async (name, instructions) => (await graphql("mutation($input:CreateAgentDefinitionInput!){createAgentDefinition(input:$input){id}}",
  { input: { name, role: "assistant", description: name, instructions, toolNames: [] } })).createAgentDefinition.id;

const orgCase = async () => {
  await graphql("mutation($p:String!,$r:String){reloadProviderModelCatalog(providerId:$p,runtimeKind:$r){llmModels{modelIdentifier}}}", { p: "LMSTUDIO", r: "autobyteus" });
  const catalog = await graphql("query($r:String){providerModelCatalogSnapshots(runtimeKind:$r){llmModels{modelIdentifier}}}", { r: "autobyteus" });
  const model = catalog.providerModelCatalogSnapshots.flatMap((entry) => entry.llmModels).map((entry) => entry.modelIdentifier).find((id) => id.startsWith("stand-in-model"));
  const [concierge, lead, writer] = [await createAgent("Org concierge", "CONCIERGE"), await createAgent("Org lead", "ORGLEAD"), await createAgent("Org writer", "ORGWRITER-ONE")];
  const ref = (memberName, id) => ({ memberName, ref: id, refScope: "SHARED" });
  const teamId = (await graphql("mutation($input:CreateAgentTeamDefinitionInput!){createAgentTeamDefinition(input:$input){id}}",
    { input: { name: "Org team", description: "x", instructions: "ORGTEAM-ONE", coordinatorMemberName: "lead", nodes: [ref("lead", lead), ref("writer", writer)] } })).createAgentTeamDefinition.id;
  const orgId = (await graphql("mutation($input:CreateAgentOrgDefinitionInput!){createAgentOrgDefinition(input:$input){id}}",
    { input: { name: "Probe org", description: "x", instructions: "ORG-TEXT", handoffs: [], members: [
      { memberName: "concierge", ref: concierge, refType: "AGENT", refScope: "SHARED" }, { memberName: "team", ref: teamId, refType: "AGENT_TEAM", refScope: "SHARED" }] } })).createAgentOrgDefinition.id;
  const created = (await graphql("mutation($input:CreateAgentOrgRunInput!){createAgentOrgRun(input:$input){success message agentOrgRunId}}",
    { input: { agentOrgDefinitionId: orgId, rootConfiguration: { workspaceRootPath: workspace, llmModelIdentifier: model, llmConfig: null, autoExecuteTools: true, runtimeKind: "autobyteus" }, agentOverrides: [], teamOverrides: [] } })).createAgentOrgRun;
  if (!created.success) throw new Error(created.message);
  const orgRunId = created.agentOrgRunId;
  const runIdAt = async (address) => {
    const tree = (await graphql("query($id:String!){getAgentOrgRunConfig(orgRunId:$id){executionTree}}", { id: orgRunId })).getAgentOrgRunConfig.executionTree;
    return tree.rootOrg.members.flatMap((member) => member.members ? [member, ...member.members] : [member]).find((member) => member.address === address)?.agentRunId;
  };
  const say = async (address) => {
    const mark = `MARK-${++marks}.`;
    const target = await runIdAt(address);
    const socket = new WebSocket(`ws://127.0.0.1:${port}/ws/agent-org/${orgRunId}`, { headers: { authorization: `Bearer ${server.credential}` } });
    const frames = [];
    socket.on("message", (raw) => frames.push(String(raw)));
    await new Promise((resolve, reject) => { socket.once("open", resolve); socket.once("error", reject); });
    await waitUntil("the Org view", () => frames, (list) => list.some((frame) => frame.includes("ROOT_EXECUTION_VIEW_SNAPSHOT")));
    socket.send(JSON.stringify({ type: "SEND_MESSAGE", payload: { root_subject_kind: "agent_org", root_run_id: orgRunId, target_agent_run_id: target,
      command_id: randomUUID(), message_id: randomUUID(), dedupe_key: randomUUID(), content: `Hello ${mark}`, context_file_paths: [], image_urls: [] } }));
    const asked = await waitUntil(`the model asked: ${mark}`, () => requests.find((entry) => entry.lastUser.includes(mark)), Boolean);
    await sleep(700);
    socket.close();
    return { team: all(asked.system, /ORGTEAM-[A-Z]+/g), agent: all(asked.system, /ORGWRITER-[A-Z]+|ORGLEAD/g) };
  };
  const first = await say("/team/writer");
  check("a new Org run: the member has the team's and its own text", first.team === "ORGTEAM-ONE" && first.agent === "ORGWRITER-ONE", first);
  await say("/team/lead");
  const revision = (await graphql("{ agentTeamDefinitions { id revision } }")).agentTeamDefinitions.find((entry) => entry.id === teamId).revision;
  await graphql("mutation($input:UpdateAgentTeamDefinitionInput!){updateAgentTeamDefinition(input:$input){id}}", { input: { id: teamId, expectedRevision: revision, instructions: "ORGTEAM-TWO" } });
  await graphql("mutation($input:UpdateAgentDefinitionInput!){updateAgentDefinition(input:$input){id}}", { input: { id: writer, instructions: "ORGWRITER-TWO" } });
  const open = await say("/team/writer");
  check("the open member keeps the text it was started with", open.team === "ORGTEAM-ONE" && open.agent === "ORGWRITER-ONE", open);
  const stopped = (await graphql("mutation($id: String!) { terminateAgentRun(agentRunId: $id) { success message } }", { id: await runIdAt("/team/writer") })).terminateAgentRun;
  if (!stopped.success) throw new Error(`stop writer: ${stopped.message}`);
  const again = await say("/team/writer");
  check("a member stopped alone inside its open Org run is told the new texts", again.team === "ORGTEAM-TWO" && again.agent === "ORGWRITER-TWO", again);
  const ended = (await graphql("mutation($id:String!){terminateAgentOrgRun(agentOrgRunId:$id){success message}}", { id: orgRunId })).terminateAgentOrgRun;
  if (!ended.success) throw new Error(`stop org: ${ended.message}`);
  const restored = await say("/team/lead");
  check("a stopped and continued Org run tells its member the new team text", restored.team === "ORGTEAM-TWO", restored);
};

const agyCase = async () => {
  const BACKEND_ENTRY = `import base from "./fixture-entry.mjs";
export default { ...base, queries: { ...base.queries,
  bindings: async (_input, context) => (await context.agentExecution.list()).map((b) => ({ bindingId: b.bindingId, status: b.status, runtime: b.runtime })),
  reopen: async (input, context) => ({ status: (await context.agentExecution.reopen(input.bindingId)).status }),
  sendToMember: async (input, context) => { try { await context.agentExecution.sendInput({ address: { bindingId: input.bindingId, memberAddress: input.memberAddress }, input: { text: input.text } }); return { sent: true }; } catch (error) { return { error: error.message }; } },
} };`;
  const buildVersion = async (v) => {
    const built = buildConfigurationProbePackage({ destination: path.join(owned, `v${v}`) });
    fs.appendFileSync(path.join(built.applicationRoot, "agent-teams", "probe-team", "team.md"), `\nTEAM-TEXT-V${v}\n`);
    const dist = path.join(built.applicationRoot, "backend", "dist");
    fs.renameSync(path.join(dist, "entry.mjs"), path.join(dist, "fixture-entry.mjs"));
    fs.writeFileSync(path.join(dist, "entry.mjs"), BACKEND_ENTRY);
    const file = path.join(owned, `probe-${v}.tar.gz`);
    await create({ file, gzip: true, cwd: built.packageRoot, portable: true }, ["applications"]);
    return file;
  };
  const install = (source, replace) => graphql("mutation($input: ImportApplicationPackageInput!) { importApplicationPackage(input: $input) { packageId } }",
    { input: { sourceKind: "LOCAL_PATH", source, acceptUncheckedFile: true, replace } });
  const versions = { 1: await buildVersion(1), 2: await buildVersion(2) };
  await install(versions[1], false);
  const applicationId = (await graphql("{ listApplications { id localApplicationId } }")).listApplications.find((entry) => entry.localApplicationId === CONFIGURATION_PROBE_APPLICATION_ID).id;
  const appRoute = `/applications/${encodeURIComponent(applicationId)}`;
  const saved = await rest("PUT", `${appRoute}/execution-resource-configurations/probeTeam`, { launchOverride: { kind: "AGENT_TEAM", defaults: { runtimeKind: "antigravity_cli", llmModelIdentifier: "gemini-3.8-flash-low" }, memberProfiles: [] } });
  if (saved.status !== 200) throw new Error(`configure: ${JSON.stringify(saved.body)}`);
  const enter = async () => { const entered = await rest("POST", `${appRoute}/backend/ensure-ready`); if (entered.body.state !== "ready") throw new Error(`enter: ${JSON.stringify(entered.body)}`); };
  const pageQuery = async (name, input = {}) => {
    const pagePath = (await rest("GET", `${appRoute}/page`)).body.pagePath;
    const answer = await rest("POST", `${pagePath}/backend/queries/${name}`, { input });
    if (answer.status !== 200) throw new Error(`${name}: ${answer.status} ${JSON.stringify(answer.body)}`);
    return answer.body.result ?? answer.body;
  };
  const processes = () => fs.existsSync(processLog) ? fs.readFileSync(processLog, "utf8").split("\n").filter(Boolean).map((line) => JSON.parse(line)) : [];
  const launched = () => processes().filter((entry) => entry.event === "launch" && entry.cwd.startsWith(runtimeRoot));
  await enter();
  const run = await pageQuery("launchProbeRun", { launchRequestId: "T1", text: "HOLD_TURN now" });
  await waitUntil("an agent process", launched, (list) => list.length > 0);
  await sleep(3_000);
  const before = launched().map((entry) => entry.pid);
  const heldAlive = before.filter(alive);
  check("while the turn is held, its agent process runs", heldAlive.length > 0, { launched: before.length, alive: heldAlive.length });
  await install(versions[2], true);
  await waitUntil("no old agent process", () => before.filter(alive), (list) => list.length === 0, 30_000).catch(() => {});
  check("after the replacement no agent process of the old version is left", before.filter(alive).length === 0, { launched: before.length, alive: before.filter(alive).length });
  await enter();
  out("reopen", await pageQuery("reopen", { bindingId: run.bindingId }));
  const sent = await pageQuery("sendToMember", { bindingId: run.bindingId, memberAddress: null, text: "Hello again" });
  await waitUntil("a new agent process", launched, (list) => list.length > before.length, 30_000).catch(() => {});
  check("after Enter the conversation goes on with a new process", sent.sent === true && launched().length > before.length, { sent, launched: launched().length });
};

try {
  await startServer();
  if (which === "org") await orgCase(); else await agyCase();
} catch (error) {
  failures += 1;
  out("FAIL", "stopped |", String(error.stack ?? error).slice(0, 2000));
} finally {
  if (server) await server.stop().catch(() => server.child?.kill("SIGKILL"));
  standIn.closeAllConnections();
  standIn.close();
  await bootstrap.removeOwnedTestRuntime(runtimeRoot);
  fs.rmSync(owned, { recursive: true, force: true });
  out("failures", failures);
  process.exitCode = failures ? 1 : 0;
}
