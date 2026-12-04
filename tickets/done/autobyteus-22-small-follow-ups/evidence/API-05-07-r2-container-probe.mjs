#!/usr/bin/env node
// Round 2 (SR-004, glossary names; adds API-07c same-node delegation). API-05/06/07 (autobyteus-22 AC-B3, AC-B4, AC-B5, AC-B6): Grok and Antigravity not signed in, seen through every
// start-failure form, on two disposable container nodes that run this worktree's server package.
//
// alpha: scripted AGY CLI (tests/fixtures/agy-failure-cli.mjs) for the delegating agent; real `grok` (signed out).
// beta : phase B0 with a fake Grok (recorded handshake) and the scripted AGY CLI, to start two runs and stop them;
//        phase B1 recreated on the same volumes with the image's real `grok` and `agy` (signed out: fresh volumes).
// Never the user's nodes or volumes: every container, volume and the network are named ab22-api-* and removed by name.
//
// Usage: node container-probe.mjs <worktree> <server-package-dir> <evidence-dir>
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import fs from "node:fs";
import net from "node:net";
import path from "node:path";

const [worktree, packageDir, evidenceDir] = process.argv.slice(2);
if (!worktree || !packageDir || !evidenceDir) throw new Error("usage: container-probe.mjs <worktree> <server-package> <evidence>");
const require = createRequire(path.join(worktree, "autobyteus-server-ts/package.json"));
const WebSocket = require("ws");
const IMAGE = "autobyteus/autobyteus-server:beta";
const NET = "ab22-api-net";
const FIXTURES = path.join(worktree, "autobyteus-server-ts/tests/fixtures");
const DATA = "/home/autobyteus/data";
const WORKSPACE = "/home/autobyteus/workspace";
// SR-004: the launch check's detail, as a frame embeds it (its closing period stripped).
const DETAIL = (runtime) => `${runtime} isn't signed in on the node the agent would run on (sign in to ${runtime} in Settings → Agent Runtimes for that node)`;
const SHARED = (runtime) => `${runtime} isn't signed in on the node this agent runs on. Sign in to ${runtime} in Settings → Agent Runtimes for that node.`;
const URL_PATTERN = /https?:\/\/(?!ab22-api)[^\s"')]+|accounts\.google|oauth|device[_ ]code/i;
const out = { startedAt: new Date().toISOString(), cases: {}, docker: {} };
const log = (...args) => console.log(new Date().toISOString(), ...args);
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const docker = (...args) => execFileSync("docker", args, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
const freePort = () => new Promise((resolve) => { const s = net.createServer(); s.listen(0, "127.0.0.1", () => { const p = s.address().port; s.close(() => resolve(p)); }); });
const redact = (text) => String(text).replace(/own_[A-Za-z0-9_-]{20,}/g, "own_<redacted>");
const until = async (check, label, ms = 60_000) => {
  const deadline = Date.now() + ms;
  for (;;) {
    const value = await check().catch(() => null);
    if (value) return value;
    if (Date.now() > deadline) throw new Error(`timed out: ${label}`);
    await wait(250);
  }
};

const nodes = {};
const volumesOf = (name) => ["data", "root", "workspace", "pkgs", "chromium"].map((v) => `${name}-${v}`);

async function startNode(name, port, env) {
  const [data, root, workspace, pkgs, chromium] = volumesOf(name);
  const args = ["run", "-d", "--name", name, "--network", NET, "--network-alias", name, "--cap-add", "SYS_ADMIN",
    "--security-opt", "seccomp=unconfined", "-p", `127.0.0.1:${port}:8000`,
    "-v", `${data}:${DATA}`, "-v", `${root}:/root`, "-v", `${workspace}:${WORKSPACE}`, "-v", `${pkgs}:/home/autobyteus/server-packages`,
    "-v", `${chromium}:/home/vncuser/.config/chromium`,
    "-v", `${packageDir}:/opt/autobyteus/server-package:ro`, "-v", `${FIXTURES}:/fixtures:ro`, "-v", `${path.dirname(new URL(import.meta.url).pathname)}/bin:/probe-bin:ro`,
    "-e", `AUTOBYTEUS_SERVER_HOST=http://${name}:8000`];
  for (const [key, value] of Object.entries(env)) args.push("-e", `${key}=${value}`);
  args.push(IMAGE);
  docker(...args);
  const url = `http://127.0.0.1:${port}`;
  await until(async () => (await fetch(`${url}/rest/remote-access/status`)).status < 500, `${name} up`, 240_000);
  const printed = docker("exec", name, "node", "/opt/autobyteus/server-package/dist/node-access-cli.js", "access-code",
    "--data-dir", DATA, "--address", `127.0.0.1:${port}`);
  const { readAccessCode } = await import(path.join(worktree, "autobyteus-server-ts/dist/node-access/domain/access-code.js"));
  const setupCode = readAccessCode(/Access code: (\S+)/.exec(printed)?.[1] ?? "")?.setupCode;
  if (!setupCode) throw new Error(`${name}: no access code`);
  const exchange = await fetch(`${url}/rest/node-access/setup-exchanges`, { method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ setupCode, desktopName: "ab22 API/E2E probe" }) });
  if (exchange.status !== 201) throw new Error(`${name}: setup exchange ${exchange.status}`);
  const credential = (await exchange.json()).credential;
  const auth = { authorization: `Bearer ${credential}` };
  const gql = async (query, variables) => {
    const response = await fetch(`${url}/graphql`, { method: "POST", headers: { "content-type": "application/json", ...auth }, body: JSON.stringify({ query, variables }) });
    const body = await response.json();
    if (body.errors?.length) throw new Error(`${name} GraphQL: ${JSON.stringify(body.errors)}`);
    return body.data;
  };
  const nodeId = (await (await fetch(`${url}/rest/remote-access/status`)).json()).nodeId;
  const node = { name, port, url, auth, gql, nodeId, version: docker("exec", name, "sh", "-c", "grok --version; agy --version").split("\n") };
  nodes[name] = node;
  log(`${name} ready at ${url}`, node.version.join(" | "));
  return node;
}

