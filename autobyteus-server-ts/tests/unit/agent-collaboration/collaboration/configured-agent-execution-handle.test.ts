import { ownRuntimeAccounts } from "../../../helpers/runtime-account-fixtures.js";
import { keyProblemText } from "autobyteus-ts/secrets/key-problem.js";
import { keyProblems, wrappedRefusal } from "../../../helpers/key-problem-fixtures.js";
import type { StoredModelOfferCheck } from "../../../../src/llm-management/services/run-model-selection-service.js";
import type { StoredModelStartChecks } from "../../../../src/llm-management/services/run-model-selection-refusal.js";
import { testActivationManager } from "../../../fixtures/agent-run-preparation-fixtures.js";
import { AgentInputUserMessage } from "autobyteus-ts/agent/message/agent-input-user-message.js";
import { SenderType } from "autobyteus-ts/agent/sender-type.js";
import { platformInputPrefaceMetadata } from "autobyteus-ts/agent/message/platform-input-preface-metadata.js";
import { buildRestartNotice } from "../../../../src/restart-resume/restart-notice.js";
import { buildTaskAssigneeWorkPacket } from "../../../../src/agent-collaboration/execution/task/task-execution-input.js";
import { CollaborationAgentPresentationEventAdapter } from "../../../../src/agent-collaboration/execution/events/collaboration-agent-presentation-event-adapter.js";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { RuntimeKind } from "../../../../src/runtime-management/runtime-kind-enum.js";
import { ConfiguredAgentExecutionHandle } from "../../../../src/agent-collaboration/execution/backends/configured-agent-execution-handle.js";
import { runPartPlacement, type AgentRunMemoryPlacement } from "../../../../src/agent-memory/domain/agent-run-memory-placement.js";
import {
  createAgentOrgRootExecutionIdentity,
  createCollaborationMemberExecutionIdentity,
  createRootExecutionPhysicalScope,
  createTeamRootExecutionIdentity,
} from "../../../../src/agent-collaboration/execution/domain/root-execution-identity.js";
import {
  MemberCollaborationContext,
  MemberExecutionContext,
} from "../../../../src/agent-collaboration/execution/domain/member-execution-context.js";
import { EXISTING_AGENT_DEFINITIONS, OFFERED_STORED_MODEL_CHECKS, OFFERED_STORED_MODELS } from "../../../helpers/explicit-host-collaborators.js";

const taskCapability = (root: ReturnType<typeof createTeamRootExecutionIdentity>) => ({
  root,
  delegationSource: vi.fn(),
  ownedTaskOf: () => null,
  submitTaskResult: vi.fn(),
  reviewTaskResult: vi.fn(),
});

const build = (
  kind: "agent_team" | "agent_org", runtimeKind = RuntimeKind.AUTOBYTEUS, mode: "fresh" | "restore" = "fresh",
  assertInputAllowed?: () => void,
  storedModels: StoredModelOfferCheck = OFFERED_STORED_MODELS,
  agentDefinitions: StoredModelStartChecks["agentDefinitions"] = EXISTING_AGENT_DEFINITIONS,
) => {
  const root = kind === "agent_team"
    ? createTeamRootExecutionIdentity("root-run")
    : createAgentOrgRootExecutionIdentity("root-run");
  const identity = createCollaborationMemberExecutionIdentity({
    root,
    memberAddress: kind === "agent_team" ? "/Worker" : "/ReviewTeam/Worker",
    agentRunId: "agent-run",
  });
  const scope = createRootExecutionPhysicalScope({
    root,
    ancestorTeamRunIds: kind === "agent_team" ? [] : ["mounted-team-run"],
  });
  const memberExecutionContext = new MemberExecutionContext({
    teamScoped: true, collaborationRole: "team_member", inOrganization: false,
    identity,
    authoredEnclosingScopeInstruction: "Stay in scope.",
    teamToolNames: null,
    collaboration: new MemberCollaborationContext({
      deliverLogicalMessage: async () => ({ accepted: true }),
    }),
    tasks: taskCapability(root),
  });
  const activity = { kind: "none" as "none" | "present" };
  const fakeRun = {
    runId: identity.agentRunId, runtimeKind, processAccount: { accountId: "default", signInRevision: 0 },
    bindExecutionAdmissionFence: vi.fn(),
    getInputStateSnapshot: vi.fn(() => ({ kind: "idle" })),
    isActive: vi.fn(() => true),
    getStatusSnapshot: () => ({ status: "idle" }),
    subscribeToEvents: vi.fn(() => () => undefined),
    reserveUserMessage: vi.fn(),
    postUserMessage: vi.fn(),
    approveToolInvocation: vi.fn(),
    interrupt: vi.fn(async () => ({ accepted: true as const })),
    fenceInputAndInterruptForRootShutdown: vi.fn(async () => ({ accepted: true as const })),
  };
  const abort = vi.fn(async () => ({ kind: "aborted" as const }));
  const prepareNewAgentRun = vi.fn(async ({ runId, config }) => ({
    runId,
    runtimeKind: config.runtimeKind,
    platformAgentRunId: runtimeKind === RuntimeKind.AUTOBYTEUS ? null : "external-thread",
    commitPublication: () => fakeRun,
    abort,
  }));
  const prepareRestoreAgentRunFromPlatformState = vi.fn(async ({ platformAgentRunId }) => ({
    runId: identity.agentRunId, runtimeKind, platformAgentRunId,
    commitPublication: () => fakeRun, abort,
  }));
  const prepareRestoreAgentRun = vi.fn(async () => ({
    runId: identity.agentRunId, runtimeKind, platformAgentRunId: null,
    commitPublication: () => fakeRun, abort,
  }));
  const getActiveRun = vi.fn((): typeof fakeRun | null => fakeRun.isActive() ? fakeRun : null);
  const localFinish = vi.fn(async () => ({ accepted: true as const }));
  const prepareAgentRunTermination = vi.fn(async () => ({
    cancel: vi.fn(), commit: () => ({ finish: localFinish }),
  }));
  const tryPrepareAgentRunTerminationIfQuiescent = vi.fn(async () => null);
  const interruptWithLimit = vi.fn(async () => undefined);
  const releaseExactRun = vi.fn(async () => { await localFinish(); return { accepted: true }; });
  const publishAgentEvent = vi.fn();
  const commitPlatformBindingChange = vi.fn();
  const buildMemberExecutionContext = vi.fn(async () => memberExecutionContext);
  const handle = new ConfiguredAgentExecutionHandle({ storedModelChecks: { agentDefinitions, storedModels },
    identity,
    physicalScope: scope,
    memoryPlacement: runPartPlacement(scope),
    execution: {
      agentDefinitionId: "agent-definition",
      llmModelIdentifier: "model",
      llmConfig: null,
      autoExecuteTools: false,
      runtimeKind,
      workspaceRootPath: null,
      platformAgentRunId: null,
    },
    activationMode: mode,
    buildMemberExecutionContext,
    callbacks: { publishAgentEvent, commitPlatformBindingChange },
    agentRunManager: testActivationManager({
      newPreparation: prepareNewAgentRun, platformPreparation: prepareRestoreAgentRunFromPlatformState, restorePreparation: prepareRestoreAgentRun,
      getActiveRun, prepareAgentRunTermination, tryPrepareAgentRunTerminationIfQuiescent,
      releaseExactRun, interruptWithLimit,
    }) as never,
    memoryLocator: {
      getMemoryDir: (placement: AgentRunMemoryPlacement, agentRunId: string) => placement.kind === "run_part"
        ? `/memory/${placement.scope.root.rootSubjectKind}/${placement.scope.root.rootRunId}/${placement.scope.ancestorTeamRunIds.join("/")}/${agentRunId}`
        : `/memory/${placement.kind}/${agentRunId}`,
    } as never,
    activityInspector: { inspect: () => activity } as never,
    ...(assertInputAllowed ? { assertInputAllowed } : {}),
  });
  return {
    activity, commitPlatformBindingChange, prepareRestoreAgentRunFromPlatformState, prepareRestoreAgentRun, handle, root,
    identity, scope, memberExecutionContext, buildMemberExecutionContext, prepareNewAgentRun, fakeRun, abort, publishAgentEvent, getActiveRun,
    prepareAgentRunTermination, tryPrepareAgentRunTerminationIfQuiescent, localFinish, releaseExactRun, interruptWithLimit,
    /** The runtime died: AgentRunManager discovers it inactive and stops publishing it. */
    crash: () => { fakeRun.isActive.mockReturnValue(false); },
  };
};

