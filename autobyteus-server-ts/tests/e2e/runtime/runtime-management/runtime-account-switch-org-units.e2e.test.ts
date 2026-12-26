/**
 * autobyteus-498: an Org's units at a Switch (AC-005, AC-006): an Agent directly in the Org and an Agent of a Team in it, each
 * stopped by its own unit while the Org stays open; after a usage limit they are continued, not those of an Org the person
 * stopped (autobyteus-959). A real HTTP node with stand-in vendor programs and synthetic sign-ins.
 * From autobyteus-server-ts under TESTING.md's clean environment:
 * pnpm exec vitest run tests/e2e/runtime/runtime-management/runtime-account-switch-org-units.e2e.test.ts --no-watch
 */
import "reflect-metadata";
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { AgentRunManager } from "../../../../src/agent-execution/services/agent-run-manager.js";
import { fakeRuntimeState } from "../../helpers/agent-runtimes-e2e-harness.js";
import { until } from "../../helpers/agy-runtime-error-fixture.js";
import { startRuntimeAccountsNode, type RuntimeAccountsNode } from "../../helpers/runtime-accounts-e2e-node.js";

const fake = await vi.hoisted(async () => {
  const { prepareFakeRuntimes } = await import("../../helpers/agent-runtimes-e2e-harness.js");
  const runtime = prepareFakeRuntimes({ label: "account-switch-org", grokInstalled: true });
  vi.stubEnv("DISPLAY", ":42");
  vi.stubEnv("HOME", runtime.root);
  vi.stubEnv("CODEX_HOME", runtime.root + "/codex");
  vi.stubEnv("DEEPSEEK_HARNESS_COMMAND", runtime.root + "/missing/dsh");
  vi.stubEnv("PATH", runtime.binDir + ":" + process.env.PATH);
  return runtime;
});
const states = fakeRuntimeState(fake.stateDir);
// Antigravity keeps several accounts on macOS only (ASM-003).
const runtimes = [
  { cli: "codex", kind: "codex_app_server", model: "gpt-5.6-luna", turns: "turns.jsonl" },
  { cli: "claude", kind: "claude_agent_sdk", model: "claude-fake-sonnet", turns: "claude-turns.jsonl" },
  { cli: "grok", kind: "grok_build", model: "grok-4.7", turns: "turns.jsonl" },
  ...process.platform === "darwin" ? [{ cli: "agy", kind: "antigravity_cli", model: "gemini-3.8-flash-low", turns: "turns.jsonl" }] : [],
];
let node: RuntimeAccountsNode;

beforeAll(async () => {
  for (const { cli } of runtimes) {
    states.set(cli + "-account", "signedIn");
    states.set(cli + "-turn", "complete");
  }
  states.set("codex-track-accounts", "yes");
  node = await startRuntimeAccountsNode(fake, runtimes.map(({ kind }) => kind));
}, 120_000);

afterAll(async () => {
  try { await node?.close(); }
  finally {
    vi.unstubAllEnvs();
    await fake.dispose();
  }
}, 60_000);

const gql = async (query: string, variables: Record<string, unknown>) => {
  const answer = await node.client.post(query, variables);
  expect(answer.errors).toBeUndefined();
  return answer.data;
};

/** An Org with one Agent (`/direct`) and a Team (`/crew/lead`, `/crew/worker`), open in one window. */
const openOrg = async (runtimeKind: string, llmModelIdentifier: string) => {
  const agent = await node.newDefinition("Org agent");
  const team = (await gql("mutation($input:CreateAgentTeamDefinitionInput!){createAgentTeamDefinition(input:$input){id}}", { input: {
    name: "Crew", description: "Team", instructions: "Work.", coordinatorMemberName: "lead",
    nodes: ["lead", "worker"].map((memberName) => ({ memberName, ref: agent, refScope: "SHARED" })) } })).createAgentTeamDefinition.id;
  const org = (await gql("mutation($input:CreateAgentOrgDefinitionInput!){createAgentOrgDefinition(input:$input){id}}", { input: {
    name: "Org", description: "Org", instructions: "Work.", handoffs: [], members: [
      { memberName: "direct", ref: agent, refType: "AGENT", refScope: "SHARED" },
      { memberName: "crew", ref: team, refType: "AGENT_TEAM", refScope: "SHARED" }] } })).createAgentOrgDefinition.id;
  const made = (await gql("mutation($input:CreateAgentOrgRunInput!){createAgentOrgRun(input:$input){success message agentOrgRunId}}", { input: {
    agentOrgDefinitionId: org, agentOverrides: [], rootConfiguration: { runtimeKind, llmModelIdentifier,
      llmConfig: null, autoExecuteTools: true, workspaceRootPath: node.newFolder() } } })).createAgentOrgRun;
  expect(made.success, made.message).toBe(true);
  const orgRunId = made.agentOrgRunId as string;
  type Node = { address: string; agentRunId?: string; members?: Node[] };
  const tree = (await gql("query($id:String!){getAgentOrgRunConfig(orgRunId:$id){executionTree}}", { id: orgRunId })).getAgentOrgRunConfig.executionTree;
  const agents = (tree.rootOrg.members as Node[]).flatMap((one) => one.members ?? [one]);
  const idOf = (address: string) => agents.find((one) => one.address === address)!.agentRunId!;
  return orgWindow(orgRunId, agents, idOf);
};

