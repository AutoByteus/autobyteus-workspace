import fs from "node:fs";
import path from "node:path";
import { afterAll, afterEach, describe, expect, it, vi } from "vitest";
import { AgentDefinition } from "../../../../../src/agent-definition/domain/models.js";
import type { AgentDefinitionService } from "../../../../../src/agent-definition/services/agent-definition-service.js";
import type { SkillService } from "../../../../../src/skills/services/skill-service.js";
import type { AgentToolMcpRunSessionAuthority } from "../../../../../src/agent-tools/mcp/agent-tool-mcp-session-authority.js";
import { AgentRunConfig } from "../../../../../src/agent-execution/domain/agent-run-config.js";
import { AgentRunContext } from "../../../../../src/agent-execution/domain/agent-run-context.js";
import { AgentRunEventType, type AgentRunEvent } from "../../../../../src/agent-execution/domain/agent-run-event.js";
import { RuntimeKind } from "../../../../../src/runtime-management/runtime-kind-enum.js";
import { AgentCreationError, SavedRuntimeSessionMissingError } from "../../../../../src/agent-execution/errors.js";
import { RuntimeNotSignedInStartError } from "../../../../../src/agent-execution/domain/runtime-not-signed-in-error.js";
import { describeActivationFailure } from "../../../../../src/agent-collaboration/execution/backends/configured-agent-execution-support.js";
import { providerRelayAccessDouble } from "../../../../helpers/provider-relay-access-double.js";
import type { ProviderRelayAccess } from "../../../../../src/credential-proxy/provider-relays/provider-relay-access.js";
import { AgentToolsMcpToolListReads } from "../../../../../src/agent-tools/mcp/agent-tools-mcp-tool-list-reads.js";
import { grokBuildLaunchProfile } from "../../../../../src/runtime-management/grok/grok-build-launch-profile.js";
import type { AcpRunLaunchRequest } from "../../../../../src/runtime-management/acp/acp-agent-launch-profile.js";
import { AcpAgentRunBackendFactory } from "../../../../../src/agent-execution/backends/acp/backend/acp-agent-run-backend-factory.js";
import type { AcpAgentRunBackend } from "../../../../../src/agent-execution/backends/acp/backend/acp-agent-run-backend.js";
import { AcpAgentRunContext } from "../../../../../src/agent-execution/backends/acp/backend/acp-agent-run-context.js";
import { AcpAgentProcess } from "../../../../../src/runtime-management/acp/acp-agent-process.js";
import type { IntegrationRunAccess } from "../../../../../src/credential-proxy/integration-run-access.js";
import { AgentSemanticMemory } from "../../../../../src/agent-memory/services/agent-semantic-memory.js";
import { grokBuildSessionProfile } from "../../../../../src/agent-execution/backends/grok/grok-build-session-profile.js";
import { getGrokWorkspaceSkillMaterializer } from "../../../../../src/agent-execution/backends/grok/grok-workspace-skill-materializer.js";
import {
  fakeAcpLaunchProfile,
  fixturePath,
  fixtureSessionId,
  makeTestTempDir,
  readFixture,
  readGrok2Handshake,
  removeTestTempDirs,
  waitFor,
  writeCustomFixture,
  type FixtureRow,
} from "./acp-fake-agent-harness.js";
import { testMemberExecutionContext } from "../../../../fixtures/current-team-run-fixtures.js";
import { applicationSemanticSections, prepareApplicationMemory } from "../../../../helpers/application-memory-prompt.js";

const DESCRIPTOR = {
  name: "autobyteus_agent_tools" as const, transport: "streamable_http" as const,
  serverUrl: "http://127.0.0.1:9/mcp/run-1", enabledTools: ["send_message_to"],
};

const AGENT_TOOLS_MCP_SERVER = { type: "http", name: "autobyteus_agent_tools", url: DESCRIPTOR.serverUrl, headers: [] };

