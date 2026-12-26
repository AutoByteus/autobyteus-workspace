/**
 * autobyteus-498, autobyteus-959: what happens to an ordinary agent and a Team member when the account of their runtime
 * changes: all are stopped; those that were working, or had stopped at the usage limit and were not stopped by the person,
 * continue by themselves. A real HTTP
 * node with stand-in vendor programs and synthetic sign-ins. From autobyteus-server-ts under TESTING.md's clean environment:
 * pnpm exec vitest run tests/e2e/runtime/runtime-management/runtime-account-switch-agents.e2e.test.ts --no-watch
 */
import "reflect-metadata";
import fs from "node:fs";
import path from "node:path";
import { Client, StreamableHTTPClientTransport } from "@modelcontextprotocol/client";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { getActiveCollaborationRootDirectory } from "../../../../src/agent-collaboration/execution/services/active-collaboration-root-directory.js";
import { AgentRunManager } from "../../../../src/agent-execution/services/agent-run-manager.js";
import { openTurnFailureOf } from "../../../../src/agent-execution/turn-failures/turn-failure-records.js";
import { AgentMemoryLocationService } from "../../../../src/agent-memory/services/agent-memory-location-service.js";
import { appConfigProvider } from "../../../../src/config/app-config-provider.js";
import { TASK_EXECUTION_IDLE_SHUTDOWN_GRACE_SETTING_KEY } from "../../../../src/config/task-execution-idle-shutdown-setting.js";
import type { AgentStreamFrame } from "../../helpers/agent-stream-frames.js";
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
/** Every hand-over says it (SR-018). */
const NOT_REFUSED = "An interrupted step in the journal was cut off before it finished; the user did not refuse it.";
const MARKER = "account changed, so a new session continues";
/** The first line of the message by which the platform continues a run it stopped for an account change. */
const NOTICE = "[Platform notice — account change]";
const UNFINISHED = "Your previous turn did not finish";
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
  expect(textOf(seen[0]!).includes(NOT_REFUSED), word + " is told about an interrupted step").toBe(handover);
};

const singleAgent = (runtimeKind = CODEX, llmModelIdentifier = "gpt-5.6-luna") => node.singleAgent(runtimeKind, llmModelIdentifier);

/** The account change notices the programs were given after `before` of them: one for each run the platform continues. */
const noticesSince = async (before: number, count: number, file = "turns.jsonl") => {
  await until(() => turnsWith(NOTICE, file).length >= before + count, "the platform continues " + count, 15_000);
  await pause(300);
  const seen = turnsWith(NOTICE, file).slice(before);
  expect(seen).toHaveLength(count);
  return seen;
};
const noticeCount = (file = "turns.jsonl") => turnsWith(NOTICE, file).length;