/** A window on an Org run and what a person does in it. */
const orgWindow = async (orgRunId: string, agents: readonly { agentRunId?: string }[], idOf: (address: string) => string) => {
  const { socket, frames } = await node.open("/ws/agent-org/" + orgRunId);
  return {
    orgRunId, socket, frames, idOf,
    /** Another window on the same Org, as one opened later. */
    reopen: () => orgWindow(orgRunId, agents, idOf),
    /** Whether the node shows the Org as running. */
    isOpen: async () => (await gql("query($id:String!){getAgentOrgRunConfig(orgRunId:$id){isActive}}", { id: orgRunId })).getAgentOrgRunConfig.isActive as boolean,
    liveAgents: () => AgentRunManager.getInstance().listActiveRuns().filter((id) => agents.some((one) => one.agentRunId === id)),
    /** The status the Org's window shows for one of its agents. */
    statusOf: (address: string) => frames.map((frame) => frame.payload.event)
      .filter((event) => event?.agent_run_id === idOf(address) && event.message?.type === "AGENT_STATUS").at(-1)?.message.payload.status,
    send: (address: string, content: string) => {
      const id = "e2e-" + randomUUID();
      socket.send(JSON.stringify({ type: "SEND_MESSAGE", payload: { root_subject_kind: "agent_org", root_run_id: orgRunId,
        target_agent_run_id: idOf(address), command_id: id, content, context_file_paths: [], image_urls: [], message_id: id,
        dedupe_key: "agent_run_input:e2e:" + id } }));
    },
    refused: () => frames.filter((f) => f.type === "ERROR" || (f.type === "AGENT_COMMAND_ACK" && f.payload.state !== "accepted")),
    stop: () => gql("mutation($id:String!){terminateAgentOrgRun(agentOrgRunId:$id){success message}}", { id: orgRunId }),
  };
};

type Turn = { account: string; threadId: string; text: unknown };
const records = (file: string) => (states.read(file) ?? "").split("\n").filter(Boolean).map((line) => JSON.parse(line) as Turn);

