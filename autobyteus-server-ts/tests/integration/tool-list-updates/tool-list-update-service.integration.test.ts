import { buildRestartNotice } from "../../../src/restart-resume/restart-notice.js";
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
  const inputPreface = new AgentRunPlatformNotices([updates.service]);
  return { root, definitions, signal, updates, service: updates.service, inputPreface, save, reads, gates };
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

describe("ToolListUpdateService", () => {
  it("records a new run's tools, then gives an idle immediate run its notice with its next input", async () => {
    const world = await createWorld();
    world.definitions.set("def", ["alpha"]);
    const memoryDir = path.join(world.root, "memory", "run-1");
    const agent = createAgentRun({
      runId: "run-1", definitionId: "def", memoryDir, inputPreface: world.inputPreface,
      runtime: createRuntime(["alpha"], "immediate"),
    });
    world.service.runPublished(agent.run, "new");
    await vi.waitFor(async () => expect(await readRecord(memoryDir)).toEqual({ version: 1, toolNames: ["alpha"] }));

    await world.save("def", ["alpha", "beta"]);
    const first = await agent.send("Use beta now.");
    expect(first.message.content).toBe(
      `${TOOL_LIST_UPDATE_NOTICE_HEADER}\n\nYour tools changed. Now available: beta.\n\nUse beta now.`,
    );
    expect(readPlatformInputPreface(first.message.metadata)?.originalContent).toBe("Use beta now.");
    await vi.waitFor(() => expect(agent.notices()).toHaveLength(1));
    expect(agent.notices()[0]!.payload).toMatchObject({ sender_id: TOOL_LIST_UPDATE_NOTICE_SENDER_ID, turn_id: "turn-1" });
    await vi.waitFor(async () => expect((await readRecord(memoryDir)).toolNames).toEqual(["alpha", "beta"]));

    await agent.endTurn();
    expect((await agent.send("Thanks.")).message.content).toBe("Thanks.");
  });

  it("tells a run when a change of an extension's Agent Kit took one of its tools", async () => {
    const listeners = new Set<Parameters<ExtensionAgentKitSource["subscribe"]>[0]>();
    const world = await createWorld({
      extensionAgentKits: { subscribe: (listener) => { listeners.add(listener); return () => { listeners.delete(listener); }; } },
    });
    let extensionOn = true;
    world.definitions.set("def", ["alpha", "extension_tool"]);
    const memoryDir = path.join(world.root, "memory", "run-kit");
    const agent = createAgentRun({
      runId: "run-kit", definitionId: "def", memoryDir, inputPreface: world.inputPreface,
      runtime: createRuntime(["alpha", "extension_tool"], "immediate", (name) => extensionOn || name !== "extension_tool"),
    });
    world.service.runPublished(agent.run, "new");
    await vi.waitFor(async () => expect((await readRecord(memoryDir)).toolNames).toEqual(["alpha", "extension_tool"]));

    extensionOn = false;
    for (const listener of listeners) listener({ extensionId: "probe", skillFolderPaths: [] });
    await world.service.onAvailableToolsChanged();

    expect((await agent.send("Go on.")).message.content).toContain("No longer available: extension_tool.");
    await world.updates.close();
    expect(listeners.size).toBe(0);
  });

  it("names added and removed tools in one short notice", async () => {
    const world = await createWorld();
    world.definitions.set("def", ["alpha", "search_memory"]);
    const agent = createAgentRun({
      runId: "run-2", definitionId: "def", memoryDir: path.join(world.root, "memory", "run-2"),
      inputPreface: world.inputPreface, runtime: createRuntime(["alpha", "search_memory"], "immediate"),
    });
    world.service.runPublished(agent.run, "new");
    await settle();
    await world.save("def", ["alpha", "get_project_task", "send_message_to"]);
    expect((await agent.send("Go.")).message.content).toContain(
      "Your tools changed. Now available: get_project_task, send_message_to. No longer available: search_memory.",
    );
  });

  it("gives no notice for a save without tool changes, or a change reverted before the next input (AC-005)", async () => {
    const world = await createWorld();
    world.definitions.set("def", ["alpha"]);
    const runtime = createRuntime(["alpha"], "immediate");
    const agent = createAgentRun({
      runId: "run-3", definitionId: "def", memoryDir: path.join(world.root, "memory", "run-3"), inputPreface: world.inputPreface, runtime,
    });
    world.service.runPublished(agent.run, "new");
    await settle();
    await world.save("def", ["alpha"]);
    await world.save("def", ["alpha", "beta"]);
    await world.save("def", ["alpha"]);
    expect((await agent.send("Hello.")).message.content).toBe("Hello.");
    expect(agent.notices()).toEqual([]);
  });

  it("posts the notice at once to a busy immediate run, and keeps it pending when the post fails", async () => {
    const world = await createWorld();
    world.definitions.set("def", ["alpha"]);
    const runtime = createRuntime(["alpha"], "immediate");
    const state = { status: "running", outcome: "failed" as "failed" | "forwarded" };
    const posted: AgentInputUserMessage[] = [];
    const published: AgentRunEvent[] = [];
    const run = {
      runId: "run-busy",
      config: { agentDefinitionId: "def", memoryDir: null },
      getStatusSnapshot: () => ({ status: state.status }),
      getToolNames: runtime.getToolNames,
      applyDefinitionTools: runtime.applyDefinitionTools,
      publishEvent: vi.fn(async (value: AgentRunEvent) => { published.push(value); }),
      postUserMessage: vi.fn(async (message: AgentInputUserMessage, opts: { lifecycleObserver?: (fact: AgentRunInputLifecycle) => void }) => {
        posted.push(message);
        queueMicrotask(() => opts.lifecycleObserver?.(state.outcome === "forwarded"
          ? { kind: "forwarded", turnId: "turn-9" } as AgentRunInputLifecycle
          : { kind: "failed", error: "down" } as unknown as AgentRunInputLifecycle));
        return { accepted: true };
      }),
    } as unknown as AgentRun;
    world.service.runPublished(run, "new");
    await settle();

    await world.save("def", ["alpha", "beta"]);
    await vi.waitFor(() => expect(posted.length).toBeGreaterThanOrEqual(1));
    await settle();
    // The save asks for a second, coalesced pass; it posts the notice again, since the first post failed
    // (autobyteus-741: a busy run is offered its pending notice after every apply).
    for (const message of posted) {
      expect(message.senderType).toBe(SenderType.SYSTEM);
      expect(message.content).toContain("Now available: beta.");
    }
    expect(published).toEqual([]);
    // Still pending: the next input carries it.
    expect(await world.service.takePreface(run, { dispatchKind: "start_turn" })).not.toBeNull();
  });

  it("tells a waiting notice again when a Stop ends its turn before its text is written (autobyteus-925)", async () => {
    const world = await createWorld();
    world.definitions.set("def", ["alpha"]);
    const runtime = createRuntime(["alpha"], "immediate");
    const memoryDir = path.join(world.root, "memory", "run-stop");
    const agent = createStoppableAgentRun({
      runId: "run-stop", agentDefinitionId: "def", memoryDir, inputPreface: world.inputPreface,
      backend: { applyDefinitionTools: runtime.applyDefinitionTools, getToolNames: runtime.getToolNames },
    });
    world.service.runPublished(agent.run, "new");
    await settle();
    await agent.say("Start working.");
    await vi.waitFor(() => expect(agent.written).toHaveLength(1));

    // The notice waits behind the running turn. A Stop ends that turn, and another comes before the notice is written.
    await world.save("def", ["alpha", "beta"]);
    await settle();
    agent.stopBeforeNextWrite();
    await agent.stopTurn();
    await vi.waitFor(() => expect(agent.turns()).toBe(2));
    await settle();
    expect(agent.written).toEqual(["Start working."]);
    expect((await readRecord(memoryDir)).toolNames).toEqual(["alpha"]);

    await agent.say("continue");
    await vi.waitFor(() => expect(agent.written).toHaveLength(2));
    expect(agent.written[1]).toContain("Now available: beta.");
    expect(agent.written[1]!.endsWith("\n\ncontinue")).toBe(true);
    await vi.waitFor(async () => expect((await readRecord(memoryDir)).toolNames).toEqual(["alpha", "beta"]));

    // The run lives on, and no notice is left in flight: a later change is sent while it works.
    await world.save("def", ["alpha", "beta", "gamma"]);
    await settle();
    await agent.stopTurn();
    await vi.waitFor(() => expect(agent.written).toHaveLength(3));
    expect(agent.written[2]).toContain("Now available: gamma.");
    expect(agent.written[2]).not.toContain("continue");
  });

  it("waits for a turn start on a reopen runtime: an append carries nothing, the turn start carries the notice", async () => {
    const world = await createWorld();
    world.definitions.set("def", ["alpha"]);
    const runtime = createRuntime(["alpha"], "on_next_turn");
    const agent = createAgentRun({
      runId: "run-codex", definitionId: "def", memoryDir: path.join(world.root, "memory", "run-codex"),
      inputPreface: world.inputPreface, runtime, activeTurnAppend: true,
    });
    world.service.runPublished(agent.run, "new");
    await settle();
    expect((await agent.send("Start working.")).kind).toBe("start_turn");

    await world.save("def", ["alpha", "beta"]);
    const append = await agent.send("Also check this.");
    expect(append.kind).toBe("append_to_active_turn");
    expect(append.message.content).toBe("Also check this.");
    expect(runtime.has).toEqual(["alpha"]);

    await agent.endTurn();
    const start = await agent.send("Now use beta.");
    expect(start.kind).toBe("start_turn");
    expect(start.message.content).toContain("Now available: beta.");
    expect(runtime.has).toEqual(["alpha", "beta"]);
  });

  it("tells a restored run what changed since it last ran, and records a restored run without a record silently (AC-006)", async () => {
    const world = await createWorld();
    const memoryDir = path.join(world.root, "memory", "run-restored");
    mkdirSync(memoryDir, { recursive: true });
    await fs.writeFile(path.join(memoryDir, SEEN_TOOL_NAMES_FILE_NAME), JSON.stringify({ version: 1, toolNames: ["alpha"] }));
    const restored = createAgentRun({
      runId: "run-restored", definitionId: "def", memoryDir, inputPreface: world.inputPreface,
      runtime: createRuntime(["alpha", "beta"], "immediate"),
    });
    world.service.runPublished(restored.run, "restore");
    expect((await restored.send("Back again.")).message.content).toContain("Now available: beta.");

    const legacyDir = path.join(world.root, "memory", "run-legacy");
    const legacy = createAgentRun({
      runId: "run-legacy", definitionId: "def", memoryDir: legacyDir, inputPreface: world.inputPreface,
      runtime: createRuntime(["alpha", "beta"], "immediate"),
    });
    world.service.runPublished(legacy.run, "restore");
    expect((await legacy.send("Hello.")).message.content).toBe("Hello.");
    await vi.waitFor(async () => expect((await readRecord(legacyDir)).toolNames).toEqual(["alpha", "beta"]));
  });

  it("tells a run restored after the upgrade once that search_memory is now available (autobyteus-496 AC-003)", async () => {
    const world = await createWorld();
    const memoryDir = path.join(world.root, "memory", "run-upgraded");
    mkdirSync(memoryDir, { recursive: true });
    // Recorded before the upgrade: the definition's own tools, without the platform-given search_memory.
    await fs.writeFile(path.join(memoryDir, SEEN_TOOL_NAMES_FILE_NAME), JSON.stringify({ version: 1, toolNames: ["alpha"] }));
    // The restored backend has the tools the shared exposure rule gives it now.
    const restoredTools = (await resolveRuntimeAgentToolExposure({ toolNames: ["alpha"] }, null)).requestedToolNames;
    expect(restoredTools).toEqual(["alpha", "search_memory"]);
    const restored = createAgentRun({
      runId: "run-upgraded", definitionId: "def", memoryDir, inputPreface: world.inputPreface,
      runtime: createRuntime(restoredTools, "immediate"),
    });
    world.service.runPublished(restored.run, "restore");

    const first = (await restored.send("Back again.")).message.content;
    expect(first).toContain("Your tools changed. Now available: search_memory.");
    expect(first).not.toContain("No longer available");
    await restored.endTurn();
    expect((await restored.send("And again.")).message.content).toBe("And again.");
    await vi.waitFor(async () => expect((await readRecord(memoryDir)).toolNames).toEqual(["alpha", "search_memory"]));
  });

  it("re-reads each tracked run's own definition, skips a missing one, and coalesces a burst of changes", async () => {
    const world = await createWorld();
    world.definitions.set("def-a", ["alpha"]);
    world.definitions.set("def-b", ["alpha"]);
    const runtimeA = createRuntime(["alpha"], "immediate");
    const runtimeB = createRuntime(["alpha"], "immediate");
    const a = createAgentRun({ runId: "run-a", definitionId: "def-a", memoryDir: null, inputPreface: world.inputPreface, runtime: runtimeA });
    const b = createAgentRun({ runId: "run-b", definitionId: "def-b", memoryDir: null, inputPreface: world.inputPreface, runtime: runtimeB });
    world.service.runPublished(a.run, "new");
    world.service.runPublished(b.run, "new");
    await settle();
    // Each run is re-resolved once when it is tracked (autobyteus-741 DS-006); the burst is counted from here.
    expect([runtimeA.applyCalls, runtimeB.applyCalls]).toEqual([1, 1]);

    world.definitions.set("def-a", ["alpha", "beta"]);
    world.definitions.delete("def-b");
    for (let index = 0; index < 10; index += 1) world.signal.notifyChanged();
    await world.service.onDefinitionsChanged();
    expect(runtimeA.applyCalls - 1).toBeLessThanOrEqual(2);
    expect(runtimeA.has).toEqual(["alpha", "beta"]);
    expect(runtimeB.applyCalls).toBe(1);
    expect(world.reads).toHaveBeenCalledWith("def-b");
  });

  it("stops applying once a run is released", async () => {
    const world = await createWorld();
    world.definitions.set("def", ["alpha"]);
    const runtime = createRuntime(["alpha"], "immediate");
    const agent = createAgentRun({ runId: "run-gone", definitionId: "def", memoryDir: null, inputPreface: world.inputPreface, runtime });
    world.service.runPublished(agent.run, "new");
    await settle();
    // Its one re-resolution when it was tracked (autobyteus-741 DS-006).
    expect(runtime.applyCalls).toBe(1);
    world.service.runReleased(agent.run);
    await world.save("def", ["alpha", "beta"]);
    expect(runtime.applyCalls).toBe(1);
  });

  it("tries a record again while its memory folder is missing, after 1, 5, 15 and 60 s, and stops once the run is released", async () => {
    const world = await createWorld();
    world.definitions.set("def", ["alpha"]);
    const memoryDir = path.join(world.root, "memory", "run-late-folder");
    const agent = createAgentRun({
      runId: "run-late-folder", definitionId: "def", memoryDir, inputPreface: world.inputPreface,
      runtime: createRuntime(["alpha"], "immediate"),
    });
    await fs.rm(memoryDir, { recursive: true }); // the runtime creates it with its first trace
    /** Lets the real file system finish while the clock stands still (`vi.waitFor` would move it). */
    const until = async (done: () => boolean) => {
      for (let reads = 0; reads < 2_000 && !done(); reads += 1) await fs.stat(world.root);
      expect(done()).toBe(true);
    };
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    try {
      world.service.runPublished(agent.run, "new");
      for (const delayMs of [1_000, 5_000, 15_000, 60_000]) {
        await until(() => vi.getTimerCount() === 1);
        vi.advanceTimersByTime(delayMs - 1);
        expect(vi.getTimerCount()).toBe(1);
        vi.advanceTimersByTime(1);
        expect(vi.getTimerCount()).toBe(0);
      }
      await until(() => vi.getTimerCount() === 1);
      expect(existsSync(memoryDir)).toBe(false); // never created by the subsystem

      mkdirSync(memoryDir);
      vi.advanceTimersByTime(60_000); // the last delay repeats
      await until(() => existsSync(path.join(memoryDir, SEEN_TOOL_NAMES_FILE_NAME)));
      expect((await readRecord(memoryDir)).toolNames).toEqual(["alpha"]);

      await fs.rm(memoryDir, { recursive: true });
      await world.save("def", ["alpha", "beta"]);
      await agent.send("Use beta now."); // delivered with a notice: a new record, and no folder for it
      await until(() => vi.getTimerCount() === 1);
      world.service.runReleased(agent.run);
      expect(vi.getTimerCount()).toBe(0);
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("AgentRunPlatformNotices: tool list and skill notices together", () => {
  const skillWorld = async (root: string) => {
    const skillDir = path.join(root, "skills", "code-review");
    await fs.mkdir(skillDir, { recursive: true });
    await fs.writeFile(path.join(skillDir, "SKILL.md"), "v1");
    const skills: SkillUpdateNotices = createSkillUpdateNotices({
      agentDefinitionService: { getAgentDefinitionById: async (id: string) => ({ id }) as never },
      definitionChanges: { subscribe: () => () => undefined },
      integrationRunAccess: null,
      extensionAgentKits: NO_EXTENSION_AGENT_KITS,
      skillService: { resolveConfiguredSkillsForAgent: () => [{ name: "code-review", rootPath: skillDir, description: "" }] as never },
      createWatch: () => ({ on: () => undefined, close: async () => undefined }),
    });
    closers.push(() => skills.close());
    return { skills, skillDir };
  };

  it("keeps the skill notice unchanged behind the composite", async () => {
    const world = await createWorld();
    world.definitions.set("def", ["alpha"]);
    const { skills, skillDir } = await skillWorld(world.root);
    const notices = new AgentRunPlatformNotices([world.service, skills.service]);
    const memoryDir = path.join(world.root, "memory", "run-skill");
    const agent = createAgentRun({
      runId: "run-skill", definitionId: "def", memoryDir, inputPreface: notices, runtime: createRuntime(["alpha"], "immediate"),
    });
    await runTracked(() => notices.runPublished(agent.run, "new"));
    await settle();

    await fs.writeFile(path.join(skillDir, "SKILL.md"), "v2");
    await skills.service.onSkillFoldersChanged([skillDir]);
    const sent = await agent.send("Review PR 12.");
    expect(sent.message.content.startsWith("[Platform notice — skill updated]")).toBe(true);
    expect(sent.message.content.endsWith("\n\nReview PR 12.")).toBe(true);
    await vi.waitFor(() => expect(agent.notices()).toHaveLength(1));
    expect(agent.notices()[0]!.payload).toMatchObject({ sender_id: SKILL_UPDATE_NOTICE_SENDER_ID, turn_id: "turn-1" });
  });

  it.each(["message", "wake"])("restored run: tools and skill changes arrive together with its first %s", async (kind) => {
    const world = await createWorld();
    world.definitions.set("def", ["alpha"]);
    const { skills, skillDir } = await skillWorld(world.root);
    const notices = new AgentRunPlatformNotices([world.service, skills.service]);
    const runId = "run-restored";
    const memoryDir = path.join(world.root, "memory", runId);
    const start = async (activation: "new" | "restore", tools: string[]) => {
      const agent = createAgentRun({
        runId, definitionId: "def", memoryDir, inputPreface: notices, runtime: createRuntime(tools, "immediate"),
      });
      await runTracked(() => notices.runPublished(agent.run, activation));
      return agent;
    };
    const before = await start("new", ["alpha"]);
    await before.send("First work.");
    await before.endTurn();
    await vi.waitFor(async () => expect((await readRecord(memoryDir)).toolNames).toEqual(["alpha"]));
    notices.runReleased(before.run);

    // While stopped, the agent gains a tool and its skill changes on disk.
    world.definitions.set("def", ["alpha", "beta"]);
    await fs.writeFile(path.join(skillDir, "SKILL.md"), "v2");
    const agent = await start("restore", ["alpha", "beta"]);
    const input = kind === "message" ? new AgentInputUserMessage("Continue the work.", SenderType.USER, null, {})
      : buildRestartNotice({ agentRunId: runId, resumedDelegated: [],
        facts: { cause: "update", version: "1.0.0", restartedAt: "2027-01-01T07:00:00.000Z", interruptedTurn: true } });
    await agent.run.postUserMessage(input);
    await vi.waitFor(() => expect(agent.dispatchUserInput).toHaveBeenCalledOnce());
    const first = agent.dispatchUserInput.mock.calls[0]![0];
    expect(first.kind).toBe("start_turn");
    expect(first.message.content.startsWith(TOOL_LIST_UPDATE_NOTICE_HEADER)).toBe(true);
    expect(first.message.content).toContain("[Platform notice — skill updated]");
    expect(first.message.content.endsWith("\n\n" + input.content)).toBe(true);
    await agent.endTurn();
    expect((await agent.send("Next.")).message.content).toBe("Next.");
    expect(agent.notices().map((event) => event.payload.sender_id)).toEqual([
      ...(kind === "wake" ? [input.metadata.sender_id] : []), TOOL_LIST_UPDATE_NOTICE_SENDER_ID, SKILL_UPDATE_NOTICE_SENDER_ID,
    ]);
  });

  it.each(["immediate", "on_next_turn"] as const)("append with tools and skills pending (%s)", async (mode) => {
    const world = await createWorld();
    world.definitions.set("def", ["alpha"]);
    const { skills, skillDir } = await skillWorld(world.root);
    const notices = new AgentRunPlatformNotices([world.service, skills.service]);
    const memoryDir = path.join(world.root, "memory", "run-append");
    const agent = createAgentRun({ runId: "run-append", definitionId: "def", memoryDir,
      inputPreface: notices, runtime: createRuntime(["alpha"], mode), activeTurnAppend: true });
    await runTracked(() => notices.runPublished(agent.run, "new"));
    await vi.waitFor(async () => expect((await readRecord(memoryDir)).toolNames).toEqual(["alpha"]));
    await fs.writeFile(path.join(skillDir, "SKILL.md"), "v2");
    await skills.service.onSkillFoldersChanged([skillDir]);
    await world.save("def", ["alpha", "beta"]);

    // Both changes are pending. Ask the real sources for each dispatch kind, without triggering a busy-run post.
    const append = await notices.takePrefaces(agent.run, { dispatchKind: "append_to_active_turn" });
    const senders = (values: typeof append) => values.map((value) => value.presentation.senderId);
    expect(senders(append)).toEqual(mode === "immediate"
      ? [TOOL_LIST_UPDATE_NOTICE_SENDER_ID, SKILL_UPDATE_NOTICE_SENDER_ID] : [SKILL_UPDATE_NOTICE_SENDER_ID]);
    for (const value of append) notices.prefaceDelivered(agent.run, value, "current-turn");
    const start = await notices.takePrefaces(agent.run, { dispatchKind: "start_turn" });
    expect(senders(start)).toEqual(mode === "immediate" ? [] : [TOOL_LIST_UPDATE_NOTICE_SENDER_ID]);
  });

  it.each(["tools", "skills"])("a busy %s post carries a waiting team notice without repeating itself", async (kind) => {
    const world = await createWorld();
    world.definitions.set("def", ["alpha"]);
    const { skills, skillDir } = await skillWorld(world.root);
    const team = {
      takePreface: vi.fn().mockResolvedValueOnce(null).mockResolvedValueOnce({
        id: "change", text: "Team changed.", presentation: { senderId: "system.team", content: "Team changed." },
      }),
      runPublished: vi.fn(), runReleased: vi.fn(), prefaceDelivered: vi.fn(), prefaceReturned: vi.fn(),
    };
    const notices = new AgentRunPlatformNotices([world.service, skills.service, team]);
    const memoryDir = path.join(world.root, "memory", "run-busy");
    const agent = createAgentRun({ runId: "run-busy", definitionId: "def", memoryDir,
      inputPreface: notices, runtime: createRuntime(["alpha"], "immediate"), activeTurnAppend: true });
    await runTracked(() => notices.runPublished(agent.run, "new"));
    await agent.send("Start.");
    if (kind === "tools") {
      await world.save("def", ["alpha", "beta"]);
    } else {
      await fs.writeFile(path.join(skillDir, "SKILL.md"), "v2");
      await skills.service.onSkillFoldersChanged([skillDir]);
    }
    await vi.waitFor(() => expect(agent.notices()).toHaveLength(2));
    expect(agent.dispatchUserInput).toHaveBeenCalledTimes(2);
    const append = agent.dispatchUserInput.mock.calls[1]![0];
    expect(append.kind).toBe("append_to_active_turn");
    expect(append.message.content).toBe("Team changed.\n\n" + agent.notices()[0]!.payload.content);
    expect(agent.notices().map((e) => e.payload.sender_id)).toEqual([
      kind === "tools" ? TOOL_LIST_UPDATE_NOTICE_SENDER_ID : SKILL_UPDATE_NOTICE_SENDER_ID, "system.team",
    ]);
    expect(team.prefaceDelivered).toHaveBeenCalledOnce();
  });

  const prepareSingleSave = async () => {
    const world = await createWorld();
    world.definitions.set("def", ["alpha"]);
    const skillDir = path.join(world.root, "skills", "deep-research");
    await fs.mkdir(skillDir, { recursive: true });
    await fs.writeFile(path.join(skillDir, "SKILL.md"), "v1");
    const skillNames = new Map<string, string[]>([["def", []]]);
    const integrationsStartingOnRestart = vi.fn(async (): Promise<string[]> => []);
    const skills = createSkillUpdateNotices({
      agentDefinitionService: { getAgentDefinitionById: async (id: string) => ({ id, skillNames: skillNames.get(id) ?? [] }) as never },
      definitionChanges: world.signal,
      integrationRunAccess: { integrationsStartingOnRestart },
      extensionAgentKits: NO_EXTENSION_AGENT_KITS,
      skillService: { resolveConfiguredSkillsForAgent: (definition) =>
        (definition?.skillNames ?? []).map((name) => ({ name, rootPath: skillDir, description: "Research." })) as never },
      createWatch: () => ({ on: () => undefined, close: async () => undefined }),
    });
    closers.push(() => skills.close());
    const notices = new AgentRunPlatformNotices([world.service, skills.service]);
    const memoryDir = path.join(world.root, "memory", "run-save");
    const agent = createAgentRun({
      runId: "run-save", definitionId: "def", memoryDir,
      inputPreface: notices, activeTurnAppend: true, runtime: createRuntime(["alpha"], "immediate"),
    });
    await runTracked(() => notices.runPublished(agent.run, "new"));
    await vi.waitFor(async () => expect((await readRecord(memoryDir)).toolNames).toEqual(["alpha"]));
    const save = async () => {
      skillNames.set("def", ["deep-research"]);
      await Promise.all([world.save("def", ["alpha", "beta"]), skills.service.onDefinitionsChanged()]);
    };
    return { world, agent, save, integrationsStartingOnRestart };
  };

  it("a single save that adds both a tool and a skill sends both notices with this input", async () => {
    const { agent, save } = await prepareSingleSave();
    await save();
    const first = await agent.send("One.");
    expect(first.message.content.startsWith(TOOL_LIST_UPDATE_NOTICE_HEADER)).toBe(true);
    expect(first.message.content).toContain("[Platform notice — skill updated]");
    expect(first.message.content).toContain("Your skill package `deep-research` is now available: Research.");
    await agent.endTurn();
    expect((await agent.send("Two.")).message.content).toBe("Two.");
  });

  it("a single save adds a tool and a skill to a busy run: each arrives once even when the tool posts during the skill read", async () => {
    const { world, agent, save, integrationsStartingOnRestart } = await prepareSingleSave();
    await agent.send("Start.");

    // Hold the first skill computation after its snapshot until the tool notice has entered the turn.
    let finishRead!: () => void;
    const pending = new Promise<void>((resolve) => { finishRead = resolve; });
    let allowTools!: () => void;
    world.gates.set("def", new Promise<void>((resolve) => { allowTools = resolve; }));
    integrationsStartingOnRestart.mockImplementationOnce(async () => {
      allowTools();
      await pending;
      return [];
    });
    const saved = save();
    try {
      await vi.waitFor(() => expect(agent.notices().map((row) => row.payload.sender_id)).toContain(TOOL_LIST_UPDATE_NOTICE_SENDER_ID));
    } finally {
      allowTools();
      finishRead();
      await saved;
    }
    await vi.waitFor(() => expect(agent.notices().map((row) => row.payload.sender_id)).toContain(SKILL_UPDATE_NOTICE_SENDER_ID));
    expect((await agent.send("Next.")).message.content).toBe("Next.");
    const appends = agent.dispatchUserInput.mock.calls.slice(1).map(([input]) => input.message.content).join("\n");
    expect(appends.match(/\[Platform notice — skill updated\]/g)).toHaveLength(1);
    expect(appends.match(/\[Platform notice — tools updated\]/g)).toHaveLength(1);
    expect(agent.notices().map((row) => row.payload.sender_id).sort()).toEqual(
      [TOOL_LIST_UPDATE_NOTICE_SENDER_ID, SKILL_UPDATE_NOTICE_SENDER_ID].sort());
  });

  it("settles only the source that gave the notice, and keeps going past a failing source", async () => {
    const failing = {
      takePreface: vi.fn(async () => { throw new Error("source down"); }),
      prefaceDelivered: vi.fn(), prefaceReturned: vi.fn(),
      runPublished: vi.fn(() => { throw new Error("observer down"); }), runReleased: vi.fn(),
    };
    const giving = {
      takePreface: vi.fn(async () => ({ id: "p-1", text: "notice", presentation: { senderId: "s", content: "notice" } })),
      prefaceDelivered: vi.fn(), prefaceReturned: vi.fn(), runPublished: vi.fn(), runReleased: vi.fn(),
    };
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const notices = new AgentRunPlatformNotices([failing, giving]);
    const run = { runId: "run-x" } as AgentRun;
    notices.runPublished(run, "new");
    expect(giving.runPublished).toHaveBeenCalledWith(run, "new");
    const [preface] = await notices.takePrefaces(run, { dispatchKind: "start_turn" });
    expect(preface?.id).toBe("p-1");
    notices.prefaceReturned(run, preface!);
    expect(giving.prefaceReturned).toHaveBeenCalledOnce();
    expect(failing.prefaceReturned).not.toHaveBeenCalled();
    notices.prefaceDelivered(run, preface!, "turn-1");
    expect(giving.prefaceDelivered).not.toHaveBeenCalled();
    warn.mockRestore();
  });
});

describe("ToolListUpdateService and configured MCP tool changes (autobyteus-741)", () => {
  const DROPLET = "droplet_ssh_health_check";

  /** A Studio start: the startup load of configured MCP tools is declared and runs after the runs come back. */
  const createStartupWorld = async () => {
    const configuredMcpTools = new ConfiguredMcpToolChangeSignal();
    configuredMcpTools.declareStartupLoad();
    const world = await createWorld({ configuredMcpTools });
    const registered = new Set<string>();
    const isAvailable = (name: string) => name !== DROPLET || registered.has(name);
    /** The startup load ends: its server registered the tool, or failed. */
    const finishStartupLoad = (outcome: "registered" | "failed") => configuredMcpTools.runReplacement(async () => {
      if (outcome === "registered") registered.add(DROPLET);
    }, { completesStartupLoad: true });
    /** Holds the definition reads of `definitionId` until the returned function is called. */
    const holdReads = (definitionId: string) => {
      let release!: () => void;
      world.gates.set(definitionId, new Promise<void>((resolve) => { release = resolve; }));
      return () => { world.gates.delete(definitionId); release(); };
    };
    return { ...world, isAvailable, finishStartupLoad, holdReads };
  };

  const writeRecord = async (memoryDir: string, toolNames: string[]) => {
    mkdirSync(memoryDir, { recursive: true });
    await fs.writeFile(path.join(memoryDir, SEEN_TOOL_NAMES_FILE_NAME), JSON.stringify({ version: 1, toolNames }));
  };

  /** Waits until a pass has applied the definition to this runtime again. */
  const appliedAgain = async (runtime: ReturnType<typeof createRuntime>, callsBefore: number) => {
    await vi.waitFor(() => expect(runtime.applyCalls).toBeGreaterThan(callsBefore));
    await settle();
  };

  /** The founder's run: restored with a record that lists the configured tool, which is not registered yet. */
  const restoredRun = async (world: Awaited<ReturnType<typeof createStartupWorld>>, runId: string) => {
    world.definitions.set("def", ["alpha", DROPLET]);
    const memoryDir = path.join(world.root, "memory", runId);
    await writeRecord(memoryDir, ["alpha", DROPLET]);
    const runtime = createRuntime(["alpha"], "immediate", world.isAvailable);
    const agent = createAgentRun({ runId, definitionId: "def", memoryDir, inputPreface: world.inputPreface, runtime });
    world.service.runPublished(agent.run, "restore");
    return { agent, runtime, memoryDir };
  };

  it("holds a restored run's removal while the startup load runs, and says nothing once the load registers the tool (AC-003, AC-004)", async () => {
    const world = await createStartupWorld();
    const { agent, runtime, memoryDir } = await restoredRun(world, "run-restored");
    expect((await agent.send("Back again.")).message.content).toBe("Back again.");
    await settle();
    expect((await readRecord(memoryDir)).toolNames).toEqual(["alpha", DROPLET]);
    await agent.endTurn();

    const callsBefore = runtime.applyCalls;
    await world.finishStartupLoad("registered");
    await appliedAgain(runtime, callsBefore);
    expect(runtime.has).toEqual(["alpha", DROPLET]);
    expect((await agent.send("And now?")).message.content).toBe("And now?");
    expect(agent.notices()).toEqual([]);
    expect((await readRecord(memoryDir)).toolNames).toEqual(["alpha", DROPLET]);
  });

  it("announces and records the removal once the startup load ends without the tool (AC-004 alternate)", async () => {
    const world = await createStartupWorld();
    const { agent, runtime, memoryDir } = await restoredRun(world, "run-failed-server");
    expect((await agent.send("Back again.")).message.content).toBe("Back again.");
    await agent.endTurn();

    const callsBefore = runtime.applyCalls;
    await world.finishStartupLoad("failed");
    await appliedAgain(runtime, callsBefore);
    expect((await agent.send("Still there?")).message.content).toContain(`Your tools changed. No longer available: ${DROPLET}.`);
    await vi.waitFor(async () => expect((await readRecord(memoryDir)).toolNames).toEqual(["alpha"]));
  });

  it("gives a run created while the startup load runs its tool when the load ends, and tells it (AC-005)", async () => {
    const world = await createStartupWorld();
    world.definitions.set("def", ["alpha", DROPLET]);
    const memoryDir = path.join(world.root, "memory", "run-new");
    const runtime = createRuntime(["alpha"], "immediate", world.isAvailable);
    const agent = createAgentRun({ runId: "run-new", definitionId: "def", memoryDir, inputPreface: world.inputPreface, runtime });
    world.service.runPublished(agent.run, "new");
    await vi.waitFor(async () => expect((await readRecord(memoryDir)).toolNames).toEqual(["alpha"]));

    const callsBefore = runtime.applyCalls;
    await world.finishStartupLoad("registered");
    await appliedAgain(runtime, callsBefore);
    expect(runtime.has).toEqual(["alpha", DROPLET]);
    expect((await agent.send("Check the droplet.")).message.content)
      .toContain(`Your tools changed. Now available: ${DROPLET}.\n\nCheck the droplet.`);
  });

  it("holds the removal of a run that the settle pass has not reached yet (AR-001 a)", async () => {
    const world = await createStartupWorld();
    world.definitions.set("def-a", ["alpha"]);
    const earlier = createAgentRun({
      runId: "run-a", definitionId: "def-a", memoryDir: null, inputPreface: world.inputPreface, runtime: createRuntime(["alpha"], "immediate"),
    });
    world.service.runPublished(earlier.run, "new");
    await settle();
    const { agent, runtime, memoryDir } = await restoredRun(world, "run-b");
    await settle();

    // The settle pass reaches run-a first and waits there on its definition read.
    const release = world.holdReads("def-a");
    const readsBefore = world.reads.mock.calls.length;
    await world.finishStartupLoad("registered");
    await settle();
    expect((await agent.send("Status?")).message.content).toBe("Status?");
    expect(world.reads.mock.calls.length).toBeGreaterThan(readsBefore);
    expect(runtime.has).toEqual(["alpha"]);
    expect((await readRecord(memoryDir)).toolNames).toEqual(["alpha", DROPLET]);

    const callsBefore = runtime.applyCalls;
    release();
    await appliedAgain(runtime, callsBefore);
    expect(runtime.has).toEqual(["alpha", DROPLET]);
    await agent.endTurn();
    expect((await agent.send("Again.")).message.content).toBe("Again.");
    expect(agent.notices()).toEqual([]);
  });

  it("re-resolves a run published after the settle pass started, so it has the tool and hears no removal (AR-001 b)", async () => {
    const world = await createStartupWorld();
    world.definitions.set("def-a", ["alpha"]);
    const earlier = createAgentRun({
      runId: "run-a", definitionId: "def-a", memoryDir: null, inputPreface: world.inputPreface, runtime: createRuntime(["alpha"], "immediate"),
    });
    world.service.runPublished(earlier.run, "new");
    await settle();
    const release = world.holdReads("def-a");
    await world.finishStartupLoad("registered");
    await settle();

    // Its tools were resolved in its preparation (Codex, ACP, AGY, native), before the load registered the tool.
    const { agent, runtime } = await restoredRun(world, "run-late");
    expect((await agent.send("Back.")).message.content).toBe("Back.");
    expect(runtime.has).toEqual(["alpha", DROPLET]);
    release();
    await settle();
    await agent.endTurn();
    expect((await agent.send("Again.")).message.content).toBe("Again.");
    expect(agent.notices()).toEqual([]);
  });

  it("delivers a removal that the settle pass confirms to a busy run at once, though its names did not change (AR-001 c)", async () => {
    const world = await createStartupWorld();
    world.definitions.set("def", ["alpha", DROPLET]);
    const memoryDir = path.join(world.root, "memory", "run-busy");
    await writeRecord(memoryDir, ["alpha", DROPLET]);
    const runtime = createRuntime(["alpha"], "immediate", world.isAvailable);
    const posted: AgentInputUserMessage[] = [];
    const run = {
      runId: "run-busy",
      config: { agentDefinitionId: "def", memoryDir },
      getStatusSnapshot: () => ({ status: "running" }),
      getToolNames: runtime.getToolNames,
      applyDefinitionTools: runtime.applyDefinitionTools,
      postUserMessage: vi.fn(async (message: AgentInputUserMessage, opts: { lifecycleObserver?: (fact: AgentRunInputLifecycle) => void }) => {
        posted.push(message);
        queueMicrotask(() => opts.lifecycleObserver?.({ kind: "forwarded", turnId: "turn-2" } as AgentRunInputLifecycle));
        return { accepted: true };
      }),
    } as unknown as AgentRun;
    world.service.runPublished(run, "restore");
    expect(await world.service.takePreface(run, { dispatchKind: "start_turn" })).toBeNull();

    await world.finishStartupLoad("failed");
    await vi.waitFor(() => expect(posted).toHaveLength(1));
    expect(posted[0]!.content).toContain(`Your tools changed. No longer available: ${DROPLET}.`);
    await vi.waitFor(async () => expect((await readRecord(memoryDir)).toolNames).toEqual(["alpha"]));
  });

  it("announces a definition change's removal as before once the configured tools are settled (BEH-004)", async () => {
    const world = await createStartupWorld();
    world.definitions.set("def", ["alpha", "beta"]);
    const agent = createAgentRun({
      runId: "run-def", definitionId: "def", memoryDir: path.join(world.root, "memory", "run-def"),
      inputPreface: world.inputPreface, runtime: createRuntime(["alpha", "beta"], "immediate"),
    });
    world.service.runPublished(agent.run, "new");
    await world.finishStartupLoad("registered");
    await settle();

    await world.save("def", ["alpha"]);
    expect((await agent.send("Go.")).message.content).toContain("Your tools changed. No longer available: beta.");
  });
});

describe("McpConfigService to running agents: a server disabled or deleted (autobyteus-741 AC-006)", () => {
  const DROPLET = "droplet_ssh_health_check";
  const SERVER = "ssh_remote";
  const serverConfig = (enabled: boolean) => ({
    server_id: SERVER, enabled, transport_type: McpTransportType.STDIO, tool_name_prefix: null, command: "node", args: [], env: {},
  }) as never;

  /** The real McpConfigService over an in-memory config and a fake registrar that has registered the server's tool. */
  const createMcpWorld = async () => {
    const registered = new Set<string>([DROPLET]);
    vi.spyOn(McpToolRegistrar, "getInstance").mockReturnValue({
      isServerRegistered: (serverId: string) => serverId === SERVER && registered.has(DROPLET),
      unregisterToolsFromServer: () => { registered.delete(DROPLET); },
    } as never);
    vi.spyOn(CoreMcpConfigService, "getInstance").mockReturnValue({ addConfig: vi.fn(), removeConfig: vi.fn(), clearConfigs: vi.fn() } as never);
    vi.spyOn(console, "info").mockImplementation(() => undefined);
    mcpConfigs.getByServerId.mockResolvedValue(serverConfig(true));
    mcpConfigs.update.mockImplementation(async (saved: unknown) => saved);
    mcpConfigs.deleteByServerId.mockResolvedValue(true);
    const secretFields = {
      store: async () => ({ config: serverConfig(false), created: [], obsolete: [] }),
      remove: async () => undefined,
      statesOf: async () => new Map(),
      referencesOf: () => [],
    } as unknown as McpServerSecretFields;
    forgetProcessInstance(McpConfigService);
    const mcp = new McpConfigService(secretFields);
    const world = await createWorld({ configuredMcpTools: mcp.toolChanges });
    world.definitions.set("def", ["alpha", DROPLET]);
    const runtime = createRuntime(["alpha", DROPLET], "immediate", (name) => name !== DROPLET || registered.has(name));
    const agent = createAgentRun({
      runId: "run-mcp", definitionId: "def", memoryDir: path.join(world.root, "memory", "run-mcp"), inputPreface: world.inputPreface, runtime,
    });
    world.service.runPublished(agent.run, "new");
    await settle();
    return { mcp, runtime, agent };
  };

  afterEach(() => {
    vi.restoreAllMocks();
    for (const fn of Object.values(mcpConfigs)) fn.mockReset();
  });

  it("a server saved as disabled: the run loses its tool and hears it with its next input", async () => {
    const { mcp, runtime, agent } = await createMcpWorld();
    const callsBefore = runtime.applyCalls;
    await mcp.configureMcpServer({
      serverId: SERVER, enabled: false, toolNamePrefix: null, transportType: McpTransportType.STDIO, command: "node", args: [], cwd: null, env: [],
    });
    await vi.waitFor(() => expect(runtime.applyCalls).toBeGreaterThan(callsBefore));
    await settle();
    expect(runtime.has).toEqual(["alpha"]);
    expect((await agent.send("Go on.")).message.content).toContain(`Your tools changed. No longer available: ${DROPLET}.`);
  });

  it("a server deleted: the run loses its tool and hears it with its next input", async () => {
    const { mcp, runtime, agent } = await createMcpWorld();
    const callsBefore = runtime.applyCalls;
    expect(await mcp.deleteMcpServer(SERVER)).toBe(true);
    await vi.waitFor(() => expect(runtime.applyCalls).toBeGreaterThan(callsBefore));
    await settle();
    expect(runtime.has).toEqual(["alpha"]);
    expect((await agent.send("Go on.")).message.content).toContain(`Your tools changed. No longer available: ${DROPLET}.`);
  });
});
