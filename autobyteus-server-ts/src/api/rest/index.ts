import type { RemoteCollaborationServices } from "../../remote-collaboration/remote-collaboration-services.js";
import type { FastifyInstance } from "fastify";
import type { ProviderRelayPeerHandler } from "../../credential-proxy/provider-relay-peer/provider-relay-peer-handler.js";
import { registerHealthRoutes } from "./health.js";
import { registerFileRoutes } from "./files.js";
import { registerDefinitionAvatarRoutes } from "./definition-avatars.js";
import { registerMediaRoutes } from "./media.js";
import { registerUploadRoutes } from "./upload-file.js";
import { registerWorkspaceRoutes } from "./workspaces.js";
import { registerNodeFileRoutes } from "./node-files.js";
import { registerContextFileRoutes } from "./context-files.js";
import { registerRunFileChangeRoutes } from "./run-file-changes.js";
import { registerCollaborationMessageReferenceRoutes } from "./collaboration-message-references.js";
import { registerApplicationBundleRoutes } from "./application-bundles.js";
import { registerApplicationPageRestRoutes } from "./application-pages.js";
import { registerApplicationAvailabilityRoutes } from "./application-availability.js";
import { registerApplicationConfigurationRoutes } from "./application-configuration.js";
import { registerApplicationExecutionResourceRoutes } from "./application-execution-resources.js";
import { registerRemoteAccessRoutes } from "./remote-access.js";
import { registerMemorySyncRoutes } from "./memory-sync.js";
import { registerRemoteCollaborationRoutes } from "./remote.js";
import { registerPrivateNetworkRoutes } from "./private-network.js";
import type { PrivateNetwork } from "../../compositions/private-network-composition.js";
import { registerNodeUpdateRoutes } from "../../node-update/node-update-routes.js";
import { registerNodeDesktopRoutes } from "./node-desktop.js";
import { registerComputerRoutes } from "./computers.js";
import type { ComputerManager } from "../../computers/computer-manager.js";
import { registerKeyVaultRoutes, type KeyVaultPage } from "./vault/key-vault-routes.js";
import { registerSharedFolderRoutes } from "./shared-folders.js";
import { registerNodeAccessRoutes } from "./node-access.js";
import { registerMcpGatewayOwnerRoutes } from "./mcp-gateway.js";
import { registerExtensionRoutes } from "./extensions.js";
import { registerApplicationPackageFileRoutes } from "./application-package-files.js";
import type { ApplicationPageTokens } from "../../application-platform/page-access/application-page-tokens.js";
import type { ExtensionManager } from "../../extensions/services/extension-manager.js";
import type { ApplicationPackageCommandService } from "../../application-packages/services/application-package-command-service.js";
import type { NodeAccess } from "../../compositions/node-access-composition.js";
import type { ApplicationPlatformLifecycleReadiness, ApplicationPlatformRestContracts } from "../../application-platform/runtime/application-platform-runtime-contracts.js";

import { registerProjectTaskContextRoutes } from "./project-task-context-files.js";

export async function registerRestRoutes(
  app: FastifyInstance,
  dependencies: {
    lifecycleReadiness: ApplicationPlatformLifecycleReadiness;
    application: ApplicationPlatformRestContracts;
    nodeAccess: Pick<NodeAccess, "setupCodes" | "accessCodes" | "ownerCredentials" | "launchController" | "mcpGatewayTokens" | "mcpGatewayAddresses">;
    /** The studio's remote collaboration, behind `/rest/remote/*` (autobyteus-500 FU-011). */
    remoteCollaboration: RemoteCollaborationServices;
    /** autobyteus-661: the private network's routes (`/rest/remote/info`, `/rest/private-network/relay`); a host without one has none. */
    privateNetwork?: Pick<PrivateNetwork, "info" | "role" | "providerSwitch">;
    /** autobyteus-581: this node as a relay node, behind `/rest/remote/provider-relays/*`. */
    providerRelayPeerHandler: ProviderRelayPeerHandler;
    /** The node's extensions, behind `/rest/extensions/*` (autobyteus-516). */
    extensions: ExtensionManager;
    /** Install from a file, behind `/rest/application-package-files` (autobyteus-46). */
    applicationPackages: Pick<ApplicationPackageCommandService, "installPackageFile">;
    /** The application page tokens: application pages and their backend routes live under each page path. */
    pageTokens: ApplicationPageTokens;
    /** autobyteus-739, 808: the node's computers behind `/rest/computers`, and peer activity from the remote routes (DS-009). */
    computers: Parameters<typeof registerComputerRoutes>[1] & Pick<ComputerManager, "notePeerActivity">;
    /** autobyteus-808: the Shared folders list behind `/rest/shared-folders`. */
    sharedFolders: Parameters<typeof registerSharedFolderRoutes>[1];
    /** autobyteus-779: Settings → Key Vault, behind `/rest/vault`. */
    keyVaultPage: KeyVaultPage;
  },
): Promise<void> {
  await registerHealthRoutes(app);
  await registerRemoteAccessRoutes(app);
  await registerNodeAccessRoutes(app, dependencies.nodeAccess);
  await registerMcpGatewayOwnerRoutes(app, dependencies.nodeAccess.mcpGatewayTokens, dependencies.nodeAccess.mcpGatewayAddresses);
  await registerNodeUpdateRoutes(app);
  await registerNodeDesktopRoutes(app);
  await registerComputerRoutes(app, dependencies.computers);
  await registerSharedFolderRoutes(app, dependencies.sharedFolders);
  await registerKeyVaultRoutes(app, dependencies.keyVaultPage);
  await registerMemorySyncRoutes(app);
  const { computers } = dependencies;
  await registerRemoteCollaborationRoutes(app, dependencies.remoteCollaboration, dependencies.providerRelayPeerHandler,
    (nodeId) => computers.notePeerActivity(nodeId));
  if (dependencies.privateNetwork) await registerPrivateNetworkRoutes(app, dependencies.privateNetwork);
  await registerExtensionRoutes(app, { extensions: dependencies.extensions });
  await registerApplicationPackageFileRoutes(app, { commands: dependencies.applicationPackages });
  await registerFileRoutes(app);
  await registerDefinitionAvatarRoutes(app);
  await registerMediaRoutes(app);
  await registerUploadRoutes(app);
  await registerWorkspaceRoutes(app);
  await registerNodeFileRoutes(app);
  await registerContextFileRoutes(app);
  await registerProjectTaskContextRoutes(app);
  await registerRunFileChangeRoutes(app);
  await registerCollaborationMessageReferenceRoutes(app);
  await registerApplicationBundleRoutes(app, dependencies.application.assets);
  await registerApplicationPageRestRoutes(app, {
    pageTokens: dependencies.pageTokens,
    assets: dependencies.application.assets,
    gateway: dependencies.application.backend,
    lifecycle: dependencies.lifecycleReadiness,
    computers: dependencies.application.computers,
    agentConversations: dependencies.application.agentConversations,
  });
  await registerApplicationAvailabilityRoutes(app, {
    gateway: dependencies.application.backend,
    availabilityService: dependencies.application.availability,
    lifecycle: dependencies.lifecycleReadiness,
    linkSettings: dependencies.application.linkSettings,
  });
  await registerApplicationExecutionResourceRoutes(
    app,
    dependencies.application.executionResources,
  );
  await registerApplicationConfigurationRoutes(app, dependencies.application.configuration);
}