/** Opens a run's or team's socket as the app's window does, and records every frame. */
async function socketOf(node, route, id, readyType) {
  const socket = new WebSocket(`ws://127.0.0.1:${node.port}/ws/${route}/${id}`, { headers: node.auth });
  const frames = [];
  socket.on("message", (raw) => { try { frames.push({ at: Date.now(), ...JSON.parse(String(raw)) }); } catch { /* ignore */ } });
  await new Promise((resolve, reject) => { socket.once("open", resolve); socket.once("error", reject); });
  if (readyType) await until(async () => frames.some((f) => f.type === readyType), `${route} ${readyType}`, 30_000);
  return { socket, frames };
}

const sendOn = (channel, runId, content) => {
  const messageId = `ab22-${randomUUID()}`;
  channel.socket.send(JSON.stringify({ type: "SEND_MESSAGE", payload: { message_id: messageId, dedupe_key: `agent_run_input:ab22:${messageId}`,
    context_file_paths: [], image_urls: [], agent_run_id: runId, content } }));
  return { messageId, sentAt: Date.now() };
};

/** Every place a frame list carries the given text, as [type, code, field] rows. */
const carriers = (frames, text) => frames.flatMap((f) => {
  const rows = [];
  const walk = (value, where) => {
    if (typeof value === "string" && value.includes(text)) rows.push({ type: f.type, where, value });
    else if (value && typeof value === "object") for (const [k, v] of Object.entries(value)) walk(v, `${where}.${k}`);
  };
  walk(f.payload, "payload");
  return rows;
});

const definition = async (node, name, launch, toolNames = []) => (await node.gql(
  "mutation($input:CreateAgentDefinitionInput!){createAgentDefinition(input:$input){id}}",
  { input: { name, role: "assistant", description: `${name} (ab22 probe)`, instructions: "Follow the user's request.", toolNames,
    ...(launch ? { defaultLaunchConfig: launch } : {}) } })).createAgentDefinition.id;