describe("ConfiguredAgentExecutionHandle", () => {
  it.each(["agent_team", "agent_org"] as const)(
    "prepares and publishes one root-neutral configured Agent under %s",
    async (kind) => {
      const fixture = build(kind);
      expect(fixture.handle.isActive()).toBe(false);
      await expect(fixture.handle.getOrCreateAgentRun()).resolves.toBe(fixture.fakeRun);
      const preparedInput = fixture.prepareNewAgentRun.mock.calls[0]![0];
      expect(preparedInput.runId).toBe("agent-run");
      expect(preparedInput.config.memberExecutionContext).toBe(fixture.memberExecutionContext);
      expect(preparedInput.config.memoryDir).toContain(`/${kind}/root-run/`);
      expect(fixture.handle.isActive()).toBe(true);
      await expect(fixture.handle.getOrCreateAgentRun()).resolves.toBe(fixture.fakeRun);
      expect(fixture.prepareNewAgentRun).toHaveBeenCalledOnce();
    },
  );

  it("asks what the member is told at each start, so a restarted member gets the texts of then", async () => {
    const fixture = build("agent_team");
    const later = new MemberExecutionContext({ ...fixture.memberExecutionContext, authoredEnclosingScopeInstruction: "The later text." });
    fixture.buildMemberExecutionContext.mockResolvedValueOnce(fixture.memberExecutionContext).mockResolvedValueOnce(later);
    expect(fixture.buildMemberExecutionContext).not.toHaveBeenCalled();
    await fixture.handle.getOrCreateAgentRun();
    fixture.crash();
    fixture.fakeRun.isActive.mockReturnValueOnce(false).mockReturnValue(true);
    await fixture.handle.getOrCreateAgentRun();
    expect(fixture.buildMemberExecutionContext).toHaveBeenCalledTimes(2);
    const told = [...fixture.prepareNewAgentRun.mock.calls, ...fixture.prepareRestoreAgentRun.mock.calls]
      .map((call) => (call as unknown as [{ config: { memberExecutionContext: MemberExecutionContext } }])[0].config.memberExecutionContext);
    expect(told).toHaveLength(2);
    expect(told[0]).toBe(fixture.memberExecutionContext);
    expect(told[1]).toBe(later);
  });

  it("is not stopped while what it is told is still read, and a root shutdown then ends the start", async () => {
    const fixture = build("agent_team");
    let ready!: (context: MemberExecutionContext) => void;
    fixture.buildMemberExecutionContext.mockImplementationOnce(() => new Promise((resolve) => { ready = resolve; }));
    const starting = fixture.handle.getOrCreateAgentRun();
    await vi.waitFor(() => expect(fixture.buildMemberExecutionContext).toHaveBeenCalledOnce());
    expect(fixture.handle.isStopped()).toBe(false);
    await expect(fixture.handle.tryPrepareTerminationIfQuiescent()).resolves.toBeNull();
    await expect(fixture.handle.releaseRuntime()).resolves.toMatchObject({ accepted: false, code: "RUNTIME_RELEASE_PENDING" });
    ready(fixture.memberExecutionContext);
    await expect(starting).rejects.toThrow("closed for input");
    expect(fixture.prepareNewAgentRun).not.toHaveBeenCalled();
    expect(fixture.handle.isStopped()).toBe(true);
  });

  it("starts nothing when what it is told names another member, and asks again at the next start", async () => {
    const fixture = build("agent_team");
    const other = build("agent_org").memberExecutionContext;
    fixture.buildMemberExecutionContext.mockResolvedValueOnce(other);
    await expect(fixture.handle.getOrCreateAgentRun()).rejects.toThrow("same execution");
    expect(fixture.prepareNewAgentRun).not.toHaveBeenCalled();
    await expect(fixture.handle.getOrCreateAgentRun()).resolves.toBe(fixture.fakeRun);
    expect(fixture.buildMemberExecutionContext).toHaveBeenCalledTimes(2);
  });

  it("rejects identity, physical scope, and sender-bound context mismatches", () => {
    const fixture = build("agent_team");
    const otherRoot = createAgentOrgRootExecutionIdentity("root-run");
    expect(() => new ConfiguredAgentExecutionHandle({ storedModelChecks: OFFERED_STORED_MODEL_CHECKS,
      identity: fixture.identity,
      physicalScope: createRootExecutionPhysicalScope({ root: otherRoot, ancestorTeamRunIds: [] }),
      memoryPlacement: runPartPlacement(fixture.scope),
      execution: {} as never,
      activationMode: "fresh",
      buildMemberExecutionContext: async () => fixture.memberExecutionContext,
      callbacks: { publishAgentEvent: vi.fn(), commitPlatformBindingChange: vi.fn() },
    })).toThrow("same root");
  });
});

