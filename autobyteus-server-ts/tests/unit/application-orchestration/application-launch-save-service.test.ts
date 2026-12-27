import { describe, expect, it, vi } from "vitest";
import type { ConversationSwitch } from "../../../src/application-orchestration/domain/conversation-switch.js";
import { ApplicationLaunchSaveService } from "../../../src/application-orchestration/services/application-launch-save-service.js";
import type { WaitingSwitchOutcome } from "../../../src/application-orchestration/services/application-waiting-switches.js";
import type { ApplicationLaunchChange } from "../../../src/application-platform/launch-configuration/application-launch-configuration-service.js";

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

const setup = (input: {
  bindings?: unknown[];
  slotRef?: unknown;
  before?: unknown;
  after?: unknown;
  slots?: unknown[];
  outcomes?: Record<string, WaitingSwitchOutcome[]>;
} = {}) => {
  const written: ConversationSwitch[][] = [];
  const write = (switchesOf: (change: ApplicationLaunchChange) => readonly ConversationSwitch[]) => {
    const switches = switchesOf({
      slot: { slotKey: "writer", defaultExecutionResourceRef: input.slotRef ?? agentRef },
      before: input.before === undefined ? launch(leaf("model-a")) : input.before,
      after: input.after ?? launch(leaf("model-b")),
    } as never);
    written.push([...switches]);
    return { view: { marker: "view" }, reachedBindingIds: [...new Set(switches.map((item) => item.bindingId))] };
  };
  const configurationService = {
    getApplicationLaunchConfigurationView: vi.fn(async () => ({ slots: input.slots ?? [] })),
    upsertOverride: vi.fn(async (_app: string, _slot: string, _change: unknown, _modelCheck: unknown,
      switchesOf: Parameters<typeof write>[0]) => write(switchesOf)),
    removeOverride: vi.fn(async (_app: string, _slot: string, switchesOf: Parameters<typeof write>[0]) => write(switchesOf)),
  };
  const bindings = (input.bindings ?? [agentBinding("b1")]) as Array<{ bindingId: string }>;
  const bindingStore = {
    listBindings: vi.fn(async () => bindings),
    getBinding: vi.fn(async (_app: string, bindingId: string) => bindings.find((binding) => binding.bindingId === bindingId) ?? null),
  };
  const continuation = {
    applyWaitingSwitches: vi.fn(async (_app: string, bindingId: string): Promise<WaitingSwitchOutcome[]> =>
      input.outcomes?.[bindingId] ?? [{ kind: "switched" }]),
  };
  const service = new ApplicationLaunchSaveService({
    configurationService: configurationService as never, bindingStore: bindingStore as never, continuation,
  });
  return { service, configurationService, bindingStore, continuation, written };
};

const conversations = (switches: readonly ConversationSwitch[] | undefined) =>
  (switches ?? []).map((item) => `${item.bindingId}${item.memberAddress}:${item.llmModelIdentifier}`);

