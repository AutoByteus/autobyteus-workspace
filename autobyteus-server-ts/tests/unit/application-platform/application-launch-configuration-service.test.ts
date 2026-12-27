import type {
  ApplicationExecutionResourceSlotDeclaration,
  ApplicationExecutionResourceSummary,
  ApplicationResolvedResourceLaunchBaseline,
} from "@autobyteus/application-sdk-contracts";
import { CurrentModelSelectionRequiredError } from "autobyteus-ts/llm/index.js";
import { buildOpenAICompatibleEndpointModelIdentifier } from "autobyteus-ts/llm/openai-compatible-endpoint-model.js";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  ApplicationLaunchConfigurationService,
} from "../../../src/application-platform/launch-configuration/application-launch-configuration-service.js";
import {
  ApplicationLaunchConfigurationError,
} from "../../../src/application-platform/launch-configuration/application-launch-configuration-diagnostics.js";
import {
  ApplicationCurrentModelSelectionPolicy,
} from "../../../src/application-platform/launch-configuration/application-current-model-selection-policy.js";
import type { ApplicationLaunchChange } from "../../../src/application-platform/launch-configuration/application-launch-configuration-service.js";
import type { ConversationSwitch } from "../../../src/application-orchestration/domain/conversation-switch.js";
import type {
  ApplicationLaunchOverrideWrite,
  StoredApplicationLaunchOverride,
} from "../../../src/application-orchestration/stores/application-launch-override-store.js";

const applicationId = "brief-app";
const packageRef = { source: "bundle", kind: "AGENT_TEAM", localId: "brief-team" } as const;

const slot: ApplicationExecutionResourceSlotDeclaration = {
  slotKey: "draftingTeam",
  defaultExecutionResourceRef: packageRef,
};

const teamResource: ApplicationExecutionResourceSummary = {
  source: "bundle",
  kind: "AGENT_TEAM",
  localId: "brief-team",
  definitionId: "package-team-definition",
  name: "Brief Studio Team",
  applicationId,
};

type LeafSpec = { memberAddress: string; agentDefinitionId: string; runtimeKind?: string; llmModelIdentifier?: string };

const DEFAULT_LEAVES: LeafSpec[] = [
  { memberAddress: "/researcher", agentDefinitionId: "package-researcher" },
  { memberAddress: "/writer", agentDefinitionId: "package-writer" },
];

const buildBaseline = (leaves: LeafSpec[] = DEFAULT_LEAVES): ApplicationResolvedResourceLaunchBaseline => ({
  slotKey: slot.slotKey,
  executionResourceRef: structuredClone(packageRef),
  resourceDefinitionId: teamResource.definitionId,
  resourceKind: "AGENT_TEAM",
  teamScopes: [],
  leaves: leaves.map((spec) => ({
    memberAddress: spec.memberAddress,
    displayName: spec.memberAddress.slice(1),
    agentDefinitionId: spec.agentDefinitionId,
    runtimeKind: spec.runtimeKind ?? "codex_app_server",
    llmModelIdentifier: spec.llmModelIdentifier ?? "gpt-5.6-luna",
    llmConfig: { reasoning_effort: "high" },
    provenance: {
      runtimeKind: { kind: "PACKAGE_AGENT_DEFAULT", agentDefinitionId: spec.agentDefinitionId },
      llmModelIdentifier: { kind: "PACKAGE_AGENT_DEFAULT", agentDefinitionId: spec.agentDefinitionId },
      llmConfig: { kind: "PACKAGE_AGENT_DEFAULT", agentDefinitionId: spec.agentDefinitionId },
    },
  })),
});

const storedRow = (launchOverride: unknown): StoredApplicationLaunchOverride => ({
  slotKey: slot.slotKey,
  launchOverride: launchOverride === null
    ? { state: "absent" }
    : { state: "parsed", value: structuredClone(launchOverride) },
  legacyLaunchDefaults: { state: "absent" },
  updatedAt: "2026-12-01T10:00:00.000Z",
});

/** What Configure's Save asks of the models. */
const CONFIGURE = { requireUsableModels: true };