describe("a delegation's work packet through the member handle (autobyteus-677 S-4)", () => {
  it.each(Object.values(RuntimeKind))("an accepted packet is never a member input row on the shared %s handle: its notice shows instead", async (runtimeKind) => {
    const f = build("agent_org", runtimeKind);
    await f.handle.getOrCreateAgentRun();
    f.publishAgentEvent.mockClear();
    const packet = buildTaskAssigneeWorkPacket({ delegator: { agentRunId: "delegator-run" }, delegatorAddress: "/lead",
      description: "Draft the plan.", referenceFiles: [] });
    expect(packet.metadata["suppress_system_task_notification"]).toBe(true);
    f.fakeRun.postUserMessage.mockResolvedValueOnce({ accepted: false, code: "NOT_ACTIVE" });
    expect(await f.handle.postMessage(packet)).toMatchObject({ accepted: false });
    expect(f.publishAgentEvent.mock.calls.filter(([, event]) => event.kind === "member_input")).toHaveLength(0);
    f.fakeRun.postUserMessage.mockResolvedValueOnce({ accepted: true });
    expect(await f.handle.postMessage(packet)).toMatchObject({ accepted: true });
    const inputs = f.publishAgentEvent.mock.calls.filter(([, event]) => event.kind === "member_input");
    expect(inputs).toHaveLength(1);
    const adapter = new CollaborationAgentPresentationEventAdapter(() => f.identity);
    expect(adapter.adapt(f.identity, inputs[0]![1])).toEqual({ kind: "not_presented" });
    const person = new AgentInputUserMessage("Same words, from the person.", SenderType.USER, null, {});
    expect(adapter.adapt(f.identity, { kind: "member_input", message: person })).toMatchObject({
      kind: "publish", message: { type: "MEMBER_INPUT_MESSAGE", payload: { sender_peer_node: null } },
    });
  });
});


describe("restart resume input through the handle (autobyteus-285 SR-005)", () => {
  const notice = () => buildRestartNotice({
    agentRunId: "agent-run",
    facts: { cause: "update", version: "1.1.0", restartedAt: "2026-11-01T10:00:30.000Z", interruptedTurn: true },
    resumedDelegated: [],
  });

  it("N-12: a restored member starts on the notice and reserves nothing before it; the options pass through", async () => {
    const f = build("agent_team", RuntimeKind.CODEX_APP_SERVER, "restore");
    f.fakeRun.postUserMessage.mockResolvedValueOnce({ accepted: true });
    const caller = vi.fn();
    const message = notice();
    expect(await f.handle.postMessage(message, { lifecycleObserver: caller, onlyAsFirstInput: true })).toMatchObject({ accepted: true });

    expect(f.fakeRun.reserveUserMessage).not.toHaveBeenCalled();
    expect(f.fakeRun.postUserMessage).toHaveBeenCalledOnce();
    const [posted, options] = f.fakeRun.postUserMessage.mock.calls[0]!;
    expect(posted).toBe(message);
    expect(options).toMatchObject({ onlyAsFirstInput: true });
    options.lifecycleObserver({ kind: "forwarded", dispatchKind: "start_turn", turnId: "turn-1" });
    expect(caller).toHaveBeenCalledWith({ kind: "forwarded", dispatchKind: "start_turn", turnId: "turn-1" });
  });

  it("presents no member input for a platform notice: the run's own system notice shows it", async () => {
    const f = build("agent_team");
    f.fakeRun.postUserMessage.mockResolvedValueOnce({ accepted: true });
    await f.handle.postMessage(notice(), { onlyAsFirstInput: true });
    const inputs = f.publishAgentEvent.mock.calls.filter(([, event]) => event.kind === "member_input");
    expect(inputs).toHaveLength(1);
    const adapter = new CollaborationAgentPresentationEventAdapter(() => f.identity);
    expect(adapter.adapt(f.identity, inputs[0]![1])).toEqual({ kind: "not_presented" });
  });

  it("N-14: a normal member input that gains a platform preface inside the run still shows as member_input", async () => {
    const f = build("agent_team");
    const input = new AgentInputUserMessage("Please continue the page.");
    f.fakeRun.postUserMessage.mockImplementationOnce(async (message: AgentInputUserMessage) => {
      // A skill-update or tool-list notice is combined into the input inside AgentRun.
      Object.assign(message.metadata, platformInputPrefaceMetadata({ originalContent: message.content, notices: [{ content: "[notice]", senderId: "system.skill_update_notifier", noticeId: "notice-1" }] }));
      return { accepted: true };
    });
    await f.handle.postMessage(input);
    expect(f.publishAgentEvent.mock.calls.filter(([, event]) => event.kind === "member_input")).toHaveLength(1);
  });
});

