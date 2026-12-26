import type {
  ApplicationEffectiveLaunchConfiguration,
  ApplicationExecutionResourceOverride,
  ApplicationExecutionResourceSlotDeclaration,
  ApplicationHostOverrideState,
  ApplicationLaunchConfigurationView,
  ApplicationLaunchIssue,
  ApplicationLaunchOverride,
  ApplicationLaunchReadiness,
  ApplicationLaunchSlotView,
  ApplicationResolvedResourceLaunchBaseline,
} from "@autobyteus/application-sdk-contracts";
import type { ApplicationBundleService } from "../../application-bundles/services/application-bundle-service.js";
import type { ApplicationExecutionResourceResolver } from "../../application-orchestration/services/application-execution-resource-resolver.js";
import type { ConversationSwitch } from "../../application-orchestration/domain/conversation-switch.js";
import type {
  ApplicationLaunchOverrideStore,
  StoredApplicationLaunchOverride,
} from "../../application-orchestration/stores/application-launch-override-store.js";
import { ApplicationLaunchHostCapabilityValidator } from "./application-launch-host-capability-validator.js";
import {
  ApplicationLaunchResourceBaselineBuilder,
  ApplicationLaunchResourceBaselineError,
} from "./application-launch-resource-baseline-builder.js";
import {
  ApplicationLaunchOverrideValidationError,
  normalizeApplicationLaunchOverride,
} from "./application-launch-override-normalizer.js";
import {
  ApplicationLaunchOverrideResolutionError,
  applyApplicationLaunchOverride,
} from "./application-launch-override-overlay.js";
import { ApplicationLaunchConfigurationError, buildApplicationLaunchIssue as issue } from "./application-launch-configuration-diagnostics.js";
import {
  readParsedStoredJsonCell,
  readRawStoredApplicationLaunchOverride,
} from "./application-launch-stored-override-reader.js";
import type { ApplicationCurrentModelSelectionPolicy } from "./application-current-model-selection-policy.js";
import { requireApplicationCurrentModelSelections } from "./application-current-model-selection-guard.js";

type SlotBaselineResult = {
  resourceName: string;
  baseline: ApplicationResolvedResourceLaunchBaseline | null;
  issue: ApplicationLaunchIssue | null;
};

type StoredEvaluation = {
  savedOverride: ApplicationExecutionResourceOverride | null;
  state: ApplicationHostOverrideState;
  effectiveConfiguration: ApplicationEffectiveLaunchConfiguration | null;
  issues: ApplicationLaunchIssue[];
};

/** One entry's effective launch before and after a Save or Reset (autobyteus-98). */
export type ApplicationLaunchChange = Readonly<{
  slot: ApplicationExecutionResourceSlotDeclaration;
  /** `null`: the launch before can't be read (an invalid saved choice). */
  before: ApplicationEffectiveLaunchConfiguration | null;
  after: ApplicationEffectiveLaunchConfiguration;
}>;

/** The waiting switches a change asks for; they are written with the change, in one transaction. */
export type ConversationSwitchesOfChange = (change: ApplicationLaunchChange) => readonly ConversationSwitch[];

/** What a save asks of the models. Configure's Save requires that each can be used now; a pick's save does not. */
export type ApplicationLaunchModelCheck = Readonly<{ requireUsableModels: boolean }>;

/** The view after a Save or Reset, and the bindings it wrote a waiting switch for. */
export type ApplicationLaunchSaved = Readonly<{
  view: ApplicationLaunchConfigurationView;
  reachedBindingIds: readonly string[];
}>;

export class ApplicationLaunchConfigurationService {
  constructor(private readonly dependencies: {
    applicationBundleService: ApplicationBundleService;
    overrideStore: ApplicationLaunchOverrideStore;
    executionResourceResolver: ApplicationExecutionResourceResolver;
    baselineBuilder: ApplicationLaunchResourceBaselineBuilder;
    hostCapabilityValidator: ApplicationLaunchHostCapabilityValidator;
    currentModelSelectionPolicy: ApplicationCurrentModelSelectionPolicy;
    resolveWorkspaceRootPath: (applicationId: string) => string;
  }) {}

