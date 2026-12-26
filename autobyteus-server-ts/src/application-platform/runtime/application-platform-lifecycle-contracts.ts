import type { ApplicationBundleService } from "../../application-bundles/services/application-bundle-service.js";
import type { ApplicationStorageLifecycleService } from "../../application-storage/services/application-storage-lifecycle-service.js";
import type { ApplicationPlatformStateStore } from "../../application-storage/stores/application-platform-state-store.js";
import type { ApplicationOrchestrationRecoveryService } from "../../application-orchestration/services/application-orchestration-recovery-service.js";
import type { ApplicationAvailabilityService } from "../../application-orchestration/services/application-availability-service.js";
import type { ApplicationExecutionEventDispatchService } from "../../application-orchestration/services/application-execution-event-dispatch-service.js";
import type { ApplicationOrchestrationStartupGate } from "../../application-orchestration/services/application-orchestration-startup-gate.js";
import type { ApplicationAgentCommunicationService } from "../../application-agent-communication/services/application-agent-communication-service.js";
import type { ApplicationBackendApiGatewayService } from "../../application-backend-api-gateway/services/application-backend-api-gateway-service.js";
import type { ApplicationBackendWebSocketSessionService } from "../../application-backend-api-gateway/websockets/application-backend-websocket-session-service.js";
import type { ApplicationBackendNotificationHub } from "../../application-backend-api-gateway/notifications/application-backend-notification-hub.js";
import type { ApplicationRunObserverService } from "../../application-orchestration/services/application-run-observer-service.js";
import type { ApplicationRunControlService } from "../../application-orchestration/services/application-run-control-service.js";
import type { ApplicationRunBindingContinuationService } from "../../application-orchestration/services/application-run-binding-continuation-service.js";
import type { ApplicationEngineLauncher } from "../../application-engine/services/application-engine-launcher.js";
import type { ApplicationPublishedArtifactDeliveryService } from "../../application-orchestration/services/application-published-artifact-delivery-service.js";
import type { ApplicationAgentStreamingService } from "../../application-agent-streaming/services/application-agent-streaming-service.js";
import type { AgentToolRegistryReadiness } from "../../startup/agent-tool-loader.js";
import type { ApplicationDefinitionRuntimeReadiness } from "./application-definition-runtime-readiness.js";
import type {
  ApplicationExecutionLifecycle,
  ApplicationExecutionToolReadiness,
} from "../execution/application-execution-scope-contracts.js";
import type { ApplicationAgentToolCatalog } from "../../application-agent-tools/services/application-agent-tool-catalog.js";
import type { ApplicationAgentToolCallLifecycle } from "../../application-agent-tools/services/application-agent-tool-call-lifecycle.js";
import type { ApplicationAgentToolCapability } from "../../application-agent-tools/services/application-agent-tool-capability.js";

export type ApplicationPlatformLifecycleState =
  | "constructed"
  | "preparing_runtime"
  | "catalog_ready"
  | "waiting_for_listener"
  /** `application_storage` is not ready (autobyteus-732): no app storage, recovery or start; the server still starts. */
  | "held"
  | "recovering"
  | "ready"
  | "stopping"
  | "stopped"
  | "failed";

export type ApplicationPlatformLifecycleDependencies = {
  preparation: {
    prepareWorkspaceRuntime: () => Promise<void>;
    prepareAgentCustomizations: () => Promise<void>;
    toolReadiness: AgentToolRegistryReadiness;
    bootstrapBuiltInAgents: () => Promise<void>;
    definitionRuntimeReadiness: ApplicationDefinitionRuntimeReadiness;
  };
  executionReadiness: Pick<ApplicationExecutionToolReadiness, "assertReady">;
  bundleService: ApplicationBundleService;
  storageLifecycleService: Pick<
    ApplicationStorageLifecycleService,
    "ensureWorkingDirectoriesPrepared"
  >;
  platformStateStore: ApplicationPlatformStateStore;
  recoveryService: ApplicationOrchestrationRecoveryService;
  availabilityService: ApplicationAvailabilityService;
  eventDispatchService: ApplicationExecutionEventDispatchService;
  startupGate: ApplicationOrchestrationStartupGate;
  selectedApplicationIds?: ReadonlySet<string> | null;
  agentCommunicationService: ApplicationAgentCommunicationService;
  backendGateway: ApplicationBackendApiGatewayService;
  backendWebSocketSessionService: ApplicationBackendWebSocketSessionService;
  notificationHub: ApplicationBackendNotificationHub;
  runObserverService: ApplicationRunObserverService;
  /** Starts switches on its own, when an agent comes to rest (autobyteus-98): it stops doing so first of all. */
  bindingContinuation: Pick<ApplicationRunBindingContinuationService, "dispose">;
  artifactDeliveryService: ApplicationPublishedArtifactDeliveryService;
  engineLauncher: ApplicationEngineLauncher;
  executionLifecycle: ApplicationExecutionLifecycle;
  streamingService: ApplicationAgentStreamingService;
  applicationAgentToolCatalog: ApplicationAgentToolCatalog;
  applicationAgentToolCallLifecycle: ApplicationAgentToolCallLifecycle;
  /** Startup returns each ready app's tool lane to service through it (closed as stopped for an app the user stopped). */
  runControl: Pick<ApplicationRunControlService, "returnToolLaneToService">;
  applicationAgentToolCapability: ApplicationAgentToolCapability;
};
