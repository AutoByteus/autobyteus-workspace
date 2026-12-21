/**
 * autobyteus-498: what happens to an ordinary agent and a Team member when the account of their runtime changes. A real HTTP
 * node with stand-in vendor programs and synthetic sign-ins. From autobyteus-server-ts under TESTING.md's clean environment:
 * pnpm exec vitest run tests/e2e/runtime/runtime-management/runtime-account-switch-agents.e2e.test.ts --no-watch
 */
import "reflect-metadata";
import fs from "node:fs";
import path from "node:path";
import WebSocket from "ws";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { getActiveCollaborationRootDirectory } from "../../../../src/agent-collaboration/execution/services/active-collaboration-root-directory.js";
import { AgentRunManager } from "../../../../src/agent-execution/services/agent-run-manager.js";
import { agentStreamFramesOf, waitConnected, type AgentStreamFrame } from "../../helpers/agent-stream-frames.js";
import { fakeRuntimeState } from "../../helpers/agent-runtimes-e2e-harness.js";
import { until } from "../../helpers/agy-runtime-error-fixture.js";
import { startRuntimeAccountsNode, type RuntimeAccountsNode } from "../../helpers/runtime-accounts-e2e-node.js";
import { sendE2eSendMessageCommand } from "../../helpers/websocket-command-helpers.js";

const fake = await vi.hoisted(async () => {
  const { prepareFakeRuntimes } = await import("../../helpers/agent-runtimes-e2e-harness.js");
  const runtime = prepareFakeRuntimes({ label: "account-switch-agents", grokInstalled: true });
  vi.stubEnv("DISPLAY", ":42");
  vi.stubEnv("HOME", runtime.root);
  vi.stubEnv("CODEX_HOME", runtime.root + "/codex");
  vi.stubEnv("DEEPSEEK_HARNESS_COMMAND", runtime.root + "/missing/dsh");
  vi.stubEnv("PATH", runtime.binDir + ":" + process.env.PATH);
  return runtime;
});
const states = fakeRuntimeState(fake.stateDir);
const CODEX = "codex_app_server";
const CLAUDE = "claude_agent_sdk";
const HANDOVER = "runtime hand-over";
const MARKER = "account changed, so a new session continues";
let node: RuntimeAccountsNode;

beforeAll(async () => {
  for (const cli of ["codex", "claude", "grok", "agy"]) states.set(cli + "-account", "signedIn");
  states.set("codex-track-accounts", "yes");
  node = await startRuntimeAccountsNode(fake, [CODEX, CLAUDE]);
}, 120_000);

afterAll(async () => {
  try { await node?.close(); }
  finally {
    vi.unstubAllEnvs();
    await fake.dispose();
  }
}, 60_000);

type Turn = { account: string; threadId?: string; text: unknown };
const jsonl = (file: string): any[] => (states.read(file) ?? "").split("\n").filter(Boolean).map((line) => JSON.parse(line));
const textOf = (turn: Turn) => JSON.stringify(turn.text);
/** The turns the vendor's programs were given with this text. */
const turnsWith = (word: string, file = "turns.jsonl"): Turn[] => jsonl(file).filter((turn) => textOf(turn).includes(word));
const activeRuns = () => AgentRunManager.getInstance().listActiveRuns();
/** What the person sees go wrong: a failure in the conversation, or a message that wasn't accepted, with its reason. */
const problems = (frames: AgentStreamFrame[]) => frames.filter((f) => /ERROR|FAILED|REJECT/.test(f.type) || f.payload.accepted === false);
const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** The program's start of a conversation, held open so that something can happen while the agent is starting. */
const starts = () => jsonl("starts.jsonl") as { account: string }[];
const holdStart = () => { states.set("release-start", "wait"); states.set("codex-start", "hold"); };
const releaseStart = () => { states.set("codex-start", ""); states.set("release-start", "complete"); };
const startEntered = (before: number) => until(() => starts().length > before, "the program entered its start", 15_000);
/** The program's answer to an interrupt, held back. */
const holdInterrupt = () => {
  fs.rmSync(path.join(fake.stateDir, "interrupt-held"), { force: true });
  states.set("codex-interrupt", "hold");
};
const releaseInterrupt = () => states.set("codex-interrupt", "");

