import { testViewStreams } from "../../helpers/view-streams.js";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AgentDefinitionService } from "../../../src/agent-definition/services/agent-definition-service.js";
import type { AgentRunIdentityAllocator } from "../../../src/agent-execution/services/agent-run-identity-allocator.js";
import type { AgentProviderFactoryBuilder } from "../../../src/agent-execution/providers/agent-provider-factory-builder.js";
import type {
  AgentToolMcpSessionAuthorityFactory,
  ScopedAgentToolMcpSessionAuthority,
} from "../../../src/agent-tools/mcp/agent-tool-mcp-session-authority.js";
import type { ApplicationAgentToolCapability } from "../../../src/application-agent-tools/services/application-agent-tool-capability.js";
import { ApplicationExecutionScope } from "../../../src/application-platform/execution/application-execution-scope.js";
import type { ApplicationExecutionScopeKernel } from "../../../src/application-platform/execution/application-execution-scope-kernel-builder.js";
import { createCollaborationMemberExecutionIdentity, createTeamRootExecutionIdentity } from "../../../src/agent-collaboration/execution/domain/root-execution-identity.js";
import { RuntimeKind } from "../../../src/runtime-management/runtime-kind-enum.js";
import { noDelegations, openTaskRecords } from "../../helpers/no-delegations.js";
import { NO_FILES_RECEIVED, NO_PEER_CHANNEL, OFFERED_STORED_MODEL_OFFER, OFF_DISCOVERY } from "../../helpers/explicit-host-collaborators.js";

const tempRoots: string[] = [];

const createScope = async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "application-execution-scope-"));
  tempRoots.push(root);
  const closeAuthority = vi.fn();
  const blockNewSessions = vi.fn();
  const assertReady = vi.fn();
  const runSessions = Object.freeze({
    activateForRun: vi.fn(),
    deactivateForRun: vi.fn(() => 0),
  });
  const authority: ScopedAgentToolMcpSessionAuthority = {
    scopeIdentity: "application:test",
    runSessions,
    assertReady,
    blockNewSessions,
    close: closeAuthority,
  };
  const complete = vi.fn(() => authority);
  const abort = vi.fn();
  const authorityFactory: AgentToolMcpSessionAuthorityFactory = {
    begin: vi.fn(() => ({
      scopeIdentity: "application:test",
      runSessions,
      complete,
      abort,
    })),
  };
  const factories = {
    autoByteus: { createBackend: vi.fn(), restoreBackend: vi.fn() },
    codex: { createBackend: vi.fn(), restoreBackend: vi.fn() },
    claude: { createBackend: vi.fn(), restoreBackend: vi.fn() },
    antigravity: { createBackend: vi.fn(), restoreBackend: vi.fn() },
    grok: { createBackend: vi.fn(), restoreBackend: vi.fn() },
    deepSeekHarness: { createBackend: vi.fn(), restoreBackend: vi.fn() },
  };
  const createForExecution = vi.fn(() => Object.freeze(factories));
  const providerBuilder: AgentProviderFactoryBuilder = { createForExecution };
  const applicationAgentTools = Object.freeze({
    resolveSelectedRoutes: vi.fn(() => new Map()),
    invoke: vi.fn(),
    close: vi.fn(),
  }) as unknown as ApplicationAgentToolCapability;
  const agentDefinitionService = {
    getAgentDefinitionById: vi.fn(async (definitionId: string) => ({
      id: definitionId,
      name: "Researcher",
    })),
  };
  const scope = ApplicationExecutionScope.create({
    scopeIdentity: "application:test",
    memoryDir: path.join(root, "memory"),
    contextFilePathEnvironment: {
      appDataDir: root,
      baseUrl: "http://localhost:8000",
    },
    agentDefinitionService: agentDefinitionService as never,
    agentTeamDefinitionService: {} as never,
    agentToolMcpSessionAuthorities: authorityFactory,
    agentProviderFactoryBuilder: providerBuilder,
    workspaceManager: {} as never,
    bindingReader: { getBinding: vi.fn(async () => null) },
    artifactDeliverySink: { accept: vi.fn(async () => undefined) },
    modelSelectionValidator: { validate: vi.fn(), validateMany: vi.fn(), storedModelOffer: OFFERED_STORED_MODEL_OFFER },
    applicationAgentTools,
    providerRelayAccess: null,
    remoteChannel: NO_PEER_CHANNEL, receivedFiles: NO_FILES_RECEIVED,
    peerDiscovery: OFF_DISCOVERY,
    runPasses: null,
    delegationIndex: noDelegations(), viewStreams: testViewStreams(),
    taskRecords: openTaskRecords(),
  });
  const kernel = (scope as unknown as { kernel: ApplicationExecutionScopeKernel }).kernel;
  return {
    scope,
    kernel,
    authority,
    agentDefinitionService,
    createForExecution,
    applicationAgentTools,
    complete,
    assertReady,
    blockNewSessions,
    closeAuthority,
    abort,
  };
};

