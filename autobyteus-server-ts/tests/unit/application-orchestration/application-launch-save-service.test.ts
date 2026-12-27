import { describe, expect, it, vi } from "vitest";
import { ApplicationLaunchSaveService } from "../../../src/application-orchestration/services/application-launch-save-service.js";
import type { SavedLaunchNow, SavedLaunchOutcome } from "../../../src/application-orchestration/services/application-saved-launch-switches.js";

const agentRef = { source: "bundle", kind: "AGENT", localId: "writer" } as const;
const teamRef = { source: "bundle", kind: "AGENT_TEAM", localId: "desk" } as const;

const agentBinding = (bindingId: string, status = "ATTACHED", executionResourceRef: unknown = agentRef) => ({
  bindingId, status, executionResourceRef, runtime: { subject: "AGENT_RUN", agentRunId: `run-${bindingId}`, members: [] },
});
const teamBinding = (bindingId: string) => ({
  bindingId, status: "ATTACHED", executionResourceRef: teamRef,
  runtime: { subject: "TEAM_RUN", teamRunId: `team-${bindingId}`, members: [{ memberAddress: "/writer" }, { memberAddress: "/reader" }] },
});

const leaf = (llmModelIdentifier: string, memberAddress: string | null = null, llmConfig: Record<string, unknown> | null = null) => ({
  memberAddress, displayName: memberAddress?.slice(1) ?? "Writer", agentDefinitionId: `def-${memberAddress ?? "writer"}`,
  runtimeKind: "autobyteus", llmModelIdentifier, llmConfig,
});
const launch = (...leaves: ReturnType<typeof leaf>[]) => ({ leaves });
const slotView = (executionResourceRef: unknown, effective: unknown, saved: unknown = null, savedOverrideState = saved ? "VALID" : "ABSENT") => ({
  slot: { slotKey: (executionResourceRef as { localId: string }).localId, defaultExecutionResourceRef: executionResourceRef },
  effectiveConfiguration: effective, savedOverrideState,
  savedOverride: saved ? { launchOverride: saved } : null,
});

const SWITCHED: SavedLaunchOutcome = { kind: "switched", notStarted: null };

const setup = (input: {
  bindings?: unknown[];
  slotRef?: unknown;
  before?: unknown;
  after?: unknown;
  slots?: unknown[];
  outcomes?: Record<string, SavedLaunchOutcome[]>;
} = {}) => {
  const after = input.after === undefined ? launch(leaf("model-b")) : input.after;
  const saved = async () => ({
    view: { marker: "view" },
    slot: { slotKey: "writer", defaultExecutionResourceRef: input.slotRef ?? agentRef },
    before: input.before === undefined ? launch(leaf("model-a")) : input.before,
    after,
  });
  const configurationService = {
    getApplicationLaunchConfigurationView: vi.fn(async () => ({ slots: input.slots ?? [] })),
    getEffectiveLaunch: vi.fn(async (_app: string, _slot: string): Promise<unknown> => after),
    upsertOverride: vi.fn(async (_app: string, _slot: string, _change: unknown, _modelCheck: unknown) => saved()),
    removeOverride: vi.fn(async (_app: string, _slot: string) => saved()),
  };
  const bindings = (input.bindings ?? [agentBinding("b1")]) as Array<{ bindingId: string }>;
  const bindingStore = {
    listBindings: vi.fn(async () => bindings),
    getBinding: vi.fn(async (_app: string, bindingId: string) => bindings.find((binding) => binding.bindingId === bindingId) ?? null),
  };
  const continuation = {
    switchToSaved: vi.fn(async (
      _app: string, bindingId: string, _members: readonly (string | null)[], _launchNow: SavedLaunchNow,
    ): Promise<SavedLaunchOutcome[]> => input.outcomes?.[bindingId] ?? [SWITCHED]),
  };
  const service = new ApplicationLaunchSaveService({
    configurationService: configurationService as never, bindingStore: bindingStore as never, continuation,
  });
  /** Each conversation a change reached, with the addresses it is switched at. */
  const reached = () => continuation.switchToSaved.mock.calls.map(([, bindingId, members]) => [bindingId, members]);
  return { service, configurationService, bindingStore, continuation, reached };
};