/** The message reached the program once, on this account; told of the work journal when its conversation is a new one. */
const arrivedOnce = async (word: string, account: string, handover: boolean) => {
  await until(() => turnsWith(word).length > 0, word, 15_000);
  await pause(300); // a second delivery would follow at once
  const seen = turnsWith(word);
  expect(seen.map((turn) => turn.account), word).toEqual([account]);
  expect(textOf(seen[0]!).includes(HANDOVER), word + " is handed over").toBe(handover);
};

let count = 0;
const newDefinition = async (name: string) => (await node.client.post(
  "mutation($input:CreateAgentDefinitionInput!){createAgentDefinition(input:$input){id}}",
  { input: { name, role: "assistant", instructions: "Help.", description: "Test", toolNames: [] } })).data.createAgentDefinition.id as string;
const newFolder = () => { const folder = path.join(fake.root, "workspace-" + ++count); fs.mkdirSync(folder); return folder; };
const open = async (route: string) => {
  const socket = new WebSocket(node.socketUrl(route));
  const frames: AgentStreamFrame[] = [];
  socket.on("message", (data) => frames.push(...agentStreamFramesOf(JSON.parse(String(data)))));
  await waitConnected(frames);
  return { socket, frames };
};

const singleAgent = async (runtimeKind = CODEX, llmModelIdentifier = "gpt-5.6-luna") => {
  const workspaceRootPath = newFolder();
  const made = await node.client.post("mutation($input:CreateAgentRunInput!){createAgentRun(input:$input){success message runId}}", { input: {
    agentDefinitionId: await newDefinition("Solo " + count), workspaceRootPath, runtimeKind, llmModelIdentifier, autoExecuteTools: true } });
  const runId = made.data.createAgentRun.runId as string;
  expect(runId, made.data.createAgentRun.message).toBeTruthy();
  const { socket, frames } = await open("/ws/agent/" + runId);
  return {
    runId, socket, frames,
    send: (content: string) => sendE2eSendMessageCommand(socket, { agent_run_id: runId, content }),
    status: () => frames.filter((f) => f.type === "AGENT_STATUS").at(-1)?.payload.status,
    isLive: () => activeRuns().includes(runId),
    chat: async () => JSON.stringify((await node.client.post("query($id:String!){agentRunHistoryPage(agentRunId:$id){frames}}", { id: runId })).data.agentRunHistoryPage.frames),
    stop: async () => (await node.client.post("mutation($id:String!){terminateAgentRun(agentRunId:$id){success message}}", { id: runId })).data.terminateAgentRun,
  };
};

const team = async () => {
  const workspaceRootPath = newFolder();
  const [lead, helper] = [await newDefinition("Lead " + count), await newDefinition("Helper " + count)];
  const definition = await node.client.post("mutation($input:CreateAgentTeamDefinitionInput!){createAgentTeamDefinition(input:$input){id}}", { input: {
    name: "Team " + count, description: "Team", instructions: "Work.", coordinatorMemberName: "lead",
    nodes: [{ memberName: "lead", ref: lead, refScope: "SHARED" }, { memberName: "helper", ref: helper, refScope: "SHARED" }] } });
  expect(definition.errors).toBeUndefined();
  const launch = { runtimeKind: CODEX, llmModelIdentifier: "gpt-5.6-luna", autoExecuteTools: true, workspaceRootPath };
  const made = await node.client.post("mutation($input:CreateAgentTeamRunInput!){createAgentTeamRun(input:$input){success message teamRunId}}", { input: {
    teamDefinitionId: definition.data.createAgentTeamDefinition.id, teamConfigs: [{ teamAddress: "/", ...launch }],
    memberConfigs: [{ memberAddress: "/lead", agentDefinitionId: lead, ...launch }, { memberAddress: "/helper", agentDefinitionId: helper, ...launch }] } });
  expect(made.errors).toBeUndefined();
  const teamRunId = made.data.createAgentTeamRun.teamRunId as string;
  const treeFile = fs.readdirSync(fake.dataDir, { recursive: true, encoding: "utf8" })
    .find((file) => file.endsWith("team_run_execution_tree.json") && file.includes(teamRunId))!;
  const members = JSON.parse(fs.readFileSync(path.join(fake.dataDir, treeFile), "utf8")).rootTeam.members as { address: string; agentRunId: string }[];
  const idOf = (address: string) => members.find((member) => member.address === address)!.agentRunId;
  const { socket, frames } = await open("/ws/agent-team/" + teamRunId);
  return {
    teamRunId, socket, frames, idOf,
    send: (address: string, content: string) => sendE2eSendMessageCommand(socket, { agent_run_id: idOf(address), content }),
    framesOf: (address: string) => frames.filter((frame) => JSON.stringify(frame).includes(idOf(address))),
    liveMembers: () => activeRuns().filter((id) => members.some((member) => member.agentRunId === id)),
    stop: () => node.client.post("mutation($id:String!){terminateAgentTeamRun(teamRunId:$id){success}}", { id: teamRunId }),
  };
};