  async getApplicationLaunchConfigurationView(
    applicationId: string,
  ): Promise<ApplicationLaunchConfigurationView> {
    const slots = await this.getDeclaredSlots(applicationId);
    const storedRows = await this.dependencies.overrideStore.listOverrides(applicationId);
    const storedBySlot = new Map(storedRows.map((row) => [row.slotKey, row]));
    const baselineBySlot = new Map<string, SlotBaselineResult>();
    for (const slot of slots) {
      baselineBySlot.set(slot.slotKey, await this.buildPackageBaseline(applicationId, slot));
    }

    const packageIssues = [...baselineBySlot.values()].flatMap(
      (result) => result.issue ? [result.issue] : [],
    );
    const hasInvalidPackage = packageIssues.length > 0;
    const views: ApplicationLaunchSlotView[] = [];
    for (const slot of slots) {
      const baselineResult = baselineBySlot.get(slot.slotKey)!;
      const stored = storedBySlot.get(slot.slotKey) ?? null;
      const storedEvaluation = hasInvalidPackage || !baselineResult.baseline
        ? this.notEvaluatedStored(stored)
        : await this.evaluateStoredOverride(applicationId, slot, baselineResult.baseline, stored);
      const slotIssues = [
        ...(baselineResult.issue ? [baselineResult.issue] : []),
        ...storedEvaluation.issues,
      ];
      views.push({
        slot: structuredClone(slot),
        resourceName: baselineResult.resourceName,
        packageBaseline: baselineResult.baseline
          ? structuredClone(baselineResult.baseline)
          : null,
        savedOverride: storedEvaluation.savedOverride,
        savedOverrideState: storedEvaluation.state,
        effectiveConfiguration: storedEvaluation.effectiveConfiguration,
        issues: slotIssues,
        canResetToPackageDefaults: stored !== null,
        updatedAt: stored?.updatedAt ?? null,
      });
    }

    let readiness: ApplicationLaunchReadiness;
    if (hasInvalidPackage) {
      readiness = { status: "INVALID_PACKAGE", issues: packageIssues };
    } else {
      // Every agent or team the application lists is always used, so every one must be runnable.
      const hostIssues = views.flatMap((view) => view.issues);
      for (const view of views) {
        if (view.effectiveConfiguration && view.issues.length === 0) {
          const capabilityIssues = await this.dependencies.hostCapabilityValidator
            .validate(view.effectiveConfiguration);
          view.issues.push(...capabilityIssues);
          hostIssues.push(...capabilityIssues);
        }
      }
      const missingConfiguration = views.some((view) => !view.effectiveConfiguration);
      readiness = hostIssues.length > 0 || missingConfiguration
        ? { status: "HOST_REQUIREMENT_MISSING", issues: hostIssues }
        : { status: "RUNNABLE", issues: [] };
    }
    // Record L (autobyteus-732, SR-009): the default folder, also while a custom folder is saved.
    return { applicationId, slots: views, readiness, defaultWorkspaceRootPath: this.dependencies.resolveWorkspaceRootPath(applicationId) };
  }

  async evaluateApplicationReadiness(applicationId: string): Promise<ApplicationLaunchReadiness> {
    return (await this.getApplicationLaunchConfigurationView(applicationId)).readiness;
  }

  async requireRunnableConfiguration(
    applicationId: string,
    slotKey: string,
  ): Promise<ApplicationEffectiveLaunchConfiguration> {
    const view = await this.getApplicationLaunchConfigurationView(applicationId);
    const slot = view.slots.find((candidate) => candidate.slot.slotKey === slotKey.trim());
    if (view.readiness.status !== "RUNNABLE" || !slot?.effectiveConfiguration) {
      throw new ApplicationLaunchConfigurationError(view.readiness);
    }
    return structuredClone(slot.effectiveConfiguration);
  }

