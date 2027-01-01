import { existsSync, mkdirSync } from "node:fs";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { AgentInputUserMessage } from "autobyteus-ts/agent/message/agent-input-user-message.js";
import { readPlatformInputPreface } from "autobyteus-ts/agent/message/platform-input-preface-metadata.js";
import { SenderType } from "autobyteus-ts/agent/sender-type.js";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AgentDefinitionChangeSignal } from "../../../src/agent-definition/services/agent-definition-change-signal.js";
import { AgentRunConfig } from "../../../src/agent-execution/domain/agent-run-config.js";
import { AgentRunContext } from "../../../src/agent-execution/domain/agent-run-context.js";
import { AgentRun } from "../../../src/agent-execution/domain/agent-run.js";
import { AgentRunEventType, type AgentRunEvent } from "../../../src/agent-execution/domain/agent-run-event.js";
import { AgentRunPlatformNotices } from "../../../src/agent-execution/domain/agent-run-platform-notices.js";
import type { AgentRunInputPreface } from "../../../src/agent-execution/domain/agent-run-input-preface.js";
import type { AgentRunBackendInputDispatch, AgentRunInputLifecycle } from "../../../src/agent-execution/input/agent-run-input-contract.js";
import type { AgentRunToolListApplyResult } from "../../../src/agent-execution/backends/agent-run-backend.js";
import { resolveRuntimeAgentToolExposure } from "../../../src/agent-execution/shared/runtime-agent-tool-exposure.js";
import { NO_EXTENSION_AGENT_KITS, type ExtensionAgentKitSource } from "../../../src/extensions/agent-kits/extension-agent-kits.js";
import {
  SKILL_UPDATE_NOTICE_SENDER_ID,
  TOOL_LIST_UPDATE_NOTICE_SENDER_ID,
} from "../../../src/agent-execution/domain/system-task-notification-senders.js";
import { SEEN_TOOL_NAMES_FILE_NAME } from "../../../src/tool-list-updates/providers/seen-tool-names-store.js";
import { createToolListUpdates } from "../../../src/tool-list-updates/tool-list-updates.js";
import { TOOL_LIST_UPDATE_NOTICE_HEADER } from "../../../src/tool-list-updates/services/tool-list-update-notice-builder.js";
import { createSkillUpdateNotices, type SkillUpdateNotices } from "../../../src/skill-update-notices/skill-update-notices.js";
import {
  ConfiguredMcpToolChangeSignal,
  NO_CONFIGURED_MCP_TOOL_CHANGES,
} from "../../../src/mcp-server-management/services/configured-mcp-tool-change-signal.js";
import { McpConfigService as CoreMcpConfigService, McpToolRegistrar } from "autobyteus-ts";
import { McpTransportType } from "autobyteus-ts/tools/mcp/types.js";
import { McpConfigService } from "../../../src/mcp-server-management/services/mcp-config-service.js";
import type { McpServerSecretFields } from "../../../src/mcp-server-management/services/mcp-server-secret-fields.js";
import { createStoppableAgentRun } from "../../helpers/stoppable-agent-run.js";
import { runTracked } from "../../helpers/tracked-skill-run.js";
import { forgetProcessInstance } from "../../helpers/forget-process-instance.js";

/** The MCP config file, in memory: only the McpConfigService cases below use it (AC-006). */
const mcpConfigs = vi.hoisted(() => ({
  getByServerId: vi.fn(), update: vi.fn(), deleteByServerId: vi.fn(), getAll: vi.fn(), create: vi.fn(), replaceWithReferences: vi.fn(),
}));
vi.mock("../../../src/mcp-server-management/providers/cached-provider.js", () => ({
  CachedMcpServerConfigProvider: class {
    getByServerId = mcpConfigs.getByServerId;
    update = mcpConfigs.update;
    deleteByServerId = mcpConfigs.deleteByServerId;
    getAll = mcpConfigs.getAll;
    create = mcpConfigs.create;
    replaceWithReferences = mcpConfigs.replaceWithReferences;
  },
}));

// DS-001 / DS-005 with the real service, seen-names store, change signal and composite, real
// AgentRuns over fake backends, and an in-memory definition service (id → tool names).

const tempDirs: string[] = [];
const closers: Array<() => Promise<void>> = [];
afterEach(async () => {
  for (const close of closers.splice(0)) await close();
  await Promise.all(tempDirs.splice(0).map((dir) => fs.rm(dir, { recursive: true, force: true })));
});

type RuntimeMode = "immediate" | "on_next_turn";