/** Runs a case with one more Codex account, and puts the node back afterwards. `turn`: what a turn of the program does. */
const withSecondAccount = async (turn: "complete" | "inProgress", work: (id: string, action: ReturnType<RuntimeAccountsNode["actionsFor"]>) => Promise<void>, kind = CODEX) => {
  const action = node.actionsFor(kind);
  states.set("codex-turn", turn);
  const id = await node.login(kind);
  try { await work(id, action); }
  finally {
    releaseStart(); releaseInterrupt();
    states.set("codex-turn", "complete");
    await action("use", "default");
    const listed = (await node.row(kind)).accounts.some((account) => account.id === id);
    if (listed) expect((await action("remove", id)).code).toBeNull();
    fs.rmSync(path.join(fake.stateDir, "resumes.jsonl"), { force: true });
  }
};

describe("agents at a Switch", () => {
  it("stops an idle and a working agent; each continues from the work journal in a new conversation, and its chat stays whole", () =>
    withSecondAccount("complete", async (id, action) => {
      const agent = await singleAgent();
      const idle = (what: string) => until(() => agent.status() === "idle", what);
      try {
        agent.send("Find my parcel"); await arrivedOnce("Find my parcel", "default", false); await idle("idle on the first account");
        expect(await action("use", id)).toMatchObject({ code: null, workingAgentsStopped: 0, agentsNotStopped: 0 });
        expect(agent.isLive()).toBe(false);
        expect(agent.status()).toBe("offline");
        agent.send("Which street"); await arrivedOnce("Which street", id, true); await idle("idle on the second account");

        states.set("codex-turn", "inProgress");
        agent.send("A long job"); await arrivedOnce("A long job", id, false);
        expect(await action("use", "default")).toMatchObject({ code: null, workingAgentsStopped: 1, agentsNotStopped: 0 });
        expect(agent.isLive()).toBe(false);
        expect(agent.status()).toBe("offline");
        expect(agent.frames.some((f) => f.type === "TURN_INTERRUPTED")).toBe(true);
        states.set("codex-turn", "complete");
        agent.send("Go on"); await arrivedOnce("Go on", "default", true); await idle("idle again");
        agent.send("And now"); await arrivedOnce("And now", "default", false); // the same account: the same conversation

        const threads = ["Find my parcel", "Which street", "A long job", "Go on", "And now"].map((word) => turnsWith(word)[0]!.threadId);
        expect(threads[1]).toBe(threads[2]); expect(threads[3]).toBe(threads[4]);
        expect(new Set(threads).size).toBe(3); // a conversation of another account is never reopened, nor asked for
        expect(jsonl("resumes.jsonl")).toEqual([]);
        const chat = await agent.chat();
        for (const word of ["Find my parcel", "Which street", "A long job", "Go on", "And now"]) expect(chat).toContain(word);
        expect(chat.split(MARKER)).toHaveLength(3); // one note per change
        expect(chat).not.toMatch(/@example\.invalid|FAKE-SECRET/);
      } finally { agent.socket.terminate(); await agent.stop(); }
    }), 90_000);

  it("a Team stays live while its members stop, and each member continues at its next message", () => withSecondAccount("complete", async (id, action) => {
    const t = await team();
    try {
      t.send("/helper", "helper one"); await arrivedOnce("helper one", "default", false);
      states.set("codex-turn", "inProgress");
      t.send("/lead", "lead one"); await arrivedOnce("lead one", "default", false);
      expect(await action("use", id)).toMatchObject({ workingAgentsStopped: 1, agentsNotStopped: 0 });
      expect(t.liveMembers()).toEqual([]);
      expect(JSON.stringify(t.framesOf("/lead"))).toContain("offline");
      states.set("codex-turn", "complete");
      t.send("/lead", "lead two"); t.send("/helper", "helper two");
      await arrivedOnce("lead two", id, true); await arrivedOnce("helper two", id, true);
      expect(problems(t.frames)).toEqual([]);
      expect(jsonl("resumes.jsonl")).toEqual([]);
    } finally { t.socket.terminate(); await t.stop(); }
  }), 60_000);

  it("Claude: a working agent is stopped too, and its next message is handed over", async () => {
    await withSecondAccount("complete", async (id, action) => {
      const agent = await singleAgent(CLAUDE, "claude-fake-sonnet");
      const claudeTurns = (word: string) => turnsWith(word, "claude-turns.jsonl");
      try {
        agent.send("claude one"); await until(() => claudeTurns("claude one").length === 1, "claude one", 15_000);
        expect(claudeTurns("claude one")[0]!.account).toBe("default");
        expect(await action("use", id)).toMatchObject({ workingAgentsStopped: 1, agentsNotStopped: 0 });
        expect(agent.isLive()).toBe(false);
        agent.send("claude two"); await until(() => claudeTurns("claude two").length === 1, "claude two", 15_000);
        expect(claudeTurns("claude two")[0]!.account).toBe(id);
        expect(textOf(claudeTurns("claude two")[0]!)).toContain(HANDOVER);
        expect(await agent.chat()).toContain("claude one");
      } finally { agent.socket.terminate(); await agent.stop(); }
    }, CLAUDE);
  }, 60_000);
});

