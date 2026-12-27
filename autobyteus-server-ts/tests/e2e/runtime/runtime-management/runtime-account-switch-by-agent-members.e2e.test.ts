/**
 * autobyteus-979 (AC-003, AC-005, AC-006): the agent that switches the account is a Team's member, an Agent directly in an
 * Org, or an agent with a delegated agent at work. The others on the runtime are stopped and continued while it goes on;
 * it is stopped once its turn has ended, and its collaborators stay open. On the BUILT server (`dist/app.js`), each agent
 * calling the Agent Tools MCP server of its own session. Stand-in vendor programs and synthetic sign-ins.
 * Prerequisite: pnpm -C autobyteus-server-ts build. From autobyteus-server-ts under TESTING.md's clean environment:
 * pnpm exec vitest run tests/e2e/runtime/runtime-management/runtime-account-switch-by-agent-members.e2e.test.ts --no-watch
 */
import "reflect-metadata";
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { fakeRuntimeState, prepareFakeRuntimes } from "../../helpers/agent-runtimes-e2e-harness.js";
import { memberStreamPath } from "../../helpers/agent-stream-frames.js";
import { until } from "../../helpers/agy-runtime-error-fixture.js";
import {
  agentSwitchKit, CODEX, CODEX_MODEL, HANDOVER, interrupted, lastStatus, LIST, pause, SWITCH, toolsAt, type AgentTools,
} from "../../helpers/runtime-account-switch-by-agent.js";
import { builtRuntimeAccountsNode } from "../../helpers/runtime-accounts-built-node.js";
import type { runtimeAccountsClient } from "../../helpers/runtime-accounts-e2e-node.js";
import { flattenE2eConfiguredAgentExecutions } from "../../helpers/team-run-metadata-helpers.js";
import { sendE2eSendMessageCommand } from "../../helpers/websocket-command-helpers.js";

const fake = prepareFakeRuntimes({ label: "account-switch-by-member", grokInstalled: false });
const states = fakeRuntimeState(fake.stateDir);
const built = builtRuntimeAccountsNode(fake, "account-switch-by-member", [CODEX]);
let node: ReturnType<typeof runtimeAccountsClient>;
let added = "";
const { lines, turnsWith, notices, codexToolServer, newDefinition, agentWith, hears, accountInUse, terminate } =
  agentSwitchKit(states, () => node);

beforeAll(async () => {
  states.set("codex-account", "signedIn");
  states.set("codex-turn", "complete");
  states.set("codex-track-accounts", "yes");
  node = await built.start();
  added = await node.login(CODEX);
}, 180_000);

