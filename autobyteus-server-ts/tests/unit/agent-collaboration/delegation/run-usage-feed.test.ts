import { describe, expect, it } from "vitest";
import { AgentRunEventType } from "../../../../src/agent-execution/domain/agent-run-event.js";
import { DelegationIndex } from "../../../../src/agent-collaboration/delegation/delegation-index.js";
import { RunUsageFeed } from "../../../../src/agent-collaboration/delegation/run-usage-feed.js";
import type { AgentRunActivityListener } from "../../../../src/agent-collaboration/execution/agent-run-activity.js";
import type { RootExecutionIdentity } from "../../../../src/agent-collaboration/execution/domain/root-execution-identity.js";
import { ActiveCollaborationRootDirectory } from "../../../../src/agent-collaboration/execution/services/active-collaboration-root-directory.js";
import { InMemoryTaskExecutionResources } from "../../../fixtures/task-execution-resource-fixtures.js";
import { NO_RUN_PARTS } from "../../../helpers/run-agents-reader.js";

const TEAM: RootExecutionIdentity = { rootSubjectKind: "agent_team", rootRunId: "team" };
const UNIT: RootExecutionIdentity = { rootSubjectKind: "agent_team", rootRunId: "unit" };
const HELPER: RootExecutionIdentity = { rootSubjectKind: "agent", rootRunId: "helper" };
const REVIEWERS: RootExecutionIdentity = { rootSubjectKind: "agent_team", rootRunId: "reviewers" };

/** The real directory of live runs and the real delegation tree: what a saved usage event tells whom. */
const world = async () => {
  const directory = new ActiveCollaborationRootDirectory();
  const live = (root: RootExecutionIdentity, agents: string[], former: string[] = []) => directory.reserve(root, {
    hasAgentExecution: (id) => agents.includes(id), ownsAgentRun: (id) => [...agents, ...former].includes(id), remoteNodeOf: () => null,
    deliverExactAgentMessage: async () => { throw new Error("not in this test"); }, deliverToPeerRun: async () => { throw new Error("not in this test"); },
  }).commit();
  live(TEAM, ["lead"], ["left"]);
  live(UNIT, ["writer"]);
  live(HELPER, ["helper"]);
  live(REVIEWERS, ["reviewer"]);
  const tasks = new InMemoryTaskExecutionResources();
  const tree = new DelegationIndex(() => tasks, NO_RUN_PARTS);
  tree.build();
  tasks.setEntriesListener(tree);
  let event: AgentRunActivityListener = () => undefined;
  const told: string[] = [];
  new RunUsageFeed({
    activity: { subscribe: (listener) => { event = listener; return () => undefined; } }, activeRoots: directory, tree,
    containerOf: (run) => run.rootRunId === "unit" ? { rootSubjectKind: "agent_org", rootRunId: "org" } : null,
    usageChanged: (run) => told.push(`${run.rootSubjectKind}:${run.rootRunId}`),
  });
  const toldBy = (agentRunId: string, eventType: Parameters<AgentRunActivityListener>[2] = AgentRunEventType.TOKEN_USAGE_UPDATED) => {
    told.length = 0;
    event(agentRunId, 1, eventType);
    return [...told];
  };
  return { tasks, toldBy };
};

describe("RunUsageFeed (C-5a): who is told that its usage changed", () => {
  it("a Team and an Org are told of their members' usage when nobody ever delegated", async () => {
    const { toldBy } = await world();
    expect(toldBy("lead")).toEqual(["agent_team:team"]);
    expect(toldBy("writer")).toEqual(["agent_team:unit", "agent_org:org"]);
  });

  it("a member that left its Team and still works counts for the Team", async () => {
    expect((await world()).toldBy("left")).toEqual(["agent_team:team"]);
  });

  it("the runs above a delegated run are told at every depth, and the Org of the one at the top, each once", async () => {
    const { tasks, toldBy } = await world();
    tasks.addTask("T1");
    await tasks.linkNewTaskExecution({ role: "assigned", taskId: "T1", recipientAddress: "/helper", delegatedFrom: { delegatingRun: UNIT, delegatorAgentRunId: "writer" }, execution: { agentRunId: "helper" } });
    await tasks.linkNewTaskExecution({ role: "subWork", recipientAddress: "/reviewers", delegatedFrom: { delegatingRun: HELPER, delegatorAgentRunId: "helper" }, execution: { teamRunId: "reviewers" }, teamCoordinatorAgentRunId: "reviewer" });
    expect(toldBy("reviewer")).toEqual(["agent_team:reviewers", "agent:helper", "agent_team:unit", "agent_org:org"]);
    tasks.close("T1");
    expect(toldBy("helper")).toEqual(["agent:helper", "agent_team:unit", "agent_org:org"]);
  });

  it("an application's agent, which has no root here, is its own run; another event tells nobody", async () => {
    const { toldBy } = await world();
    expect(toldBy("app-agent")).toEqual(["agent:app-agent"]);
    expect(toldBy("lead", AgentRunEventType.SEGMENT_CONTENT)).toEqual([]);
  });
});