const createHarness = (input: {
  slots?: ApplicationExecutionResourceSlotDeclaration[];
  resolve?: (ref: ApplicationExecutionResourceSlotDeclaration["defaultExecutionResourceRef"]) => ApplicationExecutionResourceSummary;
  buildBaseline?: (slot: ApplicationExecutionResourceSlotDeclaration) => ApplicationResolvedResourceLaunchBaseline;
  validate?: (slotKey: string) => unknown[];
  initialStored?: StoredApplicationLaunchOverride | null;
  ensureAutoByteusModelAvailable?: (modelIdentifier: string) => Promise<void>;
  requireCurrentAutoByteusModelIdentifier?: (modelIdentifier: string) => Promise<void>;
} = {}) => {
  let stored = input.initialStored ? structuredClone(input.initialStored) : null;
  const listOverrides = vi.fn(async () => stored ? [structuredClone(stored)] : []);
  const upsertOverride = vi.fn(async (_applicationId: string, next: ApplicationLaunchOverrideWrite) => {
    stored = storedRow(next.launchOverride);
    stored.updatedAt = next.updatedAt;
    return structuredClone(stored);
  });
  const removeOverride = vi.fn(async () => {
    stored = null;
  });
  const getOverride = vi.fn(async () => stored ? structuredClone(stored) : null);
  const resolveExecutionResource = vi.fn(async (_applicationId: string, ref: typeof packageRef) =>
    input.resolve ? input.resolve(ref) : structuredClone(teamResource));
  const build = vi.fn(async (request: {
    slot: ApplicationExecutionResourceSlotDeclaration;
    resource: ApplicationExecutionResourceSummary;
  }) => input.buildBaseline ? input.buildBaseline(request.slot) : buildBaseline());
  const validate = vi.fn(async (configuration: { slotKey: string }) =>
    input.validate ? input.validate(configuration.slotKey) : []);
  const requireCurrentAutoByteusModelIdentifier = vi.fn(
    input.requireCurrentAutoByteusModelIdentifier ?? (async () => undefined),
  );
  const ensureAutoByteusModelAvailable = vi.fn(input.ensureAutoByteusModelAvailable ?? (async () => undefined));
  const service = new ApplicationLaunchConfigurationService({
    applicationBundleService: {
      getApplicationById: vi.fn(async () => ({ id: applicationId, executionResourceSlots: input.slots ?? [slot] })),
    } as never,
    overrideStore: { listOverrides, getOverride, upsertOverride, removeOverride } as never,
    executionResourceResolver: { resolveExecutionResource } as never,
    baselineBuilder: { build } as never,
    hostCapabilityValidator: { validate } as never,
    currentModelSelectionPolicy: new ApplicationCurrentModelSelectionPolicy({
      ensureAutoByteusModelAvailable,
      requireCurrentAutoByteusModelIdentifier,
    }),
    resolveWorkspaceRootPath: () => "/runtime/brief-app",
  });
  return {
    service,
    build,
    resolveExecutionResource,
    validate,
    upsertOverride,
    removeOverride,
    ensureAutoByteusModelAvailable,
    getStored: () => stored ? structuredClone(stored) : null,
  };
};

const identity = (spec: LeafSpec) => ({
  memberAddress: spec.memberAddress,
  displayName: spec.memberAddress.slice(1),
  agentDefinitionId: spec.agentDefinitionId,
});

