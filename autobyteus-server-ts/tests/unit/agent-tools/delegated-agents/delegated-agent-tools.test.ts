import { afterEach, describe, expect, it, vi } from "vitest";
import { ToolConfig } from "autobyteus-ts/tools/tool-config.js";
import type { AgentExecutionStatus } from "@autobyteus/collaboration-stream-contracts";
import { DelegatedRunResolver } from "../../../../src/agent-collaboration/execution/task/delegated-run-resolver.js";
import { DelegatedAgentStatus } from "../../../../src/agent-collaboration/execution/task/delegated-agent-status.js";
import { DelegatedRuntimeModel } from "../../../../src/agent-collaboration/execution/task/delegated-runtime-model.js";
import { delegatedRunStatusOf } from "../../../../src/agent-collaboration/running/running-agent-entry.js";
import { RuntimeChoiceError } from "../../../../src/agent-collaboration/runtime-choice/runtime-choice.js";
import type { RuntimeChoiceCheck } from "../../../../src/agent-collaboration/runtime-choice/runtime-choice-check.js";
import { delegatedAgentTools } from "../../../../src/agent-tools/delegated-agents/agent-runtime-model-contract.js";
import { delegatedAgentToolClass } from "../../../../src/agent-tools/delegated-agents/delegated-agents-tools.js";
import { setDelegatedAgentServices } from "../../../../src/agent-tools/delegated-agents/agent-status-contract.js";
import { DelegatedAgentsMcpAdapterProvider } from "../../../../src/agent-tools/mcp/providers/delegated-agents-mcp-adapter-provider.js";
import { testExecutionTree, testAgentNode } from "../../../fixtures/current-team-run-fixtures.js";
import { RunTraceFixture } from "../../../helpers/turn-failure-fakes.js";

const team = { target_team_run_id: "team" };
const agent = { target_agent_run_id: "agent" };
const choice = { runtime: "codex_app_server", model: "next", settings: { reasoning_effort: "high" } };
const named = { members: [{ name: "b", ...choice }] };
const root = { rootSubjectKind: "agent_team", rootRunId: "parent" } as const;
const identity = { root, memberAddress: "/manager", agentRunId: "caller" };
const taskDelegation = { identity, commands: { root, ownedTaskOf: () => null,
  delegationSource: async () => ({ sender: identity, senderRun: root, resolvePlacement: vi.fn() }) } };
const get = "get_agent_runtime_model", status = "get_agent_status", update = "update_agent_runtime_model";
let release: () => void;
afterEach(() => release?.());

type State = Readonly<{ status: AgentExecutionStatus; backgroundTasks?: number }>;
/** `folders`: each agent's memory folder, by its run ID. `states`: the live agent's (first) and the live members' states. */
function fixture(live = true, folders: Readonly<Record<string, string>> = {},
  states: readonly State[] = [{ status: "idle" }, { status: "offline" }, { status: "error", backgroundTasks: 1 }]) {
  const tree = testExecutionTree({ children: ["a", "b", "c"].map(n => testAgentNode("/" + n)), coordinatorAddress: "/a", rootTeamRunId: "team" });
  const members = tree.rootTeam.members;
  const entry = (id: string, linkedAt = "1", delegatorAgentRunId = "caller") => ({
    delegatedFrom: { delegatingRun: root, delegatorAgentRunId }, recipientAddress: "/" + id, linkedAt, entryAgentRunId: id,
  });
  const own = vi.fn(async ({ agentRunId }: { agentRunId?: string }) => agentRunId === "old" ? entry("old") : null);
  const resolver = new DelegatedRunResolver({
    tasksOf: ({ agentRunId, teamRunId }: { agentRunId?: string; teamRunId?: string }) =>
      teamRunId === "team" ? [entry("team")] : agentRunId === "agent" ? [entry("agent")] :
      agentRunId === "peer" ? [{ ...entry("peer"), nodeId: "remote" }] :
      agentRunId === "taken" ? [entry("taken", "2", "another"), entry("taken")] : [],
    topOf: () => root, agentsOf: async () => members,
    runOfAgent: async (id: string) => id.startsWith("run-") ? { rootSubjectKind: "agent_team", rootRunId: "team" } :
      id === "mate" ? root : null,
  } as never, { of: own } as never);
  const getTeamRunResumeConfig = vi.fn(async () => ({ executionTree: tree }));
  const getAgentRunResumeConfig = vi.fn(async () => ({ metadataConfig: members[0]!.launchConfiguration }));
  const saved = { success: true, outcome: "UPDATED", stopped: { team: false, interruptedAddresses: [] as string[] } };
  const updateTeamRunSelections = vi.fn(async () => saved);
  const updateAgentRunSelection = vi.fn(async () => ({ success: true, outcome: "UPDATED", interrupted: false, message: "Saved." }));
  const configs = { getTeamRunResumeConfig, getAgentRunResumeConfig, updateTeamRunSelections, updateAgentRunSelection };
  const check = vi.fn(async ({ requests }: Parameters<RuntimeChoiceCheck["check"]>[0]) => ({
    launches: new Map(requests.map(({ key, request }) => [key, { launch: { runtimeKind: request.runtime,
      llmModelIdentifier: request.model, llmConfig: request.settings ?? null } }])), launchNotes: [],
  }));
  const runs = {
    agentRuns: { getAgentRun: () => live ? { getStatusSnapshot: () => ({ status: states[0]!.status, background_tasks_running: 0 }) } : null },
    teamRuns: { getActiveTeamRun: () => live ? { getLeafAgentStatusSnapshots: () => members.map((m, i) => ({
      execution: { agentRunId: m.agentRunId, memberAddress: m.address },
      details: { status: states[i]!.status, backgroundTasksRunning: states[i]!.backgroundTasks ?? 0 },
    })) } : null },
  };
  const listRootAgentMemoryDirs = vi.fn(async (_run: unknown) => new Map(Object.entries(folders)));
  release = setDelegatedAgentServices({ status: new DelegatedAgentStatus(resolver, runs as never, configs as never, { listRootAgentMemoryDirs }),
    model: new DelegatedRuntimeModel(resolver, configs as never, { check } as never) });
  return { ...configs, saved, check, own, listRootAgentMemoryDirs };
}