describe("member start failure: one step for both input entry points", () => {
  type Fixture = ReturnType<typeof build>;
  type Outcome = Readonly<{ ok: boolean; code?: string; message?: string }>;
  const work = () => new AgentInputUserMessage("First work");
  const entryPoints: Record<"postMessage" | "reserveInput", (f: Fixture) => Promise<Outcome>> = {
    postMessage: async (f) => {
      const result = await f.handle.postMessage(work());
      return result.accepted ? { ok: true } : { ok: false, code: result.code, message: result.message };
    },
    reserveInput: async (f) => {
      const result = await f.handle.reserveInput(work());
      return result.reserved ? { ok: true } : { ok: false, code: result.code, message: result.message };
    },
  };
  const entries = Object.keys(entryPoints) as (keyof typeof entryPoints)[];
  const cards = (f: Fixture) => f.publishAgentEvent.mock.calls.filter(([, event]) => event.kind === "readiness_failure");
  const providerFailure = () => Object.assign(new Error("model retired"), { code: "AGY_MODEL_UNAVAILABLE" });
  const closable = () => {
    const gate = { closed: null as string | null };
    const f = build("agent_team", RuntimeKind.AUTOBYTEUS, "fresh", () => { if (gate.closed) throw new Error(gate.closed); });
    return { gate, f };
  };

  it.each(keyProblems)("preserves $problem through a wrapped member start error and the readiness card", async (keyProblem) => {
    for (const entry of entries) {
      const f = build("agent_team", RuntimeKind.CODEX_APP_SERVER);
      f.prepareNewAgentRun.mockRejectedValueOnce(wrappedRefusal(keyProblem));
      const outcome = await f.handle[entry](work());
      const message = keyProblemText(keyProblem);
      expect(outcome).toMatchObject({ code: "AGENT_RUN_ACTIVATION_FAILED", message, keyProblem });
      expect(cards(f)).toEqual([[f.identity, expect.objectContaining({ kind: "readiness_failure", message, keyProblem })]]);
    }
  });

  it.each(entries)("%s: a start failure returns AGENT_RUN_ACTIVATION_FAILED naming the cause, shows error and emits exactly one conversation card", async (entry) => {
    const f = build("agent_team");
    f.fakeRun.postUserMessage.mockResolvedValue({ accepted: true });
    f.fakeRun.reserveUserMessage.mockResolvedValue({ reserved: true, reservation: { agentRunId: f.identity.agentRunId, cancel: vi.fn(), commit: vi.fn() } });
    f.prepareNewAgentRun.mockRejectedValueOnce(providerFailure());
    expect(await entryPoints[entry](f)).toEqual({ ok: false, code: "AGENT_RUN_ACTIVATION_FAILED", message: "AGY_MODEL_UNAVAILABLE: model retired" });
    expect(f.handle.getStatusSnapshot().details).toMatchObject({ status: "error", errorMessage: "AGY_MODEL_UNAVAILABLE: model retired" });
    expect(cards(f)).toEqual([[f.identity, { kind: "readiness_failure", code: "AGY_MODEL_UNAVAILABLE", message: "model retired" }]]);
    // The member starts on a later input once it can.
    expect(await entryPoints[entry](f)).toEqual({ ok: true });
    expect(cards(f)).toHaveLength(1);
  });

  it.each(entries)("%s: input closed during the start is not accepting input, with no error status and no card", async (entry) => {
    const { gate, f } = closable();
    f.prepareNewAgentRun.mockImplementationOnce(async () => { gate.closed = "The Task was marked DONE."; throw new Error("start interrupted"); });
    expect(await entryPoints[entry](f)).toEqual({ ok: false, code: "AGENT_RUN_NOT_ACCEPTING_INPUT", message: "The Task was marked DONE." });
    expect(f.handle.getStatusSnapshot().details.status).toBe("offline");
    expect(cards(f)).toEqual([]);
  });

  it.each(entries)("%s: a closed-input outcome never withdraws an existing error status", async (entry) => {
    const { gate, f } = closable();
    f.prepareNewAgentRun.mockRejectedValueOnce(providerFailure());
    await entryPoints[entry](f);
    gate.closed = "The Task was marked DONE.";
    expect(await entryPoints[entry](f)).toEqual({ ok: false, code: "AGENT_RUN_NOT_ACCEPTING_INPUT", message: "The Task was marked DONE." });
    expect(f.handle.getStatusSnapshot().details.status).toBe("error");
    expect(cards(f)).toHaveLength(1);
  });

  it.each(entries)("%s: a failure while the run is live is rethrown", async (entry) => {
    const { gate, f } = closable();
    await f.handle.getOrCreateAgentRun();
    gate.closed = "The root is shutting down.";
    await expect(entryPoints[entry](f)).rejects.toThrow("The root is shutting down.");
    expect(cards(f)).toEqual([]);
  });

  it("names the underlying cause when a start fails after its binding was committed durably", async () => {
    const f = build("agent_org", RuntimeKind.CODEX_APP_SERVER);
    f.fakeRun.subscribeToEvents.mockImplementation(() => { throw Object.assign(new Error("publication failed"), { code: "PUBLICATION_FAILED" }); });
    expect(await f.handle.postMessage(work())).toMatchObject({ accepted: false, code: "AGENT_RUN_ACTIVATION_FAILED",
      message: "PUBLICATION_FAILED: Provider binding committed durably but Agent readiness publication failed: publication failed" });
  });

  it("G-5 (a, f): a member whose saved model its runtime no longer offers is refused with the readiness card; no runtime starts", async () => {
    const storedModelOffer = vi.fn(async () => "not_offered" as const);
    const f = build("agent_team", RuntimeKind.CODEX_APP_SERVER, "fresh", undefined, { storedModelOffer });
    const result = await f.handle.postMessage(work());
    expect(result).toMatchObject({ accepted: false });
    expect(storedModelOffer).toHaveBeenCalledWith(expect.objectContaining({ runtimeKind: RuntimeKind.CODEX_APP_SERVER }));
    expect(f.prepareNewAgentRun).not.toHaveBeenCalled();
    expect(f.publishAgentEvent).toHaveBeenCalledWith(f.identity, expect.objectContaining({ kind: "readiness_failure",
      code: "RUN_MODEL_NOT_OFFERED", message: expect.stringContaining("Worker can't start: its saved model") }));
  });

  it("G-5 R2 (SR-015): a member whose agent no longer exists skips the model check; its start reaches the existing not-found answer", async () => {
    const storedModelOffer = vi.fn(async () => "not_offered" as const);
    const getAgentDefinitionById = vi.fn(async () => null);
    const f = build("agent_team", RuntimeKind.CODEX_APP_SERVER, "fresh", undefined, { storedModelOffer }, { getAgentDefinitionById });
    f.prepareNewAgentRun.mockRejectedValue(new Error("Agent definition 'worker-def' not found."));
    await f.handle.postMessage(work()).catch(() => undefined);
    expect(getAgentDefinitionById).toHaveBeenCalled();
    expect(storedModelOffer).not.toHaveBeenCalled();
    expect(f.prepareNewAgentRun).toHaveBeenCalled();
    expect(f.publishAgentEvent).not.toHaveBeenCalledWith(f.identity, expect.objectContaining({ code: "RUN_MODEL_NOT_OFFERED" }));
  });

  it.each(["offered", "list_unreadable"] as const)("G-5 (c, d): a member whose stored model is %s starts as before", async (answer) => {
    const f = build("agent_team", RuntimeKind.CODEX_APP_SERVER, "fresh", undefined, { storedModelOffer: async () => answer });
    f.fakeRun.postUserMessage.mockResolvedValue({ accepted: true });
    f.fakeRun.reserveUserMessage.mockResolvedValue({ kind: "reserved", commit: vi.fn(async () => ({ accepted: true })), cancel: vi.fn() });
    await f.handle.postMessage(work()).catch(() => undefined);
    expect(f.prepareNewAgentRun).toHaveBeenCalled();
  });

  it("presents readiness_failure as the member's runtime ERROR card through an explicit adapter branch", () => {
    const f = build("agent_team");
    const adapter = new CollaborationAgentPresentationEventAdapter(() => f.identity);
    expect(adapter.adapt(f.identity, { kind: "readiness_failure", code: "AGY_MODEL_UNAVAILABLE", message: "model retired" })).toMatchObject({
      kind: "publish",
      message: { type: "ERROR", payload: { code: "AGY_MODEL_UNAVAILABLE", message: "model retired", error_scope: "runtime", error_effect: "terminal" } },
    });
  });
});

