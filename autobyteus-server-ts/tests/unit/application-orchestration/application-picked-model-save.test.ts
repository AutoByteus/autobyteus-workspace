import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { buildOpenAICompatibleEndpointModelIdentifier } from "autobyteus-ts/llm/openai-compatible-endpoint-model.js";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApplicationLaunchSaveService } from "../../../src/application-orchestration/services/application-launch-save-service.js";
import { ApplicationConversationSwitchStore } from "../../../src/application-orchestration/stores/application-conversation-switch-store.js";
import { ApplicationLaunchOverrideStore } from "../../../src/application-orchestration/stores/application-launch-override-store.js";
import { ApplicationRunBindingStore } from "../../../src/application-orchestration/stores/application-run-binding-store.js";
import { ApplicationCurrentModelSelectionPolicy } from "../../../src/application-platform/launch-configuration/application-current-model-selection-policy.js";
import { ApplicationLaunchConfigurationError } from "../../../src/application-platform/launch-configuration/application-launch-configuration-diagnostics.js";
import { ApplicationLaunchConfigurationService } from "../../../src/application-platform/launch-configuration/application-launch-configuration-service.js";
import { createTestApplicationStorage } from "../../helpers/application-storage-composition.js";

const APPLICATION_ID = "local-package::picked-model";
/** A model of the user's own server, which is off. */
const OFF = buildOpenAICompatibleEndpointModelIdentifier("home-server", "local-model");
const TEAM = { source: "bundle", kind: "AGENT_TEAM", localId: "desk" } as const;
const MEMBERS = ["/writer", "/reader"] as const;
const PICK = { runtimeKind: "codex_app_server", llmModelIdentifier: "gpt-x", llmConfig: null };
const SAVED = "2026-12-26T10:00:00.000Z";

const packaged = { kind: "PACKAGE_AGENT_DEFAULT", agentDefinitionId: "d" } as const;
const onTheServer = {
  runtimeKind: "autobyteus", llmModelIdentifier: OFF, llmConfig: null,
  provenance: { runtimeKind: packaged, llmModelIdentifier: packaged, llmConfig: packaged },
};
const nameOf = (memberAddress: string) => memberAddress.slice(1);

describe("ApplicationLaunchSaveService.savePick with a model server that is off (autobyteus-98)", () => {
  let tempRoot: string;

  beforeEach(async () => {
    tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), "application-picked-model-"));
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    await fs.rm(tempRoot, { recursive: true, force: true });
  });

  /** A Team of two whose package puts both members on that server, with two conversations. */
  const setup = async (sharedDefaultOnTheServer: boolean) => {
    const { platformStateStore } = createTestApplicationStorage({
      appConfig: { getAppDataDir: () => tempRoot },
      applicationBundleService: { getApplicationById: async () => ({ id: APPLICATION_ID, localApplicationId: "picked-model" }) } as never,
    });
    const bindingStore = new ApplicationRunBindingStore({ platformStateStore });
    const switches = new ApplicationConversationSwitchStore({ platformStateStore });
    const configuration = new ApplicationLaunchConfigurationService({
      applicationBundleService: { getApplicationById: async () => (
        { id: APPLICATION_ID, executionResourceSlots: [{ slotKey: "desk", defaultExecutionResourceRef: TEAM }] }
      ) } as never,
      overrideStore: new ApplicationLaunchOverrideStore({ platformStateStore }),
      executionResourceResolver: { resolveExecutionResource: async () => (
        { ...TEAM, definitionId: "desk-def", name: "Desk", applicationId: APPLICATION_ID }
      ) } as never,
      baselineBuilder: { build: async () => ({
        slotKey: "desk", executionResourceRef: TEAM, resourceDefinitionId: "desk-def", resourceKind: "AGENT_TEAM",
        teamScopes: sharedDefaultOnTheServer
          ? [{ teamAddress: "/", teamDefinitionId: "desk-def", displayName: "Desk", ...onTheServer }] : [],
        leaves: MEMBERS.map((memberAddress) => (
          { memberAddress, displayName: nameOf(memberAddress), agentDefinitionId: `def-${nameOf(memberAddress)}`, ...onTheServer }
        )),
      }) } as never,
      hostCapabilityValidator: { validate: async () => [] } as never,
      currentModelSelectionPolicy: new ApplicationCurrentModelSelectionPolicy({
        ensureAutoByteusModelAvailable: async () => { throw new Error("connect ECONNREFUSED"); },
        requireCurrentAutoByteusModelIdentifier: async () => undefined,
      }),
      resolveWorkspaceRootPath: () => "/runtime/app",
    });
    for (const bindingId of ["c1", "c2"]) {
      await bindingStore.persistBinding({
        bindingId, applicationId: APPLICATION_ID, launchRequestId: `launch-${bindingId}`, status: "ATTACHED",
        executionResourceRef: TEAM,
        runtime: { subject: "TEAM_RUN", teamRunId: `team-${bindingId}`, definitionId: "desk-def",
          members: MEMBERS.map((memberAddress) => (
            { memberAddress, displayName: nameOf(memberAddress), agentRunId: `${bindingId}-${nameOf(memberAddress)}` }
          )) },
        createdAt: SAVED, updatedAt: SAVED, terminatedAt: null, lastErrorMessage: null,
      });
    }
    const save = new ApplicationLaunchSaveService({
      configurationService: configuration, bindingStore, continuation: { applyWaitingSwitches: async () => [] },
    });
    /** The model Configure shows for each member. */
    const shown = async () => Object.fromEntries((await configuration.getApplicationLaunchConfigurationView(APPLICATION_ID))
      .slots[0]!.effectiveConfiguration!.leaves.map((leaf) => [leaf.memberAddress, leaf.llmModelIdentifier]));
    const waiting = async (bindingId: string) => (await switches.listForBinding(APPLICATION_ID, bindingId))
      .map((row) => `${row.memberAddress}:${row.llmModelIdentifier}`);
    return { save, shown, waiting };
  };

  it.each([
    ["one member's pick, the other member being on that server", ["/writer"], false],
    ["both members' picks, one after the other", ["/writer", "/reader"], false],
    ["a member's pick, the Team's shared default being on that server too", ["/writer"], true],
  ])("saves %s, and the other conversation gets its waiting switch", async (_case, picks, sharedDefault) => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const { save, shown, waiting } = await setup(sharedDefault);

    for (const memberAddress of picks) await save.savePick(APPLICATION_ID, { bindingId: "c1", memberAddress }, PICK);

    expect(warn).not.toHaveBeenCalled();
    expect(await shown()).toEqual({ "/writer": "gpt-x", "/reader": picks.includes("/reader") ? "gpt-x" : OFF });
    expect(await waiting("c2")).toEqual(picks.map((memberAddress) => `${memberAddress}:gpt-x`).sort());
    expect(await waiting("c1")).toEqual([]);
  });

  it("still refuses Configure's own Save then, and writes nothing", async () => {
    const { save, shown, waiting } = await setup(false);

    await expect(save.save(APPLICATION_ID, "desk", { launchOverride: {
      kind: "AGENT_TEAM", defaults: null,
      memberProfiles: [{ memberAddress: "/writer", displayName: "writer", agentDefinitionId: "def-writer", ...PICK }],
    } })).rejects.toBeInstanceOf(ApplicationLaunchConfigurationError);

    expect(await shown()).toEqual({ "/writer": OFF, "/reader": OFF });
    expect(await waiting("c2")).toEqual([]);
  });
});
