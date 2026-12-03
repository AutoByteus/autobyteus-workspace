import fsp from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterAll, describe, expect, it, vi } from "vitest";
import { createRunConversationAvailability } from "../../../../../src/agent-collaboration/execution/task/run-conversation-availability.js";
import { AgentConversationActivityInspector } from "../../../../../src/agent-memory/services/agent-conversation-activity-inspector.js";
import { DelegatedRunRestorability } from "../../../../../src/agent-collaboration/execution/task/delegated-run-restorability.js";

/**
 * autobyteus-461 CR-461-043: whether an existing delegated run can take a follow-up Task, as base checked a shut-down
 * copy: a run whose entry agent is live can; otherwise its entry agent's saved conversation is inspected (an agent run's
 * own folder; a team run's coordinator, from the team's saved tree). Read-only.
 */
const harness = (live: readonly string[] = []) => {
  const inspect = vi.fn((_input: { agentRunId: string; memoryDir: string }) => ({ kind: "none" as const }));
  const findAgent = vi.fn(async () => ({ memberAddress: "/lead", memoryDir: "/m/agent_teams/eng/lead" }));
  const availability = createRunConversationAvailability({ memoryDir: "/m", inspector: { inspect },
    liveAgents: () => ({ runAgentStatuses: () => live.map((agentRunId) => ({ agentRunId, status: "running" })) as never }),
    teamMembers: { findAgent: findAgent as never } });
  return { availability, inspect, findAgent };
};

describe("createRunConversationAvailability", () => {
  it("a run whose entry agent is live can continue; nothing is read", async () => {
    const h = harness(["reviewer"]);
    await expect(h.availability({ agentRunId: "reviewer" }, { agentRunId: "reviewer", address: "/code_reviewer" }))
      .resolves.toEqual({ entryAddress: "/code_reviewer", activity: { kind: "present" } });
    expect(h.inspect).not.toHaveBeenCalled();
  });

  it("a stopped agent run's own saved conversation is inspected", async () => {
    const h = harness();
    await expect(h.availability({ agentRunId: "reviewer" }, { agentRunId: "reviewer", address: "/code_reviewer" }))
      .resolves.toEqual({ entryAddress: "/code_reviewer", activity: { kind: "none" } });
    expect(h.inspect).toHaveBeenCalledWith({ agentRunId: "reviewer", memoryDir: expect.stringContaining("reviewer") });
  });

  it("a stopped team run's coordinator is found in the team's saved tree and its conversation inspected", async () => {
    const h = harness();
    await expect(h.availability({ teamRunId: "eng" }, { agentRunId: "eng-lead", address: "/eng" }))
      .resolves.toEqual({ entryAddress: "/lead", activity: { kind: "none" } });
    expect(h.findAgent).toHaveBeenCalledWith({ rootTeamRunId: "eng", agentRunId: "eng-lead" });
    expect(h.inspect).toHaveBeenCalledWith({ agentRunId: "eng-lead", memoryDir: "/m/agent_teams/eng/lead" });
  });
});

/**
 * PRB-01 inverted (runtime-switch-delegated-restore, AC-001, AC-002, AC-007): a delegated run whose saved records are
 * its Task (work packet) only is no longer refused with "no saved conversation", on the real inspector, the real
 * refusal builder, and a copy of the records PRB-01 reproduced the defect on (never the user's real run folder).
 */
