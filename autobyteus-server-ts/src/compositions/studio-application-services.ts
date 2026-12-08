import type { AppConfig } from "../config/app-config.js";
import type { ReceivedFilesPlacement } from "../agent-collaboration/execution/remote/transferred-files.js";
import type { StoredModelOfferCheck, RunModelSelectionValidator } from "../llm-management/services/run-model-selection-service.js";
import type { ProviderRelayAccess } from "../credential-proxy/provider-relays/provider-relay-access.js";
import type { RunPassRevocation } from "../credential-proxy/run-pass-revocation.js";
import { composeNodeApplicationPackages } from "./application-packages-composition.js";
import { buildApplicationPlatformRuntime } from "../application-platform/runtime/build-application-platform-runtime.js";
import type { AgentToolsMcpHost } from "../agent-tools/mcp/agent-tools-mcp-host.js";
import type { createStudioPackageServices } from "./studio-package-services.js";
import type { LateRemoteCollaborationBinding } from "./remote-collaboration-composition.js";
import type { ComputerManager } from "../computers/computer-manager.js";
import type { TaskSide } from "./collaboration-composition.js";
import type { HostDefinitionServices } from "./host-definition-services.js";
import { getRuntimeAvailabilityService } from "../runtime-management/runtime-availability-service.js";
import type { ModelCatalogService } from "../llm-management/services/model-catalog-service.js";
import { getModelAvailabilityService } from "../llm-management/services/model-availability-service.js";
import { getLlmProviderService } from "../llm-management/llm-providers/services/llm-provider-service.js";
import { getCodexAppServerClientManager } from "../runtime-management/codex/client/codex-app-server-client-manager.js";
import { LLMFactory } from "autobyteus-ts/llm/llm-factory.js";
import type { WorkspaceManager } from "../workspaces/workspace-manager.js";
import type { AgentProviderFactoryBuilder } from "../agent-execution/providers/agent-provider-factory-builder.js";
import type { ContextFilePathEnvironment } from "../context-files/domain/context-file-path-environment.js";

/**
 * The Studio's application side: its application platform runtime (with the Studio's computers, autobyteus-752) and
 * the node's application packages over it.
 */
export const createStudioApplicationServices = (input: {
  appConfig: AppConfig;
  packages: ReturnType<typeof createStudioPackageServices>;
  definitions: HostDefinitionServices;
  agentToolsMcpHost: AgentToolsMcpHost;
  agentProviderFactoryBuilder: AgentProviderFactoryBuilder;
  workspaceManager: WorkspaceManager;
  contextFilePathEnvironment: ContextFilePathEnvironment;
  modelCatalogService: ModelCatalogService;
  modelSelectionValidator: RunModelSelectionValidator & StoredModelOfferCheck;
  providerRelayAccess: ProviderRelayAccess;
  runPasses: RunPassRevocation;
  taskSide: TaskSide;
  remote: LateRemoteCollaborationBinding;
  receivedFiles: ReceivedFilesPlacement;
  computers: ComputerManager;
}) => {
  const applicationRuntime = buildApplicationPlatformRuntime({
    appConfig: input.appConfig, delegationIndex: input.taskSide.tree, viewStreams: input.taskSide.viewStreams, taskRecords: input.taskSide.taskRecords,
    contextFilePathEnvironment: input.contextFilePathEnvironment,
    bundleService: input.packages.bundleService,
    agentDefinitionService: input.definitions.agentDefinitionService,
    agentTeamDefinitionService: input.definitions.agentTeamDefinitionService,
    agentToolMcpSessionAuthorities: input.agentToolsMcpHost.sessionAuthorities,
    agentProviderFactoryBuilder: input.agentProviderFactoryBuilder,
    workspaceManager: input.workspaceManager,
    runtimeAvailabilityService: getRuntimeAvailabilityService(),
    modelCatalogService: input.modelCatalogService,
    modelSelectionValidator: input.modelSelectionValidator,
    // The studio's application launches get its provider relays and end their passes through the same host.
    providerRelayAccess: input.providerRelayAccess,
    runPasses: input.runPasses,
    remoteChannel: input.remote.channel, peerDiscovery: input.remote.discovery, receivedFiles: input.receivedFiles,
    modelAvailabilityService: getModelAvailabilityService(),
    llmProviderService: getLlmProviderService(),
    codexClientManager: getCodexAppServerClientManager(),
    requireCurrentModelIdentifier: (modelIdentifier) =>
      LLMFactory.requireCurrentModelIdentifier(modelIdentifier),
    staticAdapterToolNames: input.agentToolsMcpHost.staticAdapterToolNames,
    computers: { kind: "studio", manager: input.computers },
  });
  const { packageCommandService, applicationListingService } = composeNodeApplicationPackages({
    dataDir: input.appConfig.getAppDataDir(), registry: input.packages.packageRegistryService, provider: input.packages.bundleProvider,
    catalogTransition: applicationRuntime.hostManagement.catalogTransition, definitionChanges: input.definitions.agentDefinitionChanges,
  });
  return { applicationRuntime, packageCommandService, applicationListingService };
};