describe("on-demand binding readiness", () => {
  it("plans later readiness from the committed binding, not the constructor's null binding", async () => {
    const f = build("agent_org", RuntimeKind.CODEX_APP_SERVER, "restore");
    await f.handle.getOrCreateAgentRun();
    expect(f.commitPlatformBindingChange).toHaveBeenCalledWith(expect.objectContaining({
      kind: "adopt_or_retain", binding: expect.objectContaining({ platformAgentRunId: "external-thread" }),
    }));
    f.fakeRun.isActive.mockReturnValue(false);
    f.activity.kind = "present";
    await f.handle.getOrCreateAgentRun();
    expect(f.prepareRestoreAgentRunFromPlatformState).toHaveBeenCalledWith(expect.objectContaining({ platformAgentRunId: "external-thread" }));
    expect(f.prepareNewAgentRun).toHaveBeenCalledTimes(1);
  });

  it("marks publication failure after durability indeterminate and never repeats candidate preparation", async () => {
    const f = build("agent_org", RuntimeKind.CODEX_APP_SERVER);
    f.fakeRun.subscribeToEvents.mockImplementation(() => { throw new Error("publication failed"); });
    await expect(f.handle.getOrCreateAgentRun()).rejects.toMatchObject({ indeterminate: true });
    await expect(f.handle.getOrCreateAgentRun()).rejects.toMatchObject({ indeterminate: true });
    expect(f.commitPlatformBindingChange).toHaveBeenCalledTimes(1);
    expect(f.prepareNewAgentRun).toHaveBeenCalledTimes(1);
    expect(f.abort).not.toHaveBeenCalled();
    expect(f.releaseExactRun).toHaveBeenCalledWith(f.fakeRun);
  });

  it("CR-461-061: a kept failed start whose cleanup was confirmed is quiet, so the member's team can idle-shut-down; a quarantined cleanup is not", async () => {
    const failed = build("agent_org", RuntimeKind.CODEX_APP_SERVER);
    failed.fakeRun.subscribeToEvents.mockImplementation(() => { throw new Error("publication failed"); });
    await expect(failed.handle.getOrCreateAgentRun()).rejects.toMatchObject({ indeterminate: true });
    // The failure is kept (the next input sees it, no retry) but is no longer work in flight.
    await expect(failed.handle.tryPrepareTerminationIfQuiescent()).resolves.not.toBeNull();
    const quarantined = build("agent_org", RuntimeKind.CODEX_APP_SERVER);
    quarantined.commitPlatformBindingChange.mockRejectedValue(new Error("rejected"));
    quarantined.abort.mockResolvedValue({ kind: "quarantined", error: new Error("cleanup unavailable") } as never);
    await expect(quarantined.handle.getOrCreateAgentRun()).rejects.toMatchObject({ code: "AGENT_RUN_ACTIVATION_CLEANUP_FAILED" });
    await expect(quarantined.handle.tryPrepareTerminationIfQuiescent()).resolves.toBeNull();
  });

  it("retains cleanup quarantine as nonretryable even on a definite root rejection", async () => {
    const f = build("agent_org", RuntimeKind.CODEX_APP_SERVER);
    f.commitPlatformBindingChange.mockRejectedValue(new Error("rejected"));
    f.abort.mockResolvedValue({ kind: "quarantined", error: new Error("cleanup unavailable") } as never);
    await expect(f.handle.getOrCreateAgentRun()).rejects.toMatchObject({ indeterminate: true, code: "AGENT_RUN_ACTIVATION_CLEANUP_FAILED" });
    await expect(f.handle.getOrCreateAgentRun()).rejects.toMatchObject({ indeterminate: true });
    expect(f.prepareNewAgentRun).toHaveBeenCalledTimes(1);
  });
});

