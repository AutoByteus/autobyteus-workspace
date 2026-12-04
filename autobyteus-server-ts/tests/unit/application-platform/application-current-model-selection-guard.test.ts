import type { ApplicationEffectiveLaunchConfiguration } from "@autobyteus/application-sdk-contracts";
import { CurrentModelSelectionRequiredError } from "autobyteus-ts/llm/index.js";
import { buildOpenAICompatibleEndpointModelIdentifier } from "autobyteus-ts/llm/openai-compatible-endpoint-model.js";
import { describe, expect, it } from "vitest";
import { requireApplicationCurrentModelSelections } from "../../../src/application-platform/launch-configuration/application-current-model-selection-guard.js";
import { ApplicationLaunchConfigurationError } from "../../../src/application-platform/launch-configuration/application-launch-configuration-diagnostics.js";
import {
  ApplicationCurrentModelSelectionPolicy,
  ApplicationModelAvailabilityError,
} from "../../../src/application-platform/launch-configuration/application-current-model-selection-policy.js";
import { RuntimeKind } from "../../../src/runtime-management/runtime-kind-enum.js";

const DYNAMIC_MODEL = buildOpenAICompatibleEndpointModelIdentifier("provider-a", "writer");

const teamConfiguration = (): ApplicationEffectiveLaunchConfiguration => ({
  slotKey: "draftingTeam",
  executionResourceRef: { source: "bundle", kind: "AGENT_TEAM", localId: "team" },
  resourceDefinitionId: "team-1",
  resourceKind: "AGENT_TEAM",
  teamScopes: [{ teamAddress: "/", runtimeKind: RuntimeKind.AUTOBYTEUS, llmModelIdentifier: "team-model" }],
  leaves: [{ memberAddress: "/writer", runtimeKind: RuntimeKind.AUTOBYTEUS, llmModelIdentifier: DYNAMIC_MODEL }],
} as never);

describe("requireApplicationCurrentModelSelections", () => {
  it("refuses with the same HOST_CAPABILITY issue the validator builds, naming the runtime whose model is not offered", async () => {
    const policy = new ApplicationCurrentModelSelectionPolicy({
      ensureAutoByteusModelAvailable: async (identifier) => {
        if (identifier === DYNAMIC_MODEL) throw new ApplicationModelAvailabilityError(identifier);
      },
      requireCurrentAutoByteusModelIdentifier: async (identifier) => {
        if (identifier === "team-model") throw new CurrentModelSelectionRequiredError(identifier);
      },
    });

    const failure = await requireApplicationCurrentModelSelections(policy, teamConfiguration()).then(() => null, (error) => error);

    expect(failure).toBeInstanceOf(ApplicationLaunchConfigurationError);
    expect(failure.readiness.status).toBe("HOST_REQUIREMENT_MISSING");
    expect(failure.readiness.issues).toEqual([
      expect.objectContaining({
        severity: "blocking", scope: "HOST_CAPABILITY", code: "CURRENT_MODEL_SELECTION_REQUIRED",
        slotKey: "draftingTeam", memberAddress: "/",
        cause: { kind: "MODEL_NOT_OFFERED", runtimeKind: RuntimeKind.AUTOBYTEUS },
      }),
      expect.objectContaining({
        severity: "blocking", scope: "HOST_CAPABILITY", code: "MODEL_UNAVAILABLE",
        slotKey: "draftingTeam", memberAddress: "/writer",
        cause: { kind: "MODEL_NOT_OFFERED", runtimeKind: RuntimeKind.AUTOBYTEUS },
      }),
    ]);
  });
});
