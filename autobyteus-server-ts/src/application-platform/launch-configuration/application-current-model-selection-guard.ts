import type {
  ApplicationEffectiveLaunchConfiguration,
  ApplicationLaunchIssue,
} from "@autobyteus/application-sdk-contracts";
import { CurrentModelSelectionRequiredError } from "autobyteus-ts/llm/index.js";
import { ApplicationLaunchConfigurationError } from "./application-launch-configuration-diagnostics.js";
import { hostCapabilityIssue } from "./application-launch-host-capability-validator.js";
import {
  ApplicationModelAvailabilityError,
  type ApplicationCurrentModelSelectionPolicy,
} from "./application-current-model-selection-policy.js";

export const requireApplicationCurrentModelSelections = async (
  policy: ApplicationCurrentModelSelectionPolicy,
  configuration: ApplicationEffectiveLaunchConfiguration,
): Promise<void> => {
  const issues: ApplicationLaunchIssue[] = [];
  const subjects = configuration.resourceKind === "AGENT_TEAM"
    ? [...configuration.teamScopes, ...configuration.leaves]
    : configuration.leaves;
  for (const leaf of subjects) {
    const runtimeKind = policy.normalizeRuntimeKind(leaf.runtimeKind);
    if (!runtimeKind) continue;
    try {
      await policy.requireCurrentSelection({
        runtimeKind,
        llmModelIdentifier: leaf.llmModelIdentifier,
      });
    } catch (error) {
      if (
        !(error instanceof CurrentModelSelectionRequiredError)
        && !(error instanceof ApplicationModelAvailabilityError)
      ) {
        throw error;
      }
      issues.push(hostCapabilityIssue(
        configuration,
        leaf,
        error instanceof CurrentModelSelectionRequiredError
          ? "CURRENT_MODEL_SELECTION_REQUIRED"
          : "MODEL_UNAVAILABLE",
        error.message,
        { kind: "MODEL_NOT_OFFERED", runtimeKind },
      ));
    }
  }
  if (issues.length > 0) {
    throw new ApplicationLaunchConfigurationError({
      status: "HOST_REQUIREMENT_MISSING",
      issues,
    });
  }
};