describe("PRB-01 inverted: a delegated run's saved conversation includes its work packet", () => {
  const tmpRoots: string[] = [];
  afterAll(async () => { await Promise.all(tmpRoots.map((root) => fsp.rm(root, { recursive: true, force: true }))); });

  const newMemoryRoot = async (): Promise<string> => {
    const root = await fsp.mkdtemp(path.join(os.tmpdir(), "rsdr-run-conversation-availability-"));
    tmpRoots.push(root);
    return root;
  };

  const workPacketOnlyRecords = () => [
    { id: "rt_1", ts: 1, trace_type: "system_instruction", content: "## Agent Identity", source_event: "SYSTEM_INSTRUCTIONS_SUPPLIED" },
    { id: "rt_2", ts: 2, turn_id: "t-1", seq: 1, trace_type: "system_task_notification",
      content: "You have a new task from the agent with sender address \"/project_task_manager\" ...\nTask: deutch-lernproject-439 ...",
      source_event: "SYSTEM_TASK_NOTIFICATION", sender_id: "system.task_delegation", message_id: "m-1" },
  ];
  const noSavedConversationRecords = () => [
    { id: "rt_1", ts: 1, trace_type: "system_instruction", content: "## Agent Identity", source_event: "SYSTEM_INSTRUCTIONS_SUPPLIED" },
  ];

  const writeActiveTraces = async (dir: string, records: unknown[]): Promise<void> => {
    await fsp.mkdir(dir, { recursive: true });
    await fsp.writeFile(path.join(dir, "raw_traces_active.jsonl"), `${records.map((r) => JSON.stringify(r)).join("\n")}\n`);
  };

  const restorabilityOf = (runId: string, availability: ReturnType<typeof createRunConversationAvailability>) => new DelegatedRunRestorability({
    tree: () => ({ tasksOf: () => [{ entryAgentRunId: runId, recipientAddress: "/data_engineer", linkedAt: "2026-12-03T16:55:05.000Z" }] as never }),
    ownDelegations: { of: async () => null },
    conversationOf: availability,
  });

  it("an Agent run whose saved records are its Task only: present, not refused (AC-001a, AC-002, AC-007)", async () => {
    const root = await newMemoryRoot();
    const runId = "data_engineer_c79da3f95f464297a13096539fe7c6fe";
    const runDir = path.join(root, "agents", runId);
    await writeActiveTraces(runDir, workPacketOnlyRecords());
    const before = await fsp.readFile(path.join(runDir, "raw_traces_active.jsonl"), "utf8");

    const availability = createRunConversationAvailability({ memoryDir: root, inspector: new AgentConversationActivityInspector(),
      liveAgents: () => ({ runAgentStatuses: () => [] }), teamMembers: { findAgent: async () => null } as never });
    await expect(availability({ agentRunId: runId }, { agentRunId: runId, address: "/data_engineer" }))
      .resolves.toEqual({ entryAddress: "/data_engineer", activity: { kind: "present" } });

    await expect(restorabilityOf(runId, availability).refusal({ rootSubjectKind: "agent", rootRunId: runId })).resolves.toBeNull();
    expect(await fsp.readFile(path.join(runDir, "raw_traces_active.jsonl"), "utf8")).toBe(before);
  });

  it("a Team run whose coordinator's saved records are its Task only: present, not refused (AC-002 Team scenario)", async () => {
    const root = await newMemoryRoot();
    const coordinatorDir = path.join(root, "agent_teams", "eng", "lead");
    await writeActiveTraces(coordinatorDir, workPacketOnlyRecords());

    const availability = createRunConversationAvailability({ memoryDir: root, inspector: new AgentConversationActivityInspector(),
      liveAgents: () => ({ runAgentStatuses: () => [] }),
      teamMembers: { findAgent: async () => ({ memberAddress: "/lead", memoryDir: coordinatorDir }) } as never });
    await expect(availability({ teamRunId: "eng" }, { agentRunId: "eng-lead", address: "/eng" }))
      .resolves.toEqual({ entryAddress: "/lead", activity: { kind: "present" } });
  });

  it("an Agent run with nothing saved: refused with the unchanged text (AC-002b, REQ-006)", async () => {
    const root = await newMemoryRoot();
    const runId = "data_engineer_nothing_saved";
    const runDir = path.join(root, "agents", runId);
    await writeActiveTraces(runDir, noSavedConversationRecords());

    const availability = createRunConversationAvailability({ memoryDir: root, inspector: new AgentConversationActivityInspector(),
      liveAgents: () => ({ runAgentStatuses: () => [] }), teamMembers: { findAgent: async () => null } as never });
    await expect(availability({ agentRunId: runId }, { agentRunId: runId, address: "/data_engineer" }))
      .resolves.toEqual({ entryAddress: "/data_engineer", activity: { kind: "none" } });

    await expect(restorabilityOf(runId, availability).refusal({ rootSubjectKind: "agent", rootRunId: runId })).resolves.toEqual({
      accepted: false, code: "TASK_EXECUTION_CONTEXT_UNAVAILABLE",
      message: "The delegated Agent at '/data_engineer' cannot be restored: it has no saved conversation to continue. Start a new delegation for this work.",
    });
  });
});
