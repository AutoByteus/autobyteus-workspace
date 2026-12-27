// API-10: conversations an application has on the base build (9f784903c0) go on under this build, on the same data
// folder, and follow a newer application version and an edited team. Built servers, a stand-in model, test data only.
// Usage: node api10-upgrade.mjs <worktree> <base clone>
import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { DatabaseSync } from "node:sqlite";

const [W, BASE] = process.argv.slice(2);
const bootstrap = await import(path.join(W, "test-support/live-e2e/test-runtime-bootstrap.mjs"));
const { attachOwnerCredential, createTestOwnerCredential } = await import(path.join(W, "test-support/node-access/owner-credential-attachment.mjs"));
const { buildConfigurationProbePackage, CONFIGURATION_PROBE_APPLICATION_ID } =
  await import(path.join(W, "autobyteus-server-ts/tests/fixtures/application-configuration/build-package.mjs"));
const { create } = createRequire(path.join(W, "autobyteus-server-ts/package.json"))("tar");

const out = (...parts) => console.log("API10", ...parts.map((part) => typeof part === "string" ? part : JSON.stringify(part)));
let failures = 0;
const check = (name, ok, observed) => { if (!ok) failures += 1; out(ok ? "PASS" : "FAIL", name, "|", observed); };
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const waitUntil = async (label, read, accept, timeoutMs = 90_000) => {
  const deadline = Date.now() + timeoutMs;
  let last;
  while (Date.now() < deadline) { last = await read(); if (accept(last)) return last; await sleep(100); }
  throw new Error(`Timed out waiting for ${label}; last value: ${JSON.stringify(last)?.slice(0, 1500)}`);
};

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
  requests.push({ lastUser: users.length ? textOf(users.at(-1)) : "", userMessages: users.length,
    system: body.messages.filter((message) => message.role === "system").map(textOf).join("\n") });
  response.writeHead(200, { "content-type": "text/event-stream" });
  const chunk = (delta, finish) => JSON.stringify({ id: `s-${requests.length}`, object: "chat.completion.chunk", created: 1, model: body.model, choices: [{ index: 0, delta, finish_reason: finish }] });
  response.end(`data: ${chunk({ role: "assistant", content: "OK." }, null)}\n\ndata: ${chunk({}, "stop")}\n\ndata: [DONE]\n\n`);
});
await new Promise((resolve) => standIn.listen(0, "127.0.0.1", resolve));

const owned = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "abt87-api10-")));
const home = path.join(owned, "home");
const workspace = path.join(owned, "workspace");
fs.mkdirSync(home);
fs.mkdirSync(workspace);
const runtimeRoot = path.join(bootstrap.testRuntimeRoot, `api10-${process.pid}-${Date.now()}`);
const port = await bootstrap.reserveLoopbackPort();
const environment = () => bootstrap.createSanitizedTestEnvironment({ HOME: home, OLLAMA_HOSTS: "http://127.0.0.1:9",
  LMSTUDIO_HOSTS: `http://127.0.0.1:${standIn.address().port}` });

