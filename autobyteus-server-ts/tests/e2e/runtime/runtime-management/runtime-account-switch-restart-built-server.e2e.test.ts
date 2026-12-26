/**
 * autobyteus-498 (AC-005, AC-014; TESTING.md rule 10): the server is restarted between a Switch and the next message, there
 * and back, for each runtime: what was chosen and which account began the conversation are read from disk. autobyteus-959
 * (REQ-005, AC-006): the server is restarted between a usage limit and the Switch, which still continues each run that
 * stopped at it: a single agent, a Team member (also of a Team whose coordinator never ran), a delegated run, an Org's Agent
 * and an Agent of a Team in the Org, whose Org is then open; one the person stopped before the restart stays stopped. The BUILT server
 * (`dist/app.js`) on its own data folder, stand-in vendor programs and synthetic sign-ins. It sends nothing outside the
 * machine: a check reads the vendors' newest versions from the Settings probe's stand-in, loaded into the server; Prisma's
 * own version check is off; the list of extensions is at a closed local port.
 * Prerequisite: pnpm -C autobyteus-server-ts build. From autobyteus-server-ts under TESTING.md's clean environment:
 * pnpm exec vitest run tests/e2e/runtime/runtime-management/runtime-account-switch-restart-built-server.e2e.test.ts --no-watch
 */
import "reflect-metadata";
import { randomUUID } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { Client, StreamableHTTPClientTransport } from "@modelcontextprotocol/client";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { removeOwnedTestRuntime, startBuiltTestServer, testRuntimeRoot } from "../../../../../test-support/live-e2e/test-runtime-bootstrap.mjs";
import { createGraphqlClient, fakeRuntimeState, prepareFakeRuntimes } from "../../helpers/agent-runtimes-e2e-harness.js";
import { waitConnected } from "../../helpers/agent-stream-frames.js";
import { until } from "../../helpers/agy-runtime-error-fixture.js";
import { runtimeAccountsClient } from "../../helpers/runtime-accounts-e2e-node.js";
import { sendE2eSendMessageCommand } from "../../helpers/websocket-command-helpers.js";

const fake = prepareFakeRuntimes({ label: "account-switch-restart", grokInstalled: true });
const states = fakeRuntimeState(fake.stateDir);
const runtimeRoot = path.join(testRuntimeRoot, `account-switch-restart-${process.pid}-${Date.now()}`);
// Antigravity keeps several accounts on macOS only (ASM-003).
const runtimes = [
  { cli: "codex", kind: "codex_app_server", model: "gpt-5.6-luna", turns: "turns.jsonl" },
  { cli: "claude", kind: "claude_agent_sdk", model: "claude-fake-sonnet", turns: "claude-turns.jsonl" },
  { cli: "grok", kind: "grok_build", model: "grok-4.7", turns: "turns.jsonl" },
  ...process.platform === "darwin" ? [{ cli: "agy", kind: "antigravity_cli", model: "gemini-3.8-flash-low", turns: "turns.jsonl" }] : [],
];
const vendorSources = pathToFileURL(path.resolve(import.meta.dirname, "../../../../../autobyteus-web/tests/e2e/fixtures/agent-runtimes-vendor-sources.mjs"));
const vendorAnswers = path.join(fake.root, "vendor-sources.json");
const newestVersion = "99.0.0";
type Turn = { account: string; threadId: string; text: unknown };
let server: Awaited<ReturnType<typeof startBuiltTestServer>> | undefined;
let node: ReturnType<typeof runtimeAccountsClient>;

