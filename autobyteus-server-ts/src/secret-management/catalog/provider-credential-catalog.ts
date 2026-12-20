import {
  FIXED_PROVIDER_SECRET_IDS,
  isCustomProviderSlot,
  providerSecretId,
} from "autobyteus-ts/secrets/vault/provider-secret-id.js";
import { secretId, type SecretId } from "autobyteus-ts/secrets/vault/secret-id.js";
import type { SecretConsumerIdentity } from "../domain/secret-id.js";
import { serializeSecretConsumerIdentity } from "../domain/secret-id.js";

/** The keyring of each web search service. */
export const SEARCH_KEYRINGS = Object.freeze({
  serper: "search.serper.api-key",
  serpapi: "search.serpapi.api-key",
  vertex_ai_search: "search.vertex-ai.api-key",
});

/**
 * Secret IDs that exist only in the test vault, for gated live checks. They are known IDs (test-vault setup and
 * status), but no consumer is ever authorized to resolve one.
 */
export const TEST_ONLY_SECRET_IDS = Object.freeze({
  githubToken: secretId("test.github.token"),
  tavilyApiKey: secretId("test.tavily.api-key"),
});

/**
 * The vault entry of each integration's credential. Not a fixed ID for batch import or test-vault status: only the
 * GitHub card stores it (`isKnownSecretId` does not accept it).
 */
const INTEGRATION_BINDINGS: Readonly<Record<string, string>> = Object.freeze({
  github: "integration.github.token",
});

/** The vault entry a provider relay attaches, per relay and relay credential kind (C3, C9). */
const PROVIDER_RELAY_BINDINGS: Readonly<Record<"apiKey" | "loginToken", Readonly<Record<string, string>>>> = Object.freeze({
  apiKey: Object.freeze({
    anthropic: "provider.anthropic.api-key",
    openai: "provider.openai.api-key",
    xai: "provider.grok.api-key",
    deepseek: "provider.deepseek.api-key",
    gemini: "provider.google.ai-studio.api-key",
    kimi: "provider.kimi.api-key",
    glm: "provider.glm.api-key",
    qwen: "provider.qwen.api-key",
    mistral: "provider.mistral.api-key",
    minimax: "provider.minimax.api-key",
  }),
  /** C9: Claude's login token from `claude setup-token`, stored with the vault's own import. */
  loginToken: Object.freeze({ anthropic: "provider.anthropic.login-token" }),
});

/** A vault secret ID of an MCP secret: `mcp.<uuid>`, a new one per stored value. */
const MCP_SECRET_ID_PATTERN = /^mcp\.[0-9a-f-]{36}$/;

/** A vault secret ID of an application's secret configuration field: `app-config.<uuid>`, a new one per saved value. */
const APPLICATION_CONFIGURATION_SECRET_ID_PATTERN = /^app-config\.[0-9a-f-]{36}$/;

const FIXED_SECRET_IDS: readonly string[] = Object.freeze([
  ...FIXED_PROVIDER_SECRET_IDS,
  ...Object.values(SEARCH_KEYRINGS),
  ...Object.values(PROVIDER_RELAY_BINDINGS.loginToken),
  ...Object.values(TEST_ONLY_SECRET_IDS),
]);

/**
 * The purposes with labelled keys (data contract, "Words"): a keyring's ID is the entry name its purpose has always
 * had. Every other entry is a single secret of this node and is never shared.
 */
export const KEYRING_IDS: readonly string[] = Object.freeze([
  ...FIXED_PROVIDER_SECRET_IDS,
  ...Object.values(SEARCH_KEYRINGS),
  ...Object.values(TEST_ONLY_SECRET_IDS),
]);

export const isKeyringId = (id: string): boolean => KEYRING_IDS.includes(id);

const notAuthorized = (): Error => new Error("SECRET_CONSUMER_NOT_AUTHORIZED");

/**
 * The server's consumer authorization: which consumer may read which vault
 * entry. Entry names for provider keys come from autobyteus-ts
 * `providerSecretId`; the rules about consumer kinds stay here.
 */
export class ProviderCredentialCatalog {
  resolve(consumer: SecretConsumerIdentity): SecretId {
    if (consumer.kind === "mcpServer") {
      if (!MCP_SECRET_ID_PATTERN.test(String(consumer.vaultSecretId))) throw notAuthorized();
      return consumer.vaultSecretId;
    }
    if (consumer.kind === "applicationConfiguration") {
      if (!APPLICATION_CONFIGURATION_SECRET_ID_PATTERN.test(String(consumer.vaultSecretId))) throw notAuthorized();
      return consumer.vaultSecretId;
    }
    if (consumer.kind === "integration") {
      const mapped = INTEGRATION_BINDINGS[consumer.integrationId];
      if (!mapped) throw notAuthorized();
      return secretId(mapped);
    }
    if (consumer.kind === "providerRelay") {
      // Read only by the credential proxy, which attaches it to a relayed call; no runtime ever receives it.
      const mapped = PROVIDER_RELAY_BINDINGS[consumer.relayCredentialKind]?.[consumer.relayId];
      if (!mapped) throw notAuthorized();
      return secretId(mapped);
    }
    if (consumer.kind === "search") {
      const mapped = (SEARCH_KEYRINGS as Readonly<Record<string, string>>)[consumer.providerId.toLowerCase()];
      if (!mapped) throw notAuthorized();
      return secretId(mapped);
    }

    const providerId = consumer.providerId.trim();
    let id: SecretId;
    try {
      id = providerSecretId(providerId, consumer.credentialSlot);
    } catch {
      throw notAuthorized();
    }
    if (isCustomProviderSlot(providerId, consumer.credentialSlot)) {
      if (consumer.kind !== "llm" && consumer.kind !== "llmMetadata") throw notAuthorized();
      return id;
    }
    if (
      consumer.kind === "media"
      && providerId.toUpperCase() !== "GEMINI"
      && providerId.toUpperCase() !== "OPENAI"
    ) {
      throw notAuthorized();
    }
    return id;
  }

  isKnownSecretId(value: SecretId): boolean {
    const candidate = String(value);
    return FIXED_SECRET_IDS.includes(candidate)
      || /^provider\.openai-compatible\.[a-z0-9_-]+\.api-key$/.test(candidate);
  }

  /** Every built-in secret ID, sorted (custom OpenAI-compatible provider IDs are open-ended). */
  listFixedSecretIds(): SecretId[] {
    return [...FIXED_SECRET_IDS].sort().map(secretId);
  }

  describeBinding(consumer: SecretConsumerIdentity): { key: string; secretId: SecretId } {
    return { key: serializeSecretConsumerIdentity(consumer), secretId: this.resolve(consumer) };
  }
}

export const providerCredentialCatalog = new ProviderCredentialCatalog();
