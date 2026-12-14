import fsp from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { testActivationManager } from "../../../fixtures/agent-run-preparation-fixtures.js";
import { afterAll, describe, expect, it, vi } from "vitest";
import { AgentRunConfig } from "../../../../src/agent-execution/domain/agent-run-config.js";
import { RuntimeKind } from "../../../../src/runtime-management/runtime-kind-enum.js";
import { ConfiguredAgentActivationPlanner } from "../../../../src/agent-collaboration/execution/backends/configured-agent-activation-planner.js";
import { AgentConversationActivityInspector } from "../../../../src/agent-memory/services/agent-conversation-activity-inspector.js";
import type { PendingRuntimeSwitch } from "../../../../src/run-history/store/agent-run-metadata-types.js";
import {
  createAgentOrgRootExecutionIdentity,
  createCollaborationMemberExecutionIdentity,
} from "../../../../src/agent-collaboration/execution/domain/root-execution-identity.js";

const identity = createCollaborationMemberExecutionIdentity({
  root: createAgentOrgRootExecutionIdentity("org-run"),
  memberAddress: "/verifier",
  agentRunId: "agent-run",
});

const config = new AgentRunConfig({
  agentDefinitionId: "verifier-definition",
  llmModelIdentifier: "gpt-5.6-sol",
  autoExecuteTools: false,
  memoryDir: "/memory/agent_org/org-run/agent-run",
  runtimeKind: RuntimeKind.CODEX_APP_SERVER,
});

const candidate = (platformAgentRunId: string) => ({
  runId: identity.agentRunId,
  runtimeKind: RuntimeKind.CODEX_APP_SERVER,
  platformAgentRunId,
  commitPublication: vi.fn(),
  abort: vi.fn().mockResolvedValue({ kind: "aborted" }),
});

const build = (input: {
  activity: "none" | "present" | "indeterminate";
  platformAgentRunId?: string | null;
}) => {
  const freshCandidate = candidate("new-thread-id");
  const restoredCandidate = candidate("existing-thread-id");
  const prepareNewAgentRun = vi.fn().mockResolvedValue(freshCandidate);
  const prepareRestoreAgentRunFromPlatformState = vi.fn().mockResolvedValue(restoredCandidate);
  const planner = new ConfiguredAgentActivationPlanner({
    identity,
    manager: testActivationManager({ newPreparation: prepareNewAgentRun, platformPreparation: prepareRestoreAgentRunFromPlatformState }) as never,
    activityInspector: {
      inspect: () => input.activity === "indeterminate"
        ? { kind: "indeterminate" as const, error: new Error("unreadable trace") }
        : { kind: input.activity },
    } as never,
  });
  return {
    planner,
    binding: input.platformAgentRunId === undefined ? "existing-thread-id" : input.platformAgentRunId,
    freshCandidate,
    restoredCandidate,
    prepareNewAgentRun,
    prepareRestoreAgentRunFromPlatformState,
  };
};