const start = async () => {
  server = await startBuiltTestServer({ runtimeRoot, environment: {
    HOME: fake.root, PATH: fake.binDir + ":" + process.env.PATH, DISPLAY: ":42", CODEX_HOME: fake.root + "/codex",
    CLAUDE_CONFIG_DIR: process.env.CLAUDE_CONFIG_DIR, FAKE_RUNTIME_STATE_DIR: fake.stateDir,
    CODEX_APP_SERVER_COMMAND: process.env.CODEX_APP_SERVER_COMMAND, CLAUDE_CODE_EXECUTABLE_PATH: process.env.CLAUDE_CODE_EXECUTABLE_PATH,
    ANTIGRAVITY_CLI_COMMAND: process.env.ANTIGRAVITY_CLI_COMMAND, GROK_BUILD_COMMAND: process.env.GROK_BUILD_COMMAND,
    DEEPSEEK_HARNESS_COMMAND: fake.root + "/missing/dsh",
    NODE_OPTIONS: "--import " + vendorSources.href, FAKE_VENDOR_SOURCES_FILE: vendorAnswers,
    AUTOBYTEUS_EXTENSIONS_CATALOG_URL: "http://127.0.0.1:1/catalog.json",
  } });
  const credential = server.ownerCredential;
  const url = new URL(server.serverUrl);
  node = runtimeAccountsClient(fake, url, createGraphqlClient(url, (input, init) =>
    fetch(input, { ...init, headers: { ...init?.headers as Record<string, string>, authorization: "Bearer " + credential } })), runtimes.map(({ kind }) => kind));
};
const restart = async () => { await server!.stop(); server = undefined; await start(); };

beforeAll(async () => {
  for (const { cli } of runtimes) {
    states.set(cli + "-account", "signedIn");
    states.set(cli + "-turn", "complete");
  }
  states.set("codex-track-accounts", "yes");
  states.set("interactive", "yes");
  states.set("grok-latest", newestVersion); // Grok's own program answers it
  fs.writeFileSync(vendorAnswers, JSON.stringify({
    codex: { status: 200, body: "rust-v" + newestVersion }, claude: { status: 200, body: newestVersion },
    grok: { status: 200, body: newestVersion }, antigravity: { status: 200, body: JSON.stringify({ version: newestVersion }) },
  }));
  fs.mkdirSync(runtimeRoot, { recursive: true });
  fs.writeFileSync(path.join(runtimeRoot, ".env"), "ENABLE_UPDATE_CHECKS=false\n");
  await start();
}, 180_000);
afterAll(async () => {
  try { await server?.stop(); }
  finally {
    vi.unstubAllEnvs();
    await fake.dispose();
    await removeOwnedTestRuntime(runtimeRoot);
  }
}, 60_000);

it("each runtime's agent goes on after a restart: handed over once when the account changed, there and back; the same conversation when not", async () => {
  const records = (file: string) => (states.read(file) ?? "").split("\n").filter(Boolean).map((line) => JSON.parse(line) as Turn);
  const agents: Array<(typeof runtimes)[number] & { added: string; runId: string; threads: string[] }> = [];
  for (const runtime of runtimes) {
    const { runId, socket } = await node.singleAgent(runtime.kind, runtime.model);
    socket.terminate();
    agents.push({ ...runtime, added: "", runId, threads: [] });
  }

  /** One message to each agent, in a window opened for it: it arrives once, on the expected account, handed over or not. */
  const everyAgentHears = async (what: string, account: "own" | "added", handover: boolean) => {
    for (const agent of agents) {
      const words = agent.cli + " " + what;
      const window = await node.agentWindow(agent.runId);
      try {
        window.send(words);
        const heard = () => records(agent.turns).filter((turn) => JSON.stringify(turn.text).includes(words));
        await until(() => heard().length > 0, words + " arrives", 30_000);
        await until(() => window.frames.some((f) => f.type === "TURN_COMPLETED") && window.status() === "idle", words + " answered", 15_000);
        expect(heard(), words + " arrives once").toHaveLength(1);
        expect(heard()[0]!.account, words).toBe(account === "own" ? "default" : agent.added);
        expect(JSON.stringify(heard()[0]!.text).includes("runtime hand-over"), words + " handed over").toBe(handover);
        agent.threads.push(heard()[0]!.threadId);
      } finally { window.socket.terminate(); }
    }
  };
  const everyRuntimeUses = async (account: "own" | "added") => {
    await node.recheck(); // as opening the page does
    for (const { kind, added } of agents) {
      expect((await node.row(kind)).updates.latestVersion, kind + " read from the stand-in").toBe(newestVersion);
      expect(await node.actionsFor(kind)("use", account === "own" ? "default" : added)).toMatchObject({ code: null, agentsNotStopped: 0 });
    }
  };

  await everyAgentHears("first job", "own", false);
  for (const agent of agents) agent.added = await node.login(agent.kind);
  await everyRuntimeUses("added");
  await restart();
  for (const { kind, added } of agents) expect((await node.row(kind)).accounts.filter((one) => one.active).map((one) => one.id)).toEqual([added]);
  await everyAgentHears("second job", "added", true);
  await restart(); // nothing changed: the conversation is opened again
  await everyAgentHears("third job", "added", false);
  await everyRuntimeUses("own");
  await restart();
  await everyAgentHears("fourth job", "own", true);
  await everyAgentHears("fifth job", "own", false);

  for (const { cli, runId, threads } of agents) {
    const [first, second, third, fourth, fifth] = threads;
    expect([third, fifth], cli).toEqual([second, fourth]);
    expect(new Set([first, second, fourth]).size, cli + " never returns to an earlier conversation").toBe(3);
    const chat = await node.chatOf(runId);
    for (const what of ["first", "second", "third", "fourth", "fifth"]) expect(chat).toContain(`${cli} ${what} job`);
    expect(chat.split("account changed, so a new session continues")).toHaveLength(3);
  }
}, 300_000);

