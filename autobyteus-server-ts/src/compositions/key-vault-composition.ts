import { NodeCertificate } from "../node-https/node-certificate.js";
import { readComputerName } from "../remote-access/services/computer-name.js";
import { getNodeNetworkService } from "../remote-access/services/node-network-service.js";
import { VaultSharing } from "../secret-management/sharing/vault-sharing.js";
import { VaultSharingFile } from "../secret-management/sharing/vault-sharing-file.js";
import { getSearchProvisioningService } from "../agent-tools/search/search-provisioning-service.js";
import type { KeyVaultPage } from "../api/rest/vault/key-vault-routes.js";
import type { ApplicationBundleService } from "../application-bundles/services/application-bundle-service.js";
import type { ApplicationConfigurationService } from "../application-platform/configuration/application-configuration-service.js";
import { appConfigProvider } from "../config/app-config-provider.js";
import { getIntegrationCatalog } from "../credential-proxy/integration-catalog.js";
import { getIntegrationConnectionService } from "../credential-proxy/integration-connection-service.js";
import { KeyVault } from "../key-vault/key-vault.js";
import { OtherSecrets } from "../key-vault/other-secrets.js";
import { checkQwenKey } from "../key-vault/qwen-key-check.js";
import { getGeminiConfigurationService } from "../llm-management/services/gemini-configuration-service.js";
import { getMcpConfigService } from "../mcp-server-management/services/mcp-config-service.js";
import { getSecretVaultRuntime } from "../secret-management/secret-vault-runtime.js";

export const composeVaultSharing = (appDataDir: string) => ({
  certificate: new NodeCertificate(appDataDir),
  sharing: new VaultSharing(new VaultSharingFile(appDataDir), () => getSecretVaultRuntime().requireOwners().ownKeyrings, readComputerName),
});

/** The owners behind Settings → Key Vault, over this process's vault and the services that own the other secrets. */
export const composeKeyVaultPage = (input: Readonly<{
  vaultSharing: ReturnType<typeof composeVaultSharing>;
  applications: Pick<ApplicationBundleService, "listApplications">;
  applicationConfiguration: Pick<ApplicationConfigurationService, "getView" | "saveChanges">;
}>): KeyVaultPage => {
  const vault = getSecretVaultRuntime();
  return {
    sharing: input.vaultSharing.sharing,
    keyVault: new KeyVault({
      ...input.vaultSharing,
      network: () => getNodeNetworkService().getNodeNetwork(),
      keyrings: () => vault.requireOwners().keyrings,
      health: () => vault.getHealth(),
      gemini: getGeminiConfigurationService(),
      search: getSearchProvisioningService(),
      checkQwenKey,
      readSetting: (key) => appConfigProvider.config.get(key),
    }),
    otherSecrets: new OtherSecrets({
      applications: input.applications,
      applicationConfiguration: input.applicationConfiguration,
      mcpServers: getMcpConfigService(),
      integrations: getIntegrationCatalog(),
      integrationConnections: getIntegrationConnectionService(),
      hasClaudeSignIn: async () => await vault.requireService().getStatusForConsumer({
        kind: "providerRelay", relayId: "anthropic", relayCredentialKind: "loginToken",
      }) === "CONFIGURED",
    }),
  };
};