async function native(name: string, args: Record<string, unknown>) {
  const Tool = delegatedAgentToolClass(delegatedAgentTools.find(tool => tool.name === name)!);
  const tool = new Tool(new ToolConfig({ taskDelegation }));
  return JSON.parse(String(await tool.execute({}, args)));
}
async function mcp(name: string, rawArguments: Record<string, unknown>) {
  const adapter = new DelegatedAgentsMcpAdapterProvider().getAdapters().find(tool => tool.definition.name === name)!;
  const answer = await adapter.execute({ session: { executionCapabilities: { kind: "collaboration_member", taskDelegation } } as never, rawArguments });
  if (answer.kind !== "mcp_tool_result") throw new Error("Expected MCP result");
  return answer.result.structuredContent;
}

it("requires a bound caller, and the MCP adapter is not offered without one", () => {
  for (const tool of delegatedAgentTools) expect(() => new (delegatedAgentToolClass(tool))()).toThrow(/bound/);
  for (const adapter of new DelegatedAgentsMcpAdapterProvider().getAdapters()) expect(adapter.isAvailable({ sender: null } as never)).toBe(false);
});
it.each([
  ["idle", 0, "idle"], ["error", 0, "error"], ["idle", 1, "running"], ["error", 1, "running"],
  ["offline", 0, "stopped"], ["processing", 0, "running"],
] as const)("maps %s with %i background tasks", (state, count, expected) => {
  expect(delegatedRunStatusOf({ status: state, backgroundTasksRunning: count } as never)).toBe(expected);
});
describe.each([native, mcp])("delegated run tools via %s", call => {
  it.each([true, false])("reads choices and each activity without activation (live=%s)", async live => {
    const f = fixture(live);
    expect(await call(status, team)).toMatchObject({ ...team, status: live ? "running" : "stopped",
      members: ["idle", "stopped", "running"].map((state, index) => ({ status: live ? state : "stopped", name: "abc"[index] })) });
    expect(await call(status, agent)).toMatchObject({ ...agent, status: live ? "idle" : "stopped" });
    if (live) expect(f.getTeamRunResumeConfig).not.toHaveBeenCalled();
    expect(await call(get, team)).toMatchObject({ ...team, members: ["a", "b", "c"].map(name => ({ name, model: "test-model" })) });
    expect(await call(get, agent)).toMatchObject({ ...agent, model: "test-model" });
    expect(f.updateTeamRunSelections).not.toHaveBeenCalled();
    expect(f.updateAgentRunSelection).not.toHaveBeenCalled();
  });

  describe("a failed turn (autobyteus-998)", () => {
    const message = "You've hit your usage limit. Visit https://chatgpt.com/settings/usage to purchase more credits or try again at Jan 4th, 2027 4:44 AM.";
    /** The fixture's clock gives the first turn's failure this time. */
    const failed_at = "1970-01-01T00:16:42.000Z";
    const usageLimit = { error_kind: "usage_limit", message, failed_at };
    const traces: RunTraceFixture[] = [];
    afterEach(() => { for (const run of traces.splice(0)) run.cleanup(); });
    const traced = () => { const run = new RunTraceFixture("status-998-"); traces.push(run); return run; };
    const failedRun = () => traced().user("turn-1").failure("turn-1", { message });
    const workedRun = () => traced().user("turn-1").assistant("turn-1");

    it("a stopped agent reads error, stopped, and the runtime's own reason", async () => {
      const f = fixture(false, { agent: failedRun().dir });
      expect(await call(status, agent)).toEqual({ ...agent, name: "agent", status: "error", stopped: true, failure: usageLimit });
      expect(f.listRootAgentMemoryDirs.mock.calls).toEqual([[{ kind: "agent", runId: "agent" }]]);
    });

    it("a live agent reads error with the reason, and is not called stopped", async () => {
      fixture(true, { agent: failedRun().dir }, [{ status: "error" }]);
      expect(await call(status, agent)).toEqual({ ...agent, name: "agent", status: "error", failure: usageLimit });
    });

    it("a failure that is no usage limit names no kind; a live error that was no failed turn has no failure", async () => {
      const crashed = traced().user("turn-1").failure("turn-1", { message: "Codex app server process closed unexpectedly (0).", errorKind: null });
      fixture(false, { agent: crashed.dir });
      expect(await call(status, agent)).toEqual({ ...agent, name: "agent", status: "error", stopped: true,
        failure: { message: "Codex app server process closed unexpectedly (0).", failed_at } });
      release();
      fixture(true, { agent: workedRun().dir }, [{ status: "error" }]);
      expect(await call(status, agent)).toEqual({ ...agent, name: "agent", status: "error" });
    });

    it("a stopped team reads error; only the failed member carries the reason", async () => {
      const f = fixture(false, { "run-a": workedRun().dir, "run-b": failedRun().dir });
      expect(await call(status, team)).toEqual({ ...team, name: "team", status: "error", stopped: true, members: [
        { name: "a", target_agent_run_id: "run-a", status: "stopped" },
        { name: "b", target_agent_run_id: "run-b", status: "error", stopped: true, failure: usageLimit },
        { name: "c", target_agent_run_id: "run-c", status: "stopped" },
      ] });
      expect(f.listRootAgentMemoryDirs.mock.calls).toEqual([[{ kind: "agent_team", runId: "team" }]]);
    });

    it("a live team with a failed member that is not live reads error, not stopped; running while another member works", async () => {
      const folders = { "run-b": failedRun().dir };
      const failedMember = { name: "b", target_agent_run_id: "run-b", status: "error", stopped: true, failure: usageLimit };
      fixture(true, folders, [{ status: "idle" }, { status: "offline" }, { status: "offline" }]);
      expect(await call(status, team)).toEqual({ ...team, name: "team", status: "error", members: [
        { name: "a", target_agent_run_id: "run-a", status: "idle" }, failedMember, { name: "c", target_agent_run_id: "run-c", status: "stopped" }] });
      release();
      fixture(true, folders, [{ status: "running" }, { status: "offline" }, { status: "idle" }]);
      expect(await call(status, team)).toEqual({ ...team, name: "team", status: "running", members: [
        { name: "a", target_agent_run_id: "run-a", status: "running" }, failedMember, { name: "c", target_agent_run_id: "run-c", status: "idle" }] });
    });

    it("a live team's failed member that is still live reads error with the reason, and neither is called stopped", async () => {
      fixture(true, { "run-b": failedRun().dir }, [{ status: "idle" }, { status: "error" }, { status: "idle" }]);
      expect(await call(status, team)).toEqual({ ...team, name: "team", status: "error", members: [
        { name: "a", target_agent_run_id: "run-a", status: "idle" },
        { name: "b", target_agent_run_id: "run-b", status: "error", failure: usageLimit },
        { name: "c", target_agent_run_id: "run-c", status: "idle" }] });
    });

    it("an agent that worked again since is idle, then stopped, without the old failure; an idle one is not looked up", async () => {
      const folders = { agent: failedRun().continueNotice("turn-2").assistant("turn-2").dir };
      const f = fixture(true, folders);
      expect(await call(status, agent)).toEqual({ ...agent, name: "agent", status: "idle" });
      expect(f.listRootAgentMemoryDirs).not.toHaveBeenCalled();
      release();
      fixture(false, folders);
      expect(await call(status, agent)).toEqual({ ...agent, name: "agent", status: "stopped" });
    });
  });

  it("only lets the latest local delegator read a run, including after Task deletion", async () => {
    const f = fixture();
    for (const [id, text] of [["caller", /yourself/], ["mate", /teammate/], ["team", /target_team_run_id/],
      ["run-b", /target_team_run_id "team".*name: "b"/], ["taken", /last delegated/], ["user", /not one/], ["peer", /another node/]] as const) {
      expect(await call(get, { target_agent_run_id: id })).toMatchObject({ message: expect.stringMatching(text) });
    }
    expect(await call(status, { target_team_run_id: "parent" })).toMatchObject({ message: expect.stringMatching(/own team/) });
    expect(f.getTeamRunResumeConfig).not.toHaveBeenCalled();
    expect(f.getAgentRunResumeConfig).not.toHaveBeenCalled();
    expect(await call(get, { target_agent_run_id: "old" })).toMatchObject({ model: "test-model" });
  });

  it("refuses ambiguous targets, invalid members or unavailable models before Save", async () => {
    const f = fixture();
    for (const input of [{ ...team, ...agent, runtime_model: choice }, { ...agent, runtime_model: named },
      { ...team, runtime_model: { members: [{ ...choice, name: "d" }] } }]) {
      expect(await call(update, input)).toMatchObject({ updated: false });
    }
    f.check.mockRejectedValueOnce(new RuntimeChoiceError(["b: use model X"], " or delegate without runtime_model."));
    expect(await call(update, { ...team, runtime_model: named })).toEqual({ updated: false, message: "Invalid runtime_model: b: use model X" });
    expect(f.updateTeamRunSelections).not.toHaveBeenCalled();
    expect(f.updateAgentRunSelection).not.toHaveBeenCalled();
  });

  it("names running members, only interrupts on consent and reports it even after a failed write", async () => {
    const f = fixture();
    Object.assign(f.saved, { success: false, outcome: "MEMBERS_RUNNING", runningMemberAddresses: ["/b"] });
    expect(await call(update, { ...team, runtime_model: named })).toMatchObject({ updated: false, running: ["b"], message: expect.stringContaining("stop_if_running") });
    expect(f.updateTeamRunSelections).toHaveBeenCalledWith({ teamRunId: "team", mayStop: "idle",
      launchSource: { origin: "delegator", chooser: "manager", fallbacks: [] }, selectionPatches: [{ scopeKind: "CONFIGURED_AGENT",
        scopeAddress: "/b", llmConfig: choice.settings, runtimeKind: choice.runtime, llmModelIdentifier: choice.model }] });
    Object.assign(f.saved, { outcome: "PERSISTENCE_FAILED", message: "write failed" });
    f.saved.stopped.interruptedAddresses.push("/b");
    expect(await call(update, { ...team, runtime_model: named, stop_if_running: true })).toMatchObject({ updated: false, interrupted: ["b"] });
    expect(f.updateTeamRunSelections).toHaveBeenLastCalledWith(expect.objectContaining({ mayStop: "all" }));
  });

  it("names the interrupted workers on a failed stop of a Team or individual", async () => {
    const f = fixture();
    Object.assign(f.saved, { success: false, outcome: "STOP_FAILED", message: "release failed" });
    f.saved.stopped.interruptedAddresses.push("/a", "/b");
    expect(await call(update, { ...team, runtime_model: choice, stop_if_running: true }))
      .toMatchObject({ updated: false, interrupted: ["a", "b"], message: "release failed" });
    f.updateAgentRunSelection.mockResolvedValueOnce({ success: false, outcome: "STOP_FAILED", interrupted: true, message: "failed" });
    expect(await call(update, { ...agent, runtime_model: choice, stop_if_running: true }))
      .toMatchObject({ updated: false, interrupted: ["agent"], message: "failed" });
  });

  it("expands the whole team into one Save; a named choice wins", async () => {
    const f = fixture();
    expect(await call(update, { ...team, runtime_model: { ...named, runtime: "autobyteus", model: "default" } })).toMatchObject({ ...team, updated: true });
    expect(f.updateTeamRunSelections).toHaveBeenCalledWith(expect.objectContaining({ selectionPatches: ["/", "/a", "/b", "/c"].map(scopeAddress =>
      expect.objectContaining({ scopeAddress, llmModelIdentifier: scopeAddress === "/b" ? "next" : "default" })) }));
    expect(f.updateTeamRunSelections).toHaveBeenCalledOnce();
  });

  it("uses the current stop decision, not a prior idle status; reads back the result", async () => {
    const f = fixture();
    expect(await call(status, agent)).toMatchObject({ status: "idle" });
    f.updateAgentRunSelection.mockResolvedValueOnce({ success: false, outcome: "RUN_ACTIVE", interrupted: false, message: "Busy." });
    expect(await call(update, { ...agent, runtime_model: choice })).toMatchObject({ updated: false, running: ["agent"] });
    f.updateAgentRunSelection.mockResolvedValueOnce({ success: true, outcome: "UPDATED", interrupted: true, message: "Saved." });
    expect(await call(update, { ...agent, runtime_model: choice, stop_if_running: true })).toMatchObject({ ...agent, updated: true, interrupted: ["agent"] });
  });
});