const createWorld = async (options: Readonly<{
  configuredMcpTools?: ConfiguredMcpToolChangeSignal;
  extensionAgentKits?: Pick<ExtensionAgentKitSource, "subscribe">;
}> = {}) => {
  const root = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), "tool-list-int-")));
  tempDirs.push(root);
  const definitions = new Map<string, string[]>();
  const signal = new AgentDefinitionChangeSignal();
  const reads = vi.fn();
  /** A definition read waits for its gate, if one is set (a slow read). */
  const gates = new Map<string, Promise<void>>();
  const updates = createToolListUpdates({
    agentDefinitionService: {
      getAgentDefinitionById: async (id: string) => {
        reads(id);
        await gates.get(id);
        const toolNames = definitions.get(id);
        return (toolNames ? { id, toolNames: [...toolNames] } : null) as never;
      },
    },
    definitionChanges: signal,
    configuredMcpTools: options.configuredMcpTools ?? NO_CONFIGURED_MCP_TOOL_CHANGES,
    extensionAgentKits: options.extensionAgentKits ?? NO_EXTENSION_AGENT_KITS,
  });
  closers.push(() => updates.close());
  const save = async (definitionId: string, toolNames: string[]) => {
    definitions.set(definitionId, toolNames);
    signal.notifyChanged();
    await updates.service.onDefinitionsChanged();
  };
  return { root, definitions, signal, updates, service: updates.service, save, reads, gates };
};

/**
 * A fake backend runtime: the tools it has, and how it takes a definition's tools. It resolves the definition
 * against the tools available now (`isAvailable`; by default every tool), as every backend does (autobyteus-741).
 */
const createRuntime = (initial: string[], mode: RuntimeMode, isAvailable: (toolName: string) => boolean = () => true) => {
  const runtime = {
    has: [...initial],
    pending: null as string[] | null,
    applyCalls: 0,
    applyDefinitionTools: vi.fn(async (definition: { toolNames: string[] }): Promise<AgentRunToolListApplyResult> => {
      runtime.applyCalls += 1;
      const next = definition.toolNames.filter(isAvailable).sort();
      const now = [...runtime.has].sort();
      const same = next.length === now.length && next.every((name, index) => name === now[index]);
      if (mode === "immediate") {
        if (same) return { kind: "unchanged", toolNames: runtime.has };
        runtime.has = next;
        return { kind: "applied", toolNames: next };
      }
      runtime.pending = same ? null : next;
      return same ? { kind: "unchanged", toolNames: runtime.has } : { kind: "on_next_turn", toolNames: next };
    }),
    getToolNames: () => runtime.has,
  };
  return runtime;
};

/** A real AgentRun over a fake idle backend; a turn start applies a pending reopen first. */
const createAgentRun = (input: {
  runId: string;
  definitionId: string;
  memoryDir: string | null;
  inputPreface: AgentRunInputPreface;
  runtime: ReturnType<typeof createRuntime>;
  activeTurnAppend?: boolean;
}) => {
  if (input.memoryDir) mkdirSync(input.memoryDir, { recursive: true });
  const context = new AgentRunContext({
    runId: input.runId,
    config: new AgentRunConfig({
      runtimeKind: "codex_app_server", agentDefinitionId: input.definitionId, llmModelIdentifier: "gpt",
      autoExecuteTools: false, workspaceId: null, llmConfig: null, memoryDir: input.memoryDir,
    }),
    runtimeContext: null,
  });
  let turns = 0;
  let activeTurn: string | null = null;
  const sourceListeners = new Set<(events: readonly AgentRunEvent[]) => void | Promise<void>>();
  const dispatchUserInput = vi.fn(async (dispatch: AgentRunBackendInputDispatch) => {
    if (dispatch.kind === "start_turn" && input.runtime.pending) {
      input.runtime.has = input.runtime.pending;
      input.runtime.pending = null;
    }
    if (dispatch.kind === "append_to_active_turn") return { forwarded: true, turnId: dispatch.turnId };
    activeTurn = `turn-${++turns}`;
    // The runtime starts the turn as it takes the input: the run then shows the input's row and its notice (autobyteus-688 C-3).
    for (const listener of sourceListeners) await listener([{ eventType: AgentRunEventType.TURN_STARTED, runId: input.runId, statusHint: null,
      payload: { turnId: activeTurn, turn_id: activeTurn, origin: "input" } }]);
    return { forwarded: true, turnId: activeTurn };
  });
  const backend = {
    runId: input.runId,
    runtimeKind: context.config.runtimeKind,
    compactionRecovery: { kind: "unsupported" } as const,
    backgroundTaskInspection: { kind: "unsupported" } as const,
    inputCapabilities: { activeTurnAppend: input.activeTurnAppend ? "supported" : "unsupported" },
    getContext: () => context,
    getPlatformAgentRunId: () => `platform-${input.runId}`,
    isActive: () => true,
    getLifecycleSnapshot: () => activeTurn
      ? { availability: "active", phase: "running", currentTurn: { kind: "IDENTIFIED", turnId: activeTurn } }
      : { availability: "active", phase: "idle", currentTurn: { kind: "NONE" } },
    subscribeToSourceEventBatches: (listener: (events: readonly AgentRunEvent[]) => void | Promise<void>) => {
      sourceListeners.add(listener);
      return () => sourceListeners.delete(listener);
    },
    dispatchUserInput,
    approveToolInvocation: vi.fn(),
    interrupt: vi.fn(),
    terminate: vi.fn(),
    applyDefinitionTools: input.runtime.applyDefinitionTools,
    applyDefinitionSkills: vi.fn(async () => undefined),
    getToolNames: input.runtime.getToolNames,
  };
  const run = new AgentRun({ executionProfileKind: "general",
    providerInputNormalizer: { normalizeForProvider: (dispatch: AgentRunBackendInputDispatch) => dispatch },
    context,
    backend: backend as never,
    inputPreface: input.inputPreface,
  });
  const published: AgentRunEvent[] = [];
  run.subscribeToEvents((value) => { published.push(value); });
  const sent = (call: number) => (dispatchUserInput.mock.calls[call] as unknown as [AgentRunBackendInputDispatch])[0];
  const send = async (text: string) => {
    const before = dispatchUserInput.mock.calls.length;
    await run.postUserMessage(new AgentInputUserMessage(text, SenderType.USER, null, {}));
    await vi.waitFor(() => expect(dispatchUserInput.mock.calls.length).toBe(before + 1));
    return sent(before);
  };
  /** The runtime completes its turn (AgentRun learns it from the event). */
  const endTurn = async () => {
    const turnId = activeTurn;
    activeTurn = null;
    for (const listener of sourceListeners) {
      await listener([{ eventType: AgentRunEventType.TURN_COMPLETED, runId: input.runId, payload: { turn_id: turnId }, statusHint: null }]);
    }
    await vi.waitFor(() => expect(run.getStatusSnapshot().status).not.toBe("running"));
  };
  const notices = () => published.filter((value) => value.eventType === AgentRunEventType.SYSTEM_TASK_NOTIFICATION);
  return { run, send, endTurn, notices, dispatchUserInput };
};