describe("ApplicationLaunchSaveService: Save and Reset (autobyteus-98)", () => {
  it("writes a switch for every conversation of that agent, the ones at rest included, and switches them", async () => {
    const { service, written, continuation, configurationService } = setup({ bindings: [
      agentBinding("b1"), agentBinding("b2", "TERMINATED"), agentBinding("b3", "FAILED"),
      agentBinding("b4", "ORPHANED"), agentBinding("other", "ATTACHED", { source: "bundle", kind: "AGENT", localId: "another" }),
    ] });

    const answer = await service.save("app", "writer", { launchOverride: null });

    expect(conversations(written[0])).toEqual(["b1:model-b", "b2:model-b", "b3:model-b"]);
    expect(continuation.applyWaitingSwitches.mock.calls.map(([, bindingId]) => bindingId)).toEqual(["b1", "b2", "b3"]);
    expect(answer).toEqual({ marker: "view", conversationSwitches: { switched: 3, waiting: 0, notSwitched: [] } });
    // Configure's own Save keeps its check of the models.
    expect(configurationService.upsertOverride.mock.calls[0]![3]).toEqual({ requireUsableModels: true });
  });

  it("switches only the Team members whose runtime, model or settings changed", async () => {
    const { service, written } = setup({
      bindings: [teamBinding("t1")], slotRef: teamRef,
      before: launch(leaf("model-a", "/writer", null), leaf("model-a", "/reader")),
      after: launch(leaf("model-a", "/writer", { effort: "high" }), leaf("model-a", "/reader", {})),
    });

    await service.save("app", "desk", { launchOverride: null });

    // No settings and empty settings are the same: the reader is not switched.
    expect(conversations(written[0])).toEqual(["t1/writer:model-a"]);
    expect(written[0]![0]).toMatchObject({ llmConfig: { effort: "high" } });
  });

  it("writes a switch for each changed leaf of the entry, whatever members a binding has now, naming the leaf's agent", async () => {
    const leaves = (model: string) => launch(leaf(model, "/writer"), leaf(model, "/added"));
    const { service, written } = setup({
      bindings: [teamBinding("t1")], slotRef: teamRef, before: leaves("model-a"), after: leaves("model-b"),
    });

    await service.save("app", "desk", { launchOverride: null });

    // The binding has a writer and a reader; the entry has a writer and a member the update added.
    expect(written[0]!.map((item) => [item.memberAddress, item.agentDefinitionId]))
      .toEqual([["/writer", "def-/writer"], ["/added", "def-/added"]]);
  });

  it("names the agent of an agent's binding too", async () => {
    const { service, written } = setup();

    await service.save("app", "writer", { launchOverride: null });

    expect(written[0]).toMatchObject([{ bindingId: "b1", memberAddress: "", agentDefinitionId: "def-writer" }]);
  });

  it("writes nothing when the launch stays as it was (only the folder changed)", async () => {
    const { service, written, continuation } = setup({ after: launch(leaf("model-a")) });

    const answer = await service.save("app", "writer", { launchOverride: null });

    expect(written[0]).toEqual([]);
    expect(continuation.applyWaitingSwitches).not.toHaveBeenCalled();
    expect(answer.conversationSwitches).toEqual({ switched: 0, waiting: 0, notSwitched: [] });
  });

  it("takes every conversation when the launch before can't be read", async () => {
    const { service, written } = setup({ before: null, after: launch(leaf("model-a")) });

    await service.save("app", "writer", { launchOverride: null });

    expect(conversations(written[0])).toEqual(["b1:model-a"]);
  });

  it("removes the override for Reset and switches the same way", async () => {
    const { service, configurationService, written } = setup();

    await service.save("app", "writer", null);

    expect(configurationService.removeOverride).toHaveBeenCalledWith("app", "writer", expect.any(Function));
    expect(configurationService.upsertOverride).not.toHaveBeenCalled();
    expect(conversations(written[0])).toEqual(["b1:model-b"]);
  });

  it("counts each conversation once: not switched before waiting before switched, unchanged not at all, by reason", async () => {
    const refused = (reason: string): WaitingSwitchOutcome => ({ kind: "refused", reason });
    const { service } = setup({
      bindings: ["b1", "b2", "b3", "b4", "b5", "b6", "b7", "b8"].map((bindingId) => agentBinding(bindingId)),
      outcomes: {
        b1: [{ kind: "switched" }, { kind: "already" }],
        b2: [{ kind: "switched" }, { kind: "waiting", on: "not_quiet" }],
        b3: [{ kind: "waiting", on: "background_work" }, refused("can't run now")],
        b4: [refused("can't run now")],
        b5: [refused("not signed in")],
        b6: [{ kind: "already" }],
        // An agent that joins an ended conversation with its restore counts as switched, as a stopped one does.
        b7: [{ kind: "joins" }, { kind: "already" }],
        b8: [{ kind: "joins" }, { kind: "waiting", on: "not_quiet" }],
      },
    });

    const { conversationSwitches } = await service.save("app", "writer", { launchOverride: null });

    expect(conversationSwitches).toEqual({
      switched: 2, waiting: 2, notSwitched: [{ count: 2, reason: "can't run now" }, { count: 1, reason: "not signed in" }],
    });
  });

  it("does not fail the Save when a switch fails", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const { service, continuation } = setup({ bindings: [agentBinding("b1"), agentBinding("b2")] });
    continuation.applyWaitingSwitches.mockRejectedValueOnce(new Error("the queue is closed"));

    const { conversationSwitches } = await service.save("app", "writer", { launchOverride: null });

    expect(conversationSwitches).toEqual({ switched: 1, waiting: 0, notSwitched: [{ count: 1, reason: "the queue is closed" }] });
    warn.mockRestore();
  });

  it("switches at most four conversations at once", async () => {
    const { service, continuation } = setup({ bindings: Array.from({ length: 7 }, (_, index) => agentBinding(`b${index}`)) });
    let running = 0;
    let most = 0;
    continuation.applyWaitingSwitches.mockImplementation(async () => {
      most = Math.max(most, running += 1);
      await new Promise((resolve) => setImmediate(resolve));
      running -= 1;
      return [{ kind: "switched" }];
    });

    const { conversationSwitches } = await service.save("app", "writer", { launchOverride: null });

    expect(most).toBe(4);
    expect(conversationSwitches.switched).toBe(7);
  });
});