describe("a start that a Switch overtakes", () => {
  it("the message that restores an agent arrives once, on the account in use at the end; the Switch doesn't wait for the start", () =>
    withSecondAccount("complete", async (id, action) => {
      const agent = await singleAgent();
      try {
        agent.send("restore opening"); await arrivedOnce("restore opening", "default", false);
        await action("use", id);
        const before = starts().length; holdStart();
        agent.send("second job"); await startEntered(before);
        expect(starts().at(-1)!.account).toBe(id);
        await action("use", "default"); // answers although the start is still held
        expect(turnsWith("second job")).toEqual([]);
        releaseStart();
        await arrivedOnce("second job", "default", true);
        expect(problems(agent.frames)).toEqual([]);
        expect(await agent.chat()).toContain("second job");
        agent.send("third job"); await arrivedOnce("third job", "default", false);
      } finally { agent.socket.terminate(); await agent.stop(); }
    }), 60_000);

  it("a new agent's first message arrives once and without a hand-over, for nobody spoke with it yet", () => withSecondAccount("complete", async (id, action) => {
    const before = starts().length; holdStart();
    const making = singleAgent();
    await startEntered(before);
    expect(starts().at(-1)!.account).toBe("default");
    await action("use", id);
    releaseStart();
    const agent = await making;
    try {
      agent.send("first ever"); await arrivedOnce("first ever", id, false);
      expect(problems(agent.frames)).toEqual([]);
      expect(await agent.chat()).not.toContain(MARKER);
    } finally { agent.socket.terminate(); await agent.stop(); }
  }), 60_000);

  it("two Switches during one message's start: it arrives once, on the account in use at the end", () => withSecondAccount("complete", async (id, action) => {
    const agent = await singleAgent();
    try {
      agent.send("twice opening"); await arrivedOnce("twice opening", "default", false);
      await action("use", id);
      let before = starts().length; holdStart();
      agent.send("overtaken twice"); await startEntered(before);
      await action("use", "default");
      before = starts().length; states.set("release-start", "complete"); // the first start ends; the repeated one is held again
      await startEntered(before);
      expect(starts().at(-1)!.account).toBe("default");
      await action("use", id);
      releaseStart();
      await arrivedOnce("overtaken twice", id, true);
      expect(problems(agent.frames)).toEqual([]);
    } finally { agent.socket.terminate(); await agent.stop(); }
  }), 60_000);

  it("a Team member: the same, new and restored, while another member works", () => withSecondAccount("inProgress", async (id, action) => {
    const t = await team();
    try {
      t.send("/lead", "lead works"); await arrivedOnce("lead works", "default", false);
      let before = starts().length; holdStart();
      t.send("/helper", "helper starts"); await startEntered(before);
      expect(await action("use", id)).toMatchObject({ workingAgentsStopped: 1, agentsNotStopped: 0 });
      releaseStart();
      await arrivedOnce("helper starts", id, false);
      states.set("codex-turn", "complete");
      t.send("/lead", "lead goes on"); await arrivedOnce("lead goes on", id, true);
      await action("use", "default");
      before = starts().length; holdStart();
      t.send("/helper", "helper restores"); await startEntered(before);
      await action("use", id);
      releaseStart();
      await arrivedOnce("helper restores", id, true);
      expect(problems(t.framesOf("/helper"))).toEqual([]);
    } finally { t.socket.terminate(); await t.stop(); }
  }), 60_000);

  it("a Task's first packet is taken once", () => withSecondAccount("complete", async (id, action) => {
    const agent = await singleAgent();
    try {
      agent.send("packet opening"); await arrivedOnce("packet opening", "default", false);
      await action("use", id);
      const directory = getActiveCollaborationRootDirectory();
      const root = directory.resolve(directory.liveRoots().find((one) => one.rootRunId === agent.runId)!) as unknown as {
        agentAddress: string; rootIdentity: object; acceptWorkPacket(packet: object): Promise<{ accepted: boolean }> };
      const before = starts().length; holdStart();
      const taken = root.acceptWorkPacket({ delegator: { root: root.rootIdentity, memberAddress: root.agentAddress, agentRunId: agent.runId },
        delegatorAddress: null, description: "packet work", comments: [], referenceFiles: [], assertAllowed() {} });
      await startEntered(before);
      await action("use", "default");
      releaseStart();
      expect(await taken).toMatchObject({ accepted: true });
      await arrivedOnce("packet work", "default", true);
    } finally { agent.socket.terminate(); await agent.stop(); }
  }), 60_000);
});