const backends: AcpAgentRunBackend[] = [];
afterEach(async () => { for (const backend of backends.splice(0)) await backend.terminate(); });

const tempDir = makeTestTempDir;
afterAll(removeTestTempDirs);

/** The server's memory folder of a test that names none. A run's folder lies in a memory home: here, this one. */
const MEMORY_ROOT = tempDir("acp-server-memory-");
let runFolders = 0;
const runFolder = (memoryRoot = MEMORY_ROOT) => {
  const folder = path.join(memoryRoot, "agents", `run-folder-${runFolders += 1}`);
  fs.mkdirSync(folder, { recursive: true });
  return folder;
};

const createFactory = (fixture: string, options: {
  skillScope?: "CONFIGURED" | "ALL_INSTALLED"; skillMaterializer?: unknown;
  integrationRunAccess?: IntegrationRunAccess;
  relay?: { access: ProviderRelayAccess; onLaunch(request: AcpRunLaunchRequest): void };
  exitAtEnd?: boolean;
  /** The memory folder, and the retired `semanticMemoryEnabled` key a definition file may still hold (ignored). */
  semanticMemory?: { memoryDir: string; storedKey?: boolean };
} = {}) => {
  const recordFile = path.join(tempDir("acp-record-"), "client.jsonl");
  const workingDirectory = tempDir("acp-ws-");
  // Every run has an Agent Tools MCP session, so every session configures the server.
  const mcpSessions = { nextToolListRead: vi.fn(async () => {}), activateForRun: vi.fn(() => ({ kind: "active", descriptor: DESCRIPTOR })) };
  const factory = new AcpAgentRunBackendFactory({
    launchProfile: fakeAcpLaunchProfile("Fake Agent", () => ({
      FAKE_ACP_FIXTURE: fixture, FAKE_ACP_RECORD: recordFile, FAKE_ACP_EXIT_AT_END: options.exitAtEnd ? "1" : "0",
    }), options.relay && { relay: grokBuildLaunchProfile.relay, onRunLaunch: options.relay.onLaunch }),
    sessionProfile: grokBuildSessionProfile,
    definitions: { getAgentDefinitionById: async () => Object.assign(new AgentDefinition({
      id: "def-1", name: "Reviewer", role: "Code reviewer", description: "Reviews code", toolNames: [],
    }), options.semanticMemory?.storedKey === undefined ? {} : { semanticMemoryEnabled: options.semanticMemory.storedKey }) } as unknown as AgentDefinitionService,
    skills: { resolveSkillScope: () => options.skillScope ?? "CONFIGURED", resolveConfiguredSkillBindingsForAgent: () => [] } as unknown as SkillService,
    workspaces: { resolveWorkingDirectory: async () => workingDirectory },
    mcpSessions: mcpSessions as unknown as AgentToolMcpRunSessionAuthority,
    skillMaterializer: (options.skillMaterializer ?? getGrokWorkspaceSkillMaterializer()) as ReturnType<typeof getGrokWorkspaceSkillMaterializer>,
    integrationRunAccess: options.integrationRunAccess ?? null,
    providerRelayAccess: options.relay?.access ?? null,
    semanticMemory: new AgentSemanticMemory({ memoryDir: options.semanticMemory?.memoryDir ?? MEMORY_ROOT }),
  });
  const recorded = () => fs.existsSync(recordFile)
    ? fs.readFileSync(recordFile, "utf8").split("\n").filter(Boolean).map((line) => JSON.parse(line)) : [];
  return { factory, recorded, workingDirectory, mcpSessions };
};

const config = (overrides: Partial<ConstructorParameters<typeof AgentRunConfig>[0]> = {}) => new AgentRunConfig({
  agentDefinitionId: "def-1", llmModelIdentifier: "grok-4.7", autoExecuteTools: false,
  memoryDir: runFolder(),
  runtimeKind: RuntimeKind.GROK_BUILD, ...overrides,
});

