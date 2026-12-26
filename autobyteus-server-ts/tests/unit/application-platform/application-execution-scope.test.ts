import { keyProblemOfError, keyProblemText } from "autobyteus-ts/secrets/key-problem.js";
import { keyProblems, wrappedRefusal } from "../../helpers/key-problem-fixtures.js";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { AgentProviderFactoryBuilder } from "../../../src/agent-execution/providers/agent-provider-factory-builder.js";
import type { AgentRunExecutionProfile } from "../../../src/agent-execution/runtime/agent-run-execution-profile.js";
import type { ApplicationRunAccess } from "../../../src/agent-execution/runtime/application-run-access.js";
import type {
  AgentToolMcpSessionAuthorityFactory,
  ScopedAgentToolMcpSessionAuthority,
} from "../../../src/agent-tools/mcp/agent-tool-mcp-session-authority.js";
import type { ApplicationAgentToolCapability } from "../../../src/application-agent-tools/services/application-agent-tool-capability.js";
import { ApplicationPublishedArtifactRelayService } from "../../../src/application-orchestration/services/application-published-artifact-relay-service.js";
import { ApplicationExecutionScope } from "../../../src/application-platform/execution/application-execution-scope.js";
import { createCollaborationMemberExecutionIdentity, createTeamRootExecutionIdentity } from "../../../src/agent-collaboration/execution/domain/root-execution-identity.js";
import { OFF_DISCOVERY } from "../../helpers/explicit-host-collaborators.js";

/**
 * The process's run machinery as the application platform sees it (autobyteus-80 SR-005): one port, no run owners of
 * the platform's own. `live` holds the application agent runs the one manager has live.
 */
const createRunAccess = () => {
  const order: string[] = [];
  const live = new Map<string, "application" | "general">();
  const detach = vi.fn(() => { order.push("detach"); });
  const access = {
    agentRuns: {
      createAgentRun: vi.fn(),
      resolveInputReadyAgentRun: vi.fn(),
      observeAgentRunLifecycle: vi.fn(),
      terminateAgentRunAsOwner: vi.fn(async () => true),
      recordRunTitle: vi.fn(async () => undefined),
    },
    teamRuns: {
      createTeamRun: vi.fn(),
      createTeamRunFromRootConfig: vi.fn(),
      resolveActiveTeamRun: vi.fn(),
      getActiveTeamRun: vi.fn(),
      observeTeamRunLifecycle: vi.fn(),
      terminateTeamRunAsOwner: vi.fn(async () => true),
      recordRunTitle: vi.fn(async () => undefined),
    },
    agentRunReads: {
      listActiveRuns: () => [...live.keys()],
      getActiveRun: (runId: string) => (live.has(runId) ? { executionProfileKind: live.get(runId) } : null),
      terminateAgentRun: vi.fn(async (runId: string) => { order.push(`stop:${runId}`); live.delete(runId); return true; }),
    },
    teamRunReads: { getActiveTeamRun: vi.fn(), listActiveTeamRuns: () => [], terminateTeamRun: vi.fn() },
    publisher: { publishManyForRun: vi.fn() },
    projections: {},
    memoryLocations: { resolveTeamMemberLocation: vi.fn() },
    runRows: { rows: "process" },
    attachApplicationProfile: vi.fn((_profile: AgentRunExecutionProfile) => detach),
  };
  return { access: access as never as ApplicationRunAccess & typeof access, live, order, detach };
};