describe("a message during the stop itself", () => {
  it.each(["a single agent", "a Team member"])("waits for the stop and arrives once: %s", (shape) => withSecondAccount("inProgress", async (id, action) => {
    const one = shape === "a single agent" ? await singleAgent() : await team();
    const send = (text: string) => "teamRunId" in one ? one.send("/lead", text) : one.send(text);
    try {
      send(shape + " works"); await arrivedOnce(shape + " works", "default", false);
      holdInterrupt();
      const switched = action("use", id);
      await until(() => fs.existsSync(path.join(fake.stateDir, "interrupt-held")), "interrupt held", 15_000);
      states.set("codex-turn", "complete");
      send(shape + " meets the stop");
      await pause(600);
      expect(turnsWith(shape + " meets the stop")).toEqual([]);
      releaseInterrupt();
      expect(await switched).toMatchObject({ workingAgentsStopped: 1, agentsNotStopped: 0 });
      await arrivedOnce(shape + " meets the stop", id, true);
      expect(problems(one.frames)).toEqual([]);
    } finally { releaseInterrupt(); one.socket.terminate(); await one.stop(); }
  }), 60_000);
});

describe("a sign-in on the line in use", () => {
  it.each(["another person", "the same person"])("a message before anybody read who signed in; Check again then finds %s", (who) => withSecondAccount("complete", async () => {
    const other = who === "another person";
    const agent = await singleAgent();
    try {
      agent.send(who + " opening"); await arrivedOnce(who + " opening", "default", false);
      states.set("codex-login-leaves", "error");
      await node.login(CODEX, "default", "notConfirmed"); // the sign-in ended: its agents are stopped, whoever it was
      states.set("codex-login-leaves", "");
      expect(agent.isLive()).toBe(false);
      states.set("codex-account", "signedIn");
      if (other) states.set("codex-account-email", "someone-else@example.invalid");
      agent.send(who + " in between"); await arrivedOnce(who + " in between", "default", false); // reopened: nobody knows better yet
      expect(jsonl("resumes.jsonl")).toHaveLength(1);
      await node.recheck();
      if (other) await until(() => !agent.isLive(), "stopped by the reading", 15_000);
      else { await pause(500); expect(agent.isLive()).toBe(true); }
      agent.send(who + " afterwards"); await arrivedOnce(who + " afterwards", "default", other);
      expect(problems(agent.frames)).toEqual([]);
    } finally {
      states.set("codex-account-email", "");
      agent.socket.terminate(); await agent.stop();
      await node.recheck();
    }
  }), 60_000);
});