describe("dead member (stale run) termination", () => {
  const activate = async (f: ReturnType<typeof build>) => { await f.handle.getOrCreateAgentRun(); };

  it("terminates a published run through the AgentRunManager as before", async () => {
    const f = build("agent_org");
    await activate(f);
    const prepared = await f.handle.prepareTermination();
    await expect(prepared.commit().finish()).resolves.toEqual({ accepted: true });
    expect(f.prepareAgentRunTermination).toHaveBeenCalledWith(f.fakeRun);
    expect(f.localFinish).toHaveBeenCalledOnce();
  });

  it("completes termination of a run the manager no longer publishes and disposes the handle", async () => {
    const f = build("agent_org", RuntimeKind.ANTIGRAVITY_CLI);
    await activate(f);
    f.crash();
    const prepared = await f.handle.prepareTermination();
    await expect(prepared.commit().finish()).resolves.toEqual({ accepted: true });
    expect(f.prepareAgentRunTermination).toHaveBeenCalledWith(f.fakeRun);
    expect(f.handle.getStatusSnapshot().details.status).toBe("offline");
    await expect(f.handle.terminate()).resolves.toEqual({ accepted: true });
  });

  it("completes quiescent termination of a stale run", async () => {
    const f = build("agent_team", RuntimeKind.ANTIGRAVITY_CLI);
    await activate(f);
    f.crash();
    f.tryPrepareAgentRunTerminationIfQuiescent.mockResolvedValue(await f.prepareAgentRunTermination() as never);
    const prepared = await f.handle.tryPrepareTerminationIfQuiescent();
    expect(prepared).not.toBeNull();
    await expect(prepared!.commit().finish()).resolves.toEqual({ accepted: true });
    expect(f.tryPrepareAgentRunTerminationIfQuiescent).toHaveBeenCalledWith(f.fakeRun);
  });

  it("accepts the root-shutdown fence for a stale run and never re-activates it afterwards", async () => {
    const f = build("agent_org", RuntimeKind.ANTIGRAVITY_CLI);
    await activate(f);
    f.crash();
    const fenced = vi.fn();
    await expect(f.handle.fenceForRootShutdown(fenced)).resolves.toEqual({ accepted: true });
    expect(f.fakeRun.fenceInputAndInterruptForRootShutdown).not.toHaveBeenCalled();
    expect(fenced).not.toHaveBeenCalled();
    await expect(f.handle.getOrCreateAgentRun()).rejects.toThrow("closed for input");
    expect(f.prepareNewAgentRun).toHaveBeenCalledTimes(1);
    expect(f.prepareRestoreAgentRunFromPlatformState).not.toHaveBeenCalled();
  });

  it("fences a published run through the run as before", async () => {
    const f = build("agent_org");
    await activate(f);
    const fenced = vi.fn();
    await expect(f.handle.fenceForRootShutdown(fenced)).resolves.toEqual({ accepted: true });
    expect(f.fakeRun.fenceInputAndInterruptForRootShutdown).toHaveBeenCalledOnce();
    expect(fenced).toHaveBeenCalledWith(f.handle.identity.memberAddress);
  });

  it("surfaces a stale-discovery cleanup failure once, then completes on retry", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    try {
      const f = build("agent_org", RuntimeKind.ANTIGRAVITY_CLI);
      await activate(f);
      f.crash();
      f.localFinish.mockRejectedValueOnce(new Error("resource release failed"));
      const prepared = await f.handle.prepareTermination();
      await expect(prepared.commit().finish()).rejects.toThrow("resource release failed");
      await expect(prepared.commit().finish()).resolves.toEqual({ accepted: true });
      expect(f.prepareAgentRunTermination).toHaveBeenCalledWith(f.fakeRun);
    } finally { warn.mockRestore(); }
  });
});

describe("re-activation after the member's runtime died", () => {
  it("resumes the persisted external conversation in a fresh-created Org instead of rejecting it", async () => {
    const f = build("agent_org", RuntimeKind.ANTIGRAVITY_CLI, "fresh");
    await f.handle.getOrCreateAgentRun();
    expect(f.prepareNewAgentRun).toHaveBeenCalledOnce();
    f.activity.kind = "present";
    f.fakeRun.isActive.mockReturnValueOnce(false); // the member's runtime died
    await expect(f.handle.getOrCreateAgentRun()).resolves.toBe(f.fakeRun);
    expect(f.prepareRestoreAgentRunFromPlatformState).toHaveBeenCalledWith(expect.objectContaining({
      runId: "agent-run", platformAgentRunId: "external-thread",
    }));
    expect(f.prepareNewAgentRun).toHaveBeenCalledOnce();
  });

  it("switches to restore after a fresh publication", async () => {
    const f = build("agent_team", RuntimeKind.AUTOBYTEUS, "fresh");
    await f.handle.getOrCreateAgentRun();
    f.activity.kind = "present";
    f.fakeRun.isActive.mockReturnValueOnce(false);
    await f.handle.getOrCreateAgentRun();
    expect(f.prepareRestoreAgentRun).toHaveBeenCalledOnce();
    expect(f.prepareNewAgentRun).toHaveBeenCalledOnce();
  });

  it.each([
    ["throws", (f: ReturnType<typeof build>) =>
      f.releaseExactRun.mockRejectedValueOnce(new AggregateError([new Error("provider stop unconfirmed")], "Exact release failed."))],
    ["is not accepted", (f: ReturnType<typeof build>) =>
      f.releaseExactRun.mockResolvedValueOnce({ accepted: false, code: "BUSY", message: "still stopping" } as never)],
  ] as const)("retries the previous runtime's release on the next work after it %s once (AC-006)", async (_label, failOnce) => {
    const f = build("agent_team", RuntimeKind.ANTIGRAVITY_CLI, "fresh");
    await f.handle.getOrCreateAgentRun();
    f.activity.kind = "present";
    f.crash(); // e.g. an Antigravity interrupt stopped the member's process
    failOnce(f);

    await expect(f.handle.getOrCreateAgentRun()).rejects.toThrow();
    expect(f.releaseExactRun).toHaveBeenLastCalledWith(f.fakeRun);
    expect(f.prepareRestoreAgentRunFromPlatformState).not.toHaveBeenCalled();

    f.fakeRun.isActive.mockReturnValue(true);
    f.fakeRun.isActive.mockReturnValueOnce(false);
    await expect(f.handle.getOrCreateAgentRun()).resolves.toBe(f.fakeRun);
    expect(f.releaseExactRun).toHaveBeenCalledTimes(2);
    expect(f.releaseExactRun).toHaveBeenNthCalledWith(2, f.fakeRun);
    expect(f.prepareRestoreAgentRunFromPlatformState).toHaveBeenCalledOnce();
  });

  it("keeps the constructor mode when the first activation fails", async () => {
    const f = build("agent_org", RuntimeKind.AUTOBYTEUS, "fresh");
    f.prepareNewAgentRun.mockRejectedValueOnce(new Error("provider unavailable"));
    await expect(f.handle.getOrCreateAgentRun()).rejects.toThrow("provider unavailable");
    f.activity.kind = "present";
    await expect(f.handle.getOrCreateAgentRun()).resolves.toBe(f.fakeRun);
    expect(f.prepareNewAgentRun).toHaveBeenCalledTimes(2);
    expect(f.prepareRestoreAgentRun).not.toHaveBeenCalled();
  });
});