  async upsertOverride(
    applicationId: string,
    slotKey: string,
    input: { launchOverride?: ApplicationLaunchOverride | null },
    modelCheck: ApplicationLaunchModelCheck,
    switchesOf: ConversationSwitchesOfChange = () => [],
  ): Promise<ApplicationLaunchSaved> {
    const slot = await this.requireDeclaredSlot(applicationId, slotKey);
    const packageResult = await this.buildPackageBaseline(applicationId, slot);
    if (!packageResult.baseline) {
      throw new ApplicationLaunchConfigurationError({
        status: "INVALID_PACKAGE",
        issues: packageResult.issue ? [packageResult.issue] : [],
      });
    }
    const stored: StoredApplicationLaunchOverride = {
      slotKey: slot.slotKey,
      launchOverride: input.launchOverride
        ? { state: "parsed", value: structuredClone(input.launchOverride) }
        : { state: "absent" },
      legacyLaunchDefaults: { state: "absent" },
      updatedAt: new Date().toISOString(),
    };
    const evaluation = await this.evaluateStoredOverride(applicationId, slot, packageResult.baseline, stored);
    if (evaluation.state !== "VALID") {
      throw new ApplicationLaunchConfigurationError({
        status: "HOST_REQUIREMENT_MISSING",
        issues: evaluation.issues,
      });
    }
    if (modelCheck.requireUsableModels && evaluation.effectiveConfiguration) await requireApplicationCurrentModelSelections(
      this.dependencies.currentModelSelectionPolicy, evaluation.effectiveConfiguration,
    );
    const after = evaluation.effectiveConfiguration;
    const switches = after
      ? switchesOf({ slot, before: await this.effectiveLaunchNow(applicationId, slot, packageResult.baseline), after })
      : [];
    await this.dependencies.overrideStore.upsertOverride(applicationId, {
      slotKey: stored.slotKey,
      launchOverride: evaluation.savedOverride?.launchOverride ?? null,
      updatedAt: stored.updatedAt,
    }, switches);
    return this.saved(applicationId, switches);
  }

  async removeOverride(
    applicationId: string,
    slotKey: string,
    switchesOf: ConversationSwitchesOfChange = () => [],
  ): Promise<ApplicationLaunchSaved> {
    const slot = await this.requireDeclaredSlot(applicationId, slotKey);
    // A Reset also works while the package is invalid; there is then no launch to switch a conversation to.
    const { baseline } = await this.buildPackageBaseline(applicationId, slot);
    let switches: readonly ConversationSwitch[] = [];
    if (baseline) {
      const after = (await this.evaluateStoredOverride(applicationId, slot, baseline, null)).effectiveConfiguration;
      if (after) switches = switchesOf({ slot, before: await this.effectiveLaunchNow(applicationId, slot, baseline), after });
    }
    await this.dependencies.overrideStore.removeOverride(applicationId, slot.slotKey, switches);
    return this.saved(applicationId, switches);
  }

  private async effectiveLaunchNow(
    applicationId: string,
    slot: ApplicationExecutionResourceSlotDeclaration,
    baseline: ApplicationResolvedResourceLaunchBaseline,
  ): Promise<ApplicationEffectiveLaunchConfiguration | null> {
    const stored = await this.dependencies.overrideStore.getOverride(applicationId, slot.slotKey);
    return (await this.evaluateStoredOverride(applicationId, slot, baseline, stored)).effectiveConfiguration;
  }

  private async saved(applicationId: string, switches: readonly ConversationSwitch[]): Promise<ApplicationLaunchSaved> {
    return {
      view: await this.getApplicationLaunchConfigurationView(applicationId),
      reachedBindingIds: [...new Set(switches.map((item) => item.bindingId))],
    };
  }

  private async getDeclaredSlots(
    applicationId: string,
  ): Promise<ApplicationExecutionResourceSlotDeclaration[]> {
    const application = await this.dependencies.applicationBundleService
      .getApplicationById(applicationId);
    if (!application) throw new Error(`Application '${applicationId}' was not found.`);
    return application.executionResourceSlots.map((slot) => structuredClone(slot));
  }

  private async requireDeclaredSlot(
    applicationId: string,
    slotKey: string,
  ): Promise<ApplicationExecutionResourceSlotDeclaration> {
    const normalized = slotKey.trim();
    if (!normalized) throw new Error("slotKey is required.");
    const slot = (await this.getDeclaredSlots(applicationId))
      .find((candidate) => candidate.slotKey === normalized);
    if (!slot) {
      throw new Error(`Application slot '${normalized}' is not declared for '${applicationId}'.`);
    }
    return slot;
  }