afterAll(async () => {
  try { await built.dispose(); }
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
const launch = () => ({ runtimeKind: CODEX, llmModelIdentifier: CODEX_MODEL, autoExecuteTools: true, workspaceRootPath: node.newFolder() });
const teamDefinition = async (members: readonly (readonly [string, string])[]) =>
  (await gql("mutation($input:CreateAgentTeamDefinitionInput!){createAgentTeamDefinition(input:$input){id}}", { input: {
    name: "Crew " + randomUUID().slice(0, 8), description: "Team", instructions: "Work.", coordinatorMemberName: members[0]![0],
    nodes: members.map(([memberName, ref]) => ({ memberName, ref, refScope: "SHARED" })) } })).createAgentTeamDefinition.id as string;

/** A window on one member of an open Team or Org: its own stream, and a message to it through the root's window. */
const memberWindow = async (rootKind: "agent_team" | "agent_org", rootRunId: string, runId: string, send: (content: string) => void) => {
  const { socket, frames } = await node.open(memberStreamPath(runId, rootKind, rootRunId));
  return { runId, socket, frames, send, status: () => lastStatus(frames) };
};
type Member = Awaited<ReturnType<typeof memberWindow>>;
type Root = { asker: Member; other: Member; close: () => Promise<void> };

/** A Team: `lead` may switch accounts, `helper` only works. */
const openTeam = async (): Promise<Root> => {
  const [asking, working] = [await newDefinition([LIST, SWITCH]), await newDefinition([])];
  const config = launch();
  const made = (await gql("mutation($input:CreateAgentTeamRunInput!){createAgentTeamRun(input:$input){success message teamRunId}}", { input: {
    teamDefinitionId: await teamDefinition([["lead", asking], ["helper", working]]), teamConfigs: [{ teamAddress: "/", ...config }],
    memberConfigs: [{ memberAddress: "/lead", agentDefinitionId: asking, ...config },
      { memberAddress: "/helper", agentDefinitionId: working, ...config }] } })).createAgentTeamRun;
  expect(made.success, made.message).toBe(true);
  const teamRunId = made.teamRunId as string;
  const tree = (await gql("query($id:String!){getTeamRunResumeConfig(teamRunId:$id){executionTree}}", { id: teamRunId })).getTeamRunResumeConfig.executionTree;
  const members = flattenE2eConfiguredAgentExecutions(tree);
  const idOf = (address: string) => members.find((member) => member.memberAddress === address)!.agentRunId;
  const root = await node.open("/ws/agent-team/" + teamRunId);
  const member = (address: string) => memberWindow("agent_team", teamRunId, idOf(address),
    (content) => sendE2eSendMessageCommand(root.socket, { agent_run_id: idOf(address), content }));
  const [asker, other] = [await member("/lead"), await member("/helper")];
  return { asker, other, close: async () => {
    for (const one of [asker, other, root]) one.socket.terminate();
    await gql("mutation($id:String!){terminateAgentTeamRun(teamRunId:$id){success}}", { id: teamRunId });
  } };
};

/** An Org: `/direct` may switch accounts, `/crew/worker` of its Team only works. */
const openOrg = async (): Promise<Root> => {
  const [asking, working] = [await newDefinition([LIST, SWITCH]), await newDefinition([])];
  const team = await teamDefinition([["lead", working], ["worker", working]]);
  const org = (await gql("mutation($input:CreateAgentOrgDefinitionInput!){createAgentOrgDefinition(input:$input){id}}", { input: {
    name: "Org " + randomUUID().slice(0, 8), description: "Org", instructions: "Work.", handoffs: [], members: [
      { memberName: "direct", ref: asking, refType: "AGENT", refScope: "SHARED" },
      { memberName: "crew", ref: team, refType: "AGENT_TEAM", refScope: "SHARED" }] } })).createAgentOrgDefinition.id;
  const made = (await gql("mutation($input:CreateAgentOrgRunInput!){createAgentOrgRun(input:$input){success message agentOrgRunId}}", { input: {
    agentOrgDefinitionId: org, agentOverrides: [], rootConfiguration: { ...launch(), llmConfig: null } } })).createAgentOrgRun;
  expect(made.success, made.message).toBe(true);
  const orgRunId = made.agentOrgRunId as string;
  type Node = { address: string; agentRunId?: string; members?: Node[] };
  const tree = (await gql("query($id:String!){getAgentOrgRunConfig(orgRunId:$id){executionTree}}", { id: orgRunId })).getAgentOrgRunConfig.executionTree;
  const agents = (tree.rootOrg.members as Node[]).flatMap((one) => one.members ?? [one]);
  const idOf = (address: string) => agents.find((one) => one.address === address)!.agentRunId!;
  const root = await node.open("/ws/agent-org/" + orgRunId);
  const member = (address: string) => memberWindow("agent_org", orgRunId, idOf(address), (content) => {
    const id = "e2e-" + randomUUID();
    root.socket.send(JSON.stringify({ type: "SEND_MESSAGE", payload: { root_subject_kind: "agent_org", root_run_id: orgRunId,
      target_agent_run_id: idOf(address), command_id: id, content, context_file_paths: [], image_urls: [], message_id: id,
      dedupe_key: "agent_run_input:e2e:" + id } }));
  });
  const [asker, other] = [await member("/direct"), await member("/crew/worker")];
  return { asker, other, close: async () => {
    for (const one of [asker, other, root]) one.socket.terminate();
    await gql("mutation($id:String!){terminateAgentOrgRun(agentOrgRunId:$id){success}}", { id: orgRunId });
  } };
};

it.each([["a Team", openTeam], ["an Org", openOrg]] as const)(
  "a member of %s switches: another member is continued while it answers, and it is stopped once it has answered", async (kind, open) => {
    await node.actionsFor(CODEX)("use", "default");
    const root = await open();
    let tools: AgentTools | undefined;
    try {
      const { asker, other } = root;
      states.set("codex-turn", "inProgress");
      await hears(other, kind + " long job", "default");
      await until(() => other.status() === "running", "the other member works");
      states.set("codex-turn", "held");
      states.set("release-turn", "");
      await hears(asker, kind + " switch our account", "default");
      states.set("codex-turn", "complete");
      tools = await toolsAt(codexToolServer()); // the asker's program started last
      const before = notices().length;

      const switched = await tools.call(SWITCH, { runtime: CODEX, account_id: added });
      expect(switched.answer).toMatchObject({ runtime: CODEX, accountInUse: { accountId: added }, agentsFailedToStop: 0 });
      expect(await accountInUse(CODEX)).toEqual([added]);
      await until(() => notices().length > before, "the other member is continued", 30_000);
      await pause(1_500);
      // Only the other member: the asker is still in its turn.
      expect(notices().slice(before).map((turn) => turn.account)).toEqual([added]);
      expect(JSON.stringify(notices()[before]!.text)).toContain(`/work_journal/`);
      expect(JSON.stringify(notices()[before]!.text)).toContain(other.runId);
      expect(interrupted(other)).toHaveLength(1);
      expect([asker.status(), interrupted(asker).length]).toEqual(["running", 0]);

      states.set("release-turn", "complete");
      await until(() => asker.status() === "offline", "the asker is stopped once it has answered", 30_000);
      expect(interrupted(asker)).toHaveLength(0);
      await pause(1_500);
      expect(notices()).toHaveLength(before + 1); // the asker had nothing left to continue
      const next = await hears(asker, kind + " next question", added);
      expect(JSON.stringify(next.text)).toContain(HANDOVER);
      await until(() => asker.status() === "idle", "answered on the new account", 30_000);
    } finally {
      states.set("codex-turn", "complete");
      states.set("release-turn", "");
      await tools?.close();
      await root.close();
    }
  }, 120_000);

it("a manager switches while its delegated agent works: the delegated agent goes on, and its report reaches the manager on the new account", async () => {
  await node.actionsFor(CODEX)("use", "default");
  await newDefinition(["send_message_to"], "Delegate979");
  states.set("codex-turn", "held");
  states.set("release-turn", "");
  const manager = await agentWith(CODEX, CODEX_MODEL, [LIST, SWITCH, "list_available_agents", "delegate_task", "send_message_to"]);
  let managerTools: AgentTools | undefined;
  let delegateTools: AgentTools | undefined;
  try {
    await hears(manager, "delegate the job, then switch", "default");
    managerTools = await toolsAt(codexToolServer());
    const available = await managerTools.call("list_available_agents");
    const address = /\/delegate979[a-z0-9-]*/i.exec(available.text)?.[0];
    expect(address, available.text).toBeTruthy();
    states.set("codex-turn", "inProgress");
    const delegated = await managerTools.call("delegate_task", { recipient_address: address, description: "the delegated job" });
    expect(delegated.answer, delegated.text).toMatchObject({ delegated: true });
    const delegateRunId = delegated.answer.target_agent_run_id as string;
    await until(() => turnsWith("the delegated job").length > 0, "the delegated agent works", 30_000);
    expect(turnsWith("the delegated job")[0]!.account).toBe("default");
    states.set("codex-turn", "complete");
    const before = notices().length;
    const started = lines("codex-thread-start-configs.jsonl").length;

    expect((await managerTools.call(SWITCH, { runtime: CODEX, account_id: added })).answer).toMatchObject({ agentsFailedToStop: 0 });
    await until(() => notices().length > before, "the delegated agent is continued", 30_000);
    await pause(1_500);
    expect(notices().slice(before).map((turn) => turn.account)).toEqual([added]);
    expect(JSON.stringify(notices()[before]!.text)).toContain(delegateRunId);
    expect([manager.status(), interrupted(manager).length]).toEqual(["running", 0]);
    expect(lines("codex-thread-start-configs.jsonl")).toHaveLength(started + 1);
    delegateTools = await toolsAt(codexToolServer()); // the delegated agent's new program

    states.set("release-turn", "complete");
    await until(() => manager.status() === "offline", "the manager is stopped once it has answered", 30_000);
    const report = await delegateTools.call("send_message_to", { target_agent_run_id: manager.runId, content: "the delegate reports: done" });
    expect(report.refused, report.text).toBe(false);
    await until(() => turnsWith("the delegate reports: done").length > 0, "the report wakes the manager", 30_000);
    expect(turnsWith("the delegate reports: done")[0]!.account).toBe(added);
    expect(JSON.stringify(turnsWith("the delegate reports: done")[0]!.text)).toContain(HANDOVER);
    await until(() => manager.status() === "idle", "the manager answered it", 30_000);
    expect(notices()).toHaveLength(before + 1);
  } finally {
    states.set("codex-turn", "complete");
    states.set("release-turn", "");
    await managerTools?.close();
    await delegateTools?.close();
    manager.socket.terminate();
    await terminate(manager.runId);
  }
}, 120_000);