describe("ApplicationLaunchSaveService: Save and Reset (autobyteus-98)", () => {
  it("switches every conversation of that agent, the ones at rest included, and counts them", async () => {
    const { service, reached, configurationService } = setup({ bindings: [
      agentBinding("b1"), agentBinding("b2", "TERMINATED"), agentBinding("b3", "FAILED"),
      agentBinding("b4", "ORPHANED"), agentBinding("other", "ATTACHED", { source: "bundle", kind: "AGENT", localId: "another" }),
    ] });

    const answer = await service.save("app", "writer", { launchOverride: null });

    expect(reached()).toEqual([["b1", [null]], ["b2", [null]], ["b3", [null]]]);
    expect(answer).toEqual({ marker: "view", conversationSwitches: { switched: 3, notStarted: [], notSwitched: [] } });
    // Configure's own Save keeps its check of the models.
    expect(configurationService.upsertOverride.mock.calls[0]![3]).toEqual({ requireUsableModels: true });
  });

  it("gives each conversation the launch Configure gives its agent when its turn comes, or none", async () => {
    const { service, continuation, configurationService } = setup();
    await service.save("app", "writer", { launchOverride: null });
    const launchNow = continuation.switchToSaved.mock.calls[0]![3];

    // A later Save or pick counts.
    configurationService.getEffectiveLaunch.mockResolvedValueOnce(launch(leaf("model-c", null, { effort: "low" })));
    await expect(launchNow(null)).resolves.toEqual({
      agentDefinitionId: "def-writer", runtimeKind: "autobyteus", llmModelIdentifier: "model-c", llmConfig: { effort: "low" } });
    expect(configurationService.getEffectiveLaunch).toHaveBeenCalledWith("app", "writer");
    configurationService.getEffectiveLaunch.mockResolvedValueOnce(null);
    await expect(launchNow(null)).resolves.toBeNull();
    await expect(launchNow("/nobody")).resolves.toBeNull();
  });

  it("switches only the Team members whose runtime, model or settings changed", async () => {
    const { service, reached } = setup({
      bindings: [teamBinding("t1")], slotRef: teamRef,
      before: launch(leaf("model-a", "/writer", null), leaf("model-a", "/reader")),
      after: launch(leaf("model-a", "/writer", { effort: "high" }), leaf("model-a", "/reader", {})),
    });

    await service.save("app", "desk", { launchOverride: null });

    // No settings and empty settings are the same: the reader is not switched.
    expect(reached()).toEqual([["t1", ["/writer"]]]);
  });

  it("names every changed leaf of the entry, whatever members a binding has now", async () => {
    const leaves = (model: string) => launch(leaf(model, "/writer"), leaf(model, "/added"));
    const { service, reached } = setup({
      bindings: [teamBinding("t1")], slotRef: teamRef, before: leaves("model-a"), after: leaves("model-b"),
    });

    await service.save("app", "desk", { launchOverride: null });

    // The binding has a writer and a reader; the entry has a writer and a member the update added.
    expect(reached()).toEqual([["t1", ["/writer", "/added"]]]);
  });

  it.each([
    ["the launch stays as it was (only the folder changed)", { after: launch(leaf("model-a")) }],
    ["there is no launch that could be used after it", { after: null }],
  ])("reaches nothing when %s", async (_case, input) => {
    const { service, continuation, bindingStore } = setup(input);

    const answer = await service.save("app", "writer", { launchOverride: null });

    expect(continuation.switchToSaved).not.toHaveBeenCalled();
    expect(bindingStore.listBindings).not.toHaveBeenCalled();
    expect(answer.conversationSwitches).toEqual({ switched: 0, notStarted: [], notSwitched: [] });
  });

  it("takes every conversation when the launch before can't be read", async () => {
    const { service, reached } = setup({ before: null, after: launch(leaf("model-a")) });

    await service.save("app", "writer", { launchOverride: null });

    expect(reached()).toEqual([["b1", [null]]]);
  });

  it("removes the override for Reset and switches the same way", async () => {
    const { service, configurationService, reached } = setup();

    await service.save("app", "writer", null);

    expect(configurationService.removeOverride).toHaveBeenCalledWith("app", "writer");
    expect(configurationService.upsertOverride).not.toHaveBeenCalled();
    expect(reached()).toEqual([["b1", [null]]]);
  });

  it("counts each conversation once: not switched, then not started, then switched, unchanged not at all, by reason", async () => {
    const refused = (reason: string): SavedLaunchOutcome => ({ kind: "refused", reason });
    const down: SavedLaunchOutcome = { kind: "switched", notStarted: "claude is not installed" };
    const already: SavedLaunchOutcome = { kind: "already" };
    const { service } = setup({
      bindings: ["b1", "b2", "b3", "b4", "b5", "b6", "b7", "b8"].map((bindingId) => agentBinding(bindingId)),
      outcomes: {
        b1: [SWITCHED, already],
        b2: [down, refused("can't run now")],
        b3: [refused("can't run now")],
        b4: [refused("not signed in")],
        b5: [already],
        b6: [down, SWITCHED],
        b7: [down],
        b8: [],
      },
    });

    const { conversationSwitches } = await service.save("app", "writer", { launchOverride: null });

    expect(conversationSwitches).toEqual({
      switched: 1,
      notStarted: [{ count: 2, reason: "claude is not installed" }],
      notSwitched: [{ count: 2, reason: "can't run now" }, { count: 1, reason: "not signed in" }],
    });
  });

  it("does not fail the Save when a switch fails", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const { service, continuation } = setup({ bindings: [agentBinding("b1"), agentBinding("b2")] });
    continuation.switchToSaved.mockRejectedValueOnce(new Error("the queue is closed"));

    const { conversationSwitches } = await service.save("app", "writer", { launchOverride: null });

    expect(conversationSwitches).toEqual({ switched: 1, notStarted: [], notSwitched: [{ count: 1, reason: "the queue is closed" }] });
    warn.mockRestore();
  });

  it("switches at most four conversations at once", async () => {
    const { service, continuation } = setup({ bindings: Array.from({ length: 7 }, (_, index) => agentBinding(`b${index}`)) });
    let running = 0;
    let most = 0;
    continuation.switchToSaved.mockImplementation(async () => {
      most = Math.max(most, running += 1);
      await new Promise((resolve) => setImmediate(resolve));
      running -= 1;
      return [SWITCHED];
    });

    const { conversationSwitches } = await service.save("app", "writer", { launchOverride: null });

    expect(most).toBe(4);
    expect(conversationSwitches.switched).toBe(7);
  });
});

