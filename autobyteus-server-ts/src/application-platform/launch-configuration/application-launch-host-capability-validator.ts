import { agentRuntimeName } from "@autobyteus/agent-presentation-contracts";
import type {
  ApplicationEffectiveLaunchConfiguration,
  ApplicationEffectiveLeafLaunchProfile,
  ApplicationEffectiveTeamLaunchProfile,
  ApplicationLaunchIssue,
  ApplicationLaunchIssueCause,
} from "@autobyteus/application-sdk-contracts";
import { CurrentModelSelectionRequiredError } from "autobyteus-ts/llm/index.js";
import type { ModelCatalogService } from "../../llm-management/services/model-catalog-service.js";
import { modelListUnreadableText, modelNotOfferedText } from "../../llm-management/services/run-model-selection-refusal.js";
import type { RuntimeAvailabilityService } from "../../runtime-management/runtime-availability-service.js";
import type {
  ApplicationProviderCredentialReadinessPort,
} from "./application-provider-credential-readiness-adapter.js";
import type {
  ApplicationCurrentModelSelectionPolicy,
} from "./application-current-model-selection-policy.js";
import { ApplicationModelAvailabilityError } from "./application-current-model-selection-policy.js";
import { RuntimeKind } from "../../runtime-management/runtime-kind-enum.js";
import { toAgyDiscoveryDiagnostic } from "../../runtime-management/antigravity-cli-capability.js";
import { toGrokBuildDiagnostic } from "../../runtime-management/grok/grok-build-capability.js";
import { toDeepSeekHarnessDiagnostic } from "../../runtime-management/deepseek-harness/deepseek-harness-capability.js";

type RuntimeAvailabilityReader = Pick<
  RuntimeAvailabilityService,
  "getRuntimeAvailability"
>;
type ModelCatalogReader = Pick<ModelCatalogService, "resolveExactCurrentLlmModel">;
export type EffectiveLaunchSubject =
  | ApplicationEffectiveTeamLaunchProfile
  | ApplicationEffectiveLeafLaunchProfile;

/**
 * The one builder of a `HOST_CAPABILITY` issue, for the validator and the current-model-selection guard. `cause` says what
 * is missing when the caller can tell (the contract's `ApplicationLaunchIssue.cause`); omitted, the issue carries none.
 */
export const hostCapabilityIssue = (
  configuration: ApplicationEffectiveLaunchConfiguration,
  subject: EffectiveLaunchSubject,
  code: ApplicationLaunchIssue["code"],
  message: string,
  cause?: ApplicationLaunchIssueCause,
): ApplicationLaunchIssue => ({
  severity: "blocking",
  scope: "HOST_CAPABILITY",
  code,
  slotKey: configuration.slotKey,
  memberAddress: "memberAddress" in subject ? subject.memberAddress : subject.teamAddress,
  message,
  ...(cause ? { cause } : {}),
});

export class ApplicationLaunchHostCapabilityValidator {
  constructor(private readonly dependencies: {
    runtimeAvailabilityService: RuntimeAvailabilityReader;
    modelCatalogService: ModelCatalogReader;
    providerCredentialReadiness: ApplicationProviderCredentialReadinessPort;
    currentModelSelectionPolicy: ApplicationCurrentModelSelectionPolicy;
  }) {}