const withInitialize = (rows: FixtureRow[], patch: (result: Record<string, any>) => void): FixtureRow[] => rows.map((row) => {
  if (row.dir !== "in" || !row.msg.result?.agentCapabilities) return row;
  const result = structuredClone(row.msg.result);
  patch(result);
  return { dir: "in", msg: { ...row.msg, result } };
});

describe("AcpAgentRunBackendFactory", () => {
  // autobyteus-965: a member's Team tools reach the run's Agent Tools MCP session on this runtime.
  it("gives a Team member the tools set on its Team", async () => {
    const { factory, mcpSessions } = createFactory(fixturePath("prompt"));
    const member = testMemberExecutionContext({ agentRunId: "run-1", teamToolNames: async () => ["open_tab"] });
    backends.push(await factory.beginPreparation({ kind: "new", config: config({ memberExecutionContext: member }), runId: "run-1" }).prepare() as AcpAgentRunBackend);
    const activations = mcpSessions.activateForRun.mock.calls as unknown as Array<[{ runtimeExposure: { requestedToolNames: string[] } }]>;
    expect(activations[0]![0].runtimeExposure.requestedToolNames).toContain("open_tab");
  });

  it("creates a run bound to the agent session id with the composed prompt in the session rules (DS-001)", async () => {
    const { factory, recorded, workingDirectory } = createFactory(fixturePath("prompt"));
    const runConfig = config({ project: { projectId: "project_a1", name: "AutoByteus" } });
    const backend = await factory.beginPreparation({ kind: "new", config: runConfig, runId: "run-1" }).prepare();
    backends.push(backend);
    expect(backend.getPlatformAgentRunId()).toBe(fixtureSessionId("prompt"));
    expect(backend.getContext().runtimeContext).toEqual(new AcpAgentRunContext(fixtureSessionId("prompt"), workingDirectory));

    const newSession = recorded().find((message) => message.method === "session/new");
    expect(newSession.params).toMatchObject({ cwd: workingDirectory, mcpServers: [AGENT_TOOLS_MCP_SERVER], _meta: { yoloMode: false } });
    expect(newSession.params._meta.rules).toContain("Reviewer");
    // REQ-006: grok_build (ACP) gets the Project section of the shared composition.
    expect(newSession.params._meta.rules).toContain("## Project\n\nYou work in the Project AutoByteus (Project ID project_a1). Use this Project ID with the Project tools; ask the user before working on another Project.");
    expect(Object.keys(newSession.params._meta).sort()).toEqual(["rules", "yoloMode"]);

    const batches: AgentRunEvent[][] = [];
    backend.subscribeToSourceEventBatches((events) => { batches.push([...events]); });
    const result = await backend.dispatchUserInput({ kind: "start_turn", message: { content: "hello", contextFiles: [] } as never });
    expect(result).toMatchObject({ forwarded: true, platformAgentRunId: fixtureSessionId("prompt") });
    await waitFor(() => batches.flat().some((event) => event.eventType === AgentRunEventType.TURN_COMPLETED));
    const types = batches.flat().map((event) => event.eventType);
    expect(types[0]).toBe(AgentRunEventType.SYSTEM_INSTRUCTIONS_SUPPLIED);
    expect(types.filter((type) => type === AgentRunEventType.SYSTEM_INSTRUCTIONS_SUPPLIED)).toHaveLength(1);
    expect(types[1]).toBe(AgentRunEventType.TURN_STARTED);
    expect(backend.getLifecycleSnapshot()).toMatchObject({ availability: "active", phase: "idle", currentTurn: { kind: "NONE" } });
  });

  it.each([undefined, false, true])("tells every agent (stored key: %s) both semantic folders in the session rules and creates them (autobyteus-554 AC-001, AC-009)", async (storedKey) => {
    const memoryDir = tempDir("acp-semantic-memory-");
    const folder = path.join(memoryDir, "semantic", "def-1");
    const globalFolder = path.join(memoryDir, "semantic-global");
    const created = createFactory(fixturePath("prompt"), { semanticMemory: { memoryDir, storedKey } });
    backends.push(await created.factory.beginPreparation({ kind: "new", config: config({ memoryDir: runFolder(memoryDir) }), runId: "run-1" }).prepare() as AcpAgentRunBackend);
    const rules = created.recorded().find((message) => message.method === "session/new").params._meta.rules as string;
    // The sections follow every shared section and end the rules; no Long-Running Commands section (autobyteus-649 AC-001).
    expect(rules).toContain(`## Semantic Memory\n\nYour semantic memory is the folder \`${folder}\`. It belongs to you and is shared by all your runs, in every Project and team. Write the reusable knowledge you learn there as documents; how you organize them is up to you and your skills.\n\n## Global Semantic Memory\n\nThe global semantic memory of this node is the folder \`${globalFolder}\`.`);
    expect(rules.endsWith("keep what only you need in your own semantic memory.")).toBe(true);
    expect(rules).not.toContain("Long-Running Commands");
    expect(fs.statSync(folder).isDirectory()).toBe(true);
    expect(fs.statSync(globalFolder).isDirectory()).toBe(true);
  });

  it.each([false, true])("uses only the application's memory folders and catalog (catalog present: %s)", async (withCatalog) => {
    const dataDir = tempDir("acp-application-memory-");
    const { appMemory, expectCatalogIn } = await prepareApplicationMemory(dataDir, "def-1", withCatalog);
    const created = createFactory(fixturePath("prompt"), { semanticMemory: { memoryDir: path.join(dataDir, "memory") } });
    backends.push(await created.factory.beginPreparation({ kind: "new", config: config({ memoryDir: runFolder(appMemory) }), runId: "run-1" }).prepare() as AcpAgentRunBackend);
    const rules = created.recorded().find((message) => message.method === "session/new").params._meta.rules as string;
    expectCatalogIn(rules);
    expect(rules).toContain(applicationSemanticSections(path.join(appMemory, "semantic", "def-1"), path.join(appMemory, "semantic-global")));
  });

  it("starts an allowed run's agent process with the launch profile's environment plus its integration variables (DS-002)", async () => {
    const variables = { AUTOBYTEUS_GITHUB_API_URL: "http://127.0.0.1:5555/r/rp_test-dummy/github/api", GIT_TERMINAL_PROMPT: "0" };
    const environmentForRun = vi.fn(async (run: { agentDefinitionId: string }): Promise<Record<string, string>> => (run.agentDefinitionId === "def-1" ? variables : {}));
    const spawn = vi.spyOn(AcpAgentProcess, "spawn");
    try {
      const { factory } = createFactory(fixturePath("prompt"), { integrationRunAccess: { environmentForRun, integrationsStartingOnRestart: async () => [] } });
      backends.push(await factory.beginPreparation({ kind: "new", config: config(), runId: "run-1" }).prepare());
      expect(environmentForRun).toHaveBeenCalledWith({ runId: "run-1", agentDefinitionId: "def-1" }, process.env);
      const env = spawn.mock.calls[0]![0].env as Record<string, string>;
      expect(env).toMatchObject({ ...variables, FAKE_ACP_FIXTURE: fixturePath("prompt"), PATH: process.env.PATH });
      expect(process.env.AUTOBYTEUS_GITHUB_API_URL).toBeUndefined();

      const { factory: other } = createFactory(fixturePath("prompt"), { integrationRunAccess: { environmentForRun, integrationsStartingOnRestart: async () => [] } });
      backends.push(await other.beginPreparation({ kind: "new", config: config({ agentDefinitionId: "def-2" }), runId: "run-2" }).prepare());
      expect(spawn.mock.calls[1]![0].env).not.toHaveProperty("AUTOBYTEUS_GITHUB_API_URL");
    } finally {
      spawn.mockRestore();
    }
  });

  it.each([["CONFIGURED", "fail"], ["ALL_INSTALLED", "prefer_workspace"]] as const)(
    "materializes .grok/skills with the collision policy of the %s scope (D-15 Rule 1)", async (skillScope, workspaceCollisionPolicy) => {
      const materialize = vi.fn(async () => { throw new Error("stop after materialization"); });
      const { factory } = createFactory("unused.json", { skillScope,
        skillMaterializer: { materializeConfiguredWorkspaceSkills: materialize, cleanupMaterializedWorkspaceSkills: vi.fn() } });

      await expect(factory.beginPreparation({ kind: "new", config: config(), runId: "run-strength" }).prepare()).rejects.toThrow("stop after materialization");
      expect(materialize).toHaveBeenCalledWith(expect.objectContaining({ runId: "run-strength", workspaceCollisionPolicy }));
    });

  it("passes the selected xAI relay to Grok and waits for this run's AutoByteus tool list", async () => {
    const grant = { baseUrl: "http://127.0.0.1:7/relay/xai", pass: "rp_synthetic", relayCredentialKind: "apiKey" as const };
    const access = providerRelayAccessDouble({
      routeFor: vi.fn(() => ({ kind: "relay" as const, relayId: "xai", relayCredentialKind: "apiKey" as const })),
      prepareForRun: vi.fn(async () => grant),
    });
    const onLaunch = vi.fn<(request: AcpRunLaunchRequest) => void>();
    const { factory, recorded, mcpSessions } = createFactory(fixturePath("handshake"), { relay: { access, onLaunch } });
    const reads = new AgentToolsMcpToolListReads();
    mcpSessions.nextToolListRead.mockImplementation(() => reads.next("run-1"));
    const prepared = factory.beginPreparation({ kind: "new", config: config(), runId: "run-1" }).prepare();
    try {
      await waitFor(() => recorded().some((message) => message.method === "session/new"));
      expect(mcpSessions.nextToolListRead).toHaveBeenCalledWith("run-1");
      expect(access.prepareForRun).toHaveBeenCalledWith({ runId: "run-1", agentDefinitionId: "def-1" }, "xai", "grok_build");
      const request = onLaunch.mock.calls[0]![0];
      expect(request.relayAccess).toEqual(grant);
      const launch = await grokBuildLaunchProfile.runLaunch(request);
      expect(launch.args).toEqual(["agent", "--no-leader", "stdio"]);
      expect(launch.env).toMatchObject({ XAI_API_KEY: grant.pass, GROK_XAI_API_BASE_URL: grant.baseUrl + "/v1" });
      expect(access.observe).not.toHaveBeenCalled();
    } finally {
      reads.recordRead("run-1");
      const backend = await prepared;
      await backend.terminate();
    }
    expect(access.observe).toHaveBeenCalledWith("run-1", expect.any(Function));
  });

  it("starts observing the run before the session opens and counts an early tool list read", async () => {
    const { factory, recorded, mcpSessions } = createFactory(fixturePath("handshake"));
    mcpSessions.nextToolListRead.mockImplementation(async () => { expect(recorded()).toEqual([]); });
    const backend = await factory.beginPreparation({ kind: "new", config: config(), runId: "run-1" }).prepare();
    backends.push(backend);
    expect(mcpSessions.nextToolListRead).toHaveBeenCalledWith("run-1");
    expect(recorded().find((message) => message.method === "session/new").params.mcpServers)
      .toEqual([AGENT_TOOLS_MCP_SERVER]);
  });

  it.each(["initialize", "session/new", "session/set_config_option"])(
    "reports that the agent stops during %s (AC-021)", async (method) => {
      // End on the request itself, before the scripted agent sends any answer.
      const rows = readFixture("handshake");
      rows.push({ dir: "out", msg: { method: "session/set_config_option" } });
      const last = rows.findIndex((row) => row.dir === "out" && row.msg.method === method);
      const { factory, recorded } = createFactory(writeCustomFixture(rows.slice(0, last + 1)), { exitAtEnd: true });
      const operation = factory.beginPreparation({ kind: "new", config: config(), runId: "run-1" });
      try {
        await expect(operation.prepare()).rejects.toMatchObject({
          name: "AgentCreationError", message: expect.stringContaining("Fake Agent stopped unexpectedly."),
        });
        expect(recorded().at(-1).method).toBe(method);
      } finally {
        await operation.release();
      }
    });

  it("keeps the cancellation reason when we release a start with a pending request", async () => {
    const { factory, recorded } = createFactory(writeCustomFixture(readFixture("handshake").slice(0, 1)));
    const operation = factory.beginPreparation({ kind: "new", config: config(), runId: "run-1" });
    const result = operation.prepare().catch((error: unknown) => error);
    try {
      await waitFor(() => recorded().some((message) => message.method === "initialize"));
    } finally {
      await operation.release();
    }
    expect(await result).toMatchObject({ message: "AgentRun backend preparation was cancelled." });
  });

  const answeringNew = (error: Record<string, unknown>) => {
    const rows = readFixture("handshake");
    const newIndex = rows.findIndex((row) => row.dir === "out" && row.msg.method === "session/new");
    return writeCustomFixture([...rows.slice(0, newIndex + 1), { dir: "in", msg: { jsonrpc: "2.0", id: rows[newIndex]!.msg.id, error } }]);
  };

  it("surfaces the agent's session/new error text as an AgentCreationError (CR-004, AC-012)", async () => {
    const { factory } = createFactory(answeringNew({ code: -32603, message: "Internal error", data: "model list unavailable" }));
    const error = await factory.beginPreparation({ kind: "new", config: config(), runId: "run-1" }).prepare().catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(AgentCreationError);
    expect((error as Error).message).toBe("Fake Agent: Internal error: model list unavailable");
  });

  // autobyteus-22 S-B3 (SD-B4, grok 1.0.97 signed out): the shared text, closed by Grok's own, as every start-failure form shows it.
  it("fails a signed-out Grok start with the shared not-signed-in text ending with Grok's own text (AC-B3, AC-B5)", async () => {
    const { factory } = createFactory(answeringNew({ code: -32000, message: "Authentication required", data: "no auth method id provided" }));
    const error = await factory.beginPreparation({ kind: "new", config: config(), runId: "run-1" }).prepare().catch((caught: unknown) => caught);
    const message = "Grok Build isn't signed in on the node this agent runs on. Sign in to Grok Build in Settings → Agent Runtimes for that node. (Grok Build said: Authentication required: no auth method id provided.)";
    expect(error).toBeInstanceOf(RuntimeNotSignedInStartError);
    expect(error).toBeInstanceOf(AgentCreationError);
    expect((error as Error).message).toBe(message);
    expect(describeActivationFailure(error)).toEqual({ code: null, message, description: message });
  });

  it("reports a missing HTTP MCP capability explicitly instead of failing obscurely (AC-016)", async () => {
    const rows = withInitialize(readFixture("handshake"), (result) => { result.agentCapabilities.mcpCapabilities = {}; });
    const { factory, recorded } = createFactory(writeCustomFixture(rows));
    await expect(factory.beginPreparation({ kind: "new", config: config(), runId: "run-1" }).prepare()).rejects.toThrow(new AgentCreationError(
      "ACP_AGENT_CAPABILITY_MISSING: Fake Agent does not support HTTP MCP servers."));
    expect(recorded().some((message) => message.method === "session/new")).toBe(false);
  });

  it("restores exactly the stored session without re-sending instructions (DS-006)", async () => {
    const { factory, recorded } = createFactory(fixturePath("load"));
    const sessionId = fixtureSessionId("load");
    const backend = await factory.beginPreparation({ kind: "restore", context: new AgentRunContext({
      runId: "run-1", config: config(), runtimeContext: new AcpAgentRunContext(sessionId),
    }) }).prepare();
    backends.push(backend);
    expect(backend.getPlatformAgentRunId()).toBe(sessionId);
    const load = recorded().find((message) => message.method === "session/load");
    expect(load.params).toMatchObject({ sessionId, mcpServers: [AGENT_TOOLS_MCP_SERVER] });
    expect(load.params._meta).toMatchObject({ rules: expect.stringContaining("Reviewer"), yoloMode: false });
    expect(recorded().find((message) => message.method === "session/set_config_option").params.configId).toBe("model");
    const batches: AgentRunEvent[][] = [];
    backend.subscribeToSourceEventBatches((events) => { batches.push([...events]); });
    await backend.dispatchUserInput({ kind: "start_turn", message: { content: "again", contextFiles: [] } as never });
    await waitFor(() => batches.flat().some((event) => event.eventType === AgentRunEventType.TURN_COMPLETED));
    expect(batches.flat().some((event) => event.eventType === AgentRunEventType.SYSTEM_INSTRUCTIONS_SUPPLIED)).toBe(false);
  });

  it("rejects restore without an exact session binding or without session/load or session/resume support", async () => {
    const { factory } = createFactory(fixturePath("load"));
    await expect(factory.beginPreparation({ kind: "restore", context: new AgentRunContext({ runId: "run-1", config: config(), runtimeContext: null }) }).prepare())
      .rejects.toBeInstanceOf(AgentCreationError);
    await expect(factory.beginPreparation({ kind: "restore", context: new AgentRunContext({ runId: "run-1", config: config(), runtimeContext: new AcpAgentRunContext("run-1") }) }).prepare())
      .rejects.toThrow("PLATFORM_AGENT_RUN_BINDING_INVALID");
    const noRestore = withInitialize(readFixture("load"), (result) => {
      result.agentCapabilities.loadSession = false;
      delete result.agentCapabilities.sessionCapabilities.resume;
    });
    const { factory: automationOnly } = createFactory(writeCustomFixture(noRestore));
    await expect(automationOnly.beginPreparation({ kind: "restore", context: new AgentRunContext({
      runId: "run-1", config: config(), runtimeContext: new AcpAgentRunContext(fixtureSessionId("load")),
    }) }).prepare()).rejects.toThrow("Fake Agent does not support session/load or session/resume");
  });

  it("surfaces a load failure as an AgentCreationError carrying the agent text (restore wraps it as cause, AR-006)", async () => {
    const rows = readFixture("load");
    const loadIndex = rows.findIndex((row) => row.dir === "out" && row.msg.method === "session/load");
    const failing: FixtureRow[] = [...rows.slice(0, loadIndex + 1),
      { dir: "in", msg: { jsonrpc: "2.0", id: rows[loadIndex]!.msg.id, error: { code: -32603, message: "Path not found." } } }];
    const { factory } = createFactory(writeCustomFixture(failing));
    await expect(factory.beginPreparation({ kind: "restore", context: new AgentRunContext({
      runId: "run-1", config: config(), runtimeContext: new AcpAgentRunContext(fixtureSessionId("load")),
    }) }).prepare()).rejects.toThrow(new AgentCreationError("Fake Agent: Path not found."));
  });

  // autobyteus-599 (REQ-002, AC-002, AC-003): the agent's own answer that the session does not exist, through the real launcher.
  describe("a restore of a session the agent does not have", () => {
    const answeringLoad = (error: Record<string, unknown>) => {
      const rows = readFixture("load");
      const loadIndex = rows.findIndex((row) => row.dir === "out" && row.msg.method === "session/load");
      return writeCustomFixture([...rows.slice(0, loadIndex + 1), { dir: "in", msg: { jsonrpc: "2.0", id: rows[loadIndex]!.msg.id, error } }]);
    };
    const restore = (fixture: string) => createFactory(fixture).factory.beginPreparation({ kind: "restore", context: new AgentRunContext({
      runId: "run-1", config: config(), runtimeContext: new AcpAgentRunContext(fixtureSessionId("load")),
    }) }).prepare();

    it("is a lost runtime session for Grok's FS_NOT_FOUND (PRB-005)", async () => {
      const error = await restore(answeringLoad({ code: -32603, message: "Path not found.",
        data: { detail: "No such file or directory (os error 2)", code: "FS_NOT_FOUND" } })).catch((cause: unknown) => cause);
      expect(error).toBeInstanceOf(SavedRuntimeSessionMissingError);
      expect(error).toMatchObject({ runtimeKind: RuntimeKind.GROK_BUILD, platformAgentRunId: fixtureSessionId("load") });
    });

    it("keeps an auth error an auth error: no lost session, the shared not-signed-in text (autobyteus-22)", async () => {
      const error = await restore(answeringLoad({ code: -32000, message: "Authentication required" })).catch((cause: unknown) => cause);
      expect(error).not.toBeInstanceOf(SavedRuntimeSessionMissingError);
      expect(error).toBeInstanceOf(RuntimeNotSignedInStartError);
      expect((error as Error).message).toBe("Grok Build isn't signed in on the node this agent runs on. Sign in to Grok Build in Settings → Agent Runtimes for that node. (Grok Build said: Authentication required.)");
    });
  });

  it("takes a message into a running turn of an agent that said at initialize it is Grok 2 (autobyteus-925)", async () => {
    const rows: FixtureRow[] = [...readGrok2Handshake(), { dir: "out", msg: { jsonrpc: "2.0", id: 9, method: "session/prompt" } },
      { dir: "out", msg: { jsonrpc: "2.0", id: 10, method: "_x.ai/interject" } }, { dir: "in", msg: { jsonrpc: "2.0", id: 10, result: {} } }];
    const { factory, recorded } = createFactory(writeCustomFixture(rows));
    const backend = await factory.beginPreparation({ kind: "new", config: config(), runId: "run-1" }).prepare();
    backends.push(backend as AcpAgentRunBackend);
    backend.subscribeToSourceEventBatches(() => undefined);
    expect(backend.inputCapabilities.activeTurnAppend).toBe("unsupported");
    const { turnId } = await backend.dispatchUserInput({ kind: "start_turn", message: { content: "hi", contextFiles: [] } as never }) as { turnId: string };
    expect(backend.inputCapabilities.activeTurnAppend).toBe("supported");
    expect(await backend.dispatchUserInput({ kind: "append_to_active_turn", turnId, message: { content: "and this", contextFiles: [] } as never }))
      .toMatchObject({ forwarded: true, turnId });
    expect(recorded().filter((row) => row.method === "_x.ai/interject").map((row) => row.params.text)).toEqual(["and this"]);
  });

  it("reports an interrupted turn on terminate and becomes inactive", async () => {
    const promptRows: FixtureRow[] = [...readFixture("handshake"), { dir: "out", msg: { jsonrpc: "2.0", id: 9, method: "session/prompt" } }];
    const { factory } = createFactory(writeCustomFixture(promptRows));
    const backend = await factory.beginPreparation({ kind: "new", config: config(), runId: "run-1" }).prepare();
    const events: AgentRunEvent[] = [];
    backend.subscribeToSourceEventBatches((batch) => { events.push(...batch); });
    const { turnId } = await backend.dispatchUserInput({ kind: "start_turn", message: { content: "hi", contextFiles: [] } as never }) as { turnId: string };
    expect(await backend.dispatchUserInput({ kind: "start_turn", message: { content: "again", contextFiles: [] } as never }))
      .toMatchObject({ forwarded: false, code: "AGENT_RUN_NOT_ACCEPTING_INPUT" });
    await backend.terminate();
    expect(events.at(-1)).toMatchObject({ eventType: AgentRunEventType.TURN_INTERRUPTED, payload: { turn_id: turnId } });
    expect(backend.isActive()).toBe(false);
  });
});