describe("a program that doesn't answer its interrupt", () => {
  it("Claude's own program is ended after the time limit: Switch answers, and the agent continues on the account in use", async () => {
    await withSecondAccount("complete", async (id, action) => {
      const agent = await singleAgent(CLAUDE, "claude-fake-sonnet");
      const claudeTurns = (word: string) => turnsWith(word, "claude-turns.jsonl");
      try {
        states.set("claude-interrupt", "ignore");
        agent.send("claude is stuck"); await until(() => claudeTurns("claude is stuck").length === 1, "stuck", 15_000);
        const began = Date.now();
        expect(await action("use", id)).toMatchObject({ code: null, workingAgentsStopped: 1, agentsNotStopped: 0 });
        expect(Date.now() - began).toBeLessThan(25_000);
        states.set("claude-interrupt", "");
        agent.send("claude goes on"); await until(() => claudeTurns("claude goes on").length === 1, "goes on", 15_000);
        expect(claudeTurns("claude goes on")[0]!.account).toBe(id);
        expect(textOf(claudeTurns("claude goes on")[0]!)).toContain(HANDOVER);
      } finally { states.set("claude-interrupt", ""); agent.socket.terminate(); await agent.stop(); }
    }, CLAUDE);
  }, 90_000);

  // Codex's app-server is shared, so it can't be ended for one agent (AR-026).
  it("Codex: the agent is counted as not stopped, takes no message and blocks Remove; once the program answers, Stop ends it and the next message is handed over", () =>
    withSecondAccount("inProgress", async (id, action) => {
      await action("use", id);
      const agent = await singleAgent();
      try {
        agent.send("codex is stuck"); await arrivedOnce("codex is stuck", id, false);
        holdInterrupt();
        const began = Date.now();
        expect(await action("use", "default")).toMatchObject({ code: null, workingAgentsStopped: 0, agentsNotStopped: 1 });
        expect(Date.now() - began).toBeLessThan(30_000);
        expect((await node.row(CODEX)).accounts.find((account) => account.active)!.id).toBe("default"); // the Switch stands
        expect(agent.isLive()).toBe(true);

        const shown = problems(agent.frames).length;
        agent.send("too early");
        await until(() => problems(agent.frames).length > shown, "the refusal is shown", 15_000);
        expect(turnsWith("too early")).toEqual([]);

        expect((await action("remove", id)).code).toBe("ACCOUNT_AGENTS_NOT_STOPPED");
        expect(states.read("codex-account-" + id)).toBe("signedIn");
        expect((await node.row(CODEX)).accounts).toHaveLength(2);

        const stopping = agent.stop();
        states.set("codex-turn", "complete");
        releaseInterrupt();
        expect(await stopping).toMatchObject({ success: true });
        expect(agent.isLive()).toBe(false);
        agent.send("goes on at last"); await arrivedOnce("goes on at last", "default", true);
      } finally { releaseInterrupt(); agent.socket.terminate(); await agent.stop(); }
    }), 120_000);

  it("a Codex Team member that wasn't stopped is ended by the next Remove, once its program answers", () => withSecondAccount("inProgress", async (id, action) => {
    await action("use", id);
    const t = await team();
    try {
      t.send("/lead", "lead is stuck"); await arrivedOnce("lead is stuck", id, false);
      holdInterrupt();
      expect(await action("use", "default")).toMatchObject({ code: null, workingAgentsStopped: 0, agentsNotStopped: 1 });
      const shown = problems(t.frames).length;
      t.send("/lead", "lead too early");
      await until(() => problems(t.frames).length > shown, "the refusal is shown", 15_000);
      states.set("codex-turn", "complete");
      releaseInterrupt();
      expect((await action("remove", id)).code).toBeNull();
      expect(t.liveMembers()).toEqual([]);
      t.send("/lead", "lead continues at last"); await arrivedOnce("lead continues at last", "default", true);
      expect(turnsWith("lead too early")).toEqual([]);
    } finally { releaseInterrupt(); t.socket.terminate(); await t.stop(); }
  }), 120_000);
});
