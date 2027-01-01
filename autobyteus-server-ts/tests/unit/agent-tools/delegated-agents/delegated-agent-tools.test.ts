import { afterEach, describe, expect, it, vi } from "vitest";
import { ToolConfig } from "autobyteus-ts/tools/tool-config.js";
import type { AgentExecutionStatus } from "@autobyteus/collaboration-stream-contracts";
import { DelegatedRunResolver } from "../../../../src/agent-collaboration/execution/task/delegated-run-resolver.js";
import { DelegatedAgentStatus } from "../../../../src/agent-collaboration/execution/task/delegated-agent-status.js";
import { DelegatedRuntimeModel } from "../../../../src/agent-collaboration/execution/task/delegated-runtime-model.js";
import { delegatedRunStatusOf } from "../../../../src/agent-collaboration/running/running-agent-entry.js";
import type { AgentMemoryPaths } from "../../../../src/agent-memory/domain/agent-memory-location.js";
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
/**
 * `folders`: each agent's memory folder, by its run ID (`/memory/<run ID>` otherwise). `states`: the live agent's (first) and
 * the live members' states. `places`: the memory places that are there, by memory folder; none unless a case sets them.
 */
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
  const memoryOf = (runId: string) => folders[runId] ?? `/memory/${runId}`;
  const agentRun = { agentDefinitionId: "agent-solo", memoryDir: memoryOf("agent") };
  const getTeamRunResumeConfig = vi.fn(async () => ({ executionTree: tree }));
  const getAgentRunResumeConfig = vi.fn(async () => ({ metadataConfig: { ...members[0]!.launchConfiguration, ...agentRun } }));
  const saved = { success: true, outcome: "UPDATED", stopped: { team: false, interruptedAddresses: [] as string[] } };
  const updateTeamRunSelections = vi.fn(async () => saved);
  const updateAgentRunSelection = vi.fn(async () => ({ success: true, outcome: "UPDATED", interrupted: false, message: "Saved." }));
  const configs = { getTeamRunResumeConfig, getAgentRunResumeConfig, updateTeamRunSelections, updateAgentRunSelection };
  const check = vi.fn(async ({ requests }: Parameters<RuntimeChoiceCheck["check"]>[0]) => ({
    launches: new Map(requests.map(({ key, request }) => [key, { launch: { runtimeKind: request.runtime,
      llmModelIdentifier: request.model, llmConfig: request.settings ?? null } }])), launchNotes: [],
  }));
  const runs = {
    agentRuns: { getAgentRun: () => live
      ? { config: agentRun, getStatusSnapshot: () => ({ status: states[0]!.status, background_tasks_running: 0 }) } : null },
    teamRuns: { getActiveTeamRun: () => live ? { getLeafAgentStatusSnapshots: () => members.map((m, i) => ({
      execution: { agentRunId: m.agentRunId, memberAddress: m.address },
      details: { status: states[i]!.status, backgroundTasksRunning: states[i]!.backgroundTasks ?? 0 },
    })) } : null },
  };
  const places = new Map<string, Partial<AgentMemoryPaths>>();
  const locations = members.map(m => ({ agentRunId: m.agentRunId, memoryDir: memoryOf(m.agentRunId), configuredPlacement: m }));
  const listTeamMemberLocations = vi.fn(async (_teamRunId: string) => locations);
  const memoryPathsOf = vi.fn(async ({ memoryDir }: { agentDefinitionId: string; memoryDir: string }): Promise<AgentMemoryPaths> =>
    ({ episodicCatalog: null, semanticMemoryFolder: null, workJournalFolder: null, ...places.get(memoryDir) }));
  const waiting = new Map<string, import("@autobyteus/agent-presentation-contracts").UserActionRequest>();
  release = setDelegatedAgentServices({ status: new DelegatedAgentStatus(resolver, runs as never, configs as never,
    { listTeamMemberLocations, memoryPathsOf } as never, { openRequestOf: id => waiting.get(id) ?? null }),
    model: new DelegatedRuntimeModel(resolver, configs as never, { check } as never) });
  return { ...configs, saved, check, own, agentRun, listTeamMemberLocations, memoryPathsOf, places, locations, memoryOf, waiting, members };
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