describe("ApplicationExecutionScope", () => {
  afterEach(async () => {
    vi.restoreAllMocks();
    await Promise.all(tempRoots.splice(0).map((root) =>
      fs.rm(root, { recursive: true, force: true })));
  });

  it("owns one complete graph-local kernel and freezes every outward capability", async () => {
    const globalDefinitionLookup = vi.spyOn(AgentDefinitionService, "getInstance");
    const {
      scope,
      kernel,
      agentDefinitionService,
      createForExecution,
      applicationAgentTools,
      complete,
    } = await createScope();
    const agentRunService = kernel.agentRunService as unknown as {
      agentRunManager: unknown;
      provisioningService: { agentRunIdentityAllocator: AgentRunIdentityAllocator };
    };
    const teamRunService = kernel.teamRunService as unknown as {
      manager: unknown;
      agentIdentityAllocator: AgentRunIdentityAllocator;
    };
    const allocator = teamRunService.agentIdentityAllocator;
    globalDefinitionLookup.mockClear();

    expect(agentRunService.provisioningService.agentRunIdentityAllocator).toBe(allocator);
    expect((allocator as unknown as { agentDefinitionService: unknown }).agentDefinitionService)
      .toBe(agentDefinitionService);
    expect(createForExecution).toHaveBeenCalledWith(expect.objectContaining({
      agentDefinitionService,
      agentToolMcpRunSessions: expect.any(Object),
      applicationAgentTools,
    }));
    expect(complete).toHaveBeenCalledWith(expect.objectContaining({
      executionCapabilities: expect.objectContaining({ applicationAgentTools }),
    }));
    for (const capability of [
      scope.agentExecution,
      scope.teamExecution,
      scope.streaming,
      scope.artifacts,
      scope.memory,
      scope.toolReadiness,
      scope.lifecycle,
    ]) expect(Object.isFrozen(capability)).toBe(true);
    expect(Object.isFrozen(kernel)).toBe(true);

    await expect(allocator.allocateForAgentDefinition("package-agent")).resolves
      .toMatch(/^researcher_[a-f0-9]{32}$/);
    expect(globalDefinitionLookup).not.toHaveBeenCalled();
    scope.abortConstruction();
  });

  it("projects direct configured Team Agents, excludes task nodes, and deep-freezes", async () => {
    const { scope, kernel } = await createScope();
    const root = {
      teamRunId: "team-root",
      getExecutionTreeSnapshot: () => ({
        rootTeam: {
          members: [
            { address: "/alpha", agentRunId: "agent-alpha" },
            { address: "/beta", agentRunId: "agent-beta" },
          ],
          taskExecutions: [{ address: "/task", agentRunId: "agent-root-task" }],
        },
      }),
    };
    vi.spyOn(kernel.teamRunService, "createTeamRun").mockResolvedValue(root as never);
    vi.spyOn(kernel.teamRunService, "createTeamRunFromRootConfig")
      .mockResolvedValue(root as never);

    const result = await scope.teamExecution.createTeamRun({} as never);
    expect(result).toEqual({
      teamRunId: "team-root",
      members: [
        { memberAddress: "/alpha", agentRunId: "agent-alpha" },
        { memberAddress: "/beta", agentRunId: "agent-beta" },
      ],
    });
    expect(Object.isFrozen(result)).toBe(true);
    expect(Object.isFrozen(result.members)).toBe(true);
    expect(result.members.every(Object.isFrozen)).toBe(true);
    const preset = await scope.teamExecution.createTeamRunFromRootConfig({} as never);
    expect(preset).toEqual(result);
    expect(preset).not.toBe(result);
    scope.abortConstruction();
  });

  it("projects Agent launch identity without leaking the service result", async () => {
    const { scope, kernel } = await createScope();
    const live = { runId: "agent-1", internal: { mutable: true } };
    vi.spyOn(kernel.agentRunService, "createAgentRun").mockResolvedValue(live as never);
    const result = await scope.agentExecution.createAgentRun({} as never);
    expect(result).toEqual({ runId: "agent-1" });
    expect(result).not.toBe(live);
    expect(Object.isFrozen(result)).toBe(true);
    scope.abortConstruction();
  });

  it("authorizes configured and dynamic application Team producers through the live root topology", async () => {
    const { scope, kernel } = await createScope();
    const authorizeIdentity = vi.fn();
    vi.spyOn(kernel.teamRunService, "getActiveTeamRun")
      .mockReturnValueOnce({ authorizeIdentity } as never)
      .mockReturnValueOnce({ authorizeIdentity } as never)
      .mockReturnValueOnce(null);
    const configured = createCollaborationMemberExecutionIdentity({
      root: createTeamRootExecutionIdentity("team-root"),
      memberAddress: "/writer",
      agentRunId: "writer-run",
    });
    const dynamic = createCollaborationMemberExecutionIdentity({
      root: createTeamRootExecutionIdentity("team-root"),
      memberAddress: "/writer/task",
      agentRunId: "task-run",
    });

    await expect(scope.teamExecution.requireLiveTeamMember(configured)).resolves.toBeUndefined();
    await expect(scope.teamExecution.requireLiveTeamMember(dynamic)).resolves.toBeUndefined();
    expect(authorizeIdentity).toHaveBeenNthCalledWith(1, configured);
    expect(authorizeIdentity).toHaveBeenNthCalledWith(2, dynamic);
    await expect(scope.teamExecution.requireLiveTeamMember(createCollaborationMemberExecutionIdentity({
      ...configured,
      root: createTeamRootExecutionIdentity("stale-root"),
    }))).rejects.toThrow("Root TeamRun 'stale-root' is not active.");
    scope.abortConstruction();
  });

  it("maps restore-aware Agent and Team input without changing target or errors", async () => {
    const { scope, kernel } = await createScope();
    const agentFailure = new Error("agent post failed");
    const teamFailure = new Error("team post failed");
    const agentRun = {
      postUserMessage: vi.fn()
        .mockResolvedValueOnce({ accepted: true })
        .mockResolvedValueOnce({ accepted: false, message: "busy" })
        .mockRejectedValueOnce(agentFailure),
    };
    const teamRun = {
      postMessage: vi.fn()
        .mockResolvedValueOnce({ accepted: true })
        .mockResolvedValueOnce({ accepted: false })
        .mockRejectedValueOnce(teamFailure),
    };
    vi.spyOn(kernel.agentRunService, "resolveAgentRun")
      .mockResolvedValueOnce(null).mockResolvedValue(agentRun as never);
    vi.spyOn(kernel.teamRunService, "resolveActiveTeamRun")
      .mockResolvedValueOnce(null).mockResolvedValue(teamRun as never);

    await expect(scope.agentExecution.postAgentInput("missing", {} as never))
      .resolves.toEqual({ kind: "NOT_AVAILABLE" });
    await expect(scope.agentExecution.postAgentInput("restored", {} as never))
      .resolves.toEqual({ kind: "ACCEPTED" });
    await expect(scope.agentExecution.postAgentInput("restored", {} as never))
      .resolves.toEqual({ kind: "REJECTED", message: "busy" });
    await expect(scope.agentExecution.postAgentInput("restored", {} as never))
      .rejects.toBe(agentFailure);

    await expect(scope.teamExecution.postTeamInput("missing", {} as never, null))
      .resolves.toEqual({ kind: "NOT_AVAILABLE" });
    await expect(scope.teamExecution.postTeamInput("restored-team", {} as never, null))
      .resolves.toEqual({ kind: "ACCEPTED" });
    await expect(scope.teamExecution.postTeamInput("restored-team", {} as never, "member"))
      .resolves.toEqual({ kind: "REJECTED", message: null });
    expect(teamRun.postMessage).toHaveBeenNthCalledWith(1, {}, null);
    expect(teamRun.postMessage).toHaveBeenNthCalledWith(2, {}, "member");
    await expect(scope.teamExecution.postTeamInput("restored-team", {} as never, "member"))
      .rejects.toBe(teamFailure);
    scope.abortConstruction();
  });

  it("names an app's run by the input it accepted, Agent and Team, and never by a refused one (record E, SR-010)", async () => {
    const { scope, kernel } = await createScope();
    const agentRun = {
      postUserMessage: vi.fn()
        .mockResolvedValueOnce({ accepted: false, message: "busy" })
        .mockResolvedValueOnce({ accepted: true }),
    };
    const teamRun = {
      postMessage: vi.fn()
        .mockResolvedValueOnce({ accepted: false })
        .mockResolvedValueOnce({ accepted: true }),
    };
    vi.spyOn(kernel.agentRunService, "resolveAgentRun").mockResolvedValue(agentRun as never);
    vi.spyOn(kernel.teamRunService, "resolveActiveTeamRun").mockResolvedValue(teamRun as never);
    const agentTitle = vi.spyOn(kernel.agentRunService, "recordRunTitle").mockResolvedValue(undefined);
    const teamTitle = vi.spyOn(kernel.teamRunService, "recordRunTitle").mockRejectedValue(new Error("catalog busy"));
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);

    await scope.agentExecution.postAgentInput("agent-run", { content: "refused text" } as never);
    expect(agentTitle).not.toHaveBeenCalled();
    await expect(scope.agentExecution.postAgentInput("agent-run", { content: "Find leads in Berlin" } as never))
      .resolves.toEqual({ kind: "ACCEPTED" });
    expect(agentTitle).toHaveBeenCalledExactlyOnceWith("agent-run", "Find leads in Berlin");

    await scope.teamExecution.postTeamInput("team-run", { content: "refused text" } as never, null);
    expect(teamTitle).not.toHaveBeenCalled();
    // A failed title write does not turn accepted input into an error.
    await expect(scope.teamExecution.postTeamInput("team-run", { content: "Draft a brief" } as never, "member"))
      .resolves.toEqual({ kind: "ACCEPTED" });
    expect(teamTitle).toHaveBeenCalledExactlyOnceWith("team-run", "Draft a brief");
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("team-run"));
    warn.mockRestore();
    scope.abortConstruction();
  });

  it("quiesces issue admission and closes run graph before authority exactly once", async () => {
    const { scope, kernel, blockNewSessions, closeAuthority } = await createScope();
    const order: string[] = [];
    vi.spyOn(kernel.shutdownCoordinator, "stopAllRuns").mockImplementation(async () => {
      order.push("runs");
    });
    closeAuthority.mockImplementation(() => order.push("authority"));

    scope.lifecycle.quiesce();
    scope.lifecycle.quiesce();
    expect(blockNewSessions).toHaveBeenCalledTimes(1);
    await expect(scope.agentExecution.createAgentRun({} as never))
      .rejects.toThrow("Application execution is not accepting new runs.");
    const first = scope.lifecycle.close();
    expect(scope.lifecycle.close()).toBe(first);
    await first;
    await scope.lifecycle.close();
    expect(order).toEqual(["runs", "authority"]);
    expect(closeAuthority).toHaveBeenCalledTimes(1);
  });

  it("continues authority close after shutdown failure and aggregates both failures", async () => {
    const { scope, kernel, closeAuthority } = await createScope();
    const shutdownFailure = new Error("run shutdown failed");
    const authorityFailure = new Error("authority close failed");
    vi.spyOn(kernel.shutdownCoordinator, "stopAllRuns").mockRejectedValue(shutdownFailure);
    closeAuthority.mockImplementation(() => { throw authorityFailure; });
    await expect(scope.lifecycle.close()).rejects.toMatchObject({
      name: "AggregateError",
      message: "Application execution scope close failed.",
      errors: [shutdownFailure, authorityFailure],
    });
    expect(closeAuthority).toHaveBeenCalledTimes(1);
  });

  it("counts its live Agents per runtime, Team members included (Settings → Agent Runtimes, SR-011)", async () => {
    const { scope, kernel } = await createScope();
    const agentRunManager = (kernel.agentRunService as unknown as { agentRunManager: unknown }).agentRunManager;
    const teamFactory = ((kernel.teamRunService as unknown as { manager: unknown }).manager as {
      factory: { dependencies: { agentRunManager: unknown } };
    }).factory;
    // Standalone Application agents and Application Team members are AgentRuns of the one manager it counts.
    expect(kernel.activeAgentRuns).toBe(agentRunManager);
    expect(teamFactory.dependencies.agentRunManager).toBe(agentRunManager);

    const runs = new Map([
      ["standalone", RuntimeKind.CODEX_APP_SERVER],
      ["team-lead", RuntimeKind.CODEX_APP_SERVER],
      ["team-designer", RuntimeKind.CLAUDE_AGENT_SDK],
    ]);
    vi.spyOn(kernel.activeAgentRuns, "listActiveRuns").mockReturnValue([...runs.keys(), "just-released"]);
    vi.spyOn(kernel.activeAgentRuns, "getActiveRun").mockImplementation((runId: string) =>
      (runs.has(runId) ? { runtimeKind: runs.get(runId) } : null) as never);

    expect(scope.countActiveAgentRuns(RuntimeKind.CODEX_APP_SERVER)).toBe(2);
    expect(scope.countActiveAgentRuns(RuntimeKind.CLAUDE_AGENT_SDK)).toBe(1);
    expect(scope.countActiveAgentRuns(RuntimeKind.GROK_BUILD)).toBe(0);
    scope.abortConstruction();
  });

  it("delegates construction abort exactly once after kernel transfer", async () => {
    const { scope, closeAuthority, abort } = await createScope();
    scope.abortConstruction();
    scope.abortConstruction();
    expect(closeAuthority).toHaveBeenCalledTimes(1);
    expect(abort).not.toHaveBeenCalled();
  });
});
