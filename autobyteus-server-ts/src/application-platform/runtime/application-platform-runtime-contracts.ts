import type { ApplicationBundleService } from "../../application-bundles/services/application-bundle-service.js";
import type { ApplicationConfigurationService } from "../configuration/application-configuration-service.js";
import type { ApplicationBackendApiGatewayService } from "../../application-backend-api-gateway/services/application-backend-api-gateway-service.js";
import type { ApplicationBackendNotificationHub } from "../../application-backend-api-gateway/notifications/application-backend-notification-hub.js";
import type { ApplicationAgentCommunicationService } from "../../application-agent-communication/services/application-agent-communication-service.js";
import type { ApplicationAgentConversationService } from "../../application-agent-communication/services/application-agent-conversation-service.js";
import type { ApplicationOrchestrationHostService } from "../../application-orchestration/services/application-orchestration-host-service.js";
import type { ApplicationCatalogTransitionService } from "../../application-orchestration/services/application-catalog-transition-service.js";
import type { ApplicationRunOwnershipReader } from "../../application-orchestration/services/application-run-ownership-service.js";
import type { ApplicationPlatformLifecycle } from "./application-platform-lifecycle.js";
import type { ApplicationRunOf, ApplicationRunOwnersReader } from "../../runtime-management/domain/application-owned-run.js";
import type { ApplicationAgentActivityService } from "../../application-orchestration/services/application-agent-activity-service.js";
import type { RunningApplicationsFeed } from "../../application-orchestration/services/running-applications-feed.js";
import type { ApplicationLinkTrustService } from "../../application-orchestration/services/application-link-trust-service.js";
import type { ApplicationComputerService } from "../../application-computers/application-computer-service.js";
import type { ApplicationRequiredExtensionService } from "../required-extensions/application-required-extension-service.js";

/** The refusal of a stopped application (autobyteus-732): the API maps it to 409 APPLICATION_STOPPED. */
export { ApplicationStoppedError } from "../../application-engine/domain/application-stopped-error.js";

export type ApplicationPlatformLifecycleReadiness = Pick<
  ApplicationPlatformLifecycle,
  "awaitReady" | "getState" | "getFailure"
>;

export type ApplicationBackendRestContract = Pick<
  ApplicationBackendApiGatewayService,
  | "getApplicationEngineStatus"
  | "enterApplication"
  | "stopApplication"
  | "invokeApplicationQuery"
  | "invokeApplicationCommand"
  | "routeApplicationRequest"
  | "executeApplicationGraphql"
>;

export type ApplicationAvailabilityRestContract = Pick<
  ApplicationCatalogTransitionService,
  "reloadAndReenter"
>;

/** `link-settings` (autobyteus-749, T-API). */
export type ApplicationLinkSettingsRestContract = Pick<ApplicationLinkTrustService, "getLinkSettings" | "setLinkSettings">;

export type ApplicationExecutionResourceRestContract = Pick<
  ApplicationOrchestrationHostService,
  | "getApplicationLaunchConfigurationView"
  | "upsertApplicationLaunchOverride"
  | "removeApplicationLaunchOverride"
>;

export type ApplicationConfigurationRestContract = Pick<
  ApplicationConfigurationService,
  "getView" | "saveChanges" | "saveNonSecretChanges"
>;

/** An application's `ui/` files, and the entry file its page starts from (`entryHtmlRelativePath`; null: no such application). */
export type ApplicationAssetRestContract = Pick<ApplicationBundleService, "resolveUiAsset"> & Readonly<{
  getEntryHtmlRelativePath(applicationId: string): Promise<string | null>;
}>;

export type ApplicationPlatformRestContracts = Readonly<{
  assets: ApplicationAssetRestContract;
  backend: ApplicationBackendRestContract;
  availability: ApplicationAvailabilityRestContract;
  executionResources: ApplicationExecutionResourceRestContract;
  configuration: ApplicationConfigurationRestContract;
  linkSettings: ApplicationLinkSettingsRestContract;
  /** The page's computer list (autobyteus-752); the standalone host's answers `COMPUTERS_NEED_STUDIO`. */
  computers: Pick<ApplicationComputerService, "list">;
  /** What the application's `requiredExtensions` are on this host (autobyteus-72): for Studio's screens and the page. */
  requiredExtensions: Pick<ApplicationRequiredExtensionService, "list">;
  /** The page's agent conversation (autobyteus-789): its history read, reopen and interrupt; switch and continue (autobyteus-844). */
  agentConversations: Pick<ApplicationAgentConversationService,
    "read" | "readWithSwitching" | "reopen" | "interrupt" | "switchOptions" | "switchModel" | "continueTurn">;
}>;

export type ApplicationBackendRealtimeContract = Pick<
  ApplicationBackendApiGatewayService,
  "connectApplicationWebSocket"
>;

export type ApplicationBackendNotificationContract = Pick<
  ApplicationBackendNotificationHub,
  "connect" | "disconnect"
>;

export type ApplicationAgentCommunicationContract = Pick<
  ApplicationAgentCommunicationService,
  "connect"
>;

export type ApplicationPlatformRealtimeContracts = Readonly<{
  backend: ApplicationBackendRealtimeContract;
  notifications: ApplicationBackendNotificationContract;
  agentCommunication: ApplicationAgentCommunicationContract;
  /** `/ws/applications/running` (autobyteus-732, record F). */
  runningApplications: Pick<RunningApplicationsFeed, "subscribe">;
  /** The page's computer screens (autobyteus-752). */
  computers: Pick<ApplicationComputerService, "desktopOf">;
}>;

export type ApplicationPlatformQueryContracts = Readonly<{
  /** GraphQL `applicationAgentActivity` (autobyteus-732, record E). */
  agentActivity: Pick<ApplicationAgentActivityService, "listActivity">;
}>;

export type ApplicationPlatformHostManagementContracts = Readonly<{
  catalogTransition: ApplicationCatalogTransitionService;
  runOwnership: ApplicationRunOwnershipReader;
  /** The studio's run services stop an application's run through its host (autobyteus-732, SR-007). */
  applicationRunOf: ApplicationRunOf;
  /** Which installed application owns a run or a folder: the studio's run lists and Workspaces (DS-007). */
  runOwners: ApplicationRunOwnersReader;
}>;