const createScope = (runAccess = createRunAccess()) => {
  const closeAuthority = vi.fn();
  const blockNewSessions = vi.fn();
  const runSessions = Object.freeze({ activateForRun: vi.fn(), deactivateForRun: vi.fn(() => 0) });
  const authority = {
    scopeIdentity: "application:test", runSessions, assertReady: vi.fn(), blockNewSessions, close: closeAuthority,
  } as never as ScopedAgentToolMcpSessionAuthority;
  const complete = vi.fn(() => authority);
  const abort = vi.fn();
  const authorityFactory: AgentToolMcpSessionAuthorityFactory = {
    begin: vi.fn(() => ({ scopeIdentity: "application:test", runSessions, complete, abort })) as never,
  };
  const factories = Object.fromEntries(["autoByteus", "codex", "claude", "antigravity", "grok", "deepSeekHarness"]
    .map((name) => [name, { beginPreparation: vi.fn() }]));
  const createForExecution = vi.fn(() => Object.freeze(factories));
  const providerBuilder = { createForExecution } as never as AgentProviderFactoryBuilder;
  const applicationAgentTools = Object.freeze({ resolveSelectedRoutes: vi.fn(() => new Map()), invoke: vi.fn(), close: vi.fn() }) as never as ApplicationAgentToolCapability;
  const agentDefinitionService = { getAgentDefinitionById: vi.fn() };
  const scope = ApplicationExecutionScope.create({
    scopeIdentity: "application:test",
    runAccess: runAccess.access,
    agentDefinitionService: agentDefinitionService as never,
    agentToolMcpSessionAuthorities: authorityFactory,
    agentProviderFactoryBuilder: providerBuilder,
    bindingReader: { getBinding: vi.fn(async () => null) },
    artifactDeliverySink: { accept: vi.fn(async () => undefined) },
    applicationAgentTools,
    providerRelayAccess: null,
    peerDiscovery: OFF_DISCOVERY, platformNoticeSources: [],
  });
  return { scope, runAccess, authority, agentDefinitionService, createForExecution, applicationAgentTools, complete, blockNewSessions, closeAuthority, abort };
};