describe("ConfiguredAgentActivationPlanner external restore", () => {
  it("starts a fresh provider conversation for a never-messaged member with a prospective thread id", async () => {
    const fixture = build({ activity: "none" });

    const prepared = await fixture.planner.begin(config, fixture.binding, "restore").prepare();

    expect(fixture.prepareNewAgentRun).toHaveBeenCalledWith({ runId: "agent-run", config });
    expect(fixture.prepareRestoreAgentRunFromPlatformState).not.toHaveBeenCalled();
    expect(prepared.candidate).toBe(fixture.freshCandidate);
    expect(prepared.bindingChange).toMatchObject({
      kind: "replace_without_conversation",
      replacement: {
        expectedPreviousPlatformAgentRunId: "existing-thread-id",
        binding: { platformAgentRunId: "new-thread-id" },
      },
    });
  });

  it("restores the exact provider conversation when durable user or assistant activity exists", async () => {
    const fixture = build({ activity: "present" });

    const prepared = await fixture.planner.begin(config, fixture.binding, "restore").prepare();

    expect(fixture.prepareRestoreAgentRunFromPlatformState).toHaveBeenCalledWith({
      runId: "agent-run",
      config,
      platformAgentRunId: "existing-thread-id",
    });
    expect(fixture.prepareNewAgentRun).not.toHaveBeenCalled();
    expect(prepared.candidate).toBe(fixture.restoredCandidate);
    expect(prepared.bindingChange).toMatchObject({
      kind: "adopt_or_retain",
      binding: { platformAgentRunId: "existing-thread-id" },
    });
  });

  it("fails closed when real conversation activity has no provider binding", async () => {
    const fixture = build({ activity: "present", platformAgentRunId: null });

    expect(() => fixture.planner.begin(config, fixture.binding, "restore")).toThrowError(expect.objectContaining({ code: "COLLABORATION_AGENT_CONTINUATION_BINDING_MISSING" }));
    expect(fixture.prepareNewAgentRun).not.toHaveBeenCalled();
    expect(fixture.prepareRestoreAgentRunFromPlatformState).not.toHaveBeenCalled();
  });

  it("fails closed when durable conversation activity cannot be classified", async () => {
    const fixture = build({ activity: "indeterminate" });

    expect(() => fixture.planner.begin(config, fixture.binding, "restore")).toThrowError(expect.objectContaining({
      code: "COLLABORATION_AGENT_CONTINUATION_STATE_UNREADABLE",
      // The inspector's plain-words reason is part of the message.
      message: "The local conversation state cannot be inspected safely: unreadable trace.",
    }));
    expect(fixture.prepareNewAgentRun).not.toHaveBeenCalled();
    expect(fixture.prepareRestoreAgentRunFromPlatformState).not.toHaveBeenCalled();
  });
});

describe("ConfiguredAgentActivationPlanner per-attempt mode", () => {
  it("plans the same member fresh or restore depending on the attempt's mode", async () => {
    const fixture = build({ activity: "present" });

    expect(() => fixture.planner.begin(config, fixture.binding, "fresh")).toThrowError(expect.objectContaining({ code: "COLLABORATION_AGENT_CONTINUATION_BINDING_MISSING" }));
    await fixture.planner.begin(config, fixture.binding, "restore").prepare();

    expect(fixture.prepareNewAgentRun).not.toHaveBeenCalled();
    expect(fixture.prepareRestoreAgentRunFromPlatformState).toHaveBeenCalledOnce();
  });

  it("starts new in fresh mode when there is no prior activity", async () => {
    const fixture = build({ activity: "none", platformAgentRunId: null });

    const prepared = await fixture.planner.begin(config, fixture.binding, "fresh").prepare();

    expect(fixture.prepareNewAgentRun).toHaveBeenCalledWith({ runId: "agent-run", config });
    expect(prepared.bindingChange).toMatchObject({ kind: "adopt_or_retain" });
  });
});

/**
 * AC-004 (runtime-switch-delegated-restore, D-1): the planner's own code is unchanged; only the real inspector's
 * classification of a work-packet-only fixture changes, from `none` (before this ticket) to `present`.
 */