  /**
   * The application's own values for one entry. The entry's agent or team is resolved once here and handed to the
   * builder; its name is the view's `resourceName`, or the ref's `localId` when it cannot be resolved.
   */
  private async buildPackageBaseline(
    applicationId: string,
    slot: ApplicationExecutionResourceSlotDeclaration,
  ): Promise<SlotBaselineResult> {
    const ref = slot.defaultExecutionResourceRef;
    const packageIssue = (code: ApplicationLaunchIssue["code"], message: string) =>
      issue({ slotKey: slot.slotKey, scope: "PACKAGE", code, message });
    let resource;
    try {
      resource = await this.dependencies.executionResourceResolver.resolveExecutionResource(applicationId, ref);
    } catch (error) {
      return {
        resourceName: ref.localId,
        baseline: null,
        issue: packageIssue("PACKAGE_RESOURCE_UNAVAILABLE", error instanceof Error ? error.message : String(error)),
      };
    }
    try {
      const baseline = await this.dependencies.baselineBuilder.build({ slot, resource });
      const subjects = baseline.resourceKind === "AGENT_TEAM"
        ? [...baseline.teamScopes, ...baseline.leaves]
        : baseline.leaves;
      if (subjects.some(({ runtimeKind, llmModelIdentifier }) =>
        !runtimeKind?.trim() || !llmModelIdentifier?.trim())) {
        return {
          resourceName: resource.name,
          baseline: null,
          issue: packageIssue(
            "PACKAGE_DEFAULT_INCOMPLETE",
            `Application slot '${slot.slotKey}' has an incomplete package launch default.`,
          ),
        };
      }
      return { resourceName: resource.name, baseline, issue: null };
    } catch (error) {
      return {
        resourceName: resource.name,
        baseline: null,
        issue: packageIssue(
          error instanceof ApplicationLaunchResourceBaselineError ? error.code : "PACKAGE_DEFAULT_INCOMPLETE",
          error instanceof Error ? error.message : String(error),
        ),
      };
    }
  }

  private notEvaluatedStored(stored: StoredApplicationLaunchOverride | null): StoredEvaluation {
    return {
      savedOverride: readRawStoredApplicationLaunchOverride(stored),
      state: stored ? "NOT_EVALUATED" : "ABSENT",
      effectiveConfiguration: null,
      issues: [],
    };
  }

  private async evaluateStoredOverride(
    applicationId: string,
    slot: ApplicationExecutionResourceSlotDeclaration,
    packageBaseline: ApplicationResolvedResourceLaunchBaseline,
    stored: StoredApplicationLaunchOverride | null,
  ): Promise<StoredEvaluation> {
    const workspaceRootPath = this.dependencies.resolveWorkspaceRootPath(applicationId);
    if (!stored) {
      return {
        savedOverride: null,
        state: "ABSENT",
        effectiveConfiguration: applyApplicationLaunchOverride({
          baseline: packageBaseline,
          launchOverride: null,
          workspaceRootPath,
        }),
        issues: [],
      };
    }
    try {
      if (stored.launchOverride.state === "malformed") {
        throw new ApplicationLaunchOverrideValidationError(
          "SAVED_OVERRIDE_MALFORMED",
          "Saved launch override contains malformed JSON.",
        );
      }
      if (
        stored.launchOverride.state === "absent"
        && stored.legacyLaunchDefaults.state !== "absent"
      ) {
        throw new ApplicationLaunchOverrideValidationError(
          "SAVED_OVERRIDE_MALFORMED",
          "Historical launch defaults are not a supported current launch override; Reset is required.",
        );
      }
      const rawOverride = readParsedStoredJsonCell(stored.launchOverride);
      const normalized = normalizeApplicationLaunchOverride({
        slotKey: slot.slotKey,
        resourceKind: packageBaseline.resourceKind,
        launchOverride: rawOverride,
        currentTeamMembers: packageBaseline.leaves.map((leaf) => ({
          memberAddress: leaf.memberAddress ?? "/",
          displayName: leaf.displayName,
          agentDefinitionId: leaf.agentDefinitionId,
        })),
      });
      return {
        savedOverride: { slotKey: slot.slotKey, launchOverride: normalized },
        state: "VALID",
        effectiveConfiguration: applyApplicationLaunchOverride({
          baseline: packageBaseline,
          launchOverride: normalized,
          workspaceRootPath,
        }),
        issues: [],
      };
    } catch (error) {
      const validationError = error instanceof ApplicationLaunchOverrideValidationError
        ? error
        : new ApplicationLaunchOverrideValidationError(
            "SAVED_OVERRIDE_MALFORMED",
            error instanceof ApplicationLaunchOverrideResolutionError
              ? error.message
              : error instanceof Error ? error.message : String(error),
          );
      return {
        savedOverride: readRawStoredApplicationLaunchOverride(stored),
        state: "INVALID",
        effectiveConfiguration: null,
        issues: [issue({
          slotKey: slot.slotKey,
          scope: "HOST_OVERRIDE",
          code: validationError.code,
          message: validationError.message,
        })],
      };
    }
  }
}