const created = async (query: string, variables: Record<string, unknown>) => {
  const answer = await node.client.post(query, variables);
  expect(answer.errors).toBeUndefined();
  return answer.data;
};

/** A Team of two, `/lead` its coordinator. */
const teamOfTwo = async (runtimeKind: string, llmModelIdentifier: string) => {
  const [lead, helper] = [await node.newDefinition("Lead"), await node.newDefinition("Helper")];
  const teamDefinitionId = (await created("mutation($input:CreateAgentTeamDefinitionInput!){createAgentTeamDefinition(input:$input){id}}", { input: {
    name: "Limited team", description: "Team", instructions: "Work.", coordinatorMemberName: "lead",
    nodes: [{ memberName: "lead", ref: lead, refScope: "SHARED" }, { memberName: "helper", ref: helper, refScope: "SHARED" }] } })).createAgentTeamDefinition.id;
  const launch = { runtimeKind, llmModelIdentifier, autoExecuteTools: true, workspaceRootPath: node.newFolder() };
  const made = (await created("mutation($input:CreateAgentTeamRunInput!){createAgentTeamRun(input:$input){success message teamRunId}}", { input: {
    teamDefinitionId, teamConfigs: [{ teamAddress: "/", ...launch }],
    memberConfigs: [{ memberAddress: "/lead", agentDefinitionId: lead, ...launch }, { memberAddress: "/helper", agentDefinitionId: helper, ...launch }] } })).createAgentTeamRun;
  const tree = (await created("query($id:String!){getTeamRunResumeConfig(teamRunId:$id){executionTree}}", { id: made.teamRunId })).getTeamRunResumeConfig.executionTree;
  const members = tree.root_team.members as { address: string; agent_run_id: string }[];
  return { teamRunId: made.teamRunId as string, idOf: (address: string) => members.find((one) => one.address === address)!.agent_run_id };
};