  async validate(
    configuration: ApplicationEffectiveLaunchConfiguration,
  ): Promise<ApplicationLaunchIssue[]> {
    const issues: ApplicationLaunchIssue[] = [];
    const credentialByAuthority = new Map<
      string,
      Awaited<ReturnType<ApplicationProviderCredentialReadinessPort["getReadiness"]>>
    >();
    const subjects: EffectiveLaunchSubject[] = configuration.resourceKind === "AGENT_TEAM"
      ? [...configuration.teamScopes, ...configuration.leaves]
      : configuration.leaves;
    for (const leaf of subjects) {
      const runtimeKind = this.dependencies.currentModelSelectionPolicy
        .normalizeRuntimeKind(leaf.runtimeKind);
      if (!runtimeKind) {
        issues.push(hostCapabilityIssue(
          configuration,
          leaf,
          "RUNTIME_UNAVAILABLE",
          `Runtime '${leaf.runtimeKind}' is not registered for '${this.describeLeaf(leaf)}'.`,
          { kind: "RUNTIME_NOT_AVAILABLE", runtimeKind: leaf.runtimeKind },
        ));
        continue;
      }
      const availability = await this.dependencies.runtimeAvailabilityService
        .getRuntimeAvailability(runtimeKind);
      if (!availability.enabled && availability.signedOut) {
        // A signed-out runtime is never "unavailable" (the launch rule, `launch-usability-check.ts`): it needs its sign-in.
        issues.push(hostCapabilityIssue(
          configuration,
          leaf,
          "RUNTIME_AUTHENTICATION_UNAVAILABLE",
          availability.reason
            ?? `Authentication is unavailable for ${agentRuntimeName(runtimeKind)}.`,
          { kind: "SIGN_IN_REQUIRED", runtimeKind },
        ));
        continue;
      }
      if (!availability.enabled) {
        issues.push(hostCapabilityIssue(
          configuration,
          leaf,
          "RUNTIME_UNAVAILABLE",
          availability.reason
            ?? `${agentRuntimeName(leaf.runtimeKind)} is unavailable for '${this.describeLeaf(leaf)}'.`,
          { kind: "RUNTIME_NOT_AVAILABLE", runtimeKind },
        ));
        continue;
      }

      try {
        await this.dependencies.currentModelSelectionPolicy.requireCurrentSelection({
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
        continue;
      }

      let models;
      try {
        models = await this.dependencies.modelCatalogService.resolveExactCurrentLlmModel(runtimeKind, leaf.llmModelIdentifier);
      } catch (error) {
        const failure = error instanceof Error ? error : new Error(String(error));
        // No cause: the list may be unreadable because of a sign-in, the network or the CLI; the client says "can't use it".
        issues.push(hostCapabilityIssue(
          configuration,
          leaf,
          "RUNTIME_AUTHENTICATION_UNAVAILABLE",
          modelListUnreadableText(runtimeKind, runtimeKind === RuntimeKind.ANTIGRAVITY_CLI
            ? toAgyDiscoveryDiagnostic(error).message
            : runtimeKind === RuntimeKind.GROK_BUILD ? toGrokBuildDiagnostic(error).message
              : runtimeKind === RuntimeKind.DEEPSEEK_HARNESS ? toDeepSeekHarnessDiagnostic(error).message : failure.message),
        ));
        continue;
      }
      const modelIdentifier = leaf.llmModelIdentifier.trim();
      const model = models?.model_identifier === modelIdentifier ? models : null;
      if (!model) {
        issues.push(hostCapabilityIssue(
          configuration,
          leaf,
          "MODEL_UNAVAILABLE",
          modelNotOfferedText({ llmModelIdentifier: leaf.llmModelIdentifier, runtimeKind, scopeAddress: this.describeLeaf(leaf) }),
          { kind: "MODEL_NOT_OFFERED", runtimeKind },
        ));
        continue;
      }
      const workspaceRootPath = leaf.workspaceRootPath?.trim() ?? "";
      if (!workspaceRootPath) {
        issues.push(hostCapabilityIssue(
          configuration,
          leaf,
          "RUNTIME_UNAVAILABLE",
          `Application runtime workspace is unavailable for '${this.describeLeaf(leaf)}'.`,
        ));
        continue;
      }
      const authority = this.dependencies.providerCredentialReadiness.resolveAuthority({
        runtimeKind,
        model,
        workspaceRootPath,
      });
      const credentialKey = this.dependencies.providerCredentialReadiness
        .getAuthorityCacheKey(authority);
      let credential = credentialKey
        ? credentialByAuthority.get(credentialKey)
        : undefined;
      if (!credential) {
        credential = await this.dependencies.providerCredentialReadiness
          .getReadiness(authority);
        if (credentialKey) credentialByAuthority.set(credentialKey, credential);
      }
      if (!credential.configured) {
        issues.push(hostCapabilityIssue(
          configuration,
          leaf,
          "RUNTIME_AUTHENTICATION_UNAVAILABLE",
          credential.reason
            ?? `Authentication is unavailable for ${agentRuntimeName(runtimeKind)}.`,
          credential.missing?.kind === "SIGN_IN"
            ? { kind: "SIGN_IN_REQUIRED", runtimeKind }
            : credential.missing?.kind === "API_KEY"
              ? { kind: "API_KEY_REQUIRED", runtimeKind, providerName: credential.missing.providerName }
              : undefined,
        ));
      }
    }
    return issues;
  }

  private describeLeaf(
    leaf: EffectiveLaunchSubject,
  ): string {
    if ("teamAddress" in leaf) return `team ${leaf.teamAddress}`;
    return leaf.memberAddress
      ? `team member ${leaf.memberAddress}`
      : `agent ${leaf.agentDefinitionId}`;
  }
}