describe("ApplicationExecutionScope (autobyteus-80)", () => {
  afterEach(() => vi.restoreAllMocks());

  it("UC-006, UC-008: builds the Application profile and attaches it to the process's one run manager; it owns no run machinery", () => {
    const { scope, runAccess, agentDefinitionService, createForExecution, applicationAgentTools, complete } = createScope();
    // Runtime sessions with the application's tools and no integration access.
    expect(createForExecution).toHaveBeenCalledWith(expect.objectContaining({
      agentDefinitionService, agentToolMcpRunSessions: expect.any(Object), applicationAgentTools, integrationRunAccess: null,
    }));
    // The application's MCP sessions publish through the process's one publisher.
    expect(complete).toHaveBeenCalledWith(expect.objectContaining({
      executionCapabilities: { publishedArtifactPublisher: runAccess.access.publisher, applicationAgentTools },
    }));
    expect(runAccess.access.attachApplicationProfile).toHaveBeenCalledOnce();
    const profile = runAccess.access.attachApplicationProfile.mock.calls[0]![0];
    expect(profile.kind).toBe("application");
    expect(profile.artifactRelay).toBeInstanceOf(ApplicationPublishedArtifactRelayService);
    expect(Object.isFrozen(profile)).toBe(true);
    for (const capability of [
      scope.agentExecution, scope.teamExecution, scope.streaming, scope.artifacts, scope.memory, scope.toolReadiness, scope.lifecycle,
    ]) expect(Object.isFrozen(capability)).toBe(true);
    expect(scope.toolReadiness.publishedArtifactPublisher).toBe(runAccess.access.publisher);
    expect(scope.runRows).toBe(runAccess.access.runRows);
    scope.abortConstruction();
  });

  it("UC-010: a refused attach (a profile already attached) closes the authority it completed and fails the build", () => {
    const runAccess = createRunAccess();
    runAccess.access.attachApplicationProfile.mockImplementationOnce(() => { throw new Error("already attached"); });
    const closeAuthority = vi.fn();
    const authorityFactory = {
      begin: () => ({ scopeIdentity: "s", runSessions: {}, abort: vi.fn(),
        complete: () => ({ scopeIdentity: "s", runSessions: {}, assertReady: vi.fn(), blockNewSessions: vi.fn(), close: closeAuthority }) }),
    };
    expect(() => ApplicationExecutionScope.create({
      scopeIdentity: "application:test", runAccess: runAccess.access, agentDefinitionService: {} as never,
      agentToolMcpSessionAuthorities: authorityFactory as never,
      agentProviderFactoryBuilder: { createForExecution: () => Object.fromEntries(["autoByteus", "codex", "claude", "antigravity", "grok", "deepSeekHarness"].map((name) => [name, {}])) } as never,
      bindingReader: { getBinding: vi.fn() }, artifactDeliverySink: { accept: vi.fn() }, applicationAgentTools: {} as never,
      providerRelayAccess: null, peerDiscovery: OFF_DISCOVERY, platformNoticeSources: [],
    })).toThrow("already attached");
    expect(closeAuthority).toHaveBeenCalledOnce();
  });

  it("UC-007: projects direct configured Team Agents, excludes task nodes, and deep-freezes", async () => {
    const { scope, runAccess } = createScope();
    const root = {
      teamRunId: "team-root",
      getExecutionTreeSnapshot: () => ({
        rootTeam: {
          members: [{ address: "/alpha", agentRunId: "agent-alpha" }, { address: "/beta", agentRunId: "agent-beta" }],
          taskExecutions: [{ address: "/task", agentRunId: "agent-root-task" }],
        },
      }),
    };
    runAccess.access.teamRuns.createTeamRun.mockResolvedValue(root);
    runAccess.access.teamRuns.createTeamRunFromRootConfig.mockResolvedValue(root);

    const result = await scope.teamExecution.createTeamRun({} as never);
    expect(result).toEqual({
      teamRunId: "team-root",
      members: [{ memberAddress: "/alpha", agentRunId: "agent-alpha" }, { memberAddress: "/beta", agentRunId: "agent-beta" }],
    });
    expect(Object.isFrozen(result)).toBe(true);
    expect(Object.isFrozen(result.members)).toBe(true);
    expect(result.members.every(Object.isFrozen)).toBe(true);
    const preset = await scope.teamExecution.createTeamRunFromRootConfig({} as never);
    expect(preset).toEqual(result);
    expect(preset).not.toBe(result);
    scope.abortConstruction();
  });

  it("UC-006: projects Agent launch identity without leaking the service result", async () => {
    const { scope, runAccess } = createScope();
    const live = { runId: "agent-1", internal: { mutable: true } };
    runAccess.access.agentRuns.createAgentRun.mockResolvedValue(live);
    const result = await scope.agentExecution.createAgentRun({} as never);
    expect(result).toEqual({ runId: "agent-1" });
    expect(Object.isFrozen(result)).toBe(true);
    scope.abortConstruction();
  });

  it("saves one member's runtime and model as a settings choice, only while the team lets it (autobyteus-98)", async () => {
    const { scope, runAccess } = createScope();
    const updateSelections = vi.fn(async (_input: unknown) => ({ outcome: "UPDATED" as string, message: "" }));
    Object.assign(runAccess.access.teamRuns, { updateSelections });
    const launch = { runtimeKind: "claude_agent_sdk", llmModelIdentifier: "opus", llmConfig: null };
    const save = () => scope.teamExecution.saveMemberLaunch("team-1", "/writer", launch);

    await expect(save()).resolves.toEqual({ kind: "switched" });
    expect(updateSelections).toHaveBeenCalledWith({
      teamRunId: "team-1", mayStop: "idle", launchSource: { origin: "settings", fallbacks: [] },
      selectionPatches: [{ scopeKind: "CONFIGURED_AGENT", scopeAddress: "/writer", ...launch }],
    });
    updateSelections.mockResolvedValueOnce({ outcome: "UNCHANGED", message: "" });
    await expect(save()).resolves.toEqual({ kind: "unchanged" });
    for (const outcome of ["MEMBERS_RUNNING", "RUN_ACTIVE"]) {
      updateSelections.mockResolvedValueOnce({ outcome, message: "busy" });
      await expect(save()).resolves.toEqual({ kind: "working" });
    }
    updateSelections.mockResolvedValueOnce({ outcome: "INVALID_SELECTION", message: "opus can't run now" });
    await expect(save()).resolves.toEqual({ kind: "refused", reason: "opus can't run now" });
    scope.abortConstruction();
  });

  it("switches a quiet agent run through the process's one owner of runtime switches (autobyteus-98)", async () => {
    const { scope, runAccess } = createScope();
    const switchQuietRunAsOwner = vi.fn(async () => ({ kind: "switched" }));
    Object.assign(runAccess.access, { agentRuntimeSwitch: { switchQuietRunAsOwner } });
    const input = { agentRunId: "run-1" } as never;
    await expect(scope.agentExecution.switchQuietRunInPlace(input)).resolves.toEqual({ kind: "switched" });
    expect(switchQuietRunAsOwner).toHaveBeenCalledWith(input);
    scope.abortConstruction();
  });

  it("UC-007: authorizes configured and dynamic application Team producers through the live root topology", async () => {
    const { scope, runAccess } = createScope();
    const authorizeIdentity = vi.fn();
    runAccess.access.teamRuns.getActiveTeamRun
      .mockReturnValueOnce({ authorizeIdentity })
      .mockReturnValueOnce({ authorizeIdentity })
      .mockReturnValueOnce(null);
    const configured = createCollaborationMemberExecutionIdentity({
      root: createTeamRootExecutionIdentity("team-root"), memberAddress: "/writer", agentRunId: "writer-run",
    });
    const dynamic = createCollaborationMemberExecutionIdentity({
      root: createTeamRootExecutionIdentity("team-root"), memberAddress: "/writer/task", agentRunId: "task-run",
    });

    await expect(scope.teamExecution.requireLiveTeamMember(configured)).resolves.toBeUndefined();
    await expect(scope.teamExecution.requireLiveTeamMember(dynamic)).resolves.toBeUndefined();
    expect(authorizeIdentity).toHaveBeenNthCalledWith(1, configured);
    expect(authorizeIdentity).toHaveBeenNthCalledWith(2, dynamic);
    await expect(scope.teamExecution.requireLiveTeamMember(createCollaborationMemberExecutionIdentity({
      ...configured, root: createTeamRootExecutionIdentity("stale-root"),
    }))).rejects.toThrow("Root TeamRun 'stale-root' is not active.");
    scope.abortConstruction();
  });

  it.each(keyProblems)("keeps $problem on an internal agent or member rejection (AR-014)", async (keyProblem) => {
    const { scope, runAccess } = createScope();
    const message = wrappedRefusal(keyProblem).message;
    const post = async () => ({ accepted: false, message, keyProblem });
    runAccess.access.agentRuns.resolveInputReadyAgentRun.mockResolvedValue({ postUserMessage: post });
    runAccess.access.teamRuns.resolveActiveTeamRun.mockResolvedValue({ postMessage: post });
    const rejected = { kind: "REJECTED", message, keyProblem };
    try {
      await expect(scope.agentExecution.postAgentInput("agent", {} as never)).resolves.toEqual(rejected);
      await expect(scope.teamExecution.postTeamInput("team", {} as never, "member")).resolves.toEqual(rejected);
    } finally {
      scope.abortConstruction();
    }
  });

  it("UC-010: maps restore-aware Agent and Team input without changing target or errors", async () => {
    const { scope, runAccess } = createScope();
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
    runAccess.access.agentRuns.resolveInputReadyAgentRun.mockResolvedValueOnce(null).mockResolvedValue(agentRun);
    runAccess.access.teamRuns.resolveActiveTeamRun.mockResolvedValueOnce(null).mockResolvedValue(teamRun);

    await expect(scope.agentExecution.postAgentInput("missing", {} as never)).resolves.toEqual({ kind: "NOT_AVAILABLE" });
    await expect(scope.agentExecution.postAgentInput("restored", {} as never)).resolves.toEqual({ kind: "ACCEPTED" });
    await expect(scope.agentExecution.postAgentInput("restored", {} as never)).resolves.toEqual({ kind: "REJECTED", message: "busy" });
    await expect(scope.agentExecution.postAgentInput("restored", {} as never)).rejects.toBe(agentFailure);

    await expect(scope.teamExecution.postTeamInput("missing", {} as never, null)).resolves.toEqual({ kind: "NOT_AVAILABLE" });
    await expect(scope.teamExecution.postTeamInput("restored-team", {} as never, null)).resolves.toEqual({ kind: "ACCEPTED" });
    await expect(scope.teamExecution.postTeamInput("restored-team", {} as never, "member")).resolves.toEqual({ kind: "REJECTED", message: null });
    expect(teamRun.postMessage).toHaveBeenNthCalledWith(1, {}, null);
    expect(teamRun.postMessage).toHaveBeenNthCalledWith(2, {}, "member");
    await expect(scope.teamExecution.postTeamInput("restored-team", {} as never, "member")).rejects.toBe(teamFailure);
    scope.abortConstruction();
  });

  it("names an app's run by the input it accepted, Agent and Team, and never by a refused one (record E, SR-010)", async () => {
    const { scope, runAccess } = createScope();
    const agentRun = { postUserMessage: vi.fn().mockResolvedValueOnce({ accepted: false, message: "busy" }).mockResolvedValueOnce({ accepted: true }) };
    const teamRun = { postMessage: vi.fn().mockResolvedValueOnce({ accepted: false }).mockResolvedValueOnce({ accepted: true }) };
    runAccess.access.agentRuns.resolveInputReadyAgentRun.mockResolvedValue(agentRun);
    runAccess.access.teamRuns.resolveActiveTeamRun.mockResolvedValue(teamRun);
    const agentTitle = runAccess.access.agentRuns.recordRunTitle;
    const teamTitle = runAccess.access.teamRuns.recordRunTitle.mockRejectedValue(new Error("catalog busy"));
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);

    await scope.agentExecution.postAgentInput("agent-run", { content: "refused text" } as never);
    expect(agentTitle).not.toHaveBeenCalled();
    await expect(scope.agentExecution.postAgentInput("agent-run", { content: "Find leads in Berlin" } as never)).resolves.toEqual({ kind: "ACCEPTED" });
    expect(agentTitle).toHaveBeenCalledExactlyOnceWith("agent-run", "Find leads in Berlin");

    await scope.teamExecution.postTeamInput("team-run", { content: "refused text" } as never, null);
    expect(teamTitle).not.toHaveBeenCalled();
    // A failed title write does not turn accepted input into an error.
    await expect(scope.teamExecution.postTeamInput("team-run", { content: "Draft a brief" } as never, "member")).resolves.toEqual({ kind: "ACCEPTED" });
    expect(teamTitle).toHaveBeenCalledExactlyOnceWith("team-run", "Draft a brief");
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("team-run"));
    scope.abortConstruction();
  });

  it("UC-011: the app's Stop is the owner's Stop (never routed back to the app's host)", async () => {
    const { scope, runAccess } = createScope();
    await expect(scope.agentExecution.terminateAgentRun("app-agent")).resolves.toBe(true);
    await expect(scope.teamExecution.terminateTeamRun("app-team")).resolves.toBe(true);
    expect(runAccess.access.agentRuns.terminateAgentRunAsOwner).toHaveBeenCalledWith("app-agent");
    expect(runAccess.access.teamRuns.terminateTeamRunAsOwner).toHaveBeenCalledWith("app-team");
    scope.abortConstruction();
  });

  it("UC-013: quiesces admission, stops only the applications' runs, then closes the authority and detaches the profile, once", async () => {
    const runAccess = createRunAccess();
    runAccess.live.set("app-run", "application");
    runAccess.live.set("user-run", "general");
    const { scope, blockNewSessions, closeAuthority } = createScope(runAccess);
    closeAuthority.mockImplementation(() => runAccess.order.push("authority"));

    scope.lifecycle.quiesce();
    scope.lifecycle.quiesce();
    expect(blockNewSessions).toHaveBeenCalledTimes(1);
    await expect(scope.agentExecution.createAgentRun({} as never)).rejects.toThrow("Application execution is not accepting new runs.");
    const first = scope.lifecycle.close();
    expect(scope.lifecycle.close()).toBe(first);
    await first;
    await scope.lifecycle.close();
    expect(runAccess.order).toEqual(["stop:app-run", "authority", "detach"]);
    // The user's run keeps running until the process closes.
    expect([...runAccess.live.keys()]).toEqual(["user-run"]);
    expect(closeAuthority).toHaveBeenCalledTimes(1);
  });

  it("continues authority close and the detach after a run-stop failure and aggregates both failures", async () => {
    const runAccess = createRunAccess();
    runAccess.live.set("app-run", "application");
    const shutdownFailure = new Error("run shutdown failed");
    runAccess.access.agentRunReads.terminateAgentRun.mockRejectedValue(shutdownFailure);
    const { scope, closeAuthority } = createScope(runAccess);
    const authorityFailure = new Error("authority close failed");
    closeAuthority.mockImplementation(() => { throw authorityFailure; });
    await expect(scope.lifecycle.close()).rejects.toMatchObject({
      name: "AggregateError",
      message: "Application execution scope close failed.",
      errors: [expect.objectContaining({ errors: [shutdownFailure] }), authorityFailure],
    });
    expect(closeAuthority).toHaveBeenCalledTimes(1);
    expect(runAccess.detach).toHaveBeenCalledTimes(1);
  });

  it("aborts construction once: closes its authority and detaches its profile", () => {
    const { scope, runAccess, closeAuthority, abort } = createScope();
    scope.abortConstruction();
    scope.abortConstruction();
    expect(closeAuthority).toHaveBeenCalledTimes(1);
    expect(runAccess.detach).toHaveBeenCalledTimes(1);
    expect(abort).not.toHaveBeenCalled();
  });

  describe("continuation and conversation ports (autobyteus-789)", () => {
    it("restores an ended agent run through the owner's restore that rethrows, and leaves a live one", async () => {
      const { scope, runAccess } = createScope();
      const access = runAccess.access as never as { agentRuns: Record<string, ReturnType<typeof vi.fn>> };
      access.agentRuns.restoreAgentRun = vi.fn(async () => { throw new Error("Codex isn't signed in."); });
      await expect(scope.agentExecution.restoreAgentRun("run-1")).rejects.toThrow("Codex isn't signed in.");
      runAccess.live.set("run-2", "application");
      await scope.agentExecution.restoreAgentRun("run-2");
      expect(access.agentRuns.restoreAgentRun).toHaveBeenCalledTimes(1);
    });

    it.each(keyProblems)("preserves $problem when turning a Team restore refusal into an error", async (keyProblem) => {
      const { scope, runAccess } = createScope();
      const access = runAccess.access as never as { teamRuns: Record<string, ReturnType<typeof vi.fn>> };
      access.teamRuns.restoreForInput = vi.fn(async () => ({
        accepted: false, code: "TEAM_RUN_NOT_RESTORABLE", message: keyProblemText(keyProblem), keyProblem,
      }));
      try {
        const error = await scope.teamExecution.restoreTeamRunForInput("team").catch((error: unknown) => error);
        expect(keyProblemOfError(error)).toEqual(keyProblem);
      } finally {
        scope.abortConstruction();
      }
    });

    it("turns a team's restore refusal into an error with its text", async () => {
      const { scope, runAccess } = createScope();
      const access = runAccess.access as never as { teamRuns: Record<string, ReturnType<typeof vi.fn>> };
      access.teamRuns.restoreForInput = vi.fn(async () => ({ accepted: false, code: "X", message: "saved state cannot be read" }));
      await expect(scope.teamExecution.restoreTeamRunForInput("team-1")).rejects.toThrow("saved state cannot be read");
      access.teamRuns.restoreForInput = vi.fn(async () => ({ teamRunId: "team-1" }));
      await expect(scope.teamExecution.restoreTeamRunForInput("team-1")).resolves.toBeUndefined();
    });

    it("interrupts the live agent run and a team member through the root's member command, and nothing when not live", async () => {
      const { scope, runAccess } = createScope();
      const interrupt = vi.fn(async () => undefined);
      const reads = runAccess.access as never as { agentRunReads: Record<string, unknown>; teamRunReads: Record<string, ReturnType<typeof vi.fn>> };
      reads.agentRunReads.getActiveRun = (runId: string) => (runId === "run-1" ? { interrupt } : null);
      await scope.agentExecution.interruptAgentRun("run-1");
      await scope.agentExecution.interruptAgentRun("gone");
      expect(interrupt).toHaveBeenCalledOnce();
      expect(interrupt).toHaveBeenCalledWith(null);
      const executeAgentCommand = vi.fn(async () => ({ accepted: true }));
      reads.teamRunReads.getActiveTeamRun.mockReturnValue({ executeAgentCommand });
      await scope.teamExecution.interruptTeamMember("team-1", "member-1");
      expect(executeAgentCommand).toHaveBeenCalledWith("member-1", { kind: "interrupt" });
    });

    it("prepares idle shutdowns through the owners and reads history through the process's run views", async () => {
      const { scope, runAccess } = createScope();
      const access = runAccess.access as never as Record<string, Record<string, unknown>>;
      access.agentRuns.prepareIdleShutdownAsOwner = vi.fn(async () => ({ kind: "not_quiet" }));
      access.teamRuns.prepareIdleShutdownAsOwner = vi.fn(async () => ({ kind: "not_active" }));
      const agentViews = { getHistory: vi.fn(async () => ({ replay: [], earlier: null })) };
      const teamMemberViews = { getHistory: vi.fn(async () => ({ replay: [], earlier: "c" })) };
      access.runViews = { agentViews, teamMemberViews };
      await expect(scope.agentExecution.prepareIdleShutdown("run-1")).resolves.toEqual({ kind: "not_quiet" });
      await expect(scope.teamExecution.prepareIdleShutdown("team-1")).resolves.toEqual({ kind: "not_active" });
      await scope.history.agentRunHistory("run-1", null);
      await scope.history.teamMemberHistory("team-1", "member-1", { before: "c", beforeTurnId: "t" });
      expect(agentViews.getHistory).toHaveBeenCalledWith("run-1", null);
      expect(teamMemberViews.getHistory).toHaveBeenCalledWith("team-1", "member-1", { before: "c", beforeTurnId: "t" });
    });
  });
});