describe("ConfiguredAgentExecutionHandle user Stop and selection (DS-001, DS-002, AR-001)", () => {
  it("interrupts and releases with input open; the next activation restores on the replaced selection", async () => {
    const fixture = build("agent_team", RuntimeKind.AUTOBYTEUS);
    await fixture.handle.getOrCreateAgentRun();
    expect(fixture.handle.isStopped()).toBe(false);
    expect(() => fixture.handle.replaceSelection({ runtimeKind: RuntimeKind.AUTOBYTEUS, llmModelIdentifier: "bigger", llmConfig: null, platformAgentRunId: null })).toThrow(/running/);

    await expect(fixture.handle.releaseRuntimeForUserStop()).resolves.toMatchObject({ accepted: true });
    // The interrupt that waits a bounded time, so that a program that never answers holds nothing (autobyteus-98).
    expect(fixture.interruptWithLimit).toHaveBeenCalledExactlyOnceWith(fixture.fakeRun);
    expect(fixture.interruptWithLimit.mock.invocationCallOrder[0]).toBeLessThan(fixture.localFinish.mock.invocationCallOrder[0]!);
    expect(fixture.releaseExactRun).toHaveBeenCalledOnce();
    expect(fixture.handle.isStopped()).toBe(true);

    fixture.handle.replaceSelection({ runtimeKind: RuntimeKind.AUTOBYTEUS, llmModelIdentifier: "bigger", llmConfig: { effort: "high" }, platformAgentRunId: null });
    fixture.activity.kind = "present";
    await fixture.handle.getOrCreateAgentRun();
    const restored = JSON.stringify(fixture.prepareRestoreAgentRun.mock.calls.at(-1) ?? fixture.prepareRestoreAgentRunFromPlatformState.mock.calls.at(-1));
    expect(restored).toContain("bigger");
    expect(restored).not.toContain("\"model\"");
  });

  it("publishes the member's offline status once its runtime is released (autobyteus-729 V-1); a stopped member publishes nothing", async () => {
    const fixture = build("agent_team", RuntimeKind.AUTOBYTEUS);
    await fixture.handle.getOrCreateAgentRun();
    fixture.publishAgentEvent.mockClear();
    await expect(fixture.handle.releaseRuntimeForUserStop()).resolves.toMatchObject({ accepted: true });
    const statuses = fixture.publishAgentEvent.mock.calls.filter(([, event]) => event.kind === "status_overlay");
    expect(statuses).toHaveLength(1);
    expect(statuses[0]![1]).toMatchObject({ kind: "status_overlay", snapshot: { details: { status: "offline" } } });
    fixture.publishAgentEvent.mockClear();
    await expect(fixture.handle.releaseRuntimeForUserStop()).resolves.toMatchObject({ accepted: true });
    expect(fixture.publishAgentEvent).not.toHaveBeenCalled();
  });

  it("publishes the member's offline status once its quiet stop finishes (autobyteus-729 DS-002: a live Save); a cancelled one publishes nothing", async () => {
    const fixture = build("agent_team", RuntimeKind.AUTOBYTEUS);
    await fixture.handle.getOrCreateAgentRun();
    const quiet = () => ({ cancel: vi.fn(), commit: () => ({ finish: fixture.localFinish }) });
    fixture.tryPrepareAgentRunTerminationIfQuiescent.mockResolvedValueOnce(quiet() as never);
    fixture.publishAgentEvent.mockClear();
    (await fixture.handle.tryPrepareTerminationIfQuiescent())!.cancel();
    expect(fixture.publishAgentEvent).not.toHaveBeenCalled();
    fixture.tryPrepareAgentRunTerminationIfQuiescent.mockResolvedValueOnce(quiet() as never);
    await expect((await fixture.handle.tryPrepareTerminationIfQuiescent())!.commit().finish()).resolves.toMatchObject({ accepted: true });
    const statuses = fixture.publishAgentEvent.mock.calls.filter(([, event]) => event.kind === "status_overlay");
    expect(statuses).toHaveLength(1);
    expect(statuses[0]![1]).toMatchObject({ kind: "status_overlay", snapshot: { details: { status: "offline" } } });
    expect(fixture.handle.isStopped()).toBe(true);
  });

  it("holds an activation behind the fence and runs it afterwards on the new model", async () => {
    const fixture = build("agent_team", RuntimeKind.AUTOBYTEUS);
    let release!: () => void;
    const order: string[] = [];
    const fenced = fixture.handle.withActivationFence(async () => {
      order.push("fence");
      await new Promise<void>((resolve) => { release = resolve; });
      fixture.handle.replaceSelection({ runtimeKind: RuntimeKind.AUTOBYTEUS, llmModelIdentifier: "bigger", llmConfig: null, platformAgentRunId: null });
      order.push("swap");
    });
    await Promise.resolve();
    const activation = fixture.handle.getOrCreateAgentRun().then(() => order.push("activated"));
    await new Promise((resolve) => setTimeout(resolve, 5));
    expect(fixture.prepareNewAgentRun).not.toHaveBeenCalled();
    release();
    await fenced;
    await activation;
    expect(order).toEqual(["fence", "swap", "activated"]);
    expect(fixture.prepareNewAgentRun.mock.calls[0]![0].config.llmModelIdentifier).toBe("bigger");
  });
});

describe("ConfiguredAgentExecutionHandle activation fence with a failed activation", () => {
  it("runs the fenced operation after awaiting a failed, retained activation once (no spin)", async () => {
    const fixture = build("agent_team", RuntimeKind.AUTOBYTEUS)
    // A failed attempt that is not retry-safe stays as the handle's readiness attempt.
    const retained = Promise.reject(new Error("provider binding indeterminate"))
    retained.catch(() => undefined)
    ;(fixture.handle as unknown as { readinessAttempt: Promise<unknown> }).readinessAttempt = retained
    const ran = await Promise.race([
      fixture.handle.withActivationFence(() => "ran"),
      new Promise((resolve) => setTimeout(() => resolve("timed out"), 500)),
    ])
    expect(ran).toBe("ran")
  })
})

