import { execFileSync } from "node:child_process";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ModelInfo } from "autobyteus-ts";
import { LLMProvider } from "autobyteus-ts/llm/providers.js";
import { PreviousRuntimeReleasePendingError } from "../../../src/agent-execution/errors.js";
import type { CreateAgentRunInput } from "../../../src/agent-execution/services/agent-run-service.js";
import { StandaloneInPlaceRuntimeSwitch } from "../../../src/agent-execution/services/standalone-in-place-runtime-switch.js";
import { RunModelSelectionService } from "../../../src/llm-management/services/run-model-selection-service.js";
import { ModelRoutingSettings } from "../../../src/model-routing/model-routing-settings.js";
import { AgentRunHistoryCatalogService } from "../../../src/run-history/services/agent-run-history-catalog-service.js";
import { AgentRunMetadataService } from "../../../src/run-history/services/agent-run-metadata-service.js";
import { RuntimeKind } from "../../../src/runtime-management/runtime-kind-enum.js";
import { NO_ON_DEMAND_MODELS } from "../../helpers/explicit-host-collaborators.js";
import { ModelRouterAgent } from "../../../src/model-routing/services/model-router-agent.js";

const dirs: string[] = [];
afterEach(async () => { vi.restoreAllMocks(); await Promise.all(dirs.splice(0).map((dir) => fs.rm(dir, { recursive: true, force: true }))); });

/** Synthetic model offerings and activations, but real stopped-run validation, history and switch commits. */
const validator = new RunModelSelectionService({
  runtimeModelSelectionCatalog: async runtime => {
    const ids = runtime === RuntimeKind.CODEX_APP_SERVER ? ["gpt-sol", "gpt-luna"] : ["claude-sonnet-5-5"];
    const provider = runtime === RuntimeKind.CODEX_APP_SERVER ? LLMProvider.OPENAI : LLMProvider.ANTHROPIC;
    const offeredModels = ids.map((model_identifier): ModelInfo => ({
      model_identifier, display_name: model_identifier, canonical_name: model_identifier, value: model_identifier,
      runtime: runtime ?? RuntimeKind.AUTOBYTEUS, provider_id: provider, provider_name: provider, provider_type: provider,
      max_context_tokens: null, active_context_tokens: null, max_input_tokens: null, max_output_tokens: null,
      resolved_model_metadata: null, config_schema: { properties: {
        reasoning_effort: { type: "string" }, thinking_level: { type: "string" }, fast: { type: "boolean" },
      } },
    }));
    return { offeredModels, findExactCurrent: id => offeredModels.find(m => m.model_identifier === id) ?? null };
  },
}, NO_ON_DEMAND_MODELS);

