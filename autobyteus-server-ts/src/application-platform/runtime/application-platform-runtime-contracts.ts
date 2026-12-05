import type { ApplicationBundleService } from "../../application-bundles/services/application-bundle-service.js";
import type { ApplicationConfigurationService } from "../configuration/application-configuration-service.js";
import type { ApplicationBackendApiGatewayService } from "../../application-backend-api-gateway/services/application-backend-api-gateway-service.js";
import type { ApplicationBackendNotificationHub } from "../../application-backend-api-gateway/notifications/application-backend-notification-hub.js";
import type { ApplicationAgentCommunicationService } from "../../application-agent-communication/services/application-agent-communication-service.js";
import type { ApplicationOrchestrationHostService } from "../../application-orchestration/services/application-orchestration-host-service.js";
import type { ApplicationCatalogTransitionService } from "../../application-orchestration/services/application-catalog-transition-service.js";
import type { ApplicationRunOwnershipReader } from "../../application-orchestration/services/application-run-ownership-service.js";
import type { ApplicationPlatformLifecycle } from "./application-platform-lifecycle.js";
import type { RuntimeKind } from "../../runtime-management/runtime-kind-enum.js";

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

export type ApplicationExecutionResourceRestContract = Pick<
  ApplicationOrchestrationHostService,
  | "getApplicationLaunchConfigurationView"
  | "previewSelectedApplicationResource"
  | "listAvailableExecutionResources"
  | "upsertApplicationLaunchOverride"
  | "removeApplicationLaunchOverride"
>;

export type ApplicationConfigurationRestContract = Pick<
  ApplicationConfigurationService,
  "getView" | "saveChanges"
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
}>;

export type ApplicationPlatformHostManagementContracts = Readonly<{
  catalogTransition: ApplicationCatalogTransitionService;
  runOwnership: ApplicationRunOwnershipReader;
  /** Live Application agents by runtime (Settings → Agent Runtimes blocks Update while they run). */
  activeAgentRuns: Readonly<{ countByRuntimeKind(runtimeKind: RuntimeKind): number }>;
}>;
