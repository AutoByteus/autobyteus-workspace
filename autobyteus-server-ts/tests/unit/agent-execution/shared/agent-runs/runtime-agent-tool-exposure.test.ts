import { describe, expect, it } from "vitest";
import {
  automaticCollaborationToolNames,
  buildRuntimeAgentToolExposure,
  isSameRuntimeAgentToolExposure,
  resolveRuntimeAgentToolExposure,
  toRuntimeAgentToolNameSet,
} from "../../../../../src/agent-execution/shared/runtime-agent-tool-exposure.js";
import { testMemberExecutionContext } from "../../../../fixtures/current-team-run-fixtures.js";
import { MemberExecutionContext } from "../../../../../src/agent-collaboration/execution/domain/member-execution-context.js";

const memberExecutionContext = testMemberExecutionContext({
  teamRunId: "team-run",
  rootTeamRunId: "team-run",
  teamDefinitionId: "team-def",
  memberAddress: "/worker",
  agentRunId: "run-worker",
});

describe("runtime-agent-tool-exposure", () => {
  it("normalizes configured tool names once and derives optional plural tool exposure", () => {
    const exposure = buildRuntimeAgentToolExposure([
      " open_tab ",
      "read_page",
      "generate_image",
      "delegate_task",
      "submit_task_result",
      "review_task_result",
      "send_message_to",
      " publish_artifacts ",
      "",
      "   ",
      null,
    ]);

    expect(exposure.requestedToolNames).toEqual([
      "open_tab",
      "read_page",
      "generate_image",
      "delegate_task",
      "submit_task_result",
      "review_task_result",
      "send_message_to",
      "publish_artifacts",
      "search_memory",
    ]);
    expect(exposure.enabledBrowserToolNames).toEqual(["open_tab", "read_page"]);
    expect(exposure.enabledMediaToolNames).toEqual(["generate_image"]);
    expect(exposure.enabledTaskDelegationToolNames).toEqual(["delegate_task"]);
    expect(exposure.sendMessageToEnabled).toBe(true);
    expect(exposure.getHandoffRulesEnabled).toBe(false);
    expect(exposure.publishArtifactsEnabled).toBe(true);
    expect(toRuntimeAgentToolNameSet(exposure)).toEqual(
      new Set([
        "open_tab",
        "read_page",
        "generate_image",
        "delegate_task",
        "submit_task_result",
        "review_task_result",
        "send_message_to",
        "publish_artifacts",
        "search_memory",
      ]),
    );
  });

  // autobyteus-965: a Team member also gets the tools set on its Team, read when tools are resolved.
  it("adds the Team's tools to the member's own, each once, own first, with what they switch on", async () => {
    let teamTools = ["open_tab", " cmr_echo ", "read_file"];
    const member = testMemberExecutionContext({ teamToolNames: async () => teamTools });
    const ownToolNames = ["read_file", "generate_image"];

    const exposure = await resolveRuntimeAgentToolExposure({ toolNames: ownToolNames }, { memberExecutionContext: member, applicationExecutionContext: null });
    expect(exposure.requestedToolNames).toEqual([
      "read_file", "generate_image", "open_tab", "cmr_echo",
      "get_handoff_rules", "send_message_to", "delegate_task", "search_memory",
    ]);
    expect(exposure.enabledBrowserToolNames).toEqual(["open_tab"]);
    expect(exposure.enabledMediaToolNames).toEqual(["generate_image"]);
    expect(ownToolNames).toEqual(["read_file", "generate_image"]);

    teamTools = [];
    expect((await resolveRuntimeAgentToolExposure({ toolNames: ownToolNames }, { memberExecutionContext: member, applicationExecutionContext: null })).requestedToolNames)
      .toEqual(["read_file", "generate_image", "get_handoff_rules", "send_message_to", "delegate_task", "search_memory"]);
  });

  it("gives a member of no Team, and a run with no member context, only its own tools", async () => {
    const taskAgent = testMemberExecutionContext({ teamToolNames: null });
    expect((await resolveRuntimeAgentToolExposure({ toolNames: ["read_file"] }, { memberExecutionContext: taskAgent, applicationExecutionContext: null })).requestedToolNames)
      .toEqual(["read_file", "get_handoff_rules", "send_message_to", "delegate_task", "search_memory"]);
    expect((await resolveRuntimeAgentToolExposure({ toolNames: ["read_file"] })).requestedToolNames)
      .toEqual(["read_file", "search_memory"]);
  });

  it("does not expose removed legacy task tools, including submit/review task results, as task delegation tools", () => {
    const exposure = buildRuntimeAgentToolExposure([
      "create_tasks",
      "get_my_tasks",
      "get_task_plan_status",
      "assign_task_to",
      "update_task_status",
      "delegate_task",
      "submit_task_result",
      "review_task_result",
      ["mark", "task", "completed"].join("_"),
      ["mark", "task", "failed"].join("_"),
      ["accept", "task"].join("_"),
    ]);

    expect(exposure.enabledTaskDelegationToolNames).toEqual(["delegate_task"]);
  });

  it("does not expose artifact publication for old singular-only configs", () => {
    const exposure = buildRuntimeAgentToolExposure(["publish_artifact"]);

    expect(exposure.requestedToolNames).toEqual(["publish_artifact", "search_memory"]);
    expect(exposure.publishArtifactsEnabled).toBe(false);
  });

  it("exposes only the plural publication flag for mixed old/new configs", () => {
    const exposure = buildRuntimeAgentToolExposure(["publish_artifacts", "publish_artifact"]);

    expect(exposure.requestedToolNames).toEqual(["publish_artifacts", "publish_artifact", "search_memory"]);
    expect(exposure.publishArtifactsEnabled).toBe(true);
  });

  it("adds no Task tool to an agent without a member context (no delegate_task either)", async () => {
    const exposure = await resolveRuntimeAgentToolExposure({ toolNames: ["run_bash"] }, null);
    expect(exposure.requestedToolNames).toEqual(["run_bash", "search_memory"]);
    expect(exposure.enabledProjectTaskToolNames).toEqual([]);
  });

  it("resolves a missing agent definition to an exposure with only the platform-given tools", async () => {
    expect(await resolveRuntimeAgentToolExposure(null)).toEqual({
      requestedToolNames: ["search_memory"],
      extensionIds: [],
      enabledBrowserToolNames: [],
      enabledMediaToolNames: [],
      enabledTaskDelegationToolNames: [],
      enabledProjectTaskToolNames: [],
      sendMessageToEnabled: false,
      getHandoffRulesEnabled: false,
      publishArtifactsEnabled: false,
      listAvailableAgentsEnabled: false,
      listPeerNodesEnabled: false,
      listRunningAgentsEnabled: false,
      requestUserActionEnabled: false,
    });
  });

  it("deduplicates configured names and automatically adds the Team runtime tools", async () => {
    const exposure = await resolveRuntimeAgentToolExposure(
      { toolNames: [" run_bash ", "run_bash", "send_message_to"] },
      { memberExecutionContext, applicationExecutionContext: null },
    );

    expect(automaticCollaborationToolNames(memberExecutionContext)).toEqual([
      "get_handoff_rules",
      "send_message_to",
      "delegate_task",
    ]);
    expect(exposure.requestedToolNames).toEqual([
      "run_bash",
      "send_message_to",
      "get_handoff_rules",
      "delegate_task",
      "search_memory",
    ]);
    expect(exposure.enabledTaskDelegationToolNames).toEqual(["delegate_task"]);
    // REQ-004: no task tool is automatic, even where delegate_task is.
    expect(exposure.enabledProjectTaskToolNames).toEqual([]);
    expect(exposure.sendMessageToEnabled).toBe(true);
    expect(exposure.getHandoffRulesEnabled).toBe(true);
  });

  it("gives a member that belongs to no Team send_message_to, delegate_task, no task tool and not get_handoff_rules", async () => {
    const host = new MemberExecutionContext({ ...memberExecutionContext, teamScoped: false, collaborationRole: "standalone_agent", inOrganization: false });
    expect(automaticCollaborationToolNames(host)).toEqual(["send_message_to", "delegate_task"]);
    const exposure = await resolveRuntimeAgentToolExposure({ toolNames: ["delegate_task", "run_bash"] }, { memberExecutionContext: host, applicationExecutionContext: null });
    expect(exposure.requestedToolNames).toEqual(["delegate_task", "run_bash", "send_message_to", "search_memory"]);
    expect(exposure.enabledProjectTaskToolNames).toEqual([]);
    expect(exposure.getHandoffRulesEnabled).toBe(false);
    expect(exposure.sendMessageToEnabled).toBe(true);
    expect(automaticCollaborationToolNames(null)).toEqual([]);
  });

  describe("ticked extensions", () => {
    it("carries the definition's ids once each, in the order ticked, and adds no tool name", async () => {
      const exposure = await resolveRuntimeAgentToolExposure({ toolNames: ["run_bash"], extensionIds: ["b", "a", "b"] }, null);
      expect(exposure.extensionIds).toEqual(["b", "a"]);
      expect(exposure.requestedToolNames).toEqual(["run_bash", "search_memory"]);
    });

    it("counts another set or another order as another exposure: the order decides who gets a shared name", async () => {
      const of = (extensionIds: string[]) => resolveRuntimeAgentToolExposure({ toolNames: [], extensionIds }, null);
      expect(isSameRuntimeAgentToolExposure(await of(["a", "b"]), await of(["a", "b"]))).toBe(true);
      expect(isSameRuntimeAgentToolExposure(await of(["a", "b"]), await of(["b", "a"]))).toBe(false);
      expect(isSameRuntimeAgentToolExposure(await of(["a"]), await of([]))).toBe(false);
    });
  });

  describe("platform-given search_memory (autobyteus-496 AC-001)", () => {
    it("gives search_memory to a definition that does not list it", async () => {
      const exposure = await resolveRuntimeAgentToolExposure({ toolNames: ["run_bash"] }, null);
      expect(exposure.requestedToolNames).toEqual(["run_bash", "search_memory"]);
      expect(toRuntimeAgentToolNameSet(exposure).has("search_memory")).toBe(true);
    });

    it("gives it exactly once to a definition that lists it, in the configured position", async () => {
      const exposure = await resolveRuntimeAgentToolExposure({ toolNames: ["search_memory", " search_memory ", "run_bash"] }, null);
      expect(exposure.requestedToolNames).toEqual(["search_memory", "run_bash"]);
    });

    it("gives it to a definition with no tools and to a missing definition", async () => {
      expect((await resolveRuntimeAgentToolExposure({ toolNames: [] }, null)).requestedToolNames).toEqual(["search_memory"]);
      expect((await resolveRuntimeAgentToolExposure(null)).requestedToolNames).toEqual(["search_memory"]);
    });

    it("keeps a member's automatic collaboration tools and adds search_memory after them", async () => {
      const exposure = await resolveRuntimeAgentToolExposure({ toolNames: ["run_bash"] }, { memberExecutionContext, applicationExecutionContext: null });
      expect(exposure.requestedToolNames).toEqual([
        "run_bash",
        "get_handoff_rules",
        "send_message_to",
        "delegate_task",
        "search_memory",
      ]);
    });
  });
});

it.each(["agent", "team", "neither", "application"])("opts in only through a chat agent or its Team: %s", async source => {
  const name = "request_user_action";
  const member = testMemberExecutionContext({ teamToolNames: async () => source === "team" ? [name] : [] });
  const result = await resolveRuntimeAgentToolExposure({ toolNames: source === "agent" || source === "application" ? [name] : [] }, {
    memberExecutionContext: member, applicationExecutionContext: source === "application" ? {
      applicationId: "app", bindingId: "binding", producer: { agentRunId: "id", displayName: "agent" },
    } : null,
  });
  expect(result.requestUserActionEnabled).toBe(source === "agent" || source === "team");
  expect(result.requestedToolNames.includes(name)).toBe(source !== "neither");
});