let server = null;
/** The base build on the same data folder: the same arguments and environment the test bootstrap gives a built server. */
const startBase = async () => {
  const materialized = bootstrap.materializeTestRuntime({ runtimeRoot, serverUrlOverride: `http://127.0.0.1:${port}` });
  const credential = createTestOwnerCredential();
  const serverRoot = path.join(BASE, "autobyteus-server-ts");
  const child = spawn(process.execPath, [path.join(serverRoot, "dist", "app.js"), "--host", "127.0.0.1", "--port", String(port), "--data-dir", materialized.runtimeRoot], {
    cwd: serverRoot, stdio: "pipe",
    env: bootstrap.createSanitizedTestEnvironment({ ...environment(), ...bootstrap.builtTestServerProcessEnvironment(), AUTOBYTEUS_LAUNCH_OWNER_CREDENTIAL: credential }),
  });
  let output = "";
  child.stdout.on("data", (data) => { output += data; });
  child.stderr.on("data", (data) => { output += data; });
  const detach = attachOwnerCredential(`http://127.0.0.1:${port}`, credential);
  await waitUntil("the base server listening", () => { if (child.exitCode !== null) throw new Error(`base server exited: ${output.slice(-2000)}`); return output; }, (text) => text.includes(`Server listening on 127.0.0.1:${port}`), 240_000);
  server = { child, serverUrl: `http://127.0.0.1:${port}`, async stop() { detach(); child.kill("SIGTERM"); await waitUntil("the base server gone", () => child.exitCode, (code) => code !== null, 20_000); } };
};
const startThis = async () => {
  server = await bootstrap.startBuiltTestServer({ runtimeRoot, port, timeoutMs: 240_000, environment: environment() });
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
let applicationId = "";
const appRoute = () => `/applications/${encodeURIComponent(applicationId)}`;
const enter = async () => { const entered = await rest("POST", `${appRoute()}/backend/ensure-ready`); if (entered.body.state !== "ready") throw new Error(`enter: ${JSON.stringify(entered.body)}`); };
const pageQuery = async (name, input = {}) => {
  const pagePath = (await rest("GET", `${appRoute()}/page`)).body.pagePath;
  const answer = await rest("POST", `${pagePath}/backend/queries/${name}`, { input });
  if (answer.status !== 200) throw new Error(`${name}: ${answer.status} ${JSON.stringify(answer.body)}`);
  return answer.body.result ?? answer.body;
};
let marks = 0;
const all = (text, pattern) => [...new Set([...text.matchAll(pattern)].map((match) => match[0]))].join() || null;
const given = async (mark) => {
  const asked = await waitUntil(`the model asked: ${mark}`, () => requests.find((entry) => entry.lastUser.includes(mark)), Boolean);
  await sleep(500);
  return { team: all(asked.system, /TEAM-TEXT-V\d|CREW-TEXT/g), agent: all(asked.system, /LEAD-TEXT-V\d|CREW-LEAD/g),
    userMessages: asked.userMessages, toldOfChange: asked.lastUser.includes("Your team changed") };
};
const say = async (bindingId, memberAddress = null) => {
  const mark = `MARK-${++marks}.`;
  const sent = await pageQuery("sendToMember", { bindingId, memberAddress, text: `Hello ${mark}` });
  return sent.sent ? given(mark) : sent;
};
const bindingOf = async (bindingId) => (await pageQuery("bindings")).find((entry) => entry.bindingId === bindingId);
const addresses = (list) => (list ?? []).map((member) => member.memberAddress).sort();
/** The application's stored bindings, as they are on disk. */
const stored = () => {
  const database = new DatabaseSync(path.join(runtimeRoot, "applications", CONFIGURATION_PROBE_APPLICATION_ID, "db", "platform.sqlite"), { readOnly: true });
  try { return database.prepare("SELECT * FROM __autobyteus_run_bindings").all(); } finally { database.close(); }
};
const summary = () => stored().map((row) => ({ bindingId: row.binding_id.slice(0, 8), status: row.status, hasFormerMembers: JSON.stringify(row).includes("formerMembers") }));

const BACKEND_ENTRY = `import base from "./fixture-entry.mjs";
export default { ...base, queries: { ...base.queries,
  bindings: async (_input, context) => (await context.agentExecution.list()).map((b) => ({ bindingId: b.bindingId, status: b.status, runtime: b.runtime })),
  reopen: async (input, context) => ({ status: (await context.agentExecution.reopen(input.bindingId)).status }),
  sendToMember: async (input, context) => { try { await context.agentExecution.sendInput({ address: { bindingId: input.bindingId, memberAddress: input.memberAddress }, input: { text: input.text } }); return { sent: true }; } catch (error) { return { error: error.message }; } },
  launchSharedTeam: async (input, context) => {
    const binding = await context.agentExecution.startAgentTeam({ launchRequestId: input.launchRequestId, executionResourceRef: { source: "shared", kind: "AGENT_TEAM", definitionId: input.definitionId }, launch: { kind: "AGENT_TEAM", mode: "preset", launchPreset: input.preset }, initialInput: { text: input.text } });
    return { bindingId: binding.bindingId };
  },
} };`;
const buildVersion = async (v, member) => {
  const built = buildConfigurationProbePackage({ destination: path.join(owned, `v${v}`) });
  const teamRoot = path.join(built.applicationRoot, "agent-teams", "probe-team");
  fs.appendFileSync(path.join(teamRoot, "team.md"), `\nTEAM-TEXT-V${v}\n`);
  fs.appendFileSync(path.join(teamRoot, "agents", "probe", "agent.md"), `\nLEAD-TEXT-V${v}\n`);
  const configPath = path.join(teamRoot, "team-config.json");
  const config = JSON.parse(fs.readFileSync(configPath, "utf8"));
  config.members.push({ memberName: member, ref: member, refScope: "team_local" });
  const folder = path.join(teamRoot, "agents", member);
  fs.cpSync(path.join(teamRoot, "agents", "probe"), folder, { recursive: true });
  const definition = path.join(folder, "agent.md");
  fs.writeFileSync(definition, fs.readFileSync(definition, "utf8").replace("name: Probe Agent", `name: ${member} agent`));
  fs.writeFileSync(configPath, JSON.stringify(config, null, 2));
  const dist = path.join(built.applicationRoot, "backend", "dist");
  fs.renameSync(path.join(dist, "entry.mjs"), path.join(dist, "fixture-entry.mjs"));
  fs.writeFileSync(path.join(dist, "entry.mjs"), BACKEND_ENTRY);
  const file = path.join(owned, `probe-${v}.tar.gz`);
  await create({ file, gzip: true, cwd: built.packageRoot, portable: true }, ["applications"]);
  return file;
};
const install = (source, replace) => graphql("mutation($input: ImportApplicationPackageInput!) { importApplicationPackage(input: $input) { packageId } }",
  { input: { sourceKind: "LOCAL_PATH", source, acceptUncheckedFile: true, replace } });
const loadModel = async () => {
  await graphql("mutation($p:String!,$r:String){reloadProviderModelCatalog(providerId:$p,runtimeKind:$r){llmModels{modelIdentifier}}}", { p: "LMSTUDIO", r: "autobyteus" });
  const catalog = await graphql("query($r:String){providerModelCatalogSnapshots(runtimeKind:$r){llmModels{modelIdentifier}}}", { r: "autobyteus" });
  return catalog.providerModelCatalogSnapshots.flatMap((entry) => entry.llmModels).map((entry) => entry.modelIdentifier).find((id) => id.startsWith("stand-in-model"));
};

try {
  const versions = { 1: await buildVersion(1, "helper"), 2: await buildVersion(2, "checker") };

  // ---- on the base build ----
  await startBase();
  out("base server up");
  const model = await loadModel();
  await install(versions[1], false);
  applicationId = (await graphql("{ listApplications { id localApplicationId } }")).listApplications.find((entry) => entry.localApplicationId === CONFIGURATION_PROBE_APPLICATION_ID).id;
  const saved = await rest("PUT", `${appRoute()}/execution-resource-configurations/probeTeam`, { launchOverride: { kind: "AGENT_TEAM", defaults: { runtimeKind: "autobyteus", llmModelIdentifier: model }, memberProfiles: [] } });
  if (saved.status !== 200) throw new Error(`configure: ${JSON.stringify(saved.body)}`);
  await enter();
  const bundled = await pageQuery("launchProbeRun", { launchRequestId: "T1", text: `Hello MARK-${++marks}.` });
  await given(`MARK-${marks}.`);
  out("base: bundled team, lead", await say(bundled.bindingId), "helper", await say(bundled.bindingId, "/helper"));
  const createAgent = async (name, instructions) => (await graphql("mutation($input:CreateAgentDefinitionInput!){createAgentDefinition(input:$input){id}}",
    { input: { name, role: "assistant", description: name, instructions, toolNames: [] } })).createAgentDefinition.id;
  const [lead, scribe] = [await createAgent("Crew lead", "CREW-LEAD"), await createAgent("Crew scribe", "CREW-SCRIBE")];
  const nodes = [{ memberName: "lead", ref: lead, refScope: "SHARED" }, { memberName: "scribe", ref: scribe, refScope: "SHARED" }];
  const definitionId = (await graphql("mutation($input:CreateAgentTeamDefinitionInput!){createAgentTeamDefinition(input:$input){id}}",
    { input: { name: "Crew", description: "Crew", instructions: "CREW-TEXT", coordinatorMemberName: "lead", nodes } })).createAgentTeamDefinition.id;
  const crewMark = `MARK-${++marks}.`;
  const crew = await pageQuery("launchSharedTeam", { launchRequestId: "C1", definitionId, text: `Hello ${crewMark}`,
    preset: { workspaceRootPath: workspace, runtimeKind: "autobyteus", llmModelIdentifier: model, autoExecuteTools: true } });
  await given(crewMark);
  const { revision } = (await graphql("{ agentTeamDefinitions { id revision } }")).agentTeamDefinitions.find((entry) => entry.id === definitionId);
  await graphql("mutation($input:UpdateAgentTeamDefinitionInput!){updateAgentTeamDefinition(input:$input){id}}",
    { input: { id: definitionId, expectedRevision: revision, nodes: [...nodes, { memberName: "reviewer", ref: scribe, refScope: "SHARED" }] } });
  await sleep(5_000);
  const baseCrew = await bindingOf(crew.bindingId);
  check("control on the base build: the application's run does not follow the edited team", JSON.stringify(addresses(baseCrew.runtime.members)) === JSON.stringify(["/lead", "/scribe"]), addresses(baseCrew.runtime.members));
  out("base: stored", summary());
  await server.stop();
  out("base server stopped");

  // ---- on this build, the same data folder ----
  await startThis();
  out("this build's server up");
  await loadModel();
  out("this build, before Enter: stored", summary());
  check("the base build's bindings are read as stored: attached, no former members", stored().every((row) => row.status === "ATTACHED") && !summary().some((row) => row.hasFormerMembers), summary());
  await enter();
  const bundledNow = await bindingOf(bundled.bindingId);
  check("the bundled team's conversation keeps its members", JSON.stringify(addresses(bundledNow.runtime.members)) === JSON.stringify(["/helper", "/probe"]) && bundledNow.runtime.formerMembers === undefined, { members: addresses(bundledNow.runtime.members), former: bundledNow.runtime.formerMembers ?? null });
  const leadV1 = await say(bundled.bindingId);
  check("it goes on with its history and the installed version's texts", leadV1.team === "TEAM-TEXT-V1" && leadV1.agent === "LEAD-TEXT-V1" && leadV1.userMessages >= 3, leadV1);
  const helper = await say(bundled.bindingId, "/helper");
  check("its helper goes on with its history", helper.team === "TEAM-TEXT-V1" && helper.userMessages >= 2, helper);
  const crewSays = await say(crew.bindingId);
  const crewNow = await waitUntil("the crew binding lists the added member", () => bindingOf(crew.bindingId), (b) => addresses(b.runtime.members).includes("/reviewer"), 30_000).catch(async () => bindingOf(crew.bindingId));
  check("a shared team edited before the upgrade: the conversation now follows it", JSON.stringify(addresses(crewNow.runtime.members)) === JSON.stringify(["/lead", "/reviewer", "/scribe"]), { members: addresses(crewNow.runtime.members), leadWasGiven: crewSays });
  const reviewer = await say(crew.bindingId, "/reviewer");
  check("the member added before the upgrade answers", reviewer.team === "CREW-TEXT", reviewer);

  await install(versions[2], true);
  await enter();
  for (const id of [bundled.bindingId, crew.bindingId]) out("reopen", await pageQuery("reopen", { bindingId: id }));
  const leadV2 = await say(bundled.bindingId);
  check("after the newer version: new texts, told of the change, history kept", leadV2.team === "TEAM-TEXT-V2" && leadV2.agent === "LEAD-TEXT-V2" && leadV2.toldOfChange && leadV2.userMessages > leadV1.userMessages, leadV2);
  const after = await bindingOf(bundled.bindingId);
  check("the binding lists the new members and the one that left", JSON.stringify(addresses(after.runtime.members)) === JSON.stringify(["/checker", "/probe"]) && JSON.stringify(addresses(after.runtime.formerMembers)) === JSON.stringify(["/helper"]), { members: addresses(after.runtime.members), former: addresses(after.runtime.formerMembers) });
  const checker = await say(bundled.bindingId, "/checker");
  check("the new member answers", checker.team === "TEAM-TEXT-V2", checker);
  const gone = await say(bundled.bindingId, "/helper");
  check("the member that left is refused", gone.error === "The application agent target is invalid.", gone);
  out("after: stored", summary());
} catch (error) {
  failures += 1;
  out("FAIL", "journey stopped |", String(error.stack ?? error).slice(0, 2000));
} finally {
  if (server) await server.stop().catch(() => server.child?.kill("SIGKILL"));
  standIn.closeAllConnections();
  standIn.close();
  await bootstrap.removeOwnedTestRuntime(runtimeRoot);
  fs.rmSync(owned, { recursive: true, force: true });
  out("failures", failures);
  process.exitCode = failures ? 1 : 0;
}
