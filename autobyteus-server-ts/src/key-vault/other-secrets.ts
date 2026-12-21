import type { McpSecretField } from "autobyteus-ts/tools/mcp/types.js";
import { SecretValue } from "autobyteus-ts/secrets/secret-value.js";
import type { ApplicationBundleService } from "../application-bundles/services/application-bundle-service.js";
import { ApplicationConfigurationChangeError, type ApplicationConfigurationService } from "../application-platform/configuration/application-configuration-service.js";
import { ApplicationConfigurationVaultError } from "../application-platform/configuration/application-configuration-secrets.js";
import { IntegrationConnectionError, type IntegrationConnectionService } from "../credential-proxy/integration-connection-service.js";
import type { IntegrationCatalog } from "../credential-proxy/integration-catalog.js";
import { fieldLocation } from "../mcp-server-management/domain/mcp-config-fields.js";
import { McpSecretReplaceError, type McpConfigService } from "../mcp-server-management/services/mcp-config-service.js";
import { KeyVaultRefusal } from "./key-vault-refusal.js";

export type OtherSecret = Readonly<{
  field: string;
  /** The owner's own name for it; `null` for an owner's one unnamed secret. */
  label: string | null;
  /** The application declares that it does not work without it. */
  required: boolean;
  state: "set" | "not-set";
}>;
export type OtherSecretOwner = Readonly<{
  kind: "application" | "mcp-server" | "integration" | "claude-sign-in";
  ownerId: string;
  name: string;
  secrets: readonly OtherSecret[];
}>;
export type OtherSecretChange = Readonly<{ kind: string; ownerId: string; field: string; value: string }>;

const TOKEN_FIELD = "token";
const GITHUB = { id: "github", name: "GitHub" };
const gone = (): KeyVaultRefusal => new KeyVaultRefusal("SECRET_NOT_FOUND", "This secret no longer exists.");

/**
 * The node's secrets that are not provider keys (data contract C12): whose they are and whether each has a value. It
 * holds nothing: the list is made at each read, and a new value is saved by the owner's own service.
 */
export class OtherSecrets {
  constructor(private readonly deps: Readonly<{
    applications: Pick<ApplicationBundleService, "listApplications">;
    applicationConfiguration: Pick<ApplicationConfigurationService, "getView" | "saveChanges">;
    mcpServers: Pick<McpConfigService, "listMcpServerViews" | "replaceSecret">;
    integrations: Pick<IntegrationCatalog, "list">;
    integrationConnections: Pick<IntegrationConnectionService, "status" | "connect">;
    hasClaudeSignIn: () => Promise<boolean>;
  }>) {}

  async list(): Promise<readonly OtherSecretOwner[]> {
    const [applications, mcpServers, integrations, claude] = await Promise.all([
      this.ofApplications(), this.ofMcpServers(), this.ofIntegrations(), this.ofClaude(),
    ]);
    return [...applications, ...mcpServers, ...integrations, ...claude];
  }

  async save(change: OtherSecretChange): Promise<void> {
    const value = change.value.trim();
    if (!value) throw new KeyVaultRefusal("VAULT_INPUT_INVALID", "Enter a value.", "value");
    const owner = (await this.list()).find(({ kind, ownerId }) => kind === change.kind && ownerId === change.ownerId);
    if (!owner?.secrets.some(({ field }) => field === change.field)) throw gone();
    switch (owner.kind) {
      case "application": return this.saveForApplication(change, value);
      case "mcp-server": return this.saveForMcpServer(change, value);
      case "integration": return this.saveForIntegration(change, value);
      case "claude-sign-in": throw new KeyVaultRefusal("SECRET_REFUSED", "This sign-in is not changed here.");
    }
  }

  private async ofApplications(): Promise<OtherSecretOwner[]> {
    const owners = await Promise.all((await this.deps.applications.listApplications()).map(async ({ id, name }) => {
      const { fields } = await this.deps.applicationConfiguration.getView(id);
      const secrets = fields.flatMap(({ field, state }): OtherSecret[] => state.kind !== "SECRET" ? [] : [{
        field: field.key, label: field.label, required: field.required === true,
        state: state.secretState === "SET" ? "set" : "not-set",
      }]);
      return { kind: "application" as const, ownerId: id, name, secrets };
    }));
    return owners.filter(({ secrets }) => secrets.length > 0);
  }

  private async ofMcpServers(): Promise<OtherSecretOwner[]> {
    return (await this.deps.mcpServers.listMcpServerViews()).flatMap(({ config, states }) => {
      const secrets = [...states].filter(([, state]) => state !== "PLAIN").map(([field, state]): OtherSecret => {
        const location = fieldLocation(field);
        return {
          field, label: location.container === "token" ? null : location.name, required: false,
          state: state === "CONFIGURED" ? "set" : "not-set",
        };
      });
      return secrets.length === 0 ? [] : [{
        kind: "mcp-server" as const, ownerId: config.server_id, name: config.server_id, secrets,
      }];
    });
  }

  /** The connected ones. GitHub can be connected without its integration: it also serves the import pages. */
  private async ofIntegrations(): Promise<OtherSecretOwner[]> {
    const imported = await this.deps.integrations.list();
    const connected: { id: string; name: string }[] = imported.filter(({ state }) => state === "CONNECTED");
    if (!imported.some(({ id }) => id === GITHUB.id) && (await this.deps.integrationConnections.status(GITHUB.id)).connected) {
      connected.push(GITHUB);
    }
    return connected.map(({ id, name }) => ({
      kind: "integration", ownerId: id, name,
      secrets: [{ field: TOKEN_FIELD, label: null, required: false, state: "set" }],
    }));
  }

  private async ofClaude(): Promise<OtherSecretOwner[]> {
    return !(await this.deps.hasClaudeSignIn()) ? [] : [{
      kind: "claude-sign-in", ownerId: "claude", name: "Claude",
      secrets: [{ field: TOKEN_FIELD, label: null, required: false, state: "set" }],
    }];
  }

  private async saveForApplication({ ownerId, field }: OtherSecretChange, value: string): Promise<void> {
    try {
      await this.deps.applicationConfiguration.saveChanges(ownerId, [{ key: field, action: "SET_SECRET", secret: value }]);
    } catch (error) {
      if (!(error instanceof ApplicationConfigurationChangeError || error instanceof ApplicationConfigurationVaultError)) throw error;
      throw new KeyVaultRefusal("SECRET_REFUSED", error.message);
    }
  }

  private async saveForMcpServer({ ownerId, field }: OtherSecretChange, value: string): Promise<void> {
    try {
      await this.deps.mcpServers.replaceSecret(ownerId, field as McpSecretField, SecretValue.fromString(value));
    } catch (error) {
      if (error instanceof McpSecretReplaceError) throw gone();
      throw error;
    }
  }

  private async saveForIntegration({ ownerId }: OtherSecretChange, value: string): Promise<void> {
    try {
      await this.deps.integrationConnections.connect(ownerId, SecretValue.fromString(value));
    } catch (error) {
      if (!(error instanceof IntegrationConnectionError)) throw error;
      throw new KeyVaultRefusal(
        error.code === "TOKEN_REJECTED" || error.code === "TOKEN_CHECK_FAILED" ? error.code : "SECRET_REFUSED", error.message,
      );
    }
  }
}