describe("ConfiguredAgentActivationPlanner with the real inspector on a work-packet-only fixture", () => {
  const tmpRoots: string[] = [];
  afterAll(async () => { await Promise.all(tmpRoots.map((root) => fsp.rm(root, { recursive: true, force: true }))); });

  const workPacketOnlyMemoryDir = async (): Promise<string> => {
    const root = await fsp.mkdtemp(path.join(os.tmpdir(), "rsdr-planner-"));
    tmpRoots.push(root);
    const memoryDir = path.join(root, "member");
    await fsp.mkdir(memoryDir, { recursive: true });
    const rows = [
      { id: "rt_1", ts: 1, trace_type: "system_instruction", content: "## Agent Identity", source_event: "SYSTEM_INSTRUCTIONS_SUPPLIED" },
      { id: "rt_2", ts: 2, turn_id: "t-1", seq: 1, trace_type: "system_task_notification",
        content: "You have a new task from the agent with sender address \"/project_task_manager\" ...\nTask: deutch-lernproject-439 ...",
        source_event: "SYSTEM_TASK_NOTIFICATION", sender_id: "system.task_delegation", message_id: "m-1" },
    ];
    await fsp.writeFile(path.join(memoryDir, "raw_traces_active.jsonl"), `${rows.map((r) => JSON.stringify(r)).join("\n")}\n`);
    return memoryDir;
  };

  const PENDING: PendingRuntimeSwitch = {
    switchId: "switch-1",
    from: { runtimeKind: RuntimeKind.CLAUDE_AGENT_SDK, llmModelIdentifier: "haiku", llmConfig: null, platformAgentRunId: "sess-1" },
  };

  it("(a) a pending switch: switches with a marker and a fresh session, not a plain start (AC-004a)", async () => {
    const memoryDir = await workPacketOnlyMemoryDir();
    const fixtureConfig = config.withMemoryDir(memoryDir);
    const freshCandidate = candidate("new-thread-id");
    const prepareNewAgentRun = vi.fn().mockResolvedValue(freshCandidate);
    const begin = vi.fn((_dir: string, runtimeSwitch: unknown) => ({ runtimeSwitch, watermarkTraceId: "last" }));
    const planner = new ConfiguredAgentActivationPlanner({
      identity,
      manager: testActivationManager({ newPreparation: prepareNewAgentRun }) as never,
      activityInspector: new AgentConversationActivityInspector(),
      runtimeSwitchMemory: { begin, record: vi.fn(), discard: vi.fn() } as never,
    });

    const operation = planner.begin(fixtureConfig, "sess-1", "restore", PENDING);
    expect(operation.switching).not.toBeNull();
    expect(begin).toHaveBeenCalledWith(memoryDir, expect.objectContaining({
      key: "runtime_switch:agent-run:switch-1",
      markerText: "Agent runtime changed from Claude Agent SDK (haiku) to Codex App Server (gpt-5.6-sol).",
    }));

    await operation.prepare();
    expect(prepareNewAgentRun).toHaveBeenCalledWith({ runId: "agent-run", config: fixtureConfig });
  });

  it("(b) no pending switch, external runtime with a binding: restores the saved session, not a new one (AC-004b)", async () => {
    const memoryDir = await workPacketOnlyMemoryDir();
    const fixtureConfig = config.withMemoryDir(memoryDir);
    const restoredCandidate = candidate("existing-thread-id");
    const prepareNewAgentRun = vi.fn();
    const prepareRestoreAgentRunFromPlatformState = vi.fn().mockResolvedValue(restoredCandidate);
    const planner = new ConfiguredAgentActivationPlanner({
      identity,
      manager: testActivationManager({ newPreparation: prepareNewAgentRun, platformPreparation: prepareRestoreAgentRunFromPlatformState }) as never,
      activityInspector: new AgentConversationActivityInspector(),
    });

    const prepared = await planner.begin(fixtureConfig, "existing-thread-id", "restore").prepare();
    expect(prepareRestoreAgentRunFromPlatformState).toHaveBeenCalledWith({ runId: "agent-run", config: fixtureConfig, platformAgentRunId: "existing-thread-id" });
    expect(prepareNewAgentRun).not.toHaveBeenCalled();
    expect(prepared.candidate).toBe(restoredCandidate);
  });

  it("(c) without a binding: the existing binding-missing error, not a silent fresh start (R-001, risk R-2)", async () => {
    const memoryDir = await workPacketOnlyMemoryDir();
    const fixtureConfig = config.withMemoryDir(memoryDir);
    const planner = new ConfiguredAgentActivationPlanner({
      identity,
      manager: testActivationManager({}) as never,
      activityInspector: new AgentConversationActivityInspector(),
    });

    expect(() => planner.begin(fixtureConfig, null, "restore")).toThrowError(expect.objectContaining({ code: "COLLABORATION_AGENT_CONTINUATION_BINDING_MISSING" }));
  });
});