describe("ApplicationLaunchSaveService: a model picked in a chat (autobyteus-98)", () => {
  const pick = { runtimeKind: "autobyteus", llmModelIdentifier: "model-b", llmConfig: null };
  const picked = { bindingId: "b1", memberAddress: null };

  it("saves the pick for the agent, keeps the rest of its choice, and reaches its conversations, the picked one too", async () => {
    const saved = { kind: "AGENT", llmModelIdentifier: "model-a", workspaceRootPath: "/kept" };
    const { service, configurationService, reached } = setup({
      bindings: [agentBinding("b1"), agentBinding("b2")],
      slots: [slotView(agentRef, launch(leaf("model-a")), saved)],
    });

    await service.savePick("app", picked, pick);

    // A pick's save asks nothing of the models.
    expect(configurationService.upsertOverride.mock.calls[0]).toEqual(["app", "writer", {
      launchOverride: { kind: "AGENT", workspaceRootPath: "/kept", runtimeKind: "autobyteus", llmModelIdentifier: "model-b", llmConfig: null },
    }, { requireUsableModels: false }]);
    // The picked one is on the pick already, unless an earlier Save reached it meanwhile.
    await vi.waitFor(() => expect(reached()).toEqual([["b1", [null]], ["b2", [null]]]));
  });

  it("saves a Team member's pick for that member only", async () => {
    const saved = { kind: "AGENT_TEAM", defaults: { workspaceRootPath: "/kept" }, memberProfiles: [
      { memberAddress: "/writer", displayName: "writer", agentDefinitionId: "def-/writer", llmModelIdentifier: "model-a" },
      { memberAddress: "/reader", displayName: "reader", agentDefinitionId: "def-/reader", llmModelIdentifier: "model-c" },
    ] };
    const { service, configurationService, reached } = setup({
      bindings: [teamBinding("t1"), teamBinding("t2")], slotRef: teamRef,
      before: launch(leaf("model-a", "/writer"), leaf("model-c", "/reader")),
      after: launch(leaf("model-b", "/writer"), leaf("model-c", "/reader")),
      slots: [slotView(teamRef, launch(leaf("model-a", "/writer"), leaf("model-c", "/reader")), saved)],
    });

    await service.savePick("app", { bindingId: "t1", memberAddress: "/writer" }, pick);

    expect(configurationService.upsertOverride.mock.calls[0]![2]).toEqual({ launchOverride: {
      kind: "AGENT_TEAM", defaults: { workspaceRootPath: "/kept" }, memberProfiles: [
        saved.memberProfiles[1],
        { memberAddress: "/writer", displayName: "writer", agentDefinitionId: "def-/writer",
          runtimeKind: "autobyteus", llmModelIdentifier: "model-b", llmConfig: null },
      ],
    } });
    await vi.waitFor(() => expect(reached()).toEqual([["t1", ["/writer"]], ["t2", ["/writer"]]]));
  });

  it("resolves when the Save is stored, not when the conversations have switched", async () => {
    const { service, continuation } = setup({ slots: [slotView(agentRef, launch(leaf("model-a")))] });
    let release!: () => void;
    continuation.switchToSaved.mockImplementationOnce(() => new Promise((resolve) => { release = () => resolve([]); }));

    await service.savePick("app", picked, pick);

    await vi.waitFor(() => expect(continuation.switchToSaved).toHaveBeenCalledTimes(1));
    release();
  });

  it.each([
    ["Configure shows it already", [slotView(agentRef, launch(leaf("model-b")))]],
    ["no entry runs that agent", [slotView(teamRef, launch(leaf("model-a")))]],
    ["the entry has no launch", [slotView(agentRef, null)]],
  ])("writes nothing when %s", async (_case, slots) => {
    const { service, configurationService } = setup({ slots });

    await service.savePick("app", picked, pick);

    expect(configurationService.upsertOverride).not.toHaveBeenCalled();
  });

  it("leaves a saved choice that can't be read as it is", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const { service, configurationService } = setup({ slots: [slotView(agentRef, null, { kind: "AGENT_TEAM" }, "INVALID")] });

    await service.savePick("app", picked, pick);

    expect(configurationService.upsertOverride).not.toHaveBeenCalled();
    expect(warn).toHaveBeenCalledWith("A picked model is not saved: the saved choice of 'writer' is invalid.");
    warn.mockRestore();
  });

  it("never fails the pick: a Save that is refused is logged", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const { service, configurationService } = setup({ slots: [slotView(agentRef, launch(leaf("model-a")))] });
    configurationService.upsertOverride.mockRejectedValueOnce(new Error("that model is not offered"));

    await expect(service.savePick("app", picked, pick)).resolves.toBeUndefined();

    expect(warn).toHaveBeenCalledWith("A picked model could not be saved for binding 'b1': that model is not offered");
    warn.mockRestore();
  });
});