const runConfig = (runtimeKind, model) => ({ workspaceRootPath: WORKSPACE, llmModelIdentifier: model, llmConfig: null, autoExecuteTools: true, runtimeKind });
const GROK = ["grok_build", "grok-4.6"]; // signed-out Grok 1.0.97 offers grok-4.5 and grok-4.6
const AGY_REAL = ["antigravity_cli", "gemini-3-pro"];
const AGY_SCRIPTED = ["antigravity_cli", "gemini-3.8-flash-low"];

/** Standalone, as the web starts it: prepare, open the run's socket, send the first message, read the command ack. */
async function standaloneFirstMessage(node, definitionId, [runtimeKind, model], expected, label) {
  const prepared = (await node.gql("mutation($input:CreateAgentRunInput!){prepareAgentRun(input:$input){success message runId}}",
    { input: { agentDefinitionId: definitionId, ...runConfig(runtimeKind, model) } })).prepareAgentRun;
  if (!prepared.success) throw new Error(`${label}: prepare ${prepared.message}`);
  const channel = await socketOf(node, "agent", prepared.runId, "CONNECTED");
  await wait(500);
  const sent = sendOn(channel, prepared.runId, "Say hi.");
  const ack = await until(async () => channel.frames.find((f) => f.type === "AGENT_COMMAND_ACK" && f.payload?.message_id === sent.messageId),
    `${label} ack`, 120_000);
  await wait(3_000);
  channel.socket.close();
  const found = carriers(channel.frames, expected);
  return { runId: prepared.runId, ack: ack.payload, elapsedMs: ack.at - sent.sentAt, carriers: found,
    frameTypes: channel.frames.map((f) => [f.type, f.payload?.code ?? f.payload?.status ?? null]) };
}

async function graphqlCreate(node, definitionId, [runtimeKind, model]) {
  const t0 = Date.now();
  const created = (await node.gql("mutation($input:CreateAgentRunInput!){createAgentRun(input:$input){success message runId}}",
    { input: { agentDefinitionId: definitionId, ...runConfig(runtimeKind, model) } })).createAgentRun;
  return { ...created, elapsedMs: Date.now() - t0 };
}

/** A team with the not-signed-in agent as its member `/mate`: the owner's message to that member, through the team view. */
async function teamMember(node, coordinatorDefinitionId, memberDefinitionId, coordinatorLaunch, memberLaunch, expected, label) {
  const teamDefinitionId = (await node.gql("mutation($input:CreateAgentTeamDefinitionInput!){createAgentTeamDefinition(input:$input){id}}",
    { input: { name: `${label} team ${randomUUID().slice(0, 6)}`, description: "ab22 probe team", instructions: "Work as a team.", coordinatorMemberName: "lead",
      nodes: [{ memberName: "lead", ref: coordinatorDefinitionId, refScope: "SHARED" }, { memberName: "mate", ref: memberDefinitionId, refScope: "SHARED" }] } }))
    .createAgentTeamDefinition.id;
  const created = (await node.gql("mutation($input:CreateAgentTeamRunInput!){createAgentTeamRun(input:$input){success message teamRunId}}",
    { input: { teamDefinitionId, teamConfigs: [{ teamAddress: "/", ...runConfig(...coordinatorLaunch) }], memberConfigs: [
      { memberAddress: "/lead", agentDefinitionId: coordinatorDefinitionId, ...runConfig(...coordinatorLaunch) },
      { memberAddress: "/mate", agentDefinitionId: memberDefinitionId, ...runConfig(...memberLaunch) }] } })).createAgentTeamRun;
  if (!created.success) return { createTeamRun: created };
  const tree = (await node.gql("query($id:String!){getTeamRunResumeConfig(teamRunId:$id){executionTree}}", { id: created.teamRunId }))
    .getTeamRunResumeConfig.executionTree;
  const members = [];
  const walk = (value) => { if (Array.isArray(value)) value.forEach(walk); else if (value && typeof value === "object") {
    if (typeof value.address === "string" && typeof value.agent_run_id === "string") members.push({ memberAddress: value.address, agentRunId: value.agent_run_id });
    Object.values(value).forEach(walk); } };
  walk(tree);
  const mate = members.find((m) => m.memberAddress.split("/").filter(Boolean).at(-1) === "mate");
  if (!mate) return { teamRunId: created.teamRunId, error: "no /mate in execution tree", tree: JSON.stringify(tree).slice(0, 2000) };
  const view = await socketOf(node, "agent-team", created.teamRunId, "TEAM_EXECUTION_VIEW_SNAPSHOT");
  const sent = sendOn(view, mate.agentRunId, "Say hi.");
  await until(async () => carriers(view.frames, expected).length > 0
    || view.frames.some((f) => f.type === "AGENT_COMMAND_ACK" && f.payload?.message_id === sent.messageId && f.payload?.accepted === false),
    `${label} member failure`, 120_000).catch(() => null);
  await wait(3_000);
  view.socket.close();
  const projection = await node.gql("query($id:String!,$a:String!){getTeamMemberRunProjection(teamRunId:$id,agentRunId:$a){conversation}}",
    { id: created.teamRunId, a: mate.agentRunId }).catch((e) => ({ error: String(e) }));
  return { teamRunId: created.teamRunId, mateRunId: mate.agentRunId, carriers: carriers(view.frames, expected),
    acks: view.frames.filter((f) => f.type === "AGENT_COMMAND_ACK").map((f) => f.payload),
    frameTypes: view.frames.map((f) => [f.type, f.payload?.code ?? f.payload?.status ?? null]),
    projectionCarries: JSON.stringify(projection).includes(expected) };
}

