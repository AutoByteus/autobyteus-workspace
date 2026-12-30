import { AGY_NATIVE_TOOL_NAMES } from "../../../../../src/agent-execution/backends/antigravity/capsule/agy-native-tool-policy.js";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from "vitest";
import { AgentRunConfig } from "../../../../../src/agent-execution/domain/agent-run-config.js";
import { RuntimeKind } from "../../../../../src/runtime-management/runtime-kind-enum.js";
import { AgyAgentRunBackendFactory } from "../../../../../src/agent-execution/backends/antigravity/backend/agy-agent-run-backend-factory.js";
import { AgyDiscoveryError, listAntigravityModels, readAntigravityCliVersion } from "../../../../../src/runtime-management/antigravity-cli-capability.js";
import { AgentRunEventType, type AgentRunEvent } from "../../../../../src/agent-execution/domain/agent-run-event.js";
import type { AgentRunBackendInputDispatchResult } from "../../../../../src/agent-execution/input/agent-run-input-contract.js";
import type { AgyStreamMessage } from "../../../../../src/agent-execution/backends/antigravity/stream/agy-stream-message.js";
import { AgyStartupRefusedError } from "../../../../../src/agent-execution/backends/antigravity/stream/agy-startup-refused-error.js";
import { Skill } from "../../../../../src/skills/domain/models.js";
import { conversationAccountIn, ownRuntimeAccounts } from "../../../../helpers/runtime-account-fixtures.js";
import { AgentCreationError, ConversationOnAnotherAccountError, SavedRuntimeSessionMissingError } from "../../../../../src/agent-execution/errors.js";
import { RuntimeNotSignedInStartError } from "../../../../../src/agent-execution/domain/runtime-not-signed-in-error.js";
import { describeActivationFailure } from "../../../../../src/agent-collaboration/execution/backends/configured-agent-execution-support.js";
import { createAgentToolMcpRunSessionsStub } from "../../../../helpers/agent-tool-mcp-run-sessions-stub.js";
import { testMemberExecutionContext } from "../../../../fixtures/current-team-run-fixtures.js";
import { AgentSemanticMemory } from "../../../../../src/agent-memory/services/agent-semantic-memory.js";
import { applicationSemanticSections, prepareApplicationMemory } from "../../../../helpers/application-memory-prompt.js";
const { start, stop, streamListeners, stderr } = vi.hoisted(() => ({ start: vi.fn(), stop: vi.fn(),
  streamListeners: [] as Array<(message: unknown) => void>, stderr: { text: "" } }));

vi.mock("../../../../../src/runtime-management/antigravity-cli-capability.js", async (importOriginal) => ({
  ...await importOriginal<typeof import("../../../../../src/runtime-management/antigravity-cli-capability.js")>(),
  listAntigravityModels: vi.fn(),
  readAntigravityCliVersion: vi.fn(),
}));
vi.mock("../../../../../src/agent-execution/backends/antigravity/stream/agy-stream-process.js", () => ({
  AgyStreamProcess: class {
    start = start;
    stop = stop;
    subscribe = vi.fn((listener: (message: unknown) => void) => { streamListeners.push(listener); });
    onClose = vi.fn();
    sendUserMessage = vi.fn(async () => undefined);
    stderrShows = vi.fn(async (text: string) => stderr.text.includes(text));
  },
}));

const NOT_SIGNED_IN = "Antigravity CLI isn't signed in on the node this agent runs on. Sign in to Antigravity CLI in Settings → Agent Runtimes for that node.";

const prepareAndReleaseOnFailure = async (control: ReturnType<AgyAgentRunBackendFactory['beginPreparation']>) => {
  try { return await control.prepare(); }
  catch (error) {
    const cleanup = await control.release();
    if (cleanup.kind === 'failed') throw new AggregateError([error, cleanup.error], 'Preparation/cleanup failed');
    throw error;
  }
};