const readRecord = async (memoryDir: string) =>
  JSON.parse(await fs.readFile(path.join(memoryDir, SEEN_TOOL_NAMES_FILE_NAME), "utf8")) as { version: number; toolNames: string[] };

const settle = () => new Promise((resolve) => setTimeout(resolve, 20));

import { buildRestartNotice } from "../../../src/restart-resume/restart-notice.js";
describe("autobyteus-1070 reproduction: a restored run with a changed tool list and a changed skill", () => {
  const restored = async (runId: string) => {
    const world = await createWorld();
    world.definitions.set("def", ["alpha"]);
    const skillDir = path.join(world.root, "skills", "code-review");
    await fs.mkdir(skillDir, { recursive: true });
    await fs.writeFile(path.join(skillDir, "SKILL.md"), "v1");
    const skills: SkillUpdateNotices = createSkillUpdateNotices({
      agentDefinitionService: { getAgentDefinitionById: async (id: string) => ({ id }) as never },
      definitionChanges: { subscribe: () => () => undefined },
      integrationRunAccess: null, extensionAgentKits: NO_EXTENSION_AGENT_KITS,
      skillService: { resolveConfiguredSkillsForAgent: () => [{ name: "code-review", rootPath: skillDir, description: "" }] as never },
      createWatch: () => ({ on: () => undefined, close: async () => undefined }),
    });
    closers.push(() => skills.close());
    const memoryDir = path.join(world.root, "memory", runId);
    const start = async (kind: "new" | "restore", tools: string[]) => {
      const notices = new AgentRunPlatformNotices([world.service, skills.service]);
      const agent = createAgentRun({ runId, definitionId: "def", memoryDir, inputPreface: notices, runtime: createRuntime(tools, "immediate") });
      await runTracked(() => notices.runPublished(agent.run, kind));
      await settle();
      return { agent, notices };
    };
    const before = await start("new", ["alpha"]);
    await before.agent.send("First work.");
    await before.agent.endTurn();
    before.notices.runReleased(before.agent.run);
    // While the run is stopped: a tool is added and the skill's text changes.
    world.definitions.set("def", ["alpha", "beta"]);
    await fs.writeFile(path.join(skillDir, "SKILL.md"), "v2");
    return (await start("restore", ["alpha", "beta"])).agent;
  };
  it("first input: both notices", async () => {
    const agent = await restored("run-first");
    const first = (await agent.send("Continue the work.")).message.content;
    console.log("FIRST INPUT >>>\n" + first);
    await agent.endTurn();
    console.log("SECOND INPUT >>>\n" + (await agent.send("Next.")).message.content);
    expect(first).toContain(TOOL_LIST_UPDATE_NOTICE_HEADER);
    expect(first).toContain("skill updated");
  });
  it("the wake after a restart as first input: both notices", async () => {
    const agent = await restored("run-wake");
    await agent.run.postUserMessage(buildRestartNotice({ agentRunId: "run-wake", resumedDelegated: [],
      facts: { cause: "update", version: "1.0.0", restartedAt: "2027-01-01T07:00:00.000Z", interruptedTurn: true } }));
    await settle();
    const first = agent.dispatchUserInput.mock.calls.at(-1)![0].message.content;
    console.log("WAKE >>>\n" + first);
    expect(first).toContain(TOOL_LIST_UPDATE_NOTICE_HEADER);
    expect(first).toContain("skill updated");
  });
});