/** An Org with one Agent (`/direct`) and a Team (`/crew/lead`, `/crew/worker`). */
const orgWithTeam = async (runtimeKind: string, llmModelIdentifier: string) => {
  const agent = await node.newDefinition("Org agent");
  const team = (await created("mutation($input:CreateAgentTeamDefinitionInput!){createAgentTeamDefinition(input:$input){id}}", { input: {
    name: "Limited crew", description: "Team", instructions: "Work.", coordinatorMemberName: "lead",
    nodes: ["lead", "worker"].map((memberName) => ({ memberName, ref: agent, refScope: "SHARED" })) } })).createAgentTeamDefinition.id;
  const org = (await created("mutation($input:CreateAgentOrgDefinitionInput!){createAgentOrgDefinition(input:$input){id}}", { input: {
    name: "Limited org", description: "Org", instructions: "Work.", handoffs: [], members: [
      { memberName: "direct", ref: agent, refType: "AGENT", refScope: "SHARED" },
      { memberName: "crew", ref: team, refType: "AGENT_TEAM", refScope: "SHARED" }] } })).createAgentOrgDefinition.id;
  const made = (await created("mutation($input:CreateAgentOrgRunInput!){createAgentOrgRun(input:$input){success message agentOrgRunId}}", { input: {
    agentOrgDefinitionId: org, agentOverrides: [], rootConfiguration: { runtimeKind, llmModelIdentifier, llmConfig: null,
      autoExecuteTools: true, workspaceRootPath: node.newFolder() } } })).createAgentOrgRun;
  expect(made.success, made.message).toBe(true);
  type Node = { address: string; agentRunId?: string; members?: Node[] };
  const tree = (await created("query($id:String!){getAgentOrgRunConfig(orgRunId:$id){executionTree}}", { id: made.agentOrgRunId })).getAgentOrgRunConfig.executionTree;
  const agents = (tree.rootOrg.members as Node[]).flatMap((one) => one.members ?? [one]);
  return { orgRunId: made.agentOrgRunId as string, idOf: (address: string) => agents.find((one) => one.address === address)!.agentRunId! };
};