const setup = async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "router-agent-")); dirs.push(root);
  const listeners = new Map<string, (event: unknown) => void>();
  const runs = new Map<string, unknown>();
  let created = 0;
  const active = new Map<string, boolean>();
  const makeRun = (runId: string) => ({
    runId, isActive: () => active.get(runId) ?? true, getStatusSnapshot: () => ({ status: "idle" }),
    subscribeToEvents: (listener: (event: unknown) => void) => { listeners.set(runId, listener); return () => listeners.delete(runId); },
  });
  const onStopped = vi.fn();
  const memory = path.join(root, "memory");
  const metadata = new AgentRunMetadataService(memory);
  const history = new AgentRunHistoryCatalogService(memory, {
    agentDefinitionService: { getAgentDefinitionById: async () => ({ name: "Model Router" }) },
    agentRunManager: { hasActiveRun: id => runs.has(id) && active.get(id) !== false },
    collaborationRoots: { hasRoot: () => false, endRoot: async () => {} },
  });
  const ownerSwitch = new StandaloneInPlaceRuntimeSwitch({
    agentRunManager: { getActiveRun: id => active.get(id) === false ? null : runs.get(id) as never },
    metadataService: metadata, historyCatalogService: history, modelSelectionValidator: validator,
  });
  const agentRuns = {
    terminateAgentRunAsOwner: vi.fn(async (runId: string) => {
      active.set(runId, false);
      listeners.get(runId)?.({ eventType: "AGENT_STATUS", payload: { status: "offline" } });
      return { success: true } as never;
    }),
    getRunMetadata: vi.fn((id: string) => metadata.readMetadata(id)),
    switchRuntimeInPlaceAsOwner: vi.fn(ownerSwitch.commit.bind(ownerSwitch)),
    createAgentRun: vi.fn(async (input: CreateAgentRunInput) => {
      const runId = `router_${++created}`;
      const runtimeKind = input.runtimeKind as RuntimeKind;
      await history.recordPreparedRun({ runId, metadata: {
        runId, runtimeKind, agentDefinitionId: input.agentDefinitionId, workspaceRootPath: input.workspaceRootPath,
        memoryDir: path.join(memory, "agents", runId), systemRunOwner: "model_router",
        llmModelIdentifier: input.llmModelIdentifier, llmConfig: input.llmConfig ?? null,
        platformAgentRunId: null, autoExecuteTools: input.autoExecuteTools,
      } });
      await history.recordRunStarted({ runId, runtimeKind, platformAgentRunId: "initial-session" });
      runs.set(runId, makeRun(runId));
      return { runId };
    }),
    getAgentRun: vi.fn((runId: string) => (runs.get(runId) ?? null) as never),
    /** The platform's command-ready path: the live run, else its restore (a new run object); fails for an unknown run. */
    resolveCommandReadyAgentRun: vi.fn(async (runId: string) => {
      if (!runs.has(runId)) throw new Error(`Agent run '${runId}' not found.`);
      if (active.get(runId) === false) { active.delete(runId); runs.set(runId, makeRun(runId)); }
      return runs.get(runId) as never;
    }),
  };
  const agent = new ModelRouterAgent({
    agentRuns, onStopped, stateDir: path.join(root, "model-routing"),
    internalWorkspaces: { pathFor: (id: string) => path.join(root, "internal-workspaces", id) },
  });
  return { root, agent, onStopped, agentRuns, history, listeners, active };
};

const CODEX = { runtimeKind: "codex_app_server", llmModelIdentifier: "gpt-sol", llmConfig: null };