describe("ApplicationLaunchSaveService: a model picked in a chat (autobyteus-98)", () => {
  const pick = { runtimeKind: "autobyteus", llmModelIdentifier: "model-b", llmConfig: null };
  const picked = { bindingId: "b1", memberAddress: null };

  it("saves the pick for the agent, keeps the rest of its choice, and switches the other conversations only", async () => {
    const saved = { kind: "AGENT", llmModelIdentifier: "model-a", workspaceRootPath: "/kept" };
    const { service, configurationService, written, continuation } = setup({
      bindings: [agentBinding("b1"), agentBinding("b2")],
      slots: [slotView(agentRef, launch(leaf("model-a")), saved)],
    });

    await service.savePick("app", picked, pick);

    // A pick's save asks nothing of the models.
    expect(configurationService.upsertOverride.mock.calls[0]!.slice(0, 4)).toEqual(["app", "writer", {
      launchOverride: { kind: "AGENT", workspaceRootPath: "/kept", runtimeKind: "autobyteus", llmModelIdentifier: "model-b", llmConfig: null },
    }, { requireUsableModels: false }]);
    expect(conversations(written[0])).toEqual(["b2:model-b"]);
    await vi.waitFor(() => expect(continuation.applyWaitingSwitches).toHaveBeenCalledWith("app", "b2"));
  });

  it("saves a Team member's pick for that member only", async () => {
    const saved = { kind: "AGENT_TEAM", defaults: { workspaceRootPath: "/kept" }, memberProfiles: [
      { memberAddress: "/writer", displayName: "writer", agentDefinitionId: "def-/writer", llmModelIdentifier: "model-a" },
      { memberAddress: "/reader", displayName: "reader", agentDefinitionId: "def-/reader", llmModelIdentifier: "model-c" },
    ] };
    const { service, configurationService, written } = setup({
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
    expect(conversations(written[0])).toEqual(["t2/writer:model-b"]);
  });

  it("resolves when the Save is stored, not when the other conversations have switched", async () => {
    const { service, continuation } = setup({
      bindings: [agentBinding("b1"), agentBinding("b2")], slots: [slotView(agentRef, launch(leaf("model-a")))],
    });
    let release!: () => void;
    continuation.applyWaitingSwitches.mockImplementationOnce(() => new Promise((resolve) => { release = () => resolve([]); }));

    await service.savePick("app", picked, pick);

    expect(continuation.applyWaitingSwitches).toHaveBeenCalledTimes(1);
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