/** The scripted CLI's reply to one CALL_TOOL message, read from the run's projection (stream deltas may split "CALLED:"). */
async function toolReply(node, runId, messageId, label) {
  return until(async () => {
    const conv = (await node.gql("query($id:String!){getRunProjection(runId:$id){conversation}}", { id: runId })).getRunProjection?.conversation ?? [];
    const at = conv.findIndex((e) => e.messageId === messageId);
    const reply = at >= 0 ? conv.slice(at + 1).find((e) => e.role === "assistant" && String(e.content).includes("CALLED:")) : null;
    return reply ? { content: String(reply.content), ts: reply.ts } : null;
  }, label, 180_000);
}
const structured = (reply) => { try { return JSON.parse(reply.content.slice(reply.content.indexOf("CALLED:") + 7)).structuredContent; } catch { return null; } };

/** A scripted delegating agent on `from` calls one tool; its structured result and how long it took. */
async function callTool(from, delegatorRunId, name, args, label) {
  const channel = await socketOf(from, "agent", delegatorRunId, "CONNECTED");
  await wait(500);
  const sent = sendOn(channel, delegatorRunId, `CALL_TOOL:${JSON.stringify({ name, arguments: args })}`);
  const reply = await toolReply(from, delegatorRunId, sent.messageId, `${label} tool result`).catch(() => null);
  channel.socket.close();
  return { reply, result: reply ? structured(reply) : null, elapsedMs: reply ? Math.round(reply.ts * 1000 - sent.sentAt) : null,
    errors: channel.frames.filter((f) => f.type === "ERROR").map((f) => f.payload) };
}

async function delegated(from, delegatorRunId, args, expected, label) {
  const called = await callTool(from, delegatorRunId, "delegate_task", args, label);
  return { args, elapsedMs: called.elapsedMs, result: called.result, errors: called.errors,
    carries: called.result?.delegated === false && called.result?.message?.includes(expected) };
}

