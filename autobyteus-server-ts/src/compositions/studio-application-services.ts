import { composeKeyVaultPage } from "./key-vault-composition.js";
import type { AgentRunPlatformNoticeSource } from "../agent-execution/domain/agent-run-platform-notices.js";
import type { AppConfig } from "../config/app-config.js";
import type { ApplicationRunAccess } from "../agent-execution/runtime/application-run-access.js";
import type { ApplicationRunRemoval } from "../application-orchestration/services/application-orchestration-host-service.js";
import type { ProviderRelayAccess } from "../credential-proxy/provider-relays/provider-relay-access.js";
import { composeNodeApplicationPackages } from "./application-packages-composition.js";
import { buildApplicationPlatformRuntime } from "../application-platform/runtime/build-application-platform-runtime.js";
import type { AgentToolsMcpHost } from "../agent-tools/mcp/agent-tools-mcp-host.js";
import type { createStudioPackageServices } from "./studio-package-services.js";
import type { LateRemoteCollaborationBinding } from "./remote-collaboration-composition.js";
import type { ComputerManager } from "../computers/computer-manager.js";
import type { ExtensionManager } from "../extensions/services/extension-manager.js";
import type { ApplicationRunLookupStore } from "../application-orchestration/stores/application-run-lookup-store.js";
import type { HostDefinitionServices } from "./host-definition-services.js";
import { getRuntimeAvailabilityService } from "../runtime-management/runtime-availability-service.js";
import type { ModelCatalogService } from "../llm-management/services/model-catalog-service.js";
import { getModelAvailabilityService } from "../llm-management/services/model-availability-service.js";
import { getLlmProviderService } from "../llm-management/llm-providers/services/llm-provider-service.js";
import { getCodexAppServerClientManager } from "../runtime-management/codex/client/codex-app-server-client-manager.js";
import { LLMFactory } from "autobyteus-ts/llm/llm-factory.js";
import type { WorkspaceManager } from "../workspaces/workspace-manager.js";
import type { AgentProviderFactoryBuilder } from "../agent-execution/providers/agent-provider-factory-builder.js";
import { studioConversationSwitchSources } from "./conversation-switch-sources-composition.js";

/**
 * The Studio's application side: its application platform runtime (with the Studio's computers, autobyteus-752) and
 * the node's application packages over it, and Settings → Key Vault, which lists the applications' secrets too.
 */
export const createStudioApplicationServices = (input: {
  vaultSharing: Parameters<typeof composeKeyVaultPage>[0]["vaultSharing"];
  appConfig: AppConfig;
  packages: ReturnType<typeof createStudioPackageServices>;
  definitions: HostDefinitionServices;
  agentToolsMcpHost: AgentToolsMcpHost;
  agentProviderFactoryBuilder: AgentProviderFactoryBuilder;
  workspaceManager: WorkspaceManager;
  modelCatalogService: ModelCatalogService;
  providerRelayAccess: ProviderRelayAccess;
  applicationRunAccess: ApplicationRunAccess;
  applicationRunRemoval: ApplicationRunRemoval;
  remote: LateRemoteCollaborationBinding;
  computers: ComputerManager;
  /** The node's extensions, for what an application's required extensions are (autobyteus-72). */
  extensions: ExtensionManager;
  /** The Studio's application run lookup, built before the computers (autobyteus-808, A-13). */
  runLookupStore: ApplicationRunLookupStore;
  /** Observers of the applications' runs: the usage-limit detector (autobyteus-771 AR-004). */
  platformNoticeSources: readonly AgentRunPlatformNoticeSource[];
}) => {
  const applicationRuntime = buildApplicationPlatformRuntime({
    appConfig: input.appConfig, applicationRunAccess: input.applicationRunAccess,
    applicationRunRemoval: input.applicationRunRemoval, bundleService: input.packages.bundleService,
    agentDefinitionService: input.definitions.agentDefinitionService,
    agentTeamDefinitionService: input.definitions.agentTeamDefinitionService,
    agentToolMcpSessionAuthorities: input.agentToolsMcpHost.sessionAuthorities,
    agentProviderFactoryBuilder: input.agentProviderFactoryBuilder,
    workspaceManager: input.workspaceManager,
    runtimeAvailabilityService: getRuntimeAvailabilityService(),
    modelCatalogService: input.modelCatalogService,
    // The studio's application launches get its provider relays (their passes end with the process's run machinery).
    providerRelayAccess: input.providerRelayAccess, peerDiscovery: input.remote.discovery,
    platformNoticeSources: input.platformNoticeSources,
    modelAvailabilityService: getModelAvailabilityService(),
    llmProviderService: getLlmProviderService(),
    codexClientManager: getCodexAppServerClientManager(),
    requireCurrentModelIdentifier: (modelIdentifier) =>
      LLMFactory.requireCurrentModelIdentifier(modelIdentifier),
    staticAdapterToolNames: input.agentToolsMcpHost.staticAdapterToolNames,
    computers: { kind: "studio", manager: input.computers },
    extensions: { kind: "studio", extensions: input.extensions },
    runLookupStore: input.runLookupStore,
    // Studio's stderr is the desktop's server log: handler stacks stay in each worker log (autobyteus-810, DEC-008).
    workerStderrEcho: null,
    conversationSwitching: studioConversationSwitchSources(),
  });
  const { packageCommandService, applicationListingService } = composeNodeApplicationPackages({
    dataDir: input.appConfig.getAppDataDir(), registry: input.packages.packageRegistryService, provider: input.packages.bundleProvider,
    catalogTransition: applicationRuntime.hostManagement.catalogTransition, definitionChanges: input.definitions.agentDefinitionChanges,
  });
  const keyVaultPage = composeKeyVaultPage({
    vaultSharing: input.vaultSharing,
    applications: input.packages.bundleService, applicationConfiguration: applicationRuntime.rest.configuration,
  });
  return { applicationRuntime, packageCommandService, applicationListingService, keyVaultPage };
};