describe("ModelRouterAgent (REQ-004, SR-012 point 3, AR-001)", () => {
  it("AC-10a: the first Codex catalog check can start in the router workspace without a router run", async () => {
    const { root, agent, agentRuns } = await setup();
    const workspace = path.join(root, "internal-workspaces", "autobyteus-model-router");
    await expect(fs.stat(workspace)).rejects.toMatchObject({ code: "ENOENT" });
    const write = vi.fn((_: string, value: string): [boolean, string] => [true, value]);
    const settings = new ModelRoutingSettings({
      ensureWorkspace: () => agent.ensureWorkspace(),
      validator: { validate: async input => {
        expect(input.context.workspaceRootPath).toBe(workspace);
        // The Codex catalog starts a process in this cwd, unlike a path-only test double.
        execFileSync(process.execPath, ["-e", "process.cwd()"], { cwd: workspace });
        return validator.validate(input);
      } },
      writer: { updateSetting: write }, cancelRequests: vi.fn(), routerLaunchChanged: launch => agent.switchStoredRun(launch),
    });

    await settings.setRouterLaunch(CODEX);
    expect(write).toHaveBeenCalledTimes(3);
    write.mockClear();
    await expect(settings.setRouterLaunch({ ...CODEX, llmModelIdentifier: "gone" })).rejects.toThrow("not offered");
    expect(write).not.toHaveBeenCalled();
    expect(agentRuns.createAgentRun).not.toHaveBeenCalled();
    await expect(agent.storedRunId()).resolves.toBeNull();
  });

  it("AC-10a: a workspace creation error prevents validation and writing", async () => {
    const { root, agent, agentRuns } = await setup();
    await fs.writeFile(path.join(root, "internal-workspaces"), "not a directory");
    const validate = vi.fn(validator.validate.bind(validator));
    const updateSetting = vi.fn();
    const settings = new ModelRoutingSettings({
      ensureWorkspace: () => agent.ensureWorkspace(), validator: { validate }, writer: { updateSetting },
      cancelRequests: vi.fn(), routerLaunchChanged: vi.fn(),
    });
    await expect(settings.setRouterLaunch(CODEX)).rejects.toThrow(/ENOTDIR|EEXIST/);
    expect(validate).not.toHaveBeenCalled();
    expect(updateSetting).not.toHaveBeenCalled();
    expect(agentRuns.createAgentRun).not.toHaveBeenCalled();
  });

  it("creates one run of the internal agent in its internal workspace: auto-approved, system-owned, no confinement (SR-018); reuses it while the launch is the same", async () => {
    const { root, agent, agentRuns } = await setup();
    const first = await agent.ensureRun(CODEX);
    expect(agentRuns.createAgentRun).toHaveBeenCalledExactlyOnceWith({
      agentDefinitionId: "autobyteus-model-router",
      workspaceRootPath: path.join(root, "internal-workspaces", "autobyteus-model-router"),
      llmModelIdentifier: "gpt-sol", runtimeKind: "codex_app_server", llmConfig: null,
      autoExecuteTools: true, systemRunOwner: "model_router",
    });
    await expect(fs.stat(path.join(root, "internal-workspaces", "autobyteus-model-router"))).resolves.toBeTruthy();
    await expect(agent.storedRunId()).resolves.toBe("router_1");
    // Reused by its stored ID through the command-ready path.
    expect(await agent.ensureRun(CODEX)).toBe(first);
    expect(agentRuns.resolveCommandReadyAgentRun).toHaveBeenLastCalledWith("router_1");
    expect(agentRuns.createAgentRun).toHaveBeenCalledTimes(1);
  });

  it("SR-016: idle only while its run is idle with no input waiting; listeners hear every change", async () => {
    const { agent, listeners } = await setup();
    expect(agent.isIdle()).toBe(false);
    await agent.ensureRun(CODEX);
    expect(agent.isIdle()).toBe(true);
    const heard = vi.fn();
    agent.onIdleChange(heard);
    const emit = listeners.get("router_1")!;
    emit({ eventType: "AGENT_STATUS", payload: { status: "running" } });
    expect(agent.isIdle()).toBe(false);
    emit({ eventType: "AGENT_STATUS", payload: { status: "idle" } });
    emit({ eventType: "AGENT_INPUT_STATE", payload: { entries: [{ sequence: 1 }] } });
    expect(agent.isIdle()).toBe(false);
    emit({ eventType: "AGENT_INPUT_STATE", payload: { entries: [] } });
    expect(agent.isIdle()).toBe(true);
    expect(heard).toHaveBeenCalledTimes(4);
  });
});

describe("ModelRouterAgent after a failed turn (CRR-003 CR-005)", () => {
  it("a run whose runtime stopped is free for the next request, and the next ensureRun restores it (no new run)", async () => {
    const { agent, agentRuns, listeners, active } = await setup();
    const first = await agent.ensureRun(CODEX);
    const emit = listeners.get("router_1")!;
    emit({ eventType: "AGENT_STATUS", payload: { status: "running" } });
    expect(agent.isIdle()).toBe(false);
    // The turn fails and the runtime stops (Antigravity after a CLI error): status error, backend inactive.
    emit({ eventType: "AGENT_STATUS", payload: { status: "error" } });
    active.set("router_1", false);
    expect(agent.isIdle()).toBe(true);
    const restored = await agent.ensureRun(CODEX);
    expect(restored).not.toBe(first);
    expect(restored.isActive()).toBe(true);
    expect(agentRuns.createAgentRun).toHaveBeenCalledTimes(1);
    expect(agent.isIdle()).toBe(true);
  });

  it("an error status with the runtime still up is free too; input waiting is not", async () => {
    const { agent, listeners } = await setup();
    await agent.ensureRun(CODEX);
    const emit = listeners.get("router_1")!;
    emit({ eventType: "AGENT_STATUS", payload: { status: "error" } });
    expect(agent.isIdle()).toBe(true);
    emit({ eventType: "AGENT_INPUT_STATE", payload: { entries: [{ sequence: 2 }] } });
    expect(agent.isIdle()).toBe(false);
  });
});