describe("AGY backend capability admission and preserved bindings", () => {
  let base: string;
  let workspace: string;
  let config: AgentRunConfig;
  let factory: AgyAgentRunBackendFactory;
  let instructions: string;
  let initOverride: Record<string, unknown>;
  let conversationId: string | null;
  // Only discovery/transport are mocked; capsule lifecycle and factory validation stay real.

  beforeEach(async () => {
    vi.clearAllMocks();
    base = await fs.mkdtemp(path.join(os.tmpdir(), "agy-factory-unit-"));
    workspace = path.join(base, "workspace");
    await fs.mkdir(workspace);
    // The capsule checks the user-level AGY MCP config for a name collision: keep it in the fixture.
    vi.spyOn(os, "homedir").mockReturnValue(base);
    instructions = "Original identity";
    initOverride = {};
    conversationId = null;
    stderr.text = "";
    vi.mocked(listAntigravityModels).mockResolvedValue([{ id: "test-model", name: "Test Model" }]);
    vi.mocked(readAntigravityCliVersion).mockResolvedValue("1.2.16");
    streamListeners.length = 0;
    start.mockImplementation(async (input) => ({
      event: "init", conversation_id: conversationId ?? input.conversationId ?? "provider-conversation",
      init: { agent: input.agentName, model: input.model, cwd: input.capsulePath,
        permission_mode: "always-proceed", ...initOverride },
    }));
    factory = new AgyAgentRunBackendFactory(
      { getAgentDefinitionById: async () => ({ name: "Test agent", description: "Unit test",
        instructions, toolNames: [], skillNames: [] }) } as never,
      { resolveSkillScope: () => "CONFIGURED", hasEffectiveSkills: () => false, resolveConfiguredSkillBindingsForAgent: () => [] } as never,
      { resolveWorkingDirectory: async () => workspace } as never,
      createAgentToolMcpRunSessionsStub() as never,
      null,
      new AgentSemanticMemory({ memoryDir: path.join(base, "server-memory") }),
    );
    config = new AgentRunConfig({ agentDefinitionId: "test-agent", llmModelIdentifier: "test-model",
      autoExecuteTools: true, workspaceId: "workspace", memoryDir: path.join(base, "server-memory", "agents", "run"),
      runtimeKind: RuntimeKind.ANTIGRAVITY_CLI });
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    await fs.rm(base, { recursive: true, force: true });
  });

  it.each([["ALL_INSTALLED", "skips"], ["CONFIGURED", "rejects"]] as const)(
    "derives skill request strength from SkillService.resolveSkillScope: %s %s a workspace-owned skill (D-15 Rule 1)", async (scope, outcome) => {
      const source = path.join(base, "installed", "example-skill");
      await fs.mkdir(source, { recursive: true });
      await fs.writeFile(path.join(source, "SKILL.md"), "---\nname: example-skill\n---\n# Installed");
      await fs.mkdir(path.join(workspace, ".agents", "skills", "example-skill"), { recursive: true });
      const binding = { kind: "resolved", skill: new Skill({ name: "example-skill", description: "d", content: "", rootPath: source }) };
      vi.spyOn(console, "warn").mockImplementation(() => undefined);
      const scoped = new AgyAgentRunBackendFactory(
        { getAgentDefinitionById: async () => ({ name: "Test agent", description: "Unit test", instructions, toolNames: [], skillNames: [] }) } as never,
        { resolveSkillScope: () => scope, hasEffectiveSkills: () => true, resolveConfiguredSkillBindingsForAgent: () => [binding] } as never,
        { resolveWorkingDirectory: async () => workspace } as never,
        createAgentToolMcpRunSessionsStub() as never,
        null,
        new AgentSemanticMemory({ memoryDir: path.join(base, "server-memory") }),
      );
      const preloaded = new AgentRunConfig({ ...config } as never);
      if (outcome === "rejects") {
        const failure = await prepareAndReleaseOnFailure(scoped.beginPreparation({ kind: "new", config: preloaded, runId: "run" })).catch((error: unknown) => error);
        expect(failure).toBeInstanceOf(AgentCreationError);
        expect((failure as Error).message).toBe("Antigravity could not use skill 'example-skill': the selected workspace already has a skill with this name.");
        return;
      }
      const backend = await prepareAndReleaseOnFailure(scoped.beginPreparation({ kind: "new", config: preloaded, runId: "run" }));
      const manifest = JSON.parse(await fs.readFile(path.join(config.memoryDir!, "agy-project", "manifest.json"), "utf8"));
      expect(manifest.skills).toEqual([]);
      await backend.terminate();
    });

  // autobyteus-965: a member's Team tools reach the run's Agent Tools MCP session on this runtime.
  it("gives a Team member the tools set on its Team", async () => {
    const sessions = createAgentToolMcpRunSessionsStub();
    const withSessions = new AgyAgentRunBackendFactory(
      { getAgentDefinitionById: async () => ({ name: "Test agent", description: "Unit test", instructions, toolNames: [], skillNames: [] }) } as never,
      { resolveSkillScope: () => "CONFIGURED", hasEffectiveSkills: () => false, resolveConfiguredSkillBindingsForAgent: () => [] } as never,
      { resolveWorkingDirectory: async () => workspace } as never,
      sessions as never,
      null,
      new AgentSemanticMemory({ memoryDir: path.join(base, "server-memory") }),
    );
    const member = testMemberExecutionContext({ agentRunId: "run", teamToolNames: async () => ["open_tab"] });
    const backend = await prepareAndReleaseOnFailure(withSessions.beginPreparation(
      { kind: "new", config: new AgentRunConfig({ ...config, memberExecutionContext: member } as never), runId: "run" }));
    expect(sessions.activateForRun.mock.calls[0]![0].runtimeExposure.requestedToolNames).toContain("open_tab");
    await backend.terminate();
  });

  it("writes the Project section of a run started under a Project into the agent file (REQ-006, DS-005)", async () => {
    const underProject = new AgentRunConfig({ ...config, project: { projectId: "project_a1", name: "AutoByteus" } } as never);
    const backend = await prepareAndReleaseOnFailure(factory.beginPreparation({ kind: "new", config: underProject, runId: "run" }));
    const manifest = JSON.parse(await fs.readFile(path.join(config.memoryDir!, "agy-project", "manifest.json"), "utf8"));
    const markdown = await fs.readFile(path.join(config.memoryDir!, "agy-project", ".agents", "agents", manifest.agentName, "agent.md"), "utf8");
    expect(markdown).toContain("## Project\n\nYou work in the Project AutoByteus (Project ID project_a1). Use this Project ID with the Project tools; ask the user before working on another Project.");
    // autobyteus-649 AC-001: no Long-Running Commands section; the global semantic memory section ends the composed
    // prompt, right before the capsule's Working Environment.
    expect(markdown).toMatch(/\n## Global Semantic Memory\n\n[^\n]+\n\n## Working Environment\n/);
    expect(markdown).not.toContain("Long-Running Commands");
    await backend.terminate();
  });

  it.each([false, true])("uses only the application's memory folders and catalog (catalog present: %s)", async (withCatalog) => {
    const { appMemory, expectCatalogIn } = await prepareApplicationMemory(base, "test-agent", withCatalog);
    const inApplication = new AgentRunConfig({ ...config, memoryDir: path.join(appMemory, "agents", "run") } as never);
    const backend = await prepareAndReleaseOnFailure(factory.beginPreparation({ kind: "new", config: inApplication, runId: "run" }));
    const manifest = JSON.parse(await fs.readFile(path.join(inApplication.memoryDir!, "agy-project", "manifest.json"), "utf8"));
    const markdown = await fs.readFile(path.join(inApplication.memoryDir!, "agy-project", ".agents", "agents", manifest.agentName, "agent.md"), "utf8");
    expectCatalogIn(markdown);
    expect(markdown).toContain(applicationSemanticSections(path.join(appMemory, "semantic", "test-agent"), path.join(appMemory, "semantic-global")));
    await backend.terminate();
  });

  it("writes both semantic memory sections into the agent file and creates both folders, for an agent whose file still says false (autobyteus-554 AC-001, AC-009)", async () => {
    const memoryDir = path.join(base, "server-memory");
    const created = new AgyAgentRunBackendFactory(
      { getAgentDefinitionById: async () => ({ id: "test-agent", name: "Test agent", description: "Unit test",
        instructions, toolNames: [], skillNames: [], semanticMemoryEnabled: false }) } as never,
      { resolveSkillScope: () => "CONFIGURED", hasEffectiveSkills: () => false, resolveConfiguredSkillBindingsForAgent: () => [] } as never,
      { resolveWorkingDirectory: async () => workspace } as never,
      createAgentToolMcpRunSessionsStub() as never,
      null,
      new AgentSemanticMemory({ memoryDir }),
    );
    const backend = await prepareAndReleaseOnFailure(created.beginPreparation({ kind: "new", config, runId: "run" }));
    const manifest = JSON.parse(await fs.readFile(path.join(config.memoryDir!, "agy-project", "manifest.json"), "utf8"));
    const markdown = await fs.readFile(path.join(config.memoryDir!, "agy-project", ".agents", "agents", manifest.agentName, "agent.md"), "utf8");
    const folder = path.join(memoryDir, "semantic", "test-agent");
    const globalFolder = path.join(memoryDir, "semantic-global");
    expect(markdown).toContain(`## Semantic Memory\n\nYour semantic memory is the folder \`${folder}\`. It belongs to you`);
    expect(markdown).toContain(`## Global Semantic Memory\n\nThe global semantic memory of this node is the folder \`${globalFolder}\`.`);
    expect((await fs.stat(folder)).isDirectory()).toBe(true);
    expect((await fs.stat(globalFolder)).isDirectory()).toBe(true);
    await backend.terminate();
  });

  it("uses the catalog for new and restore while retaining capsule bytes and exact conversation", async () => {
    const initial = await prepareAndReleaseOnFailure(factory.beginPreparation({ kind: "new", config: config, runId: "run" }));
    const context = initial.getContext();
    await initial.terminate();
    const manifestPath = path.join(config.memoryDir!, "agy-project", "manifest.json");
    const manifest = await fs.readFile(manifestPath, "utf8");
    const agentName = JSON.parse(manifest).agentName;
    const agentPath = path.join(config.memoryDir!, "agy-project", ".agents", "agents", agentName, "agent.md");
    const markdown = await fs.readFile(agentPath, "utf8");
    expect(markdown).toContain("tools: [view_file, write_to_file, replace_file_content, grep_search, list_dir, find_by_name, run_command, generate_image]");
    instructions = "Changed identity";
    const restored = await prepareAndReleaseOnFailure(factory.beginPreparation({ kind: "restore", context: context }));
    expect(listAntigravityModels).toHaveBeenCalledTimes(2);
    expect(restored.getPlatformAgentRunId()).toBe("provider-conversation");
    expect(start).toHaveBeenLastCalledWith(expect.objectContaining({ conversationId: "provider-conversation" }));
    expect(await fs.readFile(manifestPath, "utf8")).toBe(manifest);
    expect(await fs.readFile(agentPath, "utf8")).toBe(markdown);
    await restored.terminate();
  });

  describe("the allowlist against the CLI's own tool registry (autobyteus-588)", () => {
    const REGISTRY = [...AGY_NATIVE_TOOL_NAMES, "manage_task", "search_web", "schedule"];
    const unregistered = (warn: { mock: { calls: unknown[][] } }) =>
      warn.mock.calls.map(([message]) => String(message)).filter((message) => message.startsWith("AGY_CAPSULE_TOOL_NOT_IN_REGISTRY"));
    const startAndStop = async () => {
      const backend = await prepareAndReleaseOnFailure(factory.beginPreparation({ kind: "new", config: config, runId: "run" }));
      await backend.terminate();
    };

    it("AC-002: a name of the allowlist missing from the start message's registry logs one warning naming it; the start still completes", async () => {
      const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
      initOverride = { tools: REGISTRY.filter((name) => name !== "find_by_name" && name !== "list_dir") };
      await startAndStop();
      expect(unregistered(warn)).toEqual(["AGY_CAPSULE_TOOL_NOT_IN_REGISTRY run=run names=list_dir,find_by_name"]);
    });

    it("AC-002: a registry that holds every name, or no registry field at all, logs nothing", async () => {
      const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
      initOverride = { tools: REGISTRY };
      await startAndStop();
      initOverride = {};
      await startAndStop();
      initOverride = { tools: "not-an-array" };
      await startAndStop();
      expect(unregistered(warn)).toEqual([]);
    });
  });

  it("always launches and restores with auto-approve, even when the run config stores it off", async () => {
    const off = new AgentRunConfig({ ...config, autoExecuteTools: false } as never);
    const initial = await prepareAndReleaseOnFailure(factory.beginPreparation({ kind: "new", config: off, runId: "run" }));
    await initial.terminate();
    const restored = await prepareAndReleaseOnFailure(factory.beginPreparation({ kind: "restore", context: initial.getContext() }));
    await restored.terminate();
    expect(start).toHaveBeenCalledTimes(2);
    for (const [input] of start.mock.calls) expect(input).not.toHaveProperty("autoExecuteTools");
  });

  it("requires the always-proceed permission mode when the run config stores auto-approve off", async () => {
    initOverride = { permission_mode: "default" };
    const off = new AgentRunConfig({ ...config, autoExecuteTools: false } as never);
    await expect(prepareAndReleaseOnFailure(factory.beginPreparation({ kind: "new", config: off, runId: "run" }))).rejects.toThrow("AGY_PERMISSION_MODE_MISMATCH");
    expect(stop).toHaveBeenCalled();
  });

  it("retries a start that failed after the capsule was made: the retry replaces the leftover capsule and completes (autobyteus-440)", async () => {
    initOverride = { model: "other" };
    await expect(prepareAndReleaseOnFailure(factory.beginPreparation({ kind: "new", config: config, runId: "run" }))).rejects.toThrow("AGY_MODEL_MISMATCH");
    initOverride = {};
    const retried = await prepareAndReleaseOnFailure(factory.beginPreparation({ kind: "new", config: config, runId: "run" }));
    const manifest = JSON.parse(await fs.readFile(path.join(config.memoryDir!, "agy-project", "manifest.json"), "utf8"));
    expect(manifest.runId).toBe("run");
    await retried.terminate();
  });

  it("starts a second era in the memory folder of an earlier era (a switch back to Antigravity)", async () => {
    const first = await prepareAndReleaseOnFailure(factory.beginPreparation({ kind: "new", config: config, runId: "run" }));
    await first.terminate();
    instructions = "Second era identity";
    const second = await prepareAndReleaseOnFailure(factory.beginPreparation({ kind: "new", config: config, runId: "run" }));
    const root = path.join(config.memoryDir!, "agy-project");
    const manifest = JSON.parse(await fs.readFile(path.join(root, "manifest.json"), "utf8"));
    expect(await fs.readFile(path.join(root, ".agents", "agents", manifest.agentName, "agent.md"), "utf8")).toContain("Second era identity");
    await second.terminate();
  });

  it("rejects a missing selected model before creating a capsule or launching", async () => {
    vi.mocked(listAntigravityModels).mockResolvedValue([]);
    await expect(prepareAndReleaseOnFailure(factory.beginPreparation({ kind: "new", config: config, runId: "run" }))).rejects.toThrow("AGY_MODEL_UNAVAILABLE");
    expect(start).not.toHaveBeenCalled();
    await expect(fs.stat(config.memoryDir!)).rejects.toMatchObject({ code: "ENOENT" });
  });

  it.each([
    [{ agent: "other" }, "AGY_AGENT_NOT_LOADED"],
    [{ model: "other" }, "AGY_MODEL_MISMATCH"],
    [{ permission_mode: "default" }, "AGY_PERMISSION_MODE_MISMATCH"],
  ])("retains launch validation for %j", async (override, error) => {
    initOverride = override;
    await expect(prepareAndReleaseOnFailure(factory.beginPreparation({ kind: "new", config: config, runId: "run" }))).rejects.toThrow(error);
    expect(stop).toHaveBeenCalled();
  });

  it("retains capsule project validation", async () => {
    initOverride = { cwd: workspace };
    await expect(prepareAndReleaseOnFailure(factory.beginPreparation({ kind: "new", config: config, runId: "run" }))).rejects.toThrow("AGY_PROJECT_MISMATCH");
    expect(stop).toHaveBeenCalled();
  });

  it("propagates actual discovery failure without starting a process", async () => {
    vi.mocked(listAntigravityModels).mockRejectedValue(new Error("AGY_CLI_UNSUPPORTED"));
    await expect(prepareAndReleaseOnFailure(factory.beginPreparation({ kind: "new", config: config, runId: "run" }))).rejects.toThrow("AGY_CLI_UNSUPPORTED");
    expect(start).not.toHaveBeenCalled();
  });

  // autobyteus-22 DEC-009 (E-B12): a signed-out CLI fails at `agy models`; the shared text, with no agy text.
  it("fails a run start on a signed-out CLI with the shared not-signed-in text, on new and restore", async () => {
    const initial = await prepareAndReleaseOnFailure(factory.beginPreparation({ kind: "new", config: config, runId: "run" }));
    await initial.terminate();
    start.mockClear();
    vi.mocked(listAntigravityModels).mockRejectedValue(new AgyDiscoveryError("AGY_SIGN_IN_REQUIRED"));
    for (const request of [{ kind: "new" as const, config, runId: "run-2" }, { kind: "restore" as const, context: initial.getContext() }]) {
      const error = await prepareAndReleaseOnFailure(factory.beginPreparation(request)).catch((cause: unknown) => cause);
      expect(error).toBeInstanceOf(RuntimeNotSignedInStartError);
      expect(describeActivationFailure(error)).toEqual({ code: null, message: NOT_SIGNED_IN, description: NOT_SIGNED_IN });
    }
    expect(start).not.toHaveBeenCalled();
  });

  it.each(["AGY_CLI_UNAVAILABLE", "AGY_MODEL_DISCOVERY_FAILED"] as const)("keeps the %s discovery failure as it is", async (code) => {
    vi.mocked(listAntigravityModels).mockRejectedValue(new AgyDiscoveryError(code));
    const error = await prepareAndReleaseOnFailure(factory.beginPreparation({ kind: "new", config: config, runId: "run" })).catch((cause: unknown) => cause);
    expect(error).toBeInstanceOf(AgyDiscoveryError);
    expect(error).not.toBeInstanceOf(RuntimeNotSignedInStartError);
  });

  // autobyteus-22 S-B4 (SD-B5): `agy models` passed, then agy refuses the start signed out, at once, before init.
  it.each([["new"], ["restore"]] as const)("maps agy's signed-out start refusal of a %s run to the shared text ending with its reason", async (kind) => {
    const initial = await prepareAndReleaseOnFailure(factory.beginPreparation({ kind: "new", config: config, runId: "run" }));
    await initial.terminate();
    start.mockRejectedValueOnce(new AgyStartupRefusedError("ERROR", "authentication failed or timed out"));
    stop.mockClear();
    const request = kind === "new" ? { kind, config, runId: "run-2" } : { kind, context: initial.getContext() };
    const error = await prepareAndReleaseOnFailure(factory.beginPreparation(request)).catch((cause: unknown) => cause);
    expect(error).toBeInstanceOf(RuntimeNotSignedInStartError);
    expect((error as Error).message).toBe(`${NOT_SIGNED_IN} (Antigravity CLI said: authentication failed or timed out.)`);
    expect((error as Error).message).not.toMatch(/https?:/);
    expect(stop).toHaveBeenCalled(); // the preparation's release stops the refused process
  });

  describe("the account of the run (autobyteus-498)", () => {
    const KIND = RuntimeKind.ANTIGRAVITY_CLI;
    const CONVERSATION = "0b7e1f5a-2c34-4d56-8e78-9a0b1c2d3e4f";
    const onNode = () => {
      const node = ownRuntimeAccounts();
      onTestFinished(() => node.restore());
      return node;
    };

    it("refuses a conversation of another account before any agy program starts", async () => {
      const node = onNode();
      const initial = await prepareAndReleaseOnFailure(factory.beginPreparation({ kind: "new", config, runId: "run" }));
      expect(initial.processAccount()).toMatchObject({ accountId: "default" });
      expect(conversationAccountIn(config.memoryDir!)).toEqual({ runtimeKind: KIND, conversationId: "provider-conversation", accountId: "default" });
      await initial.terminate();
      node.accounts.use(KIND, node.add(KIND));
      for (const program of [start, vi.mocked(listAntigravityModels), vi.mocked(readAntigravityCliVersion)]) program.mockClear();
      await expect(prepareAndReleaseOnFailure(factory.beginPreparation({ kind: "restore", context: initial.getContext() })))
        .rejects.toBeInstanceOf(ConversationOnAnotherAccountError);
      for (const program of [start, listAntigravityModels, readAntigravityCliVersion]) expect(program).not.toHaveBeenCalled();
    });

    const startTurn = (backend: Awaited<ReturnType<typeof prepareAndReleaseOnFailure>>, content: string) =>
      backend.dispatchUserInput({ kind: "start_turn", message: { content } } as never) as Promise<AgentRunBackendInputDispatchResult>;

    it("opens the conversation again after a Stop with the same capsule, model and conversation, on the run's account (autobyteus-925 AC-016)", async () => {
      const node = onNode();
      node.accounts.use(KIND, node.add(KIND));
      stop.mockResolvedValue(undefined);
      const backend = await prepareAndReleaseOnFailure(factory.beginPreparation({ kind: "new", config, runId: "run" }));
      const account = backend.processAccount();
      const first = await startTurn(backend, "one");
      node.accounts.use(KIND, "default"); // the node's account changes while the run lives
      expect((await backend.interrupt(first.turnId)).accepted).toBe(true);

      expect((await startTurn(backend, "two")).forwarded).toBe(true);

      expect(start).toHaveBeenCalledTimes(2);
      const [opened, reopened] = start.mock.calls.map(([input]) => input);
      expect(opened.conversationId).toBeNull();
      expect(reopened).toEqual({ ...opened, conversationId: "provider-conversation" });
      expect(reopened.env.HOME).not.toBe(process.env.HOME);
      expect(backend.processAccount()).toMatchObject({ accountId: account!.accountId });
      await backend.terminate();
    });

    it("ends the run as a lost runtime session when the conversation is gone at the reopening (autobyteus-925 AC-016)", async () => {
      onNode();
      stop.mockResolvedValue(undefined);
      vi.spyOn(console, "warn").mockImplementation(() => undefined);
      const backend = await prepareAndReleaseOnFailure(factory.beginPreparation({ kind: "new", config, runId: "run" }));
      const first = await startTurn(backend, "one");
      await backend.interrupt(first.turnId);
      conversationId = "another-conversation";
      stderr.text = 'Warning: conversation "provider-conversation" not found';

      const second = await startTurn(backend, "two");

      expect(second).toMatchObject({ forwarded: false,
        message: new SavedRuntimeSessionMissingError(KIND, "provider-conversation").message });
      expect(backend.isActive()).toBe(false);
    });

    it("reads what AGY wrote for the run from its account's folder (the home of an added account)", async () => {
      const node = onNode();
      const added = node.add(KIND);
      node.accounts.use(KIND, added);
      conversationId = CONVERSATION;
      const backend = await prepareAndReleaseOnFailure(factory.beginPreparation({ kind: "new", config, runId: "run" }));
      const home = node.accounts.launchFor(KIND).build({}).HOME!;
      const files = path.join(home, ".gemini", "antigravity-cli", "brain", CONVERSATION, ".system_generated");
      const image = path.join(home, ".gemini", "antigravity-cli", "brain", CONVERSATION, "dog_1.png");
      await fs.mkdir(path.join(files, "steps", "4"), { recursive: true });
      await fs.writeFile(image, "image");
      const savedImage = await fs.realpath(image);
      await fs.writeFile(path.join(files, "steps", "4", "output.txt"), `Generated image is saved at ${image}.`);
      await fs.mkdir(path.join(files, "logs"), { recursive: true });
      await fs.writeFile(path.join(files, "logs", "transcript_full.jsonl"), [
        { step_index: 1, source: "MODEL", type: "PLANNER_RESPONSE", status: "DONE", tool_calls: [{ name: "read_file", args: {} }] },
        { step_index: 2, source: "MODEL", type: "GENERIC", status: "DONE", content: "1: the whole file" },
      ].map((row) => `${JSON.stringify(row)}\n`).join(""));
      const events: AgentRunEvent[] = [];
      backend.subscribeToSourceEventBatches(async (batch) => { events.push(...batch); });
      await backend.dispatchUserInput({ kind: "start_turn", message: { content: "a dog" } } as never);
      const emit = (message: AgyStreamMessage) => { for (const listener of streamListeners) listener(message); };
      emit({ event: "step_update", step_update: { conversation_id: CONVERSATION, step_index: 2, step_type: "tool", state: "DONE",
        tool_name: "read_file", tool_info: { parameters: { AbsolutePath: "/owned.txt" }, output: "1 lines, 14 bytes" } } } as AgyStreamMessage);
      emit({ event: "step_update", step_update: { conversation_id: CONVERSATION, step_index: 4, step_type: "tool", state: "DONE",
        tool_name: "generate_image", tool_info: { parameters: { ImageName: "dog", Prompt: "A dog" } } } } as AgyStreamMessage);
      emit({ event: "result", result: { conversation_id: CONVERSATION, status: "SUCCESS", response: "Done." } } as AgyStreamMessage);
      await vi.waitFor(() => expect(events.filter((event) => event.eventType === AgentRunEventType.TOOL_EXECUTION_SUCCEEDED)
        .map((event) => event.payload.result)).toMatchObject([{ output: "1: the whole file" }, { file_path: savedImage }]));
      await backend.terminate();
    });
  });

  it("rejects a mismatched restored conversation", async () => {
    const initial = await prepareAndReleaseOnFailure(factory.beginPreparation({ kind: "new", config: config, runId: "run" }));
    await initial.terminate();
    conversationId = "different-conversation";
    await expect(prepareAndReleaseOnFailure(factory.beginPreparation({ kind: "restore", context: initial.getContext() }))).rejects.toThrow("AGY_CONVERSATION_ID_CONFLICT");
  });

  // autobyteus-599 (REQ-002, AC-002, AC-003; PRB-004): AGY warns that the conversation is not found and opens a new one.
  it("is a lost runtime session when AGY warns that this exact conversation is not found", async () => {
    const initial = await prepareAndReleaseOnFailure(factory.beginPreparation({ kind: "new", config: config, runId: "run" }));
    await initial.terminate();
    const lost = initial.getPlatformAgentRunId()!;
    conversationId = "fresh-conversation";
    stderr.text = `warning: conversation "${lost}" not found\n`;
    const control = factory.beginPreparation({ kind: "restore", context: initial.getContext() });
    const error = await control.prepare().catch((cause: unknown) => cause);
    expect(error).toBeInstanceOf(SavedRuntimeSessionMissingError);
    expect(error).toMatchObject({ runtimeKind: RuntimeKind.ANTIGRAVITY_CLI, platformAgentRunId: lost });
    stop.mockClear();
    await control.release();
    expect(stop).toHaveBeenCalled(); // the new conversation's process is stopped by the preparation's release
  });

  it.each([
    ["no warning", () => ""],
    ["a not-found warning for another conversation", () => 'warning: conversation "someone-else" not found\n'],
  ])("keeps a different conversation a conflict with %s", async (_label, warning) => {
    const initial = await prepareAndReleaseOnFailure(factory.beginPreparation({ kind: "new", config: config, runId: "run" }));
    await initial.terminate();
    conversationId = "different-conversation";
    stderr.text = warning();
    const error = await prepareAndReleaseOnFailure(factory.beginPreparation({ kind: "restore", context: initial.getContext() })).catch((cause: unknown) => cause);
    expect(error).not.toBeInstanceOf(SavedRuntimeSessionMissingError);
    expect(String(error)).toContain("AGY_CONVERSATION_ID_CONFLICT");
  });

  // autobyteus-718 (REQ-001, REQ-004; AC-001, AC-003): agy 1.5.22 refuses an unknown conversation before `init`.
  it("is a lost runtime session when AGY refuses before init because this exact conversation is not found", async () => {
    const initial = await prepareAndReleaseOnFailure(factory.beginPreparation({ kind: "new", config: config, runId: "run" }));
    await initial.terminate();
    const lost = initial.getPlatformAgentRunId()!;
    const refusal = new AgyStartupRefusedError("ERROR", `conversation "${lost}" not found`);
    start.mockRejectedValueOnce(refusal);
    const control = factory.beginPreparation({ kind: "restore", context: initial.getContext() });
    const error = await control.prepare().catch((cause: unknown) => cause);
    expect(error).toBeInstanceOf(SavedRuntimeSessionMissingError);
    expect(error).toMatchObject({ runtimeKind: RuntimeKind.ANTIGRAVITY_CLI, platformAgentRunId: lost, cause: refusal });
    stop.mockClear();
    await control.release();
    expect(stop).toHaveBeenCalled();
  });

  it.each([
    ["not found for another conversation", () => new AgyStartupRefusedError("ERROR", 'conversation "someone-else" not found'), "AGY_STARTUP_REFUSED: conversation \"someone-else\" not found"],
    ["another refusal", () => new AgyStartupRefusedError("ERROR", "model not available"), "AGY_STARTUP_REFUSED: model not available"],
    ["another event before init", () => new Error("AGY_STREAM_BEFORE_INIT"), "AGY_STREAM_BEFORE_INIT"],
  ])("keeps a restore that fails with %s a failure with its own reason", async (_label, failure, text) => {
    const initial = await prepareAndReleaseOnFailure(factory.beginPreparation({ kind: "new", config: config, runId: "run" }));
    await initial.terminate();
    start.mockRejectedValueOnce(failure());
    const error = await prepareAndReleaseOnFailure(factory.beginPreparation({ kind: "restore", context: initial.getContext() })).catch((cause: unknown) => cause);
    expect(error).not.toBeInstanceOf(SavedRuntimeSessionMissingError);
    expect(String(error)).toContain(text);
  });

  it("keeps a refusal of a new run (no restored conversation) the CLI's own", async () => {
    start.mockRejectedValueOnce(new AgyStartupRefusedError("ERROR", 'conversation "x" not found'));
    const error = await prepareAndReleaseOnFailure(factory.beginPreparation({ kind: "new", config: config, runId: "run" })).catch((cause: unknown) => cause);
    expect(error).toBeInstanceOf(AgyStartupRefusedError);
  });

  it("still checks model availability on restore", async () => {
    const initial = await prepareAndReleaseOnFailure(factory.beginPreparation({ kind: "new", config: config, runId: "run" }));
    await initial.terminate();
    vi.mocked(listAntigravityModels).mockResolvedValue([]);
    await expect(prepareAndReleaseOnFailure(factory.beginPreparation({ kind: "restore", context: initial.getContext() }))).rejects.toThrow("AGY_MODEL_UNAVAILABLE");
    expect(start).toHaveBeenCalledTimes(1);
  });

  it("starts an allowed run's AGY process, on create and restore, with the server's environment plus its integration variables (DS-002)", async () => {
    const variables = { AUTOBYTEUS_GITHUB_API_URL: "http://127.0.0.1:5555/r/rp_test-dummy/github/api", GIT_TERMINAL_PROMPT: "0" };
    const environmentForRun = vi.fn(async (run: { agentDefinitionId: string }): Promise<Record<string, string>> => (run.agentDefinitionId === "test-agent" ? variables : {}));
    const withAccess = new AgyAgentRunBackendFactory(
      { getAgentDefinitionById: async () => ({ name: "Test agent", description: "Unit test", instructions, toolNames: [], skillNames: [] }) } as never,
      { resolveSkillScope: () => "CONFIGURED", hasEffectiveSkills: () => false, resolveConfiguredSkillBindingsForAgent: () => [] } as never,
      { resolveWorkingDirectory: async () => workspace } as never,
      createAgentToolMcpRunSessionsStub() as never,
      { environmentForRun, integrationsStartingOnRestart: async () => [] },
      new AgentSemanticMemory({ memoryDir: path.join(base, "server-memory") }),
    );
    const initial = await prepareAndReleaseOnFailure(withAccess.beginPreparation({ kind: "new", config, runId: "run" }));
    await initial.terminate();
    const restored = await prepareAndReleaseOnFailure(withAccess.beginPreparation({ kind: "restore", context: initial.getContext() }));
    await restored.terminate();
    expect(environmentForRun).toHaveBeenCalledWith({ runId: "run", agentDefinitionId: "test-agent" }, process.env);
    expect(start).toHaveBeenCalledTimes(2);
    for (const [input] of start.mock.calls) {
      expect(input.env).toMatchObject(variables);
      expect(input.env.PATH).toBe(process.env.PATH);
    }
    expect(process.env.AUTOBYTEUS_GITHUB_API_URL).toBeUndefined();

    const other = new AgentRunConfig({ ...config, agentDefinitionId: "other-agent", memoryDir: path.join(base, "server-memory", "agents", "run-other") } as never);
    const unallowed = await prepareAndReleaseOnFailure(withAccess.beginPreparation({ kind: "new", config: other, runId: "run-other" }));
    await unallowed.terminate();
    const otherEnvironment = start.mock.calls[2]![0].env;
    expect(otherEnvironment.PATH).toBe(process.env.PATH);
    for (const key of Object.keys(variables)) expect(otherEnvironment[key]).toBeUndefined();
  });

  describe("compaction detection version gate (REQ-A04)", () => {
    const checkpoint = (conversation: string): AgyStreamMessage => ({ event: "step_update", step_update: {
      conversation_id: conversation, step_index: 9, state: "DONE", step_type: "checkpoint", duration_seconds: 7.293076 } });
    /** Starts one turn on the created backend and replays a DONE checkpoint through its stream subscription. */
    const replayCheckpoint = async (create: () => Promise<Awaited<ReturnType<typeof prepareAndReleaseOnFailure>>>) => {
      const backend = await create();
      const events: AgentRunEvent[] = [];
      backend.subscribeToSourceEventBatches(async (batch) => { events.push(...batch); });
      await backend.dispatchUserInput({ kind: "start_turn", message: { content: "work" } } as never);
      streamListeners.at(-1)!(checkpoint(backend.getPlatformAgentRunId()));
      await new Promise((resolve) => setTimeout(resolve, 20));
      await backend.terminate();
      return { context: backend.getContext(),
        compactions: events.filter((event) => event.eventType === AgentRunEventType.COMPACTION_STATUS) };
    };

    it.each(["1.2.16", "1.2.17", "agy version 1.10.0"])("maps checkpoints on create and restore for CLI version %s", async (version) => {
      vi.mocked(readAntigravityCliVersion).mockResolvedValue(version);
      const created = await replayCheckpoint(() => prepareAndReleaseOnFailure(factory.beginPreparation({ kind: "new", config, runId: "run" })));
      expect(created.compactions).toHaveLength(1);
      expect(created.compactions[0]!.payload).toMatchObject({
        boundary_key: "agy:provider-conversation:checkpoint:9", rotation_eligible: true });
      const restored = await replayCheckpoint(() => prepareAndReleaseOnFailure(factory.beginPreparation({ kind: "restore", context: created.context })));
      expect(restored.compactions).toHaveLength(1);
    });

    it.each([["1.2.15"], ["1.1.99"], [null], ["garbage"]])("ignores checkpoints and logs the reason for CLI version %j", async (version) => {
      vi.mocked(readAntigravityCliVersion).mockResolvedValue(version);
      const info = vi.spyOn(console, "info").mockImplementation(() => undefined);
      expect((await replayCheckpoint(() => prepareAndReleaseOnFailure(factory.beginPreparation({ kind: "new", config, runId: "run-old" })))).compactions).toEqual([]);
      expect(info).toHaveBeenCalledTimes(1);
      expect(String(info.mock.calls[0]![0])).toContain(`AGY compaction detection off for run run-old: CLI version ${version ?? "unknown"}`);
    });
  });
});