it.each(runtimes)("$cli: an Org stays open while its Agent and its Team's Agent are stopped; the working one continues by itself, the idle one at its next message, there and back", async ({ cli, kind, model, turns }) => {
  const action = node.actionsFor(kind);
  const added = await node.login(kind);
  const org = await openOrg(kind, model);
  const reopenedBefore = records("resumes.jsonl").length;
  const turnsWith = (words: string) => records(turns).filter((turn) => JSON.stringify(turn.text).includes(words));
  /** The first line of the message by which the platform continues a run it stopped (autobyteus-959). */
  const notices = () => turnsWith("[Platform notice — account change]");
  /** The one agent that was working is continued, once, on this account and told of the work journal. */
  const continuedOnce = async (before: number, account: string) => {
    await until(() => notices().length > before, cli + " is continued", 30_000);
    await new Promise((resolve) => setTimeout(resolve, 300));
    const [turn, ...again] = notices().slice(before);
    expect(again, "continued once").toEqual([]);
    expect(turn!.account).toBe(account);
    expect(JSON.stringify(turn!.text)).toContain("runtime hand-over");
    return turn!.threadId;
  };
  const say = async (address: string, what: string, account: string, handover: boolean, status = "idle") => {
    const words = cli + " " + what; // the runtimes share one record
    org.send(address, words);
    await until(() => turnsWith(words).length > 0, words, 20_000);
    await until(() => org.statusOf(address) === status, words + ": " + status, 15_000);
    const [turn, ...again] = turnsWith(words);
    expect(again, words + " arrives once").toEqual([]);
    expect(turn!.account, words).toBe(account);
    expect(JSON.stringify(turn!.text).includes("runtime hand-over"), words + " is handed over").toBe(handover);
    return turn!.threadId;
  };
  try {
    const first = { direct: await say("/direct", "direct one", "default", false), worker: await say("/crew/worker", "worker one", "default", false) };
    states.set(cli + "-turn", "inProgress");
    await say("/direct", "direct works", "default", false, "running");
    expect(org.liveAgents().sort()).toEqual([org.idOf("/direct"), org.idOf("/crew/worker")].sort());

    // The Team's lead was never started: a Switch doesn't touch it.
    states.set(cli + "-turn", "complete"); // the turns after this one end at once
    let before = notices().length;
    expect(await action("use", added)).toMatchObject({ code: null, agentsNotStopped: 0 });
    const directGoesOn = await continuedOnce(before, added);
    await until(() => org.statusOf("/direct") === "idle" && org.statusOf("/crew/worker") === "offline", "the working one goes on");
    expect(org.liveAgents()).toEqual([org.idOf("/direct")]);
    const second = { direct: await say("/direct", "direct two", added, false), worker: await say("/crew/worker", "worker two", added, true) };
    expect(second.direct).toBe(directGoesOn);
    expect(await say("/direct", "direct three", added, false)).toBe(second.direct);
    await say("/crew/lead", "lead one", added, false);

    states.set(cli + "-turn", "inProgress");
    await say("/crew/worker", "worker works", added, false, "running");
    states.set(cli + "-turn", "complete");
    before = notices().length;
    expect(await action("use", "default")).toMatchObject({ code: null, agentsNotStopped: 0 });
    const workerGoesOn = await continuedOnce(before, "default");
    await until(() => org.statusOf("/crew/worker") === "idle", "the working member goes on");
    expect(org.liveAgents()).toEqual([org.idOf("/crew/worker")]);
    const third = { direct: await say("/direct", "direct four", "default", true), worker: await say("/crew/worker", "worker three", "default", false) };
    expect(third.worker).toBe(workerGoesOn);
    expect(await say("/crew/worker", "worker four", "default", false)).toBe(third.worker);
    await say("/crew/lead", "lead two", "default", true);

    expect(new Set([first, second, third].flatMap(({ direct, worker }) => [direct, worker])).size).toBe(6);
    expect(records("resumes.jsonl").slice(reopenedBefore)).toEqual([]);
    expect(org.refused()).toEqual([]);
    expect((await action("remove", added)).code).toBeNull();
  } finally {
    states.set(cli + "-turn", "complete");
    org.socket.terminate();
    await org.stop();
  }
}, 120_000);

it("an Org's Agent and its Team's Agent that stopped at the usage limit of the account that was left continue, once", async () => {
  const [codex] = runtimes;
  const { cli, kind, model, turns } = codex!;
  const action = node.actionsFor(kind);
  const added = await node.login(kind);
  const org = await openOrg(kind, model);
  const notices = () => records(turns).filter((turn) => JSON.stringify(turn.text).includes("[Platform notice — account change]"));
  const before = notices().length;
  /** The program's turn for this message fails at the usage limit: it is released once for each. */
  const atLimit = async (address: string) => {
    states.set("release-limit", "");
    org.send(address, "limit at " + address);
    await until(() => records(turns).some((turn) => JSON.stringify(turn.text).includes("limit at " + address)), address + " is in its turn", 20_000);
    states.set("release-limit", "complete");
    await until(() => org.statusOf(address) === "error", address + " fails at the limit", 20_000);
  };
  try {
    states.set(cli + "-turn", "holdLimit");
    await atLimit("/direct");
    await atLimit("/crew/worker");
    states.set(cli + "-turn", "complete");
    states.set("release-limit", "");
    expect(notices()).toHaveLength(before);

    expect(await action("use", added)).toMatchObject({ code: null, agentsNotStopped: 0 });
    await until(() => notices().length >= before + 2, "both continue", 30_000);
    await new Promise((resolve) => setTimeout(resolve, 500));
    const continued = notices().slice(before);
    expect(continued.map((turn) => turn.account)).toEqual([added, added]);
    for (const address of ["/direct", "/crew/worker"]) {
      const own = continued.filter((turn) => JSON.stringify(turn.text).includes(`/${org.idOf(address)}/work_journal/`));
      expect(own, address + " continues once").toHaveLength(1);
      expect(JSON.stringify(own[0]!.text)).toContain("runtime hand-over");
      expect(JSON.stringify(own[0]!.text)).toContain("Your previous turn did not finish");
    }
    await until(() => org.statusOf("/direct") === "idle" && org.statusOf("/crew/worker") === "idle", "both go on", 20_000);
    expect(org.liveAgents().sort()).toEqual([org.idOf("/direct"), org.idOf("/crew/worker")].sort()); // nobody else is woken
    expect((await action("use", "default")).code).toBeNull();
    await new Promise((resolve) => setTimeout(resolve, 600));
    expect(notices()).toHaveLength(before + 2); // each failure was continued once
    expect((await action("remove", added)).code).toBeNull();
  } finally {
    states.set("release-limit", "");
    states.set(cli + "-turn", "complete");
    org.socket.terminate();
    await org.stop();
  }
}, 120_000);

