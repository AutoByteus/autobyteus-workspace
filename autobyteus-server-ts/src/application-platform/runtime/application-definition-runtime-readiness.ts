import type { AgentDefinitionService } from "../../agent-definition/services/agent-definition-service.js";
import type { AgentTeamDefinitionService } from "../../agent-team-definition/services/agent-team-definition-service.js";
import type { ApplicationBundleService } from "../../application-bundles/services/application-bundle-service.js";
import type { ApplicationLaunchConfigurationService } from "../launch-configuration/application-launch-configuration-service.js";
import type { ApplicationLaunchHostCapabilityValidator } from "../launch-configuration/application-launch-host-capability-validator.js";
import type { ApplicationExecutionResourceResolver } from "../../application-orchestration/services/application-execution-resource-resolver.js";
import type { SkillService } from "../../skills/services/skill-service.js";
import { ApplicationRuntimeDefinitionValidator } from "./application-runtime-definition-validator.js";
import type { ApplicationAgentToolCatalog } from "../../application-agent-tools/services/application-agent-tool-catalog.js";

/** The one "setup required" text, for the startup error and for each not-ready application's quarantine. */
const setupRequiredDetail = (diagnostics: readonly string[]): string =>
  `Application setup is required: ${diagnostics.join("; ")}`;

export class ApplicationSetupRequiredError extends Error {
  readonly code = "APPLICATION_SETUP_REQUIRED";

  constructor(readonly diagnostics: string[]) {
    super(setupRequiredDetail(diagnostics));
    this.name = "ApplicationSetupRequiredError";
  }
}

/**
 * What makes an application not ready: a definition error only (a package-scope launch issue, or a failed definition
 * check). An invalid saved choice (`HOST_OVERRIDE`) never does: the application stays available so its setup can be read
 * and saved, and its launches are refused by the launch configuration (`APPLICATION_SETUP_REQUIRED`). The standalone
 * host has no setup page, so there (selected mode) an invalid saved choice still fails startup, and so does a runtime
 * that cannot run an agent (`HOST_CAPABILITY`). This is the one place that asks the runtimes before an agent starts.
 */
export class ApplicationDefinitionRuntimeReadiness {
  private readonly diagnosticsByApplicationId = new Map<string, string[]>();

  constructor(private readonly dependencies: {
    bundleService: ApplicationBundleService;
    agentDefinitionService: AgentDefinitionService;
    agentTeamDefinitionService: AgentTeamDefinitionService;
    configurationService: ApplicationLaunchConfigurationService;
    hostCapabilityValidator: Pick<ApplicationLaunchHostCapabilityValidator, "validate">;
    executionResourceResolver: ApplicationExecutionResourceResolver;
    skillService: Pick<SkillService, "resolveConfiguredSkillsForAgent">;
    activeApplicationIds?: ReadonlySet<string> | null;
    applicationAgentToolCatalog: ApplicationAgentToolCatalog;
    staticAdapterToolNames: ReadonlySet<string>;
  }) {}

  async prepare(): Promise<void> {
    const applications = await this.dependencies.bundleService.listApplications();
    const activeApplications = this.dependencies.activeApplicationIds
      ? applications.filter((application) =>
          this.dependencies.activeApplicationIds!.has(application.id))
      : applications;
    const validator = new ApplicationRuntimeDefinitionValidator(this.dependencies);
    this.diagnosticsByApplicationId.clear();
    const selectedMode = Boolean(this.dependencies.activeApplicationIds);
    // Selected mode's startup error only; never a reason to quarantine.
    const hostIssues: string[] = [];

    for (const application of activeApplications) {
      const diagnostics: string[] = [];
      const slotText = (slotKey: string, message: string): string =>
        `${application.localApplicationId}/slot:${slotKey}: ${message}`;
      for (const toolName of this.dependencies.applicationAgentToolCatalog
        .listToolNames(application.id)) {
        if (this.dependencies.staticAdapterToolNames.has(toolName)) {
          diagnostics.push(
            `${application.localApplicationId}: application tool '${toolName}' collides with a platform/static Agent Tools MCP adapter`,
          );
        }
      }
      for (const resource of application.bundleResources) {
        await validator.validateResource(
          application.id,
          resource.kind,
          resource.definitionId,
          `${application.localApplicationId}/${resource.localId}`,
          diagnostics,
        );
      }

      try {
        const launchView = await this.dependencies.configurationService
          .getApplicationLaunchConfigurationView(application.id);
        for (const entry of launchView.readiness.issues) {
          const text = slotText(entry.slotKey, entry.message);
          if (entry.scope === "PACKAGE") diagnostics.push(text);
          else if (selectedMode) hostIssues.push(text);
        }
        for (const view of launchView.slots) {
          if (!view.effectiveConfiguration) continue;
          const resolved = await this.dependencies.executionResourceResolver
            .resolveExecutionResource(
              application.id,
              view.effectiveConfiguration.executionResourceRef,
            );
          await validator.validateResource(
            application.id,
            resolved.kind,
            resolved.definitionId,
            `${application.localApplicationId}/slot:${view.slot.slotKey}`,
            diagnostics,
          );
          validator.validateEffectiveLaunchConfiguration(
            view.effectiveConfiguration,
            `${application.localApplicationId}/slot:${view.slot.slotKey}`,
            diagnostics,
          );
          if (selectedMode && view.issues.length === 0) {
            const issues = await this.dependencies.hostCapabilityValidator.validate(view.effectiveConfiguration);
            hostIssues.push(...issues.map((entry) => slotText(entry.slotKey, entry.message)));
          }
        }
      } catch (error) {
        diagnostics.push(
          `${application.localApplicationId}: execution-resource readiness failed: `
          + `${error instanceof Error ? error.message : String(error)}`,
        );
      }
      if (diagnostics.length > 0) {
        this.diagnosticsByApplicationId.set(application.id, diagnostics);
      }
    }

    if (selectedMode) {
      const startupErrors = [
        ...Array.from(this.diagnosticsByApplicationId.values()).flat(),
        ...hostIssues,
      ];
      if (startupErrors.length > 0) throw new ApplicationSetupRequiredError(startupErrors);
    }
  }

  isApplicationReady(applicationId: string): boolean {
    return !this.diagnosticsByApplicationId.has(applicationId);
  }

  /** Why the application is not ready, as its quarantine states it; `null` when it is ready. */
  getSetupRequiredDetail(applicationId: string): string | null {
    const diagnostics = this.diagnosticsByApplicationId.get(applicationId);
    return diagnostics ? setupRequiredDetail(diagnostics) : null;
  }
}