describe("ModelRouterAgent with model settings (autobyteus-313 REQ-003, REQ-005)", () => {
  const SONNET_HIGH = { runtimeKind: "claude_agent_sdk", llmModelIdentifier: "claude-sonnet-5-5", llmConfig: { thinking_level: "high", fast: false } };

  it("AC-003: the run starts with the stored model settings and is reused while they are equal (whatever the key order)", async () => {
    const { root, agent, agentRuns } = await setup();
    const first = await agent.ensureRun(SONNET_HIGH);
    expect(agentRuns.createAgentRun).toHaveBeenCalledWith(expect.objectContaining({ llmConfig: { thinking_level: "high", fast: false } }));
    const state = JSON.parse(await fs.readFile(path.join(root, "model-routing", "model-router-agent.json"), "utf8"));
    expect(state).toEqual({ runId: "router_1", runtimeKind: "claude_agent_sdk", llmModelIdentifier: "claude-sonnet-5-5", llmConfig: { thinking_level: "high", fast: false } });
    expect(await agent.ensureRun({ ...SONNET_HIGH, llmConfig: { fast: false, thinking_level: "high" } })).toBe(first);
    expect(agentRuns.createAgentRun).toHaveBeenCalledTimes(1);
  });

  it("AC-003: a changed thinking level switches in place; knowledge.md stays in the workspace", async () => {
    const { root, agent, agentRuns } = await setup();
    await agent.ensureRun(SONNET_HIGH);
    const workspace = path.join(root, "internal-workspaces", "autobyteus-model-router");
    await fs.writeFile(path.join(workspace, "knowledge.md"), "- Use Antigravity for writing.\n");
    await agent.ensureRun({ ...SONNET_HIGH, llmConfig: { thinking_level: "low", fast: false } });
    expect(agentRuns.createAgentRun).toHaveBeenCalledOnce();
    expect(await agentRuns.getRunMetadata("router_1")).toMatchObject({ llmConfig: { thinking_level: "low", fast: false } });
    await expect(agent.storedRunId()).resolves.toBe("router_1");
    await expect(fs.readFile(path.join(workspace, "knowledge.md"), "utf8")).resolves.toBe("- Use Antigravity for writing.\n");
  });

  it("AC-005: a state without settings is reused, including when settings are added later", async () => {
    const { root, agent, agentRuns } = await setup();
    const { runId } = await agent.ensureRun(CODEX);
    await fs.writeFile(path.join(root, "model-routing", "model-router-agent.json"),
      JSON.stringify({ runId, runtimeKind: CODEX.runtimeKind, llmModelIdentifier: CODEX.llmModelIdentifier }));
    expect((await agent.ensureRun(CODEX)).runId).toBe(runId);
    expect(agentRuns.switchRuntimeInPlaceAsOwner).not.toHaveBeenCalled();
    const launch = { ...CODEX, llmConfig: { reasoning_effort: "high" } };
    expect((await agent.ensureRun(launch)).runId).toBe(runId);
    expect(await agentRuns.getRunMetadata(runId)).toMatchObject(launch);
    expect(agentRuns.createAgentRun).toHaveBeenCalledOnce();
  });

  it("no settings and an empty settings object are different launches (none is not assumed to be {})", async () => {
    const { agent, agentRuns } = await setup();
    await agent.ensureRun(CODEX);
    await agent.ensureRun({ ...CODEX, llmConfig: {} });
    expect(agentRuns.switchRuntimeInPlaceAsOwner).toHaveBeenCalledOnce();
    expect(agentRuns.createAgentRun).toHaveBeenCalledOnce();
  });
});

it("unwatches before owner Stop, serializes the next request and keeps the run for a settings-only switch", async () => {
  const { agent, agentRuns, onStopped } = await setup();
  const { runId } = await agent.ensureRun(CODEX);
  const updated = { ...CODEX, llmConfig: { reasoning_effort: "high" } };
  const save = agent.switchStoredRun(updated);
  const next = agent.ensureRun(updated);
  await save;
  expect((await next).runId).toBe(runId);
  expect(agentRuns.switchRuntimeInPlaceAsOwner).toHaveBeenCalledWith(expect.objectContaining({ agentRunId: runId, launch: updated }));
  expect(agentRuns.createAgentRun).toHaveBeenCalledOnce();
  expect(onStopped).not.toHaveBeenCalled();
});