describe("ApplicationLaunchConfigurationService (the application's own agent or team)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("names each entry by its agent's or team's own name and resolves its resource once for the builder", async () => {
    const harness = createHarness();

    const view = await harness.service.getApplicationLaunchConfigurationView(applicationId);

    expect(view.readiness).toEqual({ status: "RUNNABLE", issues: [] });
    const row = view.slots[0]!;
    expect(row.slot).toEqual(slot);
    expect(row.resourceName).toBe("Brief Studio Team");
    expect(row).not.toHaveProperty("selectedResourceBaseline");
    expect(row.packageBaseline).toEqual(buildBaseline());
    expect(row.savedOverride).toBeNull();
    expect(row.savedOverrideState).toBe("ABSENT");
    expect(row.effectiveConfiguration?.executionResourceRef).toEqual(packageRef);
    expect(row.effectiveConfiguration?.leaves).toEqual([
      expect.objectContaining({
        memberAddress: "/researcher",
        runtimeKind: "codex_app_server",
        llmModelIdentifier: "gpt-5.6-luna",
        workspaceRootPath: "/runtime/brief-app",
        provenance: expect.objectContaining({
          runtimeKind: { kind: "PACKAGE_AGENT_DEFAULT", agentDefinitionId: "package-researcher" },
          workspaceRootPath: "APPLICATION_RUNTIME",
        }),
      }),
      expect.objectContaining({ memberAddress: "/writer" }),
    ]);
    expect(harness.resolveExecutionResource).toHaveBeenCalledOnce();
    expect(harness.resolveExecutionResource).toHaveBeenCalledWith(applicationId, packageRef);
    expect(harness.build).toHaveBeenCalledWith({ slot, resource: teamResource });
    expect(harness.validate).toHaveBeenCalledWith(row.effectiveConfiguration);
  });

  it("reports an agent or team that cannot be resolved as PACKAGE_RESOURCE_UNAVAILABLE, named by its localId", async () => {
    const harness = createHarness({
      resolve: () => {
        throw new Error("Execution resource 'brief-team' is not available to 'brief-app'.");
      },
    });

    const view = await harness.service.getApplicationLaunchConfigurationView(applicationId);

    expect(harness.build).not.toHaveBeenCalled();
    expect(view.slots[0]).toMatchObject({
      resourceName: "brief-team",
      packageBaseline: null,
      effectiveConfiguration: null,
      issues: [{
        scope: "PACKAGE",
        code: "PACKAGE_RESOURCE_UNAVAILABLE",
        slotKey: slot.slotKey,
        message: "Execution resource 'brief-team' is not available to 'brief-app'.",
      }],
    });
    expect(view.readiness.status).toBe("INVALID_PACKAGE");
  });

  it("counts every entry toward readiness: one entry missing a host requirement keeps the app from running", async () => {
    const agentSlot: ApplicationExecutionResourceSlotDeclaration = {
      slotKey: "reviewer",
      defaultExecutionResourceRef: { source: "bundle", kind: "AGENT", localId: "reviewer" },
    };
    const harness = createHarness({
      slots: [slot, agentSlot],
      buildBaseline: (current) => current.slotKey === "reviewer"
        ? { ...buildBaseline([{ memberAddress: "/reviewer", agentDefinitionId: "reviewer" }]), slotKey: "reviewer" }
        : buildBaseline(),
      validate: (slotKey) => slotKey === "reviewer"
        ? [{ severity: "blocking", scope: "HOST_CAPABILITY", code: "RUNTIME_UNAVAILABLE", slotKey, message: "No runtime." }]
        : [],
    });

    const view = await harness.service.getApplicationLaunchConfigurationView(applicationId);

    expect(view.readiness).toEqual({
      status: "HOST_REQUIREMENT_MISSING",
      issues: [expect.objectContaining({ slotKey: "reviewer", code: "RUNTIME_UNAVAILABLE" })],
    });
    await expect(harness.service.requireRunnableConfiguration(applicationId, slot.slotKey))
      .rejects.toBeInstanceOf(ApplicationLaunchConfigurationError);
  });

  // autobyteus-732 (SR-009, record L): the view names the app's default folder, also while a custom one is saved.
  it("names the app's default folder in every view, whether or not a custom folder is saved", async () => {
    const harness = createHarness();
    expect((await harness.service.getApplicationLaunchConfigurationView(applicationId)).defaultWorkspaceRootPath)
      .toBe("/runtime/brief-app");

    const { view: saved } = await harness.service.upsertOverride(applicationId, slot.slotKey, {
      launchOverride: { kind: "AGENT_TEAM", defaults: { workspaceRootPath: "/home/me/briefs" }, memberProfiles: [] },
    }, CONFIGURE);
    expect(saved.slots[0]!.effectiveConfiguration?.leaves[0]).toMatchObject({
      workspaceRootPath: "/home/me/briefs",
      provenance: expect.objectContaining({ workspaceRootPath: "HOST_OVERRIDE" }),
    });
    expect(saved.defaultWorkspaceRootPath).toBe("/runtime/brief-app");
  });

  it("saves {launchOverride} with every field accepted, writes no resource choice, and re-inherits a cleared field", async () => {
    const harness = createHarness();

    const { view: firstView } = await harness.service.upsertOverride(applicationId, slot.slotKey, {
      launchOverride: {
        kind: "AGENT_TEAM",
        defaults: {
          runtimeKind: "claude_agent_sdk",
          llmModelIdentifier: "claude-sonnet",
          llmConfig: { thinking_enabled: true },
        },
        memberProfiles: [{ ...identity(DEFAULT_LEAVES[1]!), llmModelIdentifier: "host-writer-model" }],
      },
    }, CONFIGURE);

    expect(harness.upsertOverride).toHaveBeenCalledWith(applicationId, {
      slotKey: slot.slotKey,
      launchOverride: expect.objectContaining({ kind: "AGENT_TEAM" }),
      updatedAt: expect.any(String),
    }, []);
    const firstRow = firstView.slots[0]!;
    expect(firstRow.savedOverride).toEqual({
      slotKey: slot.slotKey,
      launchOverride: {
        kind: "AGENT_TEAM",
        defaults: {
          runtimeKind: "claude_agent_sdk",
          llmModelIdentifier: "claude-sonnet",
          llmConfig: { thinking_enabled: true },
        },
        memberProfiles: [{ ...identity(DEFAULT_LEAVES[1]!), llmModelIdentifier: "host-writer-model" }],
      },
    });
    expect(firstRow.effectiveConfiguration?.leaves).toEqual([
      expect.objectContaining({
        memberAddress: "/researcher",
        runtimeKind: "claude_agent_sdk",
        llmModelIdentifier: "claude-sonnet",
        llmConfig: { thinking_enabled: true },
      }),
      expect.objectContaining({
        memberAddress: "/writer",
        llmModelIdentifier: "host-writer-model",
        provenance: expect.objectContaining({
          llmModelIdentifier: { kind: "HOST_MEMBER_OVERRIDE", memberAddress: "/writer" },
        }),
      }),
    ]);

    const { view: clearedView } = await harness.service.upsertOverride(applicationId, slot.slotKey, {
      launchOverride: { kind: "AGENT_TEAM", defaults: null, memberProfiles: [] },
    }, CONFIGURE);
    const clearedWriter = clearedView.slots[0]!.effectiveConfiguration!.leaves[1]!;
    expect(clearedWriter.llmModelIdentifier).toBe("gpt-5.6-luna");
    expect(clearedWriter.provenance.llmModelIdentifier).toEqual({
      kind: "PACKAGE_AGENT_DEFAULT",
      agentDefinitionId: "package-writer",
    });
  });

  it("AC-017: saved member settings follow a changed team (kept, dropped, new members follow), with no issue", async () => {
    const savedOverride = {
      kind: "AGENT_TEAM",
      defaults: null,
      memberProfiles: [
        { ...identity({ memberAddress: "/a", agentDefinitionId: "agent-a" }), llmModelIdentifier: "model-a" },
        { ...identity({ memberAddress: "/b", agentDefinitionId: "agent-b" }), llmModelIdentifier: "model-b" },
        { ...identity({ memberAddress: "/d", agentDefinitionId: "agent-d" }), llmModelIdentifier: "model-d" },
      ],
    };
    // The team now has /a (same agent), /c (new) and /d with another agent; /b is gone.
    const harness = createHarness({
      initialStored: storedRow(savedOverride),
      buildBaseline: () => buildBaseline([
        { memberAddress: "/a", agentDefinitionId: "agent-a" },
        { memberAddress: "/c", agentDefinitionId: "agent-c" },
        { memberAddress: "/d", agentDefinitionId: "agent-d-v2" },
      ]),
    });

    const row = (await harness.service.getApplicationLaunchConfigurationView(applicationId)).slots[0]!;

    expect(row.savedOverrideState).toBe("VALID");
    expect(row.issues).toEqual([]);
    expect(row.savedOverride?.launchOverride).toEqual({
      kind: "AGENT_TEAM",
      defaults: null,
      memberProfiles: [{ ...identity({ memberAddress: "/a", agentDefinitionId: "agent-a" }), llmModelIdentifier: "model-a" }],
    });
    expect(row.effectiveConfiguration?.leaves.map((leaf) => [leaf.memberAddress, leaf.llmModelIdentifier])).toEqual([
      ["/a", "model-a"],
      ["/c", "gpt-5.6-luna"],
      ["/d", "gpt-5.6-luna"],
    ]);
    // Nothing is rewritten on read; the next Save writes the current shape.
    expect(harness.upsertOverride).not.toHaveBeenCalled();
  });

  it("AC-016: a row saved for another (shared) team runs the app's own team, keeping team values and matching members", async () => {
    // The store no longer reads `resource_ref_json`; the profile alone is evaluated against the app's own team.
    const harness = createHarness({
      initialStored: storedRow({
        kind: "AGENT_TEAM",
        defaults: { llmModelIdentifier: "m1" },
        memberProfiles: [
          { ...identity({ memberAddress: "/x", agentDefinitionId: "shared-x" }), llmModelIdentifier: "mx" },
          { ...identity(DEFAULT_LEAVES[0]!), llmModelIdentifier: "model-r" },
        ],
      }),
    });

    const view = await harness.service.getApplicationLaunchConfigurationView(applicationId);
    const row = view.slots[0]!;

    expect(view.readiness.status).toBe("RUNNABLE");
    expect(row.savedOverride?.launchOverride).toEqual({
      kind: "AGENT_TEAM",
      defaults: { llmModelIdentifier: "m1" },
      memberProfiles: [{ ...identity(DEFAULT_LEAVES[0]!), llmModelIdentifier: "model-r" }],
    });
    expect(row.effectiveConfiguration?.executionResourceRef).toEqual(packageRef);
    expect(row.effectiveConfiguration?.leaves.map((leaf) => [leaf.memberAddress, leaf.llmModelIdentifier])).toEqual([
      ["/researcher", "model-r"],
      ["/writer", "m1"],
    ]);
  });

  it("still refuses duplicate member addresses as SAVED_OVERRIDE_MALFORMED", async () => {
    const harness = createHarness({
      initialStored: storedRow({
        kind: "AGENT_TEAM",
        defaults: null,
        memberProfiles: [identity(DEFAULT_LEAVES[0]!), identity(DEFAULT_LEAVES[0]!)],
      }),
    });

    const row = (await harness.service.getApplicationLaunchConfigurationView(applicationId)).slots[0]!;

    expect(row.savedOverrideState).toBe("INVALID");
    expect(row.effectiveConfiguration).toBeNull();
    expect(row.issues).toEqual([expect.objectContaining({ scope: "HOST_OVERRIDE", code: "SAVED_OVERRIDE_MALFORMED" })]);
    expect(row.savedOverride?.launchOverride).toEqual(expect.objectContaining({ kind: "AGENT_TEAM" }));

    const { view: reset } = await harness.service.removeOverride(applicationId, slot.slotKey);
    expect(harness.removeOverride).toHaveBeenCalledWith(applicationId, slot.slotKey, []);
    expect(reset.readiness).toEqual({ status: "RUNNABLE", issues: [] });
    expect(reset.slots[0]).toEqual(expect.objectContaining({
      savedOverride: null,
      savedOverrideState: "ABSENT",
      canResetToPackageDefaults: false,
    }));
  });

  it("refuses a Save while the app's own values cannot be built, without writing", async () => {
    const harness = createHarness({
      resolve: () => {
        throw new Error("Execution resource 'brief-team' is not available.");
      },
    });

    await expect(harness.service.upsertOverride(applicationId, slot.slotKey, {
      launchOverride: { kind: "AGENT_TEAM", defaults: { llmModelIdentifier: "m1" }, memberProfiles: [] },
    }, CONFIGURE)).rejects.toMatchObject({
      readiness: {
        status: "INVALID_PACKAGE",
        issues: [expect.objectContaining({ code: "PACKAGE_RESOURCE_UNAVAILABLE" })],
      },
    });
    expect(harness.upsertOverride).not.toHaveBeenCalled();
  });

  it("rejects a stale AutoByteus Save before writing the prior row", async () => {
    const harness = createHarness({
      initialStored: storedRow(null),
      requireCurrentAutoByteusModelIdentifier: async (modelIdentifier) => {
        if (modelIdentifier === "removed-model") throw new CurrentModelSelectionRequiredError(modelIdentifier);
      },
      buildBaseline: () => buildBaseline(DEFAULT_LEAVES.map((leaf) => ({
        ...leaf,
        runtimeKind: "autobyteus",
        llmModelIdentifier: "removed-model",
      }))),
    });
    const prior = harness.getStored();

    await expect(harness.service.upsertOverride(applicationId, slot.slotKey, { launchOverride: null }, CONFIGURE))
      .rejects.toMatchObject({
        readiness: {
          status: "HOST_REQUIREMENT_MISSING",
          issues: [
            expect.objectContaining({ code: "CURRENT_MODEL_SELECTION_REQUIRED", memberAddress: "/researcher" }),
            expect.objectContaining({ code: "CURRENT_MODEL_SELECTION_REQUIRED", memberAddress: "/writer" }),
          ],
        },
      });
    expect(harness.upsertOverride).not.toHaveBeenCalled();
    expect(harness.getStored()).toEqual(prior);
  });

  it("rejects a second dynamic leaf failure before writing the prior row", async () => {
    const identifierA = buildOpenAICompatibleEndpointModelIdentifier("provider-a", "model-a");
    const identifierB = buildOpenAICompatibleEndpointModelIdentifier("provider-b", "model-b");
    const harness = createHarness({
      initialStored: storedRow(null),
      ensureAutoByteusModelAvailable: async (modelIdentifier) => {
        if (modelIdentifier === identifierB) throw new Error("provider B unavailable");
      },
      buildBaseline: () => buildBaseline(DEFAULT_LEAVES.map((leaf, index) => ({
        ...leaf,
        runtimeKind: "autobyteus",
        llmModelIdentifier: index === 0 ? identifierA : identifierB,
      }))),
    });
    const prior = harness.getStored();

    await expect(harness.service.upsertOverride(applicationId, slot.slotKey, { launchOverride: null }, CONFIGURE))
      .rejects.toMatchObject({
        readiness: {
          status: "HOST_REQUIREMENT_MISSING",
          issues: [expect.objectContaining({ code: "MODEL_UNAVAILABLE", memberAddress: "/writer" })],
        },
      });
    expect(harness.ensureAutoByteusModelAvailable).toHaveBeenNthCalledWith(1, identifierA);
    expect(harness.ensureAutoByteusModelAvailable).toHaveBeenNthCalledWith(2, identifierB);
    expect(harness.upsertOverride).not.toHaveBeenCalled();
    expect(harness.getStored()).toEqual(prior);
  });

  it("saves without asking the models when told to, and still checks the entry, the package and the shape (a pick)", async () => {
    const off = buildOpenAICompatibleEndpointModelIdentifier("provider-a", "model-a");
    const serverOff = async () => { throw new Error("the model server is off"); };
    const onTheServer = () => buildBaseline(DEFAULT_LEAVES.map((leaf) => ({ ...leaf, runtimeKind: "autobyteus", llmModelIdentifier: off })));
    const harness = createHarness({ ensureAutoByteusModelAvailable: serverOff, buildBaseline: onTheServer });
    const noChange = { launchOverride: { kind: "AGENT_TEAM" as const, defaults: null, memberProfiles: [] } };

    await expect(harness.service.upsertOverride(applicationId, slot.slotKey, noChange, CONFIGURE))
      .rejects.toBeInstanceOf(ApplicationLaunchConfigurationError);
    await harness.service.upsertOverride(applicationId, slot.slotKey, noChange, { requireUsableModels: false });
    expect(harness.upsertOverride).toHaveBeenCalledTimes(1);
    expect(harness.ensureAutoByteusModelAvailable).toHaveBeenCalledTimes(DEFAULT_LEAVES.length);

    const PICK = { requireUsableModels: false };
    await expect(harness.service.upsertOverride(applicationId, "no-such-entry", noChange, PICK)).rejects.toThrow(/not declared/);
    await expect(harness.service.upsertOverride(applicationId, slot.slotKey,
      { launchOverride: { kind: "AGENT", llmModelIdentifier: "m1" } }, PICK)).rejects.toBeInstanceOf(ApplicationLaunchConfigurationError);
    const broken = createHarness({ resolve: () => { throw new Error("the package resource is gone"); } });
    await expect(broken.service.upsertOverride(applicationId, slot.slotKey, noChange, PICK))
      .rejects.toMatchObject({ readiness: { status: "INVALID_PACKAGE" } });
    expect(harness.upsertOverride).toHaveBeenCalledTimes(1);
    expect(broken.upsertOverride).not.toHaveBeenCalled();
  });

  describe("the waiting switches of a Save or Reset (autobyteus-98)", () => {
    const writerOn = (llmModelIdentifier: string) => ({ launchOverride: {
      kind: "AGENT_TEAM" as const, defaults: null, memberProfiles: [{ ...identity(DEFAULT_LEAVES[1]!), llmModelIdentifier }],
    } });
    const row: ConversationSwitch = {
      bindingId: "b1", memberAddress: "/writer", agentDefinitionId: "def-writer", savedAt: "2026-12-26T10:00:00.000Z",
      runtimeKind: "codex_app_server", llmModelIdentifier: "gpt-b", llmConfig: null,
    };
    const modelsOf = (change: ApplicationLaunchChange) => ({
      before: change.before?.leaves.map((leaf) => leaf.llmModelIdentifier) ?? null,
      after: change.after.leaves.map((leaf) => leaf.llmModelIdentifier),
    });

    it("hands the launch before and after to the caller, writes what it returns with the override and names the reached bindings", async () => {
      const harness = createHarness();
      const switchesOf = vi.fn((_change: ApplicationLaunchChange) => [row, { ...row, memberAddress: "/researcher" }]);

      const saved = await harness.service.upsertOverride(applicationId, slot.slotKey, writerOn("gpt-b"), CONFIGURE, switchesOf);

      expect(switchesOf.mock.calls[0]![0].slot).toEqual(slot);
      expect(modelsOf(switchesOf.mock.calls[0]![0])).toEqual({ before: ["gpt-5.6-luna", "gpt-5.6-luna"], after: ["gpt-5.6-luna", "gpt-b"] });
      expect(harness.upsertOverride).toHaveBeenCalledWith(applicationId, expect.objectContaining({ slotKey: slot.slotKey }),
        [row, { ...row, memberAddress: "/researcher" }]);
      expect(saved.reachedBindingIds).toEqual(["b1"]);

      const reset = await harness.service.removeOverride(applicationId, slot.slotKey, switchesOf);

      expect(modelsOf(switchesOf.mock.calls[1]![0])).toEqual({ before: ["gpt-5.6-luna", "gpt-b"], after: ["gpt-5.6-luna", "gpt-5.6-luna"] });
      expect(harness.removeOverride).toHaveBeenCalledWith(applicationId, slot.slotKey, [row, { ...row, memberAddress: "/researcher" }]);
      expect(reset.reachedBindingIds).toEqual(["b1"]);
    });

    it("says the launch before is unknown when the saved choice can't be read", async () => {
      const harness = createHarness({ initialStored: storedRow({ kind: "AGENT", llmModelIdentifier: "not-a-team-override" }) });
      const switchesOf = vi.fn((_change: ApplicationLaunchChange) => []);

      await harness.service.upsertOverride(applicationId, slot.slotKey, writerOn("gpt-b"), CONFIGURE, switchesOf);

      expect(switchesOf.mock.calls[0]![0].before).toBeNull();
    });

    it("asks nothing for a Reset while the package is invalid: there is no launch to switch to", async () => {
      const harness = createHarness({ resolve: () => { throw new Error("the package resource is gone"); } });
      const switchesOf = vi.fn((_change: ApplicationLaunchChange) => [row]);

      const reset = await harness.service.removeOverride(applicationId, slot.slotKey, switchesOf);

      expect(switchesOf).not.toHaveBeenCalled();
      expect(harness.removeOverride).toHaveBeenCalledWith(applicationId, slot.slotKey, []);
      expect(reset.reachedBindingIds).toEqual([]);
    });
  });
});