describe("ConfiguredAgentExecutionHandle on an outdated account (autobyteus-498)", () => {
  const GROK = RuntimeKind.GROK_BUILD;
  let own: ReturnType<typeof ownRuntimeAccounts>;
  beforeEach(() => { own = ownRuntimeAccounts(); });
  afterEach(() => own.restore());
  let added = 0;
  const switchAccount = () => { const id = own.add(GROK, `${++added}@example.invalid`); own.accounts.use(GROK, id); return id; };
  const packet = () => buildTaskAssigneeWorkPacket({ delegator: { agentRunId: "delegator-run" }, delegatorAddress: "/lead", description: "Draft the plan.", referenceFiles: [] });
  /** A member whose starts take the account in use as they begin; its release ends the run. */
  const member = async (onStart: (attempt: number) => void = () => undefined) => {
    const f = build("agent_team", GROK);
    let live = false;
    let attempts = 0;
    f.fakeRun.isActive.mockImplementation(() => live);
    const start = (publish: () => typeof f.fakeRun) => {
      const { accountId, signInRevision } = own.accounts.launchFor(GROK);
      onStart(++attempts);
      return () => { live = true; f.fakeRun.processAccount = { accountId, signInRevision }; return publish(); };
    };
    for (const prepare of [f.prepareNewAgentRun, f.prepareRestoreAgentRunFromPlatformState]) {
      const original = prepare.getMockImplementation()! as (input: never) => Promise<{ commitPublication(): typeof f.fakeRun }>;
      prepare.mockImplementation((async (input: never) => { const prepared = await original(input); const commitPublication = start(prepared.commitPublication); return { ...prepared, platformAgentRunId: `external-thread-${attempts}`, commitPublication }; }) as never);
    }
    f.localFinish.mockImplementation(async () => { live = false; return { accepted: true as const }; });
    f.fakeRun.postUserMessage.mockResolvedValue({ accepted: true });
    const statuses = () => f.publishAgentEvent.mock.calls.map(([, event]) => (event as { snapshot?: { details: { status: string } } }).snapshot?.details.status).filter(Boolean);
    return { ...f, starts: () => attempts, live: () => live, statuses };
  };

  it("the stop interrupts, releases and shows the member as offline; its next message starts it on the account in use", async () => {
    const f = await member();
    await f.handle.getOrCreateAgentRun();
    const id = switchAccount();
    await expect(f.handle.stopForAccountChange()).resolves.toEqual({ accepted: true });
    expect(f.interruptWithLimit).toHaveBeenCalledExactlyOnceWith(f.fakeRun);
    expect(f.interruptWithLimit.mock.invocationCallOrder[0]).toBeLessThan(f.localFinish.mock.invocationCallOrder[0]!);
    expect(f.live()).toBe(false);
    expect(f.starts()).toBe(1);
    expect(f.statuses().at(-1)).toBe("offline");
    await expect(f.handle.postMessage(packet())).resolves.toMatchObject({ accepted: true });
    expect(f.fakeRun.processAccount.accountId).toBe(id);
    expect(f.fakeRun.postUserMessage).toHaveBeenCalledOnce();
  });

  it("leaves a member on the account in use, one without an account and one that isn't running", async () => {
    const f = await member();
    await expect(f.handle.stopForAccountChange()).resolves.toEqual({ accepted: true });
    await f.handle.getOrCreateAgentRun();
    await expect(f.handle.stopForAccountChange()).resolves.toEqual({ accepted: true });
    switchAccount();
    f.fakeRun.processAccount = null as never; // a relay run
    await expect(f.handle.stopForAccountChange()).resolves.toEqual({ accepted: true });
    expect(f.interruptWithLimit).not.toHaveBeenCalled();
    expect(f.live()).toBe(true);
  });

  it.each(["the interrupt", "the release"])("two messages that meet %s of the stop wait for it and arrive once each, after one start", async (step) => {
    const f = await member();
    await f.handle.getOrCreateAgentRun();
    const id = switchAccount();
    let release!: () => void;
    const held = () => new Promise<undefined>((resolve) => { release = () => resolve(undefined); });
    const end = f.localFinish.getMockImplementation()!;
    if (step === "the interrupt") f.interruptWithLimit.mockImplementationOnce(held);
    else f.localFinish.mockImplementationOnce(async () => { await end(); await held(); return { accepted: true as const }; });
    const stopping = f.handle.stopForAccountChange();
    await vi.waitFor(() => expect(release).toBeTypeOf("function"));
    const sends = [f.handle.postMessage(packet()), f.handle.postMessage(packet())];
    await new Promise((resolve) => setImmediate(resolve));
    expect(f.starts()).toBe(1);
    expect(f.fakeRun.postUserMessage).not.toHaveBeenCalled();
    release();
    await expect(stopping).resolves.toEqual({ accepted: true });
    expect((await Promise.all(sends)).every((result) => result.accepted)).toBe(true);
    expect(f.starts()).toBe(2);
    expect(f.fakeRun.processAccount.accountId).toBe(id);
    expect(f.fakeRun.postUserMessage).toHaveBeenCalledTimes(2);
  });

  it("a stop that fails lets the messages that waited go on, to the run that is still there", async () => {
    const f = await member();
    await f.handle.getOrCreateAgentRun();
    switchAccount();
    f.releaseExactRun.mockRejectedValueOnce(new Error("release failed"));
    const stopping = f.handle.stopForAccountChange();
    const send = f.handle.postMessage(packet());
    await expect(stopping).rejects.toThrow("release failed");
    await expect(send).resolves.toMatchObject({ accepted: true });
    expect(f.starts()).toBe(1);
  });

  it.each([1, 2])("a start that %s changes of account overtook is repeated before the message is posted", async (changes) => {
    const used: string[] = [];
    const f = await member((attempt) => { if (attempt <= changes) used.push(switchAccount()); });
    await expect(f.handle.postMessage(packet())).resolves.toMatchObject({ accepted: true });
    expect(f.starts()).toBe(changes + 1);
    expect(f.fakeRun.processAccount.accountId).toBe(used.at(-1));
    expect(f.fakeRun.postUserMessage).toHaveBeenCalledOnce();
    // The member reads "initializing" until the last start is done, not the released run's own status.
    expect(new Set(f.statuses().slice(0, -1))).toEqual(new Set(["initializing"]));
  });

  it("a start whose first run can't be released refuses the message with the reason and posts nothing", async () => {
    const f = await member(() => { switchAccount(); });
    f.releaseExactRun.mockResolvedValue({ accepted: false, code: "RUN_TERMINATION_FAILED", message: "still busy" } as never);
    await expect(f.handle.postMessage(packet())).resolves.toMatchObject({ accepted: false, message: expect.any(String) });
    expect(f.fakeRun.postUserMessage).not.toHaveBeenCalled();
    expect(f.starts()).toBe(1);
    // The member doesn't stay "initializing": it shows its own run, which is still there.
    expect(f.statuses().at(-1)).toBe("idle");
    expect(f.live()).toBe(true);
  });
});