const NATIVE = { runtimeKind: RuntimeKind.AUTOBYTEUS, llmModelIdentifier: "claude-sonnet-5-5", llmConfig: { thinking_level: "high" } };
const MEDIUM = { ...CODEX, runtimeKind: RuntimeKind.CODEX_APP_SERVER, llmConfig: { reasoning_effort: "medium" } };
const XHIGH = { ...MEDIUM, llmConfig: { reasoning_effort: "xhigh" } };

describe("one router conversation through launch changes (autobyteus-874)", () => {
  it.each([
    { name: "AC-1: native Claude → Codex medium → Codex xhigh", edits: [MEDIUM, XHIGH] },
    { name: "AC-2: three runtimes", edits: [MEDIUM, { ...NATIVE, runtimeKind: RuntimeKind.CLAUDE_AGENT_SDK }, { ...XHIGH, llmModelIdentifier: "gpt-luna" }] },
    { name: "AC-2: back to the original session", edits: [MEDIUM, NATIVE] },
    { name: "AC-2: back, then clear the settings", edits: [MEDIUM, NATIVE, { ...NATIVE, llmConfig: null }] },
    { name: "AC-2: settings only", edits: [{ ...NATIVE, llmConfig: { thinking_level: "low" } }, NATIVE] },
  ])("$name before the next request", async ({ edits }) => {
    const { agent, agentRuns, history } = await setup();
    const { runId } = await agent.ensureRun(NATIVE);
    await history.recordRunSummary({ runId, summary: "Earlier conversation" });
    for (const edit of edits) await agent.switchStoredRun(edit);
    const last = edits.at(-1)!;
    expect((await agent.ensureRun(last)).runId).toBe(runId);
    expect(await agent.storedRunId()).toBe(runId);
    expect(agentRuns.createAgentRun).toHaveBeenCalledOnce();
    expect((await history.listCatalogRows()).map(row => row.summary)).toEqual(["Earlier conversation"]);
    const stored = await agentRuns.getRunMetadata(runId);
    expect(stored).toMatchObject(last);
    if (last.runtimeKind === NATIVE.runtimeKind) {
      expect(stored?.pendingRuntimeSwitch).toBeUndefined();
      expect(stored?.platformAgentRunId).toBe("initial-session");
    } else {
      expect(stored?.pendingRuntimeSwitch?.from).toMatchObject({ ...NATIVE, platformAgentRunId: "initial-session" });
    }
  });

  it.each([MEDIUM, XHIGH])("AC-3: the run was independently changed to $llmConfig.reasoning_effort", async edited => {
    const { agent, agentRuns } = await setup();
    const { runId } = await agent.ensureRun(NATIVE);
    await agentRuns.terminateAgentRunAsOwner(runId);
    expect(await agentRuns.switchRuntimeInPlaceAsOwner({
      agentRunId: runId, from: NATIVE, launch: edited, cause: null,
    })).toMatchObject({ kind: "switched" });
    await agent.switchStoredRun(XHIGH);
    expect((await agent.ensureRun(XHIGH)).runId).toBe(runId);
    expect(agentRuns.switchRuntimeInPlaceAsOwner).toHaveBeenCalledTimes(2);
    expect(await agentRuns.switchRuntimeInPlaceAsOwner.mock.results[1]!.value).toMatchObject(
      edited.llmConfig.reasoning_effort === "xhigh" ? { kind: "refused", code: "same_launch" } : { kind: "switched" });
    expect(await agentRuns.getRunMetadata(runId)).toMatchObject(XHIGH);
    expect(agentRuns.createAgentRun).toHaveBeenCalledOnce();
  });

  it("AC-4: disabling and enabling leaves the same run available", async () => {
    const { agent, agentRuns } = await setup();
    const settings = new ModelRoutingSettings({
      validator, cancelRequests: vi.fn(), routerLaunchChanged: launch => agent.switchStoredRun(launch),
      writer: { updateSetting: (_, value) => [true, value] }, ensureWorkspace: () => agent.ensureWorkspace(),
    });
    const first = await agent.ensureRun(NATIVE);
    settings.setEnabled(false);
    settings.setEnabled(true);
    expect(await agent.ensureRun(NATIVE)).toBe(first);
    expect(agentRuns.terminateAgentRunAsOwner).not.toHaveBeenCalled();
  });
});