/** An agent with `delegate_task`, and the call its program makes on the node's tool server when it delegates. */
const delegator = async (runtimeKind: string, llmModelIdentifier: string) => {
  const definition = async (name: string, toolNames: string[]) => (await created(
    "mutation($input:CreateAgentDefinitionInput!){createAgentDefinition(input:$input){id}}", { input: { name, role: "assistant",
      instructions: "Help.", description: "Test", toolNames, defaultLaunchConfig: { runtimeKind, llmModelIdentifier, llmConfig: null } } })).createAgentDefinition.id as string;
  await definition("Delegated worker", []);
  const made = (await created("mutation($input:CreateAgentRunInput!){createAgentRun(input:$input){success message runId}}", { input: {
    agentDefinitionId: await definition("Planner", ["delegate_task"]), workspaceRootPath: node.newFolder(), runtimeKind,
    llmModelIdentifier, autoExecuteTools: true } })).createAgentRun;
  expect(made.runId, made.message).toBeTruthy();
  const window = await node.agentWindow(made.runId);
  let config: any;
  return {
    ...window, runId: made.runId as string,
    /** Its first turn, before another agent starts: its program's tool server is the one configured last then. */
    open: async (answered: () => boolean) => {
      window.send("planner opens");
      await until(answered, "the delegator answers", 30_000);
      config = JSON.parse((states.read("codex-thread-start-configs.jsonl") ?? "").split("\n").filter(Boolean).at(-1)!);
    },
    delegate: async (description: string) => {
      const client = new Client({ name: "account-switch-restart", version: "1.0.0" });
      await client.connect(new StreamableHTTPClientTransport(new URL(config.mcp_servers.autobyteus_agent_tools.url)));
      try {
        const reply = JSON.stringify(await client.callTool({ name: "delegate_task", arguments: { recipient_address: "/delegated_worker", description } }));
        const delegated = reply.match(/target_agent_run_id\\*"\s*:\s*\\*"([^"\\]+)/)?.[1];
        expect(delegated, reply).toBeTruthy();
        return delegated!;
      } finally { await client.close(); }
    },
  };
};

it("after a restart, a Switch still continues each run that had stopped at the usage limit, and none that the person had stopped", async () => {
  const [codex] = runtimes;
  // The case above added it already when the whole file runs.
  const listed = (await node.row(codex!.kind)).accounts.find((one: { id: string }) => one.id !== "default");
  const added: string = listed?.id ?? await node.login(codex!.kind);
  const turns = () => (states.read(codex!.turns) ?? "").split("\n").filter(Boolean).map((line) => JSON.parse(line) as Turn);
  const notices = () => turns().filter((turn) => JSON.stringify(turn.text).includes("[Platform notice — account change]"));
  const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

  const solo = await node.singleAgent(codex!.kind, codex!.model);
  const team = await teamOfTwo(codex!.kind, codex!.model);
  const org = await orgWithTeam(codex!.kind, codex!.model);
  const planner = await delegator(codex!.kind, codex!.model);
  /** A Team whose coordinator never ran, and a Team and an Org the person is going to stop. */
  const quiet = await teamOfTwo(codex!.kind, codex!.model);
  const stoppedTeam = await teamOfTwo(codex!.kind, codex!.model);
  const stoppedOrg = await orgWithTeam(codex!.kind, codex!.model);
  const teamWindow = await node.open("/ws/agent-team/" + team.teamRunId);
  const orgWindow = await node.open("/ws/agent-org/" + org.orgRunId);
  const quietWindow = await node.open("/ws/agent-team/" + quiet.teamRunId);
  const stoppedTeamWindow = await node.open("/ws/agent-team/" + stoppedTeam.teamRunId);
  const stoppedOrgWindow = await node.open("/ws/agent-org/" + stoppedOrg.orgRunId);
  for (const window of [teamWindow, orgWindow, quietWindow, stoppedTeamWindow, stoppedOrgWindow]) await waitConnected(window.frames);
  const toMember = (agentRunId: string, content: string, window = teamWindow) => sendE2eSendMessageCommand(window.socket, { agent_run_id: agentRunId, content });
  const toOrgAgent = (agentRunId: string, content: string, orgRunId = org.orgRunId, window = orgWindow) => sendE2eSendMessageCommand(window.socket,
    { root_subject_kind: "agent_org", root_run_id: orgRunId, target_agent_run_id: agentRunId, command_id: "e2e-" + randomUUID(), content });
  /** The message's turn starts and then fails at the account's usage limit, as the run's own window shows it. */
  const atLimit = async (what: string, sendIt: () => void, failed: () => boolean) => {
    states.set("release-limit", "");
    sendIt();
    await until(() => turns().some((turn) => JSON.stringify(turn.text).includes(what)), what + " is in its turn", 30_000);
    states.set("release-limit", "complete");
    await until(failed, what + " fails at the limit", 30_000);
  };
  const statusIn = (frames: typeof orgWindow.frames, agentRunId: string) => () => JSON.stringify(frames.filter((frame) =>
    JSON.stringify(frame).includes(agentRunId) && JSON.stringify(frame).includes("AGENT_STATUS")).at(-1) ?? null).includes('"error"');

  await planner.open(() => turns().some((turn) => JSON.stringify(turn.text).includes("planner opens")));
  // The coordinator has worked, as in an ordinary Team run, so the restart brings the Team back.
  toMember(team.idOf("/lead"), "lead opens");
  await until(() => turns().some((turn) => JSON.stringify(turn.text).includes("lead opens")), "the coordinator answers", 30_000);
  states.set("codex-turn", "holdLimit");
  states.set("release-limit", "");
  const delegated = await planner.delegate("limit delegated");
  await until(() => turns().some((turn) => JSON.stringify(turn.text).includes("limit delegated")), "the delegated run is in its turn", 30_000);
  states.set("release-limit", "complete");
  await until(() => server!.output().includes(`Usage limit reached by agent run '${delegated}'`), "the delegated run fails at the limit", 30_000);
  await atLimit("limit solo", () => solo.send("limit solo"), () => solo.frames.some((frame) => frame.type === "TURN_FAILED"));
  await atLimit("limit member", () => toMember(team.idOf("/helper"), "limit member"),
    statusIn(teamWindow.frames, team.idOf("/helper")));
  await atLimit("limit direct", () => toOrgAgent(org.idOf("/direct"), "limit direct"),
    statusIn(orgWindow.frames, org.idOf("/direct")));
  await atLimit("limit worker", () => toOrgAgent(org.idOf("/crew/worker"), "limit worker"),
    statusIn(orgWindow.frames, org.idOf("/crew/worker")));
  await atLimit("limit quiet", () => toMember(quiet.idOf("/helper"), "limit quiet", quietWindow),
    statusIn(quietWindow.frames, quiet.idOf("/helper")));
  await atLimit("limit stopped member", () => toMember(stoppedTeam.idOf("/helper"), "limit stopped member", stoppedTeamWindow),
    statusIn(stoppedTeamWindow.frames, stoppedTeam.idOf("/helper")));
  await atLimit("limit stopped org", () => toOrgAgent(stoppedOrg.idOf("/direct"), "limit stopped org", stoppedOrg.orgRunId, stoppedOrgWindow),
    statusIn(stoppedOrgWindow.frames, stoppedOrg.idOf("/direct")));
  states.set("codex-turn", "complete");
  states.set("release-limit", "");
  // The person stops one member of a Team, and a whole Org, before the restart.
  expect((await created("mutation($teamRunId:String!,$memberRunId:String!){stopTeamRunMember(teamRunId:$teamRunId,memberRunId:$memberRunId){success message}}",
    { teamRunId: stoppedTeam.teamRunId, memberRunId: stoppedTeam.idOf("/helper") })).stopTeamRunMember).toMatchObject({ success: true });
  expect((await created("mutation($id:String!){terminateAgentOrgRun(agentOrgRunId:$id){success message}}", { id: stoppedOrg.orgRunId }))
    .terminateAgentOrgRun).toMatchObject({ success: true });
  for (const window of [solo, teamWindow, orgWindow, planner, quietWindow, stoppedTeamWindow, stoppedOrgWindow]) window.socket.terminate();
  expect(notices()).toHaveLength(0);

  await restart();
  // The runs a person had running are brought back, idle; then the person's app shows them again.
  await until(() => server!.output().includes("Running runs after the restart:"), "the running runs are brought back", 30_000);
  const reopened = [await node.agentWindow(solo.runId), await node.open("/ws/agent-team/" + team.teamRunId), await node.open("/ws/agent-org/" + org.orgRunId)];
  await node.recheck();
  expect(await node.actionsFor(codex!.kind)("use", added)).toMatchObject({ code: null, agentsNotStopped: 0 });
  await until(() => notices().length >= 6, "all six continue", 30_000).catch(() => undefined);
  await pause(2_000);
  /** Whether the node shows an Org as running: its agents' work is seen, and its Stop reaches it. */
  const isOpen = async (orgRunId: string) => (await created("query($id:String!){getAgentOrgRunConfig(orgRunId:$id){isActive}}", { id: orgRunId })).getAgentOrgRunConfig.isActive as boolean;
  const openOrgs = { continued: await isOpen(org.orgRunId), stopped: await isOpen(stoppedOrg.orgRunId) };

  reopened.forEach(({ socket }) => socket.terminate());
  /** A run's own notice names its own work journal; a Team member's also names the runs its Team delegated. */
  const continued = (agentRunId: string) => notices().filter((turn) => JSON.stringify(turn.text).includes(`/${agentRunId}/work_journal/`)).length;
  const serverSaid = server!.output().split("\n").filter((line) => /Running runs? |Account change/.test(line)).join("\n");
  expect({
    "single agent": continued(solo.runId),
    "Team member": continued(team.idOf("/helper")),
    "delegated run": continued(delegated),
    "Org agent": continued(org.idOf("/direct")),
    "Org Team member": continued(org.idOf("/crew/worker")),
    "member of a Team whose coordinator never ran": continued(quiet.idOf("/helper")),
    "member the person stopped": continued(stoppedTeam.idOf("/helper")),
    "agent of an Org the person stopped": continued(stoppedOrg.idOf("/direct")),
  }, serverSaid).toEqual({ "single agent": 1, "Team member": 1, "delegated run": 1, "Org agent": 1, "Org Team member": 1,
    "member of a Team whose coordinator never ran": 1, "member the person stopped": 0, "agent of an Org the person stopped": 0 });
  expect(openOrgs).toEqual({ continued: true, stopped: false });
  expect(notices().map((turn) => turn.account)).toEqual(Array(6).fill(added));
}, 300_000);