it("an Org the person stopped and uses again keeps its stopped agent stopped; an Org that stays stopped is not opened (autobyteus-959)", async () => {
  const [codex] = runtimes;
  const { cli, kind, model, turns } = codex!;
  const action = node.actionsFor(kind);
  const added = await node.login(kind);
  const used = await openOrg(kind, model);
  const closed = await openOrg(kind, model);
  const control = await node.singleAgent(kind, model);
  const turnsWith = (words: string) => records(turns).filter((turn) => JSON.stringify(turn.text).includes(words));
  const notices = () => turnsWith("[Platform notice — account change]");
  const before = notices().length;
  const atLimit = async (words: string, send: () => void, failed: () => boolean) => {
    states.set("release-limit", "");
    send();
    await until(() => turnsWith(words).length > 0, words + " is in its turn", 20_000);
    states.set("release-limit", "complete");
    await until(failed, words + " fails at the limit", 20_000);
  };
  let again: Awaited<ReturnType<typeof openOrg>> | null = null;
  try {
    states.set(cli + "-turn", "holdLimit");
    await atLimit("limit in the used Org", () => used.send("/crew/worker", "limit in the used Org"), () => used.statusOf("/crew/worker") === "error");
    await atLimit("limit in the closed Org", () => closed.send("/direct", "limit in the closed Org"), () => closed.statusOf("/direct") === "error");
    await atLimit("limit of the control", () => control.send("limit of the control"), () => control.frames.some((f) => f.type === "TURN_FAILED"));
    states.set(cli + "-turn", "complete");
    states.set("release-limit", "");

    await used.stop();
    await closed.stop();
    again = await used.reopen();
    again.send("/direct", "the Org is used again"); // another of its agents: the Org is open again
    await until(() => turnsWith("the Org is used again").length === 1 && again!.statusOf("/direct") === "idle", "the Org is used again", 20_000);

    expect(await action("use", added)).toMatchObject({ code: null, agentsNotStopped: 0 });
    await until(() => notices().length > before, "the agent nobody stopped continues", 30_000);
    await new Promise((resolve) => setTimeout(resolve, 1_500));
    expect(notices()).toHaveLength(before + 1);
    expect(JSON.stringify(notices().at(-1)!.text)).toContain(`/${control.runId}/work_journal/`);
    expect(again.liveAgents()).toEqual([]);
    expect(closed.liveAgents()).toEqual([]);
    expect(await closed.isOpen()).toBe(false);

    // His message still starts the agent his Stop ended.
    again.send("/crew/worker", "go on after the Org's stop");
    await until(() => turnsWith("go on after the Org's stop").length === 1, "the stopped agent goes on at his message", 20_000);
    expect(turnsWith("go on after the Org's stop")[0]!.account).toBe(added);
    await until(() => again!.statusOf("/crew/worker") === "idle", "it answered", 20_000);
    expect((await action("use", "default")).code).toBeNull();
    expect((await action("remove", added)).code).toBeNull();
  } finally {
    states.set("release-limit", "");
    states.set(cli + "-turn", "complete");
    used.socket.terminate(); closed.socket.terminate(); again?.socket.terminate(); control.socket.terminate();
    await used.stop(); await closed.stop(); await control.stop();
  }
}, 120_000);