const team = async () => {
  const workspaceRootPath = node.newFolder();
  const [lead, helper] = [await node.newDefinition("Lead"), await node.newDefinition("Helper")];
  const definition = await node.client.post("mutation($input:CreateAgentTeamDefinitionInput!){createAgentTeamDefinition(input:$input){id}}", { input: {
    name: "Team " + path.basename(workspaceRootPath), description: "Team", instructions: "Work.", coordinatorMemberName: "lead",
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
  const { socket, frames } = await node.open("/ws/agent-team/" + teamRunId);
  return {
    teamRunId, socket, frames, idOf,
    send: (address: string, content: string) => sendE2eSendMessageCommand(socket, { agent_run_id: idOf(address), content }),
    framesOf: (address: string) => frames.filter((frame) => JSON.stringify(frame).includes(idOf(address))),
    liveMembers: () => activeRuns().filter((id) => members.some((member) => member.agentRunId === id)),
    stop: () => node.client.post("mutation($id:String!){terminateAgentTeamRun(teamRunId:$id){success}}", { id: teamRunId }),
    stopMember: async (address: string) => (await node.client.post(
      "mutation($teamRunId:String!,$memberRunId:String!){stopTeamRunMember(teamRunId:$teamRunId,memberRunId:$memberRunId){success message}}",
      { teamRunId, memberRunId: idOf(address) })).data.stopTeamRunMember,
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
  it("stops an idle and a working agent; the working one continues by itself, from the work journal, and the chat stays whole", () =>
    withSecondAccount("complete", async (id, action) => {
      const agent = await singleAgent();
      const idle = (what: string) => until(() => agent.status() === "idle", what);
      const before = noticeCount();
      try {
        agent.send("Find my parcel"); await arrivedOnce("Find my parcel", "default", false); await idle("idle on the first account");
        expect(await action("use", id)).toMatchObject({ code: null, agentsNotStopped: 0 });
        expect(agent.isLive()).toBe(false);
        expect(agent.status()).toBe("offline");
        await pause(600);
        expect(noticeCount()).toBe(before); // an idle agent is not woken
        agent.send("Which street"); await arrivedOnce("Which street", id, true); await idle("idle on the second account");

        states.set("codex-turn", "inProgress");
        agent.send("A long job"); await arrivedOnce("A long job", id, false);
        states.set("codex-turn", "complete"); // the turns after this one end at once
        expect(await action("use", "default")).toMatchObject({ code: null, agentsNotStopped: 0 });
        expect(agent.frames.some((f) => f.type === "TURN_INTERRUPTED")).toBe(true);
        const [continued] = await noticesSince(before, 1);
        expect(continued!.account).toBe("default");
        expect(textOf(continued!)).toContain(HANDOVER);
        expect(textOf(continued!)).toContain(UNFINISHED);
        await until(() => agent.isLive() && agent.status() === "idle", "idle again");

        // The notice carried the hand-over: a Stop and then a message is not handed over again.
        expect(await agent.stop()).toMatchObject({ success: true });
        agent.send("Go on"); await arrivedOnce("Go on", "default", false); await idle("idle after the message");
        agent.send("And now"); await arrivedOnce("And now", "default", false); // the same account: the same conversation

        const threads = [turnsWith("Find my parcel")[0]!, turnsWith("Which street")[0]!, turnsWith("A long job")[0]!, continued!,
          turnsWith("Go on")[0]!, turnsWith("And now")[0]!].map((turn) => turn.threadId);
        expect(threads[1]).toBe(threads[2]); expect(threads[3]).toBe(threads[4]); expect(threads[4]).toBe(threads[5]);
        expect(new Set(threads).size).toBe(3); // a conversation of another account is never reopened, nor asked for
        const chat = await agent.chat();
        for (const word of ["Find my parcel", "Which street", "A long job", "Go on", "And now"]) expect(chat).toContain(word);
        expect(chat.split(MARKER)).toHaveLength(3); // one note per change
        expect(chat.split(NOTICE)).toHaveLength(2);
        expect(chat).not.toMatch(/@example\.invalid|FAKE-SECRET/);
      } finally { agent.socket.terminate(); await agent.stop(); }
    }), 90_000);

  it("a Team stays live while its members stop; the working member continues by itself, the idle one at its next message", () => withSecondAccount("complete", async (id, action) => {
    const t = await team();
    const before = noticeCount();
    try {
      t.send("/helper", "helper one"); await arrivedOnce("helper one", "default", false);
      states.set("codex-turn", "inProgress");
      t.send("/lead", "lead one"); await arrivedOnce("lead one", "default", false);
      states.set("codex-turn", "complete");
      expect(await action("use", id)).toMatchObject({ agentsNotStopped: 0 });
      expect(JSON.stringify(t.framesOf("/lead"))).toContain("offline");
      const [continued] = await noticesSince(before, 1);
      expect(continued!.account).toBe(id);
      expect(textOf(continued!)).toContain(HANDOVER);
      expect(t.liveMembers()).toEqual([t.idOf("/lead")]);
      t.send("/lead", "lead two"); t.send("/helper", "helper two");
      await arrivedOnce("lead two", id, false); await arrivedOnce("helper two", id, true);
      expect(problems(t.frames)).toEqual([]);
      expect(jsonl("resumes.jsonl")).toEqual([]);
    } finally { t.socket.terminate(); await t.stop(); }
  }), 60_000);

  it("Claude: a working agent continues by itself, told of the work journal once", async () => {
    await withSecondAccount("complete", async (id, action) => {
      const agent = await singleAgent(CLAUDE, "claude-fake-sonnet");
      const claudeTurns = (word: string) => turnsWith(word, "claude-turns.jsonl");
      const before = noticeCount("claude-turns.jsonl");
      try {
        agent.send("claude one"); await until(() => claudeTurns("claude one").length === 1, "claude one", 15_000);
        expect(claudeTurns("claude one")[0]!.account).toBe("default");
        states.set("claude-turn", "complete");
        expect(await action("use", id)).toMatchObject({ agentsNotStopped: 0 });
        const [continued] = await noticesSince(before, 1, "claude-turns.jsonl");
        expect(continued!.account).toBe(id);
        expect(textOf(continued!)).toContain(HANDOVER);
        expect(textOf(continued!)).toContain(NOT_REFUSED);
        expect(textOf(continued!)).toContain(UNFINISHED);
        await until(() => agent.status() === "idle", "claude idle again");
        agent.send("claude two"); await until(() => claudeTurns("claude two").length === 1, "claude two", 15_000);
        expect(claudeTurns("claude two")[0]!.account).toBe(id);
        expect(textOf(claudeTurns("claude two")[0]!)).not.toContain(HANDOVER);
        expect(await agent.chat()).toContain("claude one");
      } finally { states.set("claude-turn", ""); agent.socket.terminate(); await agent.stop(); }
    }, CLAUDE);
  }, 60_000);

  it("an agent and a Team member that stopped at the usage limit of the account that was left continue; one the person stopped does not", () =>
    withSecondAccount("complete", async (id, action) => {
      const limited = await singleAgent();
      const stoppedByPerson = await singleAgent();
      const t = await team();
      const before = noticeCount();
      const failed = (frames: AgentStreamFrame[]) => () => frames.some((f) => f.type === "TURN_FAILED");
      /** A member's turns are not in its Team's stream: its own status says it. */
      const inError = (agentRunId: string) => () => AgentRunManager.getInstance().getActiveRun(agentRunId)?.getStatusSnapshot().status === "error";
      /** The program's turn for this message fails at the usage limit: it is released once for each. */
      const atLimit = async (send: () => void, seen: () => boolean, what: string) => {
        states.set("release-limit", "complete");
        send();
        await until(seen, what, 15_000);
      };
      try {
        states.set("codex-turn", "holdLimit");
        await atLimit(() => limited.send("limit alone"), failed(limited.frames), "the limit, alone");
        await atLimit(() => stoppedByPerson.send("limit then stop"), failed(stoppedByPerson.frames), "the limit, then a Stop");
        await atLimit(() => t.send("/helper", "limit in the team"), inError(t.idOf("/helper")), "the limit, in the team");
        states.set("codex-turn", "complete");
        expect(await stoppedByPerson.stop()).toMatchObject({ success: true });

        expect(await action("use", id)).toMatchObject({ code: null, agentsNotStopped: 0 });
        const continued = await noticesSince(before, 2);
        expect(continued.map((turn) => turn.account)).toEqual([id, id]);
        for (const turn of continued) {
          expect(textOf(turn)).toContain(HANDOVER);
          expect(textOf(turn)).toContain(UNFINISHED);
        }
        await until(() => limited.isLive() && limited.status() === "idle", "the agent goes on");
        expect(t.liveMembers()).toEqual([t.idOf("/helper")]); // the member that never spoke is not woken
        expect(stoppedByPerson.isLive()).toBe(false);

        // Back on the first account nothing is left to continue: each failure was continued once, and its turn ended.
        expect(await action("use", "default")).toMatchObject({ code: null, agentsNotStopped: 0 });
        await pause(600);
        expect(noticeCount()).toBe(before + 2);
      } finally {
        states.set("release-limit", "");
        limited.socket.terminate(); stoppedByPerson.socket.terminate(); t.socket.terminate();
        await limited.stop(); await stoppedByPerson.stop(); await t.stop();
      }
    }), 90_000);

  it("a Team member the person stopped, alone or with a Team he used again, is not continued; his message and his Continue still start it", () =>
    withSecondAccount("complete", async (id, action) => {
      const alone = await team();
      const whole = await team();
      const control = await singleAgent();
      const before = noticeCount();
      const CONTINUE = "Continue the task where it was left off.";
      const statusOf = (agentRunId: string) => AgentRunManager.getInstance().getActiveRun(agentRunId)?.getStatusSnapshot().status;
      /** The turn of a member's open failure, as its card in the window has it. */
      const failedTurnOf = async (teamRunId: string, agentRunId: string) => openTurnFailureOf((await new AgentMemoryLocationService(
        { memoryDir: appConfigProvider.config.getMemoryDir() }).listRootAgentMemoryDirs({ kind: "agent_team", runId: teamRunId })).get(agentRunId)!)!.turnId;
      const atLimit = async (send: () => void, seen: () => boolean, what: string) => {
        states.set("release-limit", "complete");
        send();
        await until(seen, what, 15_000);
      };
      let again: Awaited<ReturnType<RuntimeAccountsNode["open"]>> | null = null;
      try {
        states.set("codex-turn", "holdLimit");
        await atLimit(() => alone.send("/helper", "limit, then stopped alone"), () => statusOf(alone.idOf("/helper")) === "error", "the member to stop alone");
        await atLimit(() => whole.send("/helper", "limit, then stopped with its Team"), () => statusOf(whole.idOf("/helper")) === "error", "the member of the Team to stop");
        await atLimit(() => control.send("limit, not stopped"), () => control.frames.some((f) => f.type === "TURN_FAILED"), "the agent nobody stops");
        states.set("codex-turn", "complete");

        expect(await alone.stopMember("/helper")).toMatchObject({ success: true });
        expect((await whole.stop()).data.terminateAgentTeamRun).toMatchObject({ success: true });
        // The Team is used again through its lead; the member the Stop ended is not started by that.
        again = await node.open("/ws/agent-team/" + whole.teamRunId);
        sendE2eSendMessageCommand(again.socket, { agent_run_id: whole.idOf("/lead"), content: "the Team is used again" });
        await arrivedOnce("the Team is used again", "default", false);
        await until(() => statusOf(whole.idOf("/lead")) === "idle", "the lead answered");

        expect(await action("use", id)).toMatchObject({ code: null, agentsNotStopped: 0 });
        const [continued] = await noticesSince(before, 1); // the one nobody stopped
        await pause(1_500);
        expect(noticeCount()).toBe(before + 1);
        expect(textOf(continued!)).toContain(`/${control.runId}/work_journal/`);
        expect(alone.liveMembers()).toEqual([]);
        expect(whole.liveMembers()).toEqual([]);

        // His own message and his Continue still start them.
        alone.send("/helper", "go on after the stop"); await arrivedOnce("go on after the stop", id, true);
        const turnId = await failedTurnOf(whole.teamRunId, whole.idOf("/helper"));
        again.socket.send(JSON.stringify({ type: "CONTINUE_TURN", payload: { agent_run_id: whole.idOf("/helper"), turn_id: turnId, switch_to: null } }));
        await until(() => turnsWith(CONTINUE).length === 1, "the stopped member continues at his Continue", 15_000);
        expect(turnsWith(CONTINUE)[0]!.account).toBe(id);
        expect(textOf(turnsWith(CONTINUE)[0]!)).toContain(HANDOVER);
        expect(again.frames.filter((f) => f.type === "CONTINUE_TURN_RESULT").map((f) => f.payload.outcome)).toEqual(["accepted"]);
        expect(noticeCount()).toBe(before + 1);
      } finally {
        states.set("release-limit", "");
        again?.socket.terminate(); alone.socket.terminate(); whole.socket.terminate(); control.socket.terminate();
        await alone.stop(); await whole.stop(); await control.stop();
      }
    }), 90_000);

  it("a stopped member sent on with Continue, into the limit again, is continued by the next Switch: the Stop held one turn", () =>
    withSecondAccount("complete", async (id, action) => {
      const t = await team();
      const helper = t.idOf("/helper");
      const before = noticeCount();
      const statusOf = () => AgentRunManager.getInstance().getActiveRun(helper)?.getStatusSnapshot().status;
      const folder = async () => (await new AgentMemoryLocationService({ memoryDir: appConfigProvider.config.getMemoryDir() })
        .listRootAgentMemoryDirs({ kind: "agent_team", runId: t.teamRunId })).get(helper)!;
      const failedTurn = async () => openTurnFailureOf(await folder())!.turnId;
      const stoppedTurn = async () => JSON.parse(fs.readFileSync(path.join(await folder(), "stopped_turn_failure.json"), "utf8")).turnId;
      try {
        states.set("codex-turn", "holdLimit"); states.set("release-limit", "complete");
        t.send("/helper", "limit, stop, then Continue");
        await until(() => statusOf() === "error", "the member stops at the limit", 15_000);
        const memberFolder = await folder();
        const first = await failedTurn();
        expect(await t.stopMember("/helper")).toMatchObject({ success: true });
        expect(await stoppedTurn()).toBe(first);

        // He tries Continue on the same account, and the limit answers again.
        states.set("release-limit", "complete");
        t.socket.send(JSON.stringify({ type: "CONTINUE_TURN", payload: { agent_run_id: helper, turn_id: first, switch_to: null } }));
        await until(() => statusOf() === "error" && openTurnFailureOf(memberFolder)?.turnId !== first, "the limit again", 15_000);
        const second = await failedTurn();
        expect(await stoppedTurn()).toBe(first);

        // Another member hit the limit too, and he has already sent that one on: it is done with its failure.
        const lead = t.idOf("/lead");
        const leadStatus = () => AgentRunManager.getInstance().getActiveRun(lead)?.getStatusSnapshot().status;
        states.set("release-limit", "complete");
        t.send("/lead", "limit, then Continue");
        await until(() => leadStatus() === "error", "the lead stops at the limit", 15_000);
        const leadFailure = openTurnFailureOf((await new AgentMemoryLocationService({ memoryDir: appConfigProvider.config.getMemoryDir() })
          .listRootAgentMemoryDirs({ kind: "agent_team", runId: t.teamRunId })).get(lead)!)!.turnId;
        states.set("codex-turn", "complete");
        t.socket.send(JSON.stringify({ type: "CONTINUE_TURN", payload: { agent_run_id: lead, turn_id: leadFailure, switch_to: null } }));
        await until(() => leadStatus() === "idle", "the lead goes on at his Continue", 15_000);

        expect(await action("use", id)).toMatchObject({ code: null, agentsNotStopped: 0 });
        const [continued] = await noticesSince(before, 1);
        await pause(1_000);
        expect(noticeCount()).toBe(before + 1);
        expect(continued!.account).toBe(id);
        expect(textOf(continued!)).toContain(`/${helper}/work_journal/`);
        expect(textOf(continued!)).toContain(UNFINISHED);
        expect(second).not.toBe(first);
      } finally {
        states.set("release-limit", "");
        t.socket.terminate();
        await t.stop();
      }
    }), 90_000);

  it("the account switched to is at its limit too: no second try; the next Switch continues the agent once more", () =>
    withSecondAccount("complete", async (id, action) => {
      const agent = await singleAgent();
      const before = noticeCount();
      const failures = () => agent.frames.filter((f) => f.type === "TURN_FAILED").length;
      const releaseAtLimit = async (seen: number) => {
        states.set("release-limit", "complete");
        await until(() => failures() > seen, "the turn fails at the limit", 15_000);
      };
      try {
        states.set("release-limit", ""); states.set("codex-turn", "holdLimit");
        agent.send("limit on both"); await until(() => turnsWith("limit on both").length === 1, "in its turn", 15_000);
        await releaseAtLimit(0);

        expect(await action("use", id)).toMatchObject({ code: null, agentsNotStopped: 0 });
        const [first] = await noticesSince(before, 1);
        expect(first!.account).toBe(id);
        await releaseAtLimit(1); // the continued turn meets this account's limit
        await pause(1_500);
        expect(noticeCount()).toBe(before + 1); // it is not tried again and again

        states.set("release-limit", ""); states.set("codex-turn", "complete");
        expect(await action("use", "default")).toMatchObject({ code: null, agentsNotStopped: 0 });
        const [second] = await noticesSince(before + 1, 1);
        expect(second!.account).toBe("default");
        expect(textOf(second!)).toContain(HANDOVER);
        await until(() => agent.status() === "idle", "it goes on");
        await pause(600);
        expect(noticeCount()).toBe(before + 2);
      } finally {
        states.set("release-limit", "");
        agent.socket.terminate(); await agent.stop();
      }
    }), 90_000);

  it("a continued agent whose program cannot start stays stopped, is not tried again, and goes on at the next message", () =>
    withSecondAccount("inProgress", async (id, action) => {
      const agent = await singleAgent();
      const before = noticeCount();
      try {
        agent.send("works before a bad start"); await arrivedOnce("works before a bad start", "default", false);
        states.set("codex-turn", "complete"); states.set("codex-start", "fail");
        const startsBefore = starts().length;
        expect(await action("use", id)).toMatchObject({ code: null, agentsNotStopped: 0 });
        await until(() => starts().length > startsBefore, "the platform tries to continue it", 15_000);
        await pause(2_000);
        expect(starts().length, "tried once").toBe(startsBefore + 1);
        expect(noticeCount()).toBe(before); // no turn was started
        expect(agent.isLive()).toBe(false);
        expect(agent.status()).toBe("offline");

        states.set("codex-start", "");
        agent.send("after the bad start"); await arrivedOnce("after the bad start", id, true);
        await until(() => agent.status() === "idle", "idle");
        expect(noticeCount()).toBe(before);
      } finally { states.set("codex-start", ""); agent.socket.terminate(); await agent.stop(); }
    }), 60_000);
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
    const noticesBefore = noticeCount();
    try {
      t.send("/lead", "lead works"); await arrivedOnce("lead works", "default", false);
      let before = starts().length; holdStart();
      t.send("/helper", "helper starts"); await startEntered(before);
      states.set("codex-turn", "complete");
      expect(await action("use", id)).toMatchObject({ agentsNotStopped: 0 });
      releaseStart();
      await arrivedOnce("helper starts", id, false);
      const [continued] = await noticesSince(noticesBefore, 1); // the member that was working
      expect(continued!.account).toBe(id);
      expect(textOf(continued!)).toContain(HANDOVER);
      t.send("/lead", "lead goes on"); await arrivedOnce("lead goes on", id, false);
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
    const before = noticeCount();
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
      expect(await switched).toMatchObject({ agentsNotStopped: 0 });
      // The waiting message and the account change notice race to be the run's first input. Either way the message arrives
      // once, the notice at most once and only before it, and exactly one of them carries the hand-over.
      await until(() => turnsWith(shape + " meets the stop").length > 0, "the message arrives", 15_000);
      await pause(600);
      const message = turnsWith(shape + " meets the stop");
      const continued = turnsWith(NOTICE).slice(before);
      expect(message.map((turn) => turn.account)).toEqual([id]);
      expect(continued.length).toBeLessThanOrEqual(1);
      expect([...continued, ...message].filter((turn) => textOf(turn).includes(HANDOVER))).toHaveLength(1);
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

describe("a new sign-in while an agent works", () => {
  it("by the same person: it goes on in its old conversation, told so by the notice, without a hand-over", () => withSecondAccount("inProgress", async () => {
    const agent = await singleAgent();
    const before = noticeCount();
    try {
      agent.send("same person works"); await arrivedOnce("same person works", "default", false);
      states.set("codex-turn", "complete");
      await node.login(CODEX, "default", "signedIn");
      const [continued] = await noticesSince(before, 1);
      expect(continued!.account).toBe("default");
      expect(continued!.threadId).toBe(turnsWith("same person works")[0]!.threadId);
      expect(textOf(continued!)).not.toContain(HANDOVER);
      expect(textOf(continued!)).toContain(UNFINISHED);
      await until(() => agent.status() === "idle", "idle again");
      expect(problems(agent.frames)).toEqual([]);
      expect(await agent.chat()).not.toContain(MARKER);
    } finally { agent.socket.terminate(); await agent.stop(); }
  }), 60_000);
});

describe("a program that doesn't answer its interrupt", () => {
  it("Claude's own program is ended after the time limit: Switch answers, and the agent continues on the account in use", async () => {
    await withSecondAccount("complete", async (id, action) => {
      const agent = await singleAgent(CLAUDE, "claude-fake-sonnet");
      const claudeTurns = (word: string) => turnsWith(word, "claude-turns.jsonl");
      try {
        const before = noticeCount("claude-turns.jsonl");
        states.set("claude-interrupt", "ignore");
        agent.send("claude is stuck"); await until(() => claudeTurns("claude is stuck").length === 1, "stuck", 15_000);
        states.set("claude-turn", "complete");
        const began = Date.now();
        expect(await action("use", id)).toMatchObject({ code: null, agentsNotStopped: 0 });
        expect(Date.now() - began).toBeLessThan(25_000);
        states.set("claude-interrupt", "");
        const [continued] = await noticesSince(before, 1, "claude-turns.jsonl");
        expect(continued!.account).toBe(id);
        expect(textOf(continued!)).toContain(HANDOVER);
        await until(() => agent.status() === "idle", "idle again");
        agent.send("claude goes on"); await until(() => claudeTurns("claude goes on").length === 1, "goes on", 15_000);
        expect(claudeTurns("claude goes on")[0]!.account).toBe(id);
      } finally { states.set("claude-interrupt", ""); states.set("claude-turn", ""); agent.socket.terminate(); await agent.stop(); }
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
        const noticesBefore = noticeCount();
        expect(await action("use", "default")).toMatchObject({ code: null, agentsNotStopped: 1 });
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
        expect(noticeCount()).toBe(noticesBefore); // one that could not be stopped is not continued
      } finally { releaseInterrupt(); agent.socket.terminate(); await agent.stop(); }
    }), 120_000);

  it("a Codex Team member that wasn't stopped is ended by the next Remove, once its program answers", () => withSecondAccount("inProgress", async (id, action) => {
    await action("use", id);
    const t = await team();
    try {
      t.send("/lead", "lead is stuck"); await arrivedOnce("lead is stuck", id, false);
      holdInterrupt();
      expect(await action("use", "default")).toMatchObject({ code: null, agentsNotStopped: 1 });
      const shown = problems(t.frames).length;
      t.send("/lead", "lead too early");
      await until(() => problems(t.frames).length > shown, "the refusal is shown", 15_000);
      states.set("codex-turn", "complete");
      releaseInterrupt();
      // Its turn ends first, so the Remove finds an idle member and continues nobody.
      await until(() => AgentRunManager.getInstance().getActiveRun(t.idOf("/lead"))?.getStatusSnapshot().status === "idle", "the turn ended", 15_000);
      expect((await action("remove", id)).code).toBeNull();
      expect(t.liveMembers()).toEqual([]);
      t.send("/lead", "lead continues at last"); await arrivedOnce("lead continues at last", "default", true);
      expect(turnsWith("lead too early")).toEqual([]);
    } finally { releaseInterrupt(); t.socket.terminate(); await t.stop(); }
  }), 120_000);
});

/** A definition a run can be made from, or delegated to by its address; a delegated run of it starts on Codex. */
const definition = async (name: string, toolNames: string[]) => (await node.client.post(
  "mutation($input:CreateAgentDefinitionInput!){createAgentDefinition(input:$input){id}}", { input: { name, role: "assistant",
    instructions: "Help.", description: "Test", toolNames,
    defaultLaunchConfig: { runtimeKind: CODEX, llmModelIdentifier: "gpt-5.6-luna", llmConfig: null } } })).data.createAgentDefinition.id as string;

/** The one definition the delegators delegate to: a second one of the same name would make its address ambiguous. */
let delegatedWorker: Promise<string> | null = null;

/** An agent with `delegate_task`, and what it does when it delegates: the call its program makes on the node's tool server. */
const delegator = async () => {
  const tasks = new Map<string, string>();
  await (delegatedWorker ??= definition("Delegated worker", []));
  const workspaceRootPath = node.newFolder();
  const made = await node.client.post("mutation($input:CreateAgentRunInput!){createAgentRun(input:$input){success message runId}}", { input: {
    agentDefinitionId: await definition("Planner", ["delegate_task", "update_task"]), workspaceRootPath, runtimeKind: CODEX,
    llmModelIdentifier: "gpt-5.6-luna", autoExecuteTools: true } });
  const runId = made.data.createAgentRun.runId as string;
  expect(runId, made.data.createAgentRun.message).toBeTruthy();
  const { socket, frames } = await node.open("/ws/agent/" + runId);
  const client = new Client({ name: "account-switch-delegation", version: "1.0.0" });
  return {
    socket,
    send: (content: string) => sendE2eSendMessageCommand(socket, { agent_run_id: runId, content }),
    status: () => frames.filter((frame) => frame.type === "AGENT_STATUS").at(-1)?.payload.status,
    /** After the agent's first turn: its program has its tools then. */
    connect: () => client.connect(new StreamableHTTPClientTransport(
      new URL(jsonl("codex-thread-start-configs.jsonl").at(-1)!.mcp_servers.autobyteus_agent_tools.url))),
    delegate: async (description: string) => {
      const reply = JSON.stringify(await client.callTool({ name: "delegate_task",
        arguments: { recipient_address: "/delegated_worker", description } }));
      const delegated = reply.match(/target_agent_run_id\\*"\s*:\s*\\*"([^"\\]+)/)?.[1];
      expect(delegated, reply).toBeTruthy();
      const taskId = reply.match(/task_id\\*"\s*:\s*\\*"([^"\\]+)/)?.[1];
      if (taskId) tasks.set(delegated!, taskId);
      return delegated!;
    },
    /** The same call for a Team: the new Team run and the member its work goes to. */
    delegateToTeam: async (address: string, description: string) => {
      const reply = JSON.stringify(await client.callTool({ name: "delegate_task", arguments: { recipient_address: address, description } }));
      const teamRunId = reply.match(/target_team_run_id\\*"\s*:\s*\\*"([^"\\]+)/)?.[1];
      const coordinator = reply.match(/target_team_coordinator_agent_run_id\\*"\s*:\s*\\*"([^"\\]+)/)?.[1];
      expect(coordinator, reply).toBeTruthy();
      return { teamRunId: teamRunId!, coordinator: coordinator! };
    },
    /** The delegator gives up the Task of this delegated run. */
    cancelTaskOf: async (run: string) => {
      const reply = JSON.stringify(await client.callTool({ name: "update_task", arguments: { task_id: tasks.get(run), status: "CANCELLED" } }));
      expect(reply, reply).toContain("CANCELLED");
    },
    stop: async () => {
      await client.close();
      await node.client.post("mutation($id:String!){terminateAgentRun(agentRunId:$id){success}}", { id: runId });
    },
  };
};

describe("delegated runs", () => {
  it("a delegator and its working delegated run both continue, and so does a delegated run that stopped at the limit and was unloaded", () =>
    withSecondAccount("complete", async (id, action) => {
      const grace = appConfigProvider.config.get(TASK_EXECUTION_IDLE_SHUTDOWN_GRACE_SETTING_KEY);
      appConfigProvider.config.set(TASK_EXECUTION_IDLE_SHUTDOWN_GRACE_SETTING_KEY, "60000"); // the shortest the setting allows
      const agent = await delegator();
      try {
        agent.send("delegator opens"); await arrivedOnce("delegator opens", "default", false);
        await agent.connect();

        states.set("release-limit", ""); states.set("codex-turn", "holdLimit");
        const limited = await agent.delegate("limit work");
        await until(() => turnsWith("limit work").length === 1, "the delegated run is in its turn", 15_000);
        states.set("codex-turn", "inProgress");
        states.set("release-limit", "complete");
        await until(() => !activeRuns().includes(limited), "the delegated run is unloaded", 90_000);

        if (agent.status() !== "running") agent.send("delegator works");
        await until(() => agent.status() === "running", "the delegator is working", 15_000);
        const working = await agent.delegate("busy work");
        await until(() => turnsWith("busy work").length === 1, "the second delegated run is in its turn", 15_000);
        expect(activeRuns()).not.toContain(limited);

        const before = noticeCount();
        expect(await action("use", id)).toMatchObject({ code: null, agentsNotStopped: 0 });
        const continued = await noticesSince(before, 3);
        expect(continued.map((turn) => turn.account)).toEqual([id, id, id]);
        const told = continued.filter((turn) => textOf(turn).includes("These runs you delegated continue too and are working"));
        expect(told).toHaveLength(1);
        for (const run of [limited, working]) {
          expect(textOf(told[0]!), "the delegator is told of " + run).toContain(run);
          const own = continued.filter((turn) => turn !== told[0] && textOf(turn).includes(run));
          expect(own, run + " continues").toHaveLength(1);
          expect(textOf(own[0]!)).toContain(UNFINISHED);
        }
      } finally {
        states.set("release-limit", ""); states.set("codex-turn", "complete");
        agent.socket.terminate();
        await agent.stop();
        appConfigProvider.config.set(TASK_EXECUTION_IDLE_SHUTDOWN_GRACE_SETTING_KEY, grace ?? "");
      }
    }), 150_000);

  it("an idle delegator is not woken, only its working delegated run is; a run whose Task was cancelled is not continued", () =>
    withSecondAccount("complete", async (id, action) => {
      const agent = await delegator();
      try {
        agent.send("delegator plans"); await arrivedOnce("delegator plans", "default", false);
        await agent.connect();

        states.set("release-limit", ""); states.set("codex-turn", "holdLimit");
        const givenUp = await agent.delegate("hopeless work");
        await until(() => turnsWith("hopeless work").length === 1, "the run to give up is in its turn", 15_000);
        states.set("codex-turn", "inProgress");
        states.set("release-limit", "complete");
        await until(() => AgentRunManager.getInstance().getActiveRun(givenUp)?.getStatusSnapshot().status === "error", "it fails at the limit", 15_000);
        await agent.cancelTaskOf(givenUp);
        const working = await agent.delegate("steady work");
        await until(() => turnsWith("steady work").length === 1, "the other delegated run is in its turn", 15_000);
        await until(() => agent.status() === "idle", "the delegator waits, idle");

        states.set("codex-turn", "complete");
        const before = noticeCount();
        expect(await action("use", id)).toMatchObject({ code: null, agentsNotStopped: 0 });
        const [continued] = await noticesSince(before, 1);
        await pause(1_500);
        expect(noticeCount()).toBe(before + 1);
        expect(continued!.account).toBe(id);
        expect(textOf(continued!)).toContain(`/${working}/work_journal/`);
        expect(activeRuns()).not.toContain(givenUp);
      } finally {
        states.set("release-limit", ""); states.set("codex-turn", "complete");
        agent.socket.terminate();
        await agent.stop();
      }
    }), 120_000);

  it("a delegated Team whose member stopped at the limit and went quiet: the unloaded member continues, its idle delegator does not", () =>
    withSecondAccount("complete", async (id, action) => {
      const grace = appConfigProvider.config.get(TASK_EXECUTION_IDLE_SHUTDOWN_GRACE_SETTING_KEY);
      appConfigProvider.config.set(TASK_EXECUTION_IDLE_SHUTDOWN_GRACE_SETTING_KEY, "60000");
      const [lead, helper] = [await node.newDefinition("Crew lead"), await node.newDefinition("Crew helper")];
      const made = await node.client.post("mutation($input:CreateAgentTeamDefinitionInput!){createAgentTeamDefinition(input:$input){id}}", { input: {
        name: "Delegated crew", description: "Team", instructions: "Work.", coordinatorMemberName: "lead",
        nodes: [{ memberName: "lead", ref: lead, refScope: "SHARED" }, { memberName: "helper", ref: helper, refScope: "SHARED" }] } });
      expect(made.errors).toBeUndefined();
      const agent = await delegator();
      try {
        agent.send("delegator hands to a team"); await arrivedOnce("delegator hands to a team", "default", false);
        await agent.connect();

        states.set("codex-turn", "holdLimit"); states.set("release-limit", "complete");
        const crew = await agent.delegateToTeam("/delegated_crew", "crew work");
        await until(() => turnsWith("crew work").length === 1, "the delegated Team's member is in its turn", 15_000);
        await until(() => !activeRuns().includes(crew.coordinator), "the delegated Team is unloaded", 90_000);
        states.set("codex-turn", "complete");
        await until(() => agent.status() === "idle", "the delegator waits, idle");
        const folder = (await new AgentMemoryLocationService({ memoryDir: appConfigProvider.config.getMemoryDir() })
          .listRootAgentMemoryDirs({ kind: "agent_team", runId: crew.teamRunId })).get(crew.coordinator)!;
        expect(openTurnFailureOf(folder)).toMatchObject({ errorKind: "usage_limit" });
        expect(fs.existsSync(path.join(folder, "stopped_turn_failure.json"))).toBe(false); // going quiet is nobody's Stop

        const before = noticeCount();
        expect(await action("use", id)).toMatchObject({ code: null, agentsNotStopped: 0 });
        const [continued] = await noticesSince(before, 1);
        await pause(1_500);
        expect(noticeCount()).toBe(before + 1);
        expect(continued!.account).toBe(id);
        expect(textOf(continued!)).toContain(`/${crew.coordinator}/work_journal/`);
        expect(textOf(continued!)).toContain(UNFINISHED);
        expect(activeRuns()).toContain(crew.coordinator);
      } finally {
        states.set("release-limit", ""); states.set("codex-turn", "complete");
        agent.socket.terminate();
        await agent.stop();
        appConfigProvider.config.set(TASK_EXECUTION_IDLE_SHUTDOWN_GRACE_SETTING_KEY, grace ?? "");
      }
    }), 150_000);
});