async function main() {
  fs.mkdirSync(evidenceDir, { recursive: true });
  out.docker.before = { ps: docker("ps", "-a", "--format", "{{.Names}} {{.Image}} {{.Status}}"), volumes: docker("volume", "ls", "--format", "{{.Name}}") };
  docker("network", "create", NET);
  const subnet = JSON.parse(docker("network", "inspect", NET))[0].IPAM.Config[0].Subnet;
  out.subnet = subnet;
  const shared = { AUTOBYTEUS_ALLOWED_CLIENT_NETWORKS: subnet };
  const scriptedAgy = { ANTIGRAVITY_CLI_COMMAND: "/opt/autobyteus/server-package/node_modules/.pnpm/@modelcontextprotocol+client@2.3.1/node_modules/ab22-agy/agy-failure-cli.mjs", AGY_FAKE_CASE: "linked_skills" };
  // alpha only: the switch answers `agy models` from the real (signed-out) agy once /tmp/ab22-agy-signed-out exists (API-07c).
  const switchedAgy = { ...scriptedAgy, ANTIGRAVITY_CLI_COMMAND: scriptedAgy.ANTIGRAVITY_CLI_COMMAND.replace("agy-failure-cli.mjs", "agy-switch.mjs") };

  // ---- alpha (scripted AGY delegator, real Grok signed out) and beta B0 (fakes, to make two restorable runs)
  const alpha = await startNode("ab22-api-alpha", await freePort(), { ...shared, ...switchedAgy });
  const betaPort = await freePort();
  const fakeGrok = { GROK_BUILD_COMMAND: "/probe-bin/grok", FAKE_ACP_FIXTURE: "/fixtures/grok-acp/handshake.jsonl", FAKE_ACP_REPORT_MCP_READY: "1" };
  let beta = await startNode("ab22-api-beta", betaPort, { ...shared, ...scriptedAgy, ...fakeGrok });
  out.versions = { alpha: alpha.version, beta: beta.version };
  const betaGrokDef = await definition(beta, "Grok Agent", { runtimeKind: GROK[0], llmModelIdentifier: GROK[1], llmConfig: null });
  const betaAgyDef = await definition(beta, "Agy Agent", { runtimeKind: AGY_REAL[0], llmModelIdentifier: AGY_SCRIPTED[1], llmConfig: null });
  const b0 = {};
  for (const [key, def, launch] of [["grok", betaGrokDef, GROK], ["agy", betaAgyDef, AGY_SCRIPTED]]) {
    const created = await graphqlCreate(beta, def, launch);
    if (!created.success) throw new Error(`B0 ${key}: ${created.message}`);
    if (key === "agy") {
      const channel = await socketOf(beta, "agent", created.runId, "CONNECTED");
      await wait(500);
      sendOn(channel, created.runId, "Say hi.");
      await until(async () => channel.frames.some((f) => f.type === "TURN_COMPLETED"), "B0 agy turn", 120_000);
      channel.socket.close();
    }
    const stopped = (await beta.gql("mutation($id:String!){terminateAgentRun(agentRunId:$id){success message}}", { id: created.runId })).terminateAgentRun;
    b0[key] = { runId: created.runId, stopped };
  }
  out.b0 = b0;
  log("B0 runs made and stopped", JSON.stringify(b0));

  // ---- beta B1: same volumes, the image's real grok and agy (signed out)
  docker("rm", "-f", "ab22-api-beta");
  beta = await startNode("ab22-api-beta", betaPort, { ...shared });

  // ---- alpha: Grok forms (standalone first message, GraphQL create, team member, delegated)
  const grokText = SHARED("Grok Build");
  const alphaGrokDef = await definition(alpha, "Grok Agent", { runtimeKind: GROK[0], llmModelIdentifier: GROK[1], llmConfig: null });
  const delegatorDef = await definition(alpha, "Delegator", { runtimeKind: AGY_SCRIPTED[0], llmModelIdentifier: AGY_SCRIPTED[1], llmConfig: null },
    ["list_available_agents", "delegate_task"]);
  out.cases["API-05a grok standalone first message (alpha)"] = await standaloneFirstMessage(alpha, alphaGrokDef, GROK, grokText, "grok standalone");
  out.cases["API-05b grok GraphQL createAgentRun (alpha)"] = await graphqlCreate(alpha, alphaGrokDef, GROK);
  out.cases["API-05c grok team member (alpha)"] = await teamMember(alpha, delegatorDef, alphaGrokDef, AGY_SCRIPTED, GROK, grokText, "grok");
  const delegator = await graphqlCreate(alpha, delegatorDef, AGY_SCRIPTED);
  if (!delegator.success) throw new Error(`delegator: ${delegator.message}`);
  const listAgents = async (args) => (await callTool(alpha, delegator.runId, "list_available_agents", args, "list_available_agents")).result;
  const addressIn = (listing, word, fallback) => (listing?.agents ?? []).map((a) => a.address).find((a) => a.toLowerCase().includes(word)) ?? fallback;
  const listed = await listAgents({});
  out.listAvailableAgentsAlpha = listed;
  const grokAddress = addressIn(listed, "grok", "/grok_agent");
  out.grokAddressAlpha = grokAddress;
  out.cases["API-05d grok delegated (alpha → alpha)"] = await delegated(alpha, delegator.runId,
    { recipient_address: grokAddress, description: "Say hi." }, grokText, "grok delegated");

  // ---- beta B1: Antigravity forms and both restores
  const agyText = SHARED("Antigravity CLI");
  const betaCoordinator = await definition(beta, "Lead", { runtimeKind: AGY_REAL[0], llmModelIdentifier: AGY_REAL[1], llmConfig: null });
  out.cases["API-06a agy standalone first message (beta)"] = await standaloneFirstMessage(beta, betaAgyDef, AGY_REAL, agyText, "agy standalone");
  out.cases["API-06b agy GraphQL createAgentRun (beta)"] = await graphqlCreate(beta, betaAgyDef, AGY_REAL);
  out.cases["API-06c agy team member (beta)"] = await teamMember(beta, betaCoordinator, betaAgyDef, AGY_REAL, AGY_REAL, agyText, "agy");
  for (const [key, text, label] of [["agy", agyText, "API-06d agy restore of a stopped run (beta)"], ["grok", grokText, "API-05e grok restore of a stopped run (beta)"]]) {
    const runId = b0[key].runId;
    const channel = await socketOf(beta, "agent", runId, "CONNECTED");
    await wait(500);
    const sent = sendOn(channel, runId, "Say hi again.");
    const ack = await until(async () => channel.frames.find((f) => f.type === "AGENT_COMMAND_ACK" && f.payload?.message_id === sent.messageId),
      `${key} restore ack`, 180_000).catch(() => null);
    await wait(3_000);
    channel.socket.close();
    out.cases[label] = { runId, ack: ack?.payload ?? null, elapsedMs: ack ? ack.at - sent.sentAt : null, carriers: carriers(channel.frames, text),
      frameTypes: channel.frames.map((f) => [f.type, f.payload?.code ?? f.payload?.status ?? null]) };
  }

  // ---- pair alpha (asker) with beta (granter), then delegate from alpha to beta's agents (the peer forms)
  const granted = (await beta.gql("mutation($forNodeId:String!,$nameForAsker:String){createPairingGrant(relation:\"own\",forNodeId:$forNodeId,nameForAsker:$nameForAsker){grant addresses}}",
    { forNodeId: alpha.nodeId, nameForAsker: "alpha" })).createPairingGrant;
  const paired = (await alpha.gql("mutation($address:String!,$addresses:[String!],$grant:String,$nodeId:String,$name:String){pairWithNode(address:$address,addresses:$addresses,grant:$grant,nodeId:$nodeId,name:$name){state peer{nodeId name address paired relation}}}",
    { address: "http://ab22-api-beta:8000", addresses: granted.addresses, grant: granted.grant, nodeId: beta.nodeId, name: "beta" })).pairWithNode;
  out.pairing = paired;
  if (paired.state !== "paired") throw new Error(`pairing: ${JSON.stringify(paired)}`);
  const peerListing = await listAgents({ node: "beta" });
  out.listAvailableAgentsBeta = peerListing;
  const peerGrok = addressIn(peerListing, "grok", "/grok_agent");
  const peerAgy = addressIn(peerListing, "agy", "/agy_agent");
  out.peerAddresses = { peerGrok, peerAgy };
  out.cases["API-07a grok delegated to the peer (alpha → beta)"] = await delegated(alpha, delegator.runId,
    { node: "beta", recipient_address: peerGrok, description: "Say hi." }, grokText, "grok peer");
  const peerAgyName = (peerListing?.agents ?? []).find((a) => a.address === peerAgy)?.name ?? "Agy Agent";
  const expected07b = `The Agent ${peerAgyName} on node "beta" cannot run there: ${DETAIL("Antigravity CLI")}, and Model Routing is off on node "beta".`;
  out.cases["API-07b agy delegated to the peer (alpha → beta)"] = { expected: expected07b, ...await delegated(alpha, delegator.runId,
    { node: "beta", recipient_address: peerAgy, description: "Say hi." }, expected07b, "agy peer") };
  out.settingsAvailabilityBeta = (await beta.gql("query($k:String!){runtimeAvailability(runtimeKind:$k){runtimeKind enabled reason}}", { k: "antigravity_cli" })).runtimeAvailability;

  // ---- API-07c: same node. alpha's own Antigravity agent; alpha's agy turns signed out (real agy answers `models`)
  const alphaAgyDef = await definition(alpha, "Agy Agent", { runtimeKind: AGY_REAL[0], llmModelIdentifier: AGY_SCRIPTED[1], llmConfig: null });
  const localListing = await listAgents({});
  const localAgy = addressIn(localListing, "agy", "/agy_agent");
  const localAgyName = (localListing?.agents ?? []).find((a) => a.address === localAgy)?.name ?? "Agy Agent";
  out.availabilityAlphaBeforeFlag = (await alpha.gql("query($k:String!){runtimeAvailability(runtimeKind:$k){runtimeKind enabled reason}}", { k: "antigravity_cli" })).runtimeAvailability;
  docker("exec", "ab22-api-alpha", "touch", "/tmp/ab22-agy-signed-out");
  out.availabilityAlphaAfterFlag = (await alpha.gql("query($k:String!){runtimeAvailability(runtimeKind:$k){runtimeKind enabled reason}}", { k: "antigravity_cli" })).runtimeAvailability;
  const expected07c = `${localAgyName} can't be delegated to: ${DETAIL("Antigravity CLI")}.`;
  out.cases["API-07c agy delegated on the same node (alpha → alpha)"] = { expected: expected07c, address: localAgy, ...await delegated(alpha, delegator.runId,
    { recipient_address: localAgy, description: "Say hi." }, expected07c, "agy same node") };
  // exact text, not only containment
  for (const key of ["API-07b agy delegated to the peer (alpha → beta)", "API-07c agy delegated on the same node (alpha → alpha)"]) {
    const c = out.cases[key]; c.exact = c.result?.message === c.expected;
  }

  out.logsTail = { alpha: redact(docker("logs", "--tail", "60", "ab22-api-alpha").slice(-6000)), beta: redact(docker("logs", "--tail", "80", "ab22-api-beta").slice(-8000)) };
  out.grokSaidClause = Object.fromEntries(Object.entries(out.cases).filter(([k]) => k.startsWith("API-05")).map(([k, v]) => [k, JSON.stringify(v).includes("(Grok Build said: ")]));
  out.oldShortNames = /(?<![A-Za-z])(Grok|Antigravity) isn't signed in|Run `agy` to sign in/.test(JSON.stringify(out.cases));
  out.noUrl = Object.fromEntries(Object.entries(out.cases).map(([k, v]) => [k, !URL_PATTERN.test(JSON.stringify(v).replace(/http:\/\/127\.0\.0\.1:\d+/g, ""))]));
}

async function cleanup() {
  for (const name of ["ab22-api-alpha", "ab22-api-beta"]) { try { docker("rm", "-f", "-v", name); } catch { /* absent */ } }
  for (const name of ["ab22-api-alpha", "ab22-api-beta"].flatMap(volumesOf)) { try { docker("volume", "rm", name); } catch { /* absent */ } }
  try { docker("network", "rm", NET); } catch { /* absent */ }
  out.docker.after = { ps: docker("ps", "-a", "--format", "{{.Names}} {{.Image}} {{.Status}}"), volumes: docker("volume", "ls", "--format", "{{.Name}}") };
}

try {
  await main();
  out.result = "completed";
} catch (error) {
  out.result = "error";
  out.error = String(error?.stack ?? error);
  for (const name of ["ab22-api-alpha", "ab22-api-beta"]) { try { out.docker[`${name}-logs`] = redact(docker("logs", "--tail", "120", name).slice(-10000)); } catch { /* absent */ } }
} finally {
  await cleanup();
  fs.writeFileSync(path.join(evidenceDir, "API-05-07-container-probe.json"), redact(JSON.stringify(out, null, 2)));
  log("result", out.result, out.error ?? "");
}