it("offers get_agent_status natively and over MCP with a description that ends with the memory paths", () => {
  const description = "Read the status (running, idle, error or stopped) of a local agent or team you delegated, including each team member. " +
    "A reason says that its last turn failed, and why; one that stopped normally has none. Starts nothing. " +
    "waiting_for_user says that it has asked the user for something, and what, and waits for the answer: its work is not finished. " +
    "Only the user can answer it, in that agent's chat; you may remind the user. " +
    "Also gives where each agent's memory is, to read or pass on: episodic_catalog (the list of all its runs), " +
    "semantic_memory_folder (what it has learned) and work_journal_folder (what it did in this run). " +
    "A path is left out when nothing is there yet.";
  expect(delegatedAgentToolClass(delegatedAgentTools.find(tool => tool.name === status)!).getDescription()).toBe(description);
  expect(new DelegatedAgentsMcpAdapterProvider().getAdapters().find(tool => tool.definition.name === status)!.definition.description)
    .toBe(description);
});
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

  it.each([true, false])("gives the open request of only the asking agent and Team member (live=%s)", async live => {
    const { waiting, members } = fixture(live);
    waiting.set("agent", { action: "review", links: ["https://example.com"], reference_files: ["/a"] });
    const first = members[0]!.agentRunId;
    waiting.set(first, { action: "answer_questions", questions: [{ text: "Which?", choices: ["A", "B"] }] });
    expect(await call(status, agent)).toMatchObject({ status: live ? "idle" : "stopped", waiting_for_user: waiting.get("agent") });
    const result = await call(status, team);
    expect(result).not.toHaveProperty("waiting_for_user");
    expect(result.members[0].waiting_for_user).toEqual(waiting.get(first));
    expect(result.members[1]).not.toHaveProperty("waiting_for_user");
    waiting.set("agent", { action: "other", action_name: "Confirm" });
    expect((await call(status, agent)).waiting_for_user).toEqual(waiting.get("agent"));
    waiting.clear();
    expect(await call(status, agent)).not.toHaveProperty("waiting_for_user");
  });

  describe("a failed turn (autobyteus-998)", () => {
    const reason = "You've hit your usage limit. Visit https://chatgpt.com/settings/usage to purchase more credits or try again at Jan 4th, 2027 4:44 AM.";
    const traces: RunTraceFixture[] = [];
    afterEach(() => { for (const run of traces.splice(0)) run.cleanup(); });
    const traced = () => { const run = new RunTraceFixture("status-998-"); traces.push(run); return run; };
    const failedRun = () => traced().user("turn-1").failure("turn-1", { message: reason });
    const workedRun = () => traced().user("turn-1").assistant("turn-1");

    it.each([["stopped", false], ["error", true]] as const)("a failed agent that reads %s says why, in the runtime's own words", async (state, live) => {
      const f = fixture(live, { agent: failedRun().dir }, [{ status: "error" }]);
      expect(await call(status, agent)).toEqual({ ...agent, name: "agent", status: state, reason });
      expect(f.listTeamMemberLocations).not.toHaveBeenCalled();
    });

    it("a failure that is no usage limit gives its message too", async () => {
      const crash = "Codex app server process closed unexpectedly (0).";
      fixture(false, { agent: traced().user("turn-1").failure("turn-1", { message: crash, errorKind: null }).dir });
      expect(await call(status, agent)).toEqual({ ...agent, name: "agent", status: "stopped", reason: crash });
    });

    it("a live error that was no failed turn has no reason", async () => {
      fixture(true, { agent: workedRun().dir }, [{ status: "error" }]);
      expect(await call(status, agent)).toEqual({ ...agent, name: "agent", status: "error" });
    });

    it("a stopped team stays stopped; only the failed member says why", async () => {
      const f = fixture(false, { "run-a": workedRun().dir, "run-b": failedRun().dir });
      expect(await call(status, team)).toEqual({ ...team, name: "team", status: "stopped", members: [
        { name: "a", target_agent_run_id: "run-a", status: "stopped" },
        { name: "b", target_agent_run_id: "run-b", status: "stopped", reason },
        { name: "c", target_agent_run_id: "run-c", status: "stopped" },
      ] });
      expect(f.listTeamMemberLocations.mock.calls).toEqual([["team"]]);
    });

    it.each([["idle", "offline", "stopped"], ["running", "offline", "stopped"], ["error", "error", "error"]] as const)(
      "a live team reads %s, as before, with a failed member that is %s; the member says why", async (teamState, memberState, shown) => {
        const other = teamState === "running" ? "running" : "idle";
        fixture(true, { "run-b": failedRun().dir }, [{ status: other }, { status: memberState }, { status: "idle" }]);
        expect(await call(status, team)).toEqual({ ...team, name: "team", status: teamState, members: [
          { name: "a", target_agent_run_id: "run-a", status: other },
          { name: "b", target_agent_run_id: "run-b", status: shown, reason },
          { name: "c", target_agent_run_id: "run-c", status: "idle" }] });
      });

    it("an agent that worked again since is idle, then stopped, without the old reason", async () => {
      const folders = { agent: failedRun().continueNotice("turn-2").assistant("turn-2").dir };
      fixture(true, folders);
      expect(await call(status, agent)).toEqual({ ...agent, name: "agent", status: "idle" });
      release();
      fixture(false, folders);
      expect(await call(status, agent)).toEqual({ ...agent, name: "agent", status: "stopped" });
    });
  });

  describe("where each agent's memory is (autobyteus-379)", () => {
    const allThree = (owner: string) => ({ episodicCatalog: `/home/episodic/${owner}/catalog.md`,
      semanticMemoryFolder: `/home/semantic/${owner}`, workJournalFolder: `/home/runs/${owner}/work_journal` });
    const named = (owner: string) => ({ episodic_catalog: allThree(owner).episodicCatalog,
      semantic_memory_folder: allThree(owner).semanticMemoryFolder, work_journal_folder: allThree(owner).workJournalFolder });

    it.each([true, false])("gives an agent and each Team member the places that are there, beside the rest (live=%s)", async live => {
      const f = fixture(live, {}, [{ status: "idle" }, { status: "idle" }, { status: "running" }]);
      f.places.set(f.memoryOf("agent"), allThree("agent"));
      f.places.set(f.memoryOf("run-a"), allThree("a"));
      f.places.set(f.memoryOf("run-b"), { semanticMemoryFolder: "/home/semantic/b" });
      f.waiting.set("run-a", { action: "other", action_name: "Confirm" });
      const state = (running: string) => live ? running : "stopped";

      expect(await call(status, agent)).toEqual({ ...agent, name: "agent", status: state("idle"), ...named("agent") });
      const answer = await call(status, team);
      expect(answer).toEqual({ ...team, name: "team", status: state("running"), members: [
        { name: "a", target_agent_run_id: "run-a", status: state("idle"), waiting_for_user: f.waiting.get("run-a"), ...named("a") },
        { name: "b", target_agent_run_id: "run-b", status: state("idle"), semantic_memory_folder: "/home/semantic/b" },
        { name: "c", target_agent_run_id: "run-c", status: state("running") }] });
      expect(Object.keys(answer.members[0])).toEqual(["name", "target_agent_run_id", "status", "waiting_for_user",
        "episodic_catalog", "semantic_memory_folder", "work_journal_folder"]);
      expect(f.memoryPathsOf.mock.calls.map(([run]) => run)).toEqual([
        { agentDefinitionId: "agent-solo", memoryDir: "/memory/agent" },
        ...["a", "b", "c"].map(name => ({ agentDefinitionId: `agent-${name}`, memoryDir: `/memory/run-${name}` }))]);
    });

    it("a member with no stored placement or no location keeps its status and reason and gets no paths", async () => {
      const run = new RunTraceFixture("status-379-");
      try {
        run.user("turn-1").failure("turn-1", { message: "Limit." });
        const f = fixture(false, { "run-b": run.dir });
        for (const id of ["run-a", "run-b", "run-c"]) f.places.set(f.memoryOf(id), allThree(id));
        f.locations.splice(1, 2, { ...f.locations[1]!, configuredPlacement: null as never });
        expect((await call(status, team)).members).toEqual([
          { name: "a", target_agent_run_id: "run-a", status: "stopped", ...named("run-a") },
          { name: "b", target_agent_run_id: "run-b", status: "stopped", reason: "Limit." },
          { name: "c", target_agent_run_id: "run-c", status: "stopped" }]);
      } finally { run.cleanup(); }
    });

    it("a live agent that records no memory folder is read without paths", async () => {
      const f = fixture(true);
      Object.assign(f.agentRun, { memoryDir: null });
      expect(await call(status, agent)).toEqual({ ...agent, name: "agent", status: "idle" });
      expect(f.memoryPathsOf).not.toHaveBeenCalled();
    });
  });

  it("only lets the latest local delegator read a run, including after Task deletion", async () => {
    const f = fixture();
    for (const [id, text] of [["caller", /yourself/], ["mate", /teammate/], ["team", /target_team_run_id/],
      ["run-b", /target_team_run_id "team".*name: "b"/], ["taken", /last delegated/], ["user", /not one/], ["peer", /another node/]] as const) {
      const refused = await call(get, { target_agent_run_id: id });
      expect(refused).toMatchObject({ message: expect.stringMatching(text) });
      // The status read is refused in the same words, with nothing else (so no path).
      expect(await call(status, { target_agent_run_id: id })).toEqual(refused);
    }
    expect(await call(status, { target_team_run_id: "parent" })).toMatchObject({ message: expect.stringMatching(/own team/) });
    expect(f.listTeamMemberLocations).not.toHaveBeenCalled();
    expect(f.memoryPathsOf).not.toHaveBeenCalled();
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