describe("when to replace the stored router run", () => {
  it.each(["missing", "archived"])("AC-5: replaces a %s run once and logs why", async state => {
    const { agent, agentRuns, history } = await setup();
    const { runId } = await agent.ensureRun(NATIVE);
    if (state === "missing") agentRuns.getRunMetadata.mockResolvedValueOnce(null);
    else {
      await agentRuns.terminateAgentRunAsOwner(runId);
      await history.archiveRun(runId);
    }
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    await agent.switchStoredRun(MEDIUM);
    expect((await agent.ensureRun(MEDIUM)).runId).toBe("router_2");
    expect(agentRuns.createAgentRun).toHaveBeenCalledTimes(2);
    expect(warn).toHaveBeenCalledExactlyOnceWith(expect.stringMatching(/router_1.*(not found|archived)/));
  });

  it.each(["run_missing", "not_started"] as const)("AC-5: replaces a run the switch reports as %s", async code => {
    const { agent, agentRuns } = await setup();
    await agent.ensureRun(NATIVE);
    agentRuns.switchRuntimeInPlaceAsOwner.mockResolvedValueOnce({ kind: "refused", code, reason: "no conversation" });
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    expect((await agent.ensureRun(MEDIUM)).runId).toBe("router_2");
    expect(warn).toHaveBeenCalledExactlyOnceWith(expect.stringMatching(/router_1.*no conversation/));
  });

  it.each(["launch_invalid", "save_failed", "run_active", "already_switched"] as const)(
    "AC-6: keeps the run after %s and retries on the next request", async code => {
      const { agent, agentRuns, root } = await setup();
      const { runId } = await agent.ensureRun(NATIVE);
      const file = path.join(root, "model-routing", "model-router-agent.json");
      const before = await fs.readFile(file, "utf8");
      agentRuns.switchRuntimeInPlaceAsOwner.mockResolvedValueOnce(code === "already_switched"
        ? { kind: "already_switched" } : { kind: "refused", code, reason: "switch failed" });
      await expect(agent.switchStoredRun(MEDIUM)).rejects.toThrow(code === "already_switched" ? "changed during" : "switch failed");
      expect(await fs.readFile(file, "utf8")).toBe(before);
      expect(agentRuns.terminateAgentRunAsOwner).toHaveBeenCalledBefore(agentRuns.switchRuntimeInPlaceAsOwner);
      expect((await agent.ensureRun(MEDIUM)).runId).toBe(runId);
      expect(await agentRuns.getRunMetadata(runId)).toMatchObject(MEDIUM);
      expect(agentRuns.switchRuntimeInPlaceAsOwner).toHaveBeenCalledTimes(2);
      expect(agentRuns.createAgentRun).toHaveBeenCalledOnce();
    });

  it("AC-7: propagates a closing runtime and retries restoration without another switch", async () => {
    const { agent, agentRuns } = await setup();
    const { runId } = await agent.ensureRun(NATIVE);
    const closing = new PreviousRuntimeReleasePendingError();
    agentRuns.resolveCommandReadyAgentRun.mockRejectedValueOnce(closing);
    await expect(agent.ensureRun(MEDIUM)).rejects.toBe(closing);
    expect(await agent.storedRunId()).toBe(runId);
    expect((await agent.ensureRun(MEDIUM)).runId).toBe(runId);
    expect(agentRuns.switchRuntimeInPlaceAsOwner).toHaveBeenCalledOnce();
    expect(agentRuns.createAgentRun).toHaveBeenCalledOnce();
  });

  it("AC-7: warns and replaces an unrestorable run", async () => {
    const { agent, agentRuns } = await setup();
    await agent.ensureRun(CODEX);
    agentRuns.resolveCommandReadyAgentRun.mockRejectedValueOnce(new Error("history unreadable"));
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    expect((await agent.ensureRun(CODEX)).runId).toBe("router_2");
    expect(await agent.storedRunId()).toBe("router_2");
    expect(warn).toHaveBeenCalledExactlyOnceWith(expect.stringMatching(/router_1.*history unreadable/));
    expect(agentRuns.createAgentRun).toHaveBeenCalledTimes(2);
  });
});
