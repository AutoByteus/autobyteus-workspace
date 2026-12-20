import type { KeyFacts } from "autobyteus-ts/secrets/resolved-key.js";
import { SecretValue } from "autobyteus-ts/secrets/secret-value.js";
import type { KeyringSummary } from "autobyteus-ts/secrets/shared-vault-messages.js";
import { providerSecretId } from "autobyteus-ts/secrets/vault/provider-secret-id.js";
import { SecretVaultError, type SecretVaultHealth } from "autobyteus-ts/secrets/vault/secret-vault-types.js";
import { SEARCH_KEYRINGS, TEST_ONLY_SECRET_IDS, isKeyringId } from "../secret-management/catalog/provider-credential-catalog.js";
import { VAULT_TEST_KEYS_SETTING } from "../secret-management/catalog/vault-test-keys-setting.js";
import type { NodeKeyrings } from "../secret-management/keyrings/node-keyrings.js";
import type { KeyChange } from "../secret-management/keyrings/own-keyrings.js";
import type { SearchProvisioningService } from "../agent-tools/search/search-provisioning-service.js";
import type { GeminiConfigurationService } from "../llm-management/services/gemini-configuration-service.js";
import { KeyVaultRefusal } from "./key-vault-refusal.js";
import { checkedQwenBaseUrl, type QwenKeyCheck } from "./qwen-key-check.js";

export type VaultState = SecretVaultHealth["state"] | "KEY_INDEX_MISSING";
/** What the page shows (data contract C13). */
export type KeyVaultView = Readonly<{
  vault: Readonly<{ kind: "own"; state: VaultState }>;
  keyrings: readonly KeyringSummary[];
  showTestKeys: boolean;
}>;

/** A key as the page sends it; what is left out of a change stays. */
export type KeyInput = Readonly<{ label?: string; value?: string; baseUrl?: string; servingConfig?: string }>;

const QWEN_KEYRING: string = providerSecretId("QWEN", "apiKey");
const TEST_KEYRINGS: readonly string[] = Object.values(TEST_ONLY_SECRET_IDS);
const required = (value: string | undefined, field: "value" | "servingConfig", message: string): string => {
  const text = value?.trim();
  if (!text) throw new KeyVaultRefusal("VAULT_INPUT_INVALID", message, field);
  return text;
};

/**
 * The commands of Settings → Key Vault for this node's keys. Each works through the owner of its part: the keyrings
 * decide labels and the key in use, the Gemini and search services their active choice.
 */
export class KeyVault {
  constructor(private readonly deps: Readonly<{
    /** Looked up per command: the vault opens after the composition. */
    keyrings: () => NodeKeyrings;
    health: () => Promise<SecretVaultHealth>;
    gemini: Pick<GeminiConfigurationService, "activateWhenNoneChosen">;
    search: Pick<SearchProvisioningService, "useWhenNoneChosen">;
    checkQwenKey: QwenKeyCheck;
    readSetting: (key: string) => string | undefined;
  }>) {}

  async view(): Promise<KeyVaultView> {
    const { state } = await this.deps.health();
    if (state !== "READY") return this.ownView(state, []);
    try {
      return this.ownView("READY", await this.deps.keyrings().list());
    } catch (error) {
      if (!(error instanceof SecretVaultError)) throw error;
      if (error.code === "KEY_INDEX_MISSING") return this.ownView("KEY_INDEX_MISSING", []);
      const health = await this.deps.health();
      if (health.state === "READY") throw error;
      return this.ownView(health.state, []);
    }
  }

  async addKey(keyring: string, input: KeyInput): Promise<KeyringSummary> {
    this.requireKeyring(keyring);
    const value = SecretValue.fromString(required(input.value, "value", "Enter a key."));
    const facts = this.factsOf(keyring, {
      ...input,
      ...(keyring === SEARCH_KEYRINGS.vertex_ai_search ? { servingConfig: input.servingConfig ?? "" } : {}),
    });
    if (keyring === QWEN_KEYRING) await this.deps.checkQwenKey({ baseUrl: facts.baseUrl, value });
    await this.deps.keyrings().addKey(keyring, { label: input.label ?? "", value, ...facts });
    const changed = await this.keyring(keyring);
    if (changed.inUse) await this.useItsServiceWhenNoneChosen(keyring);
    return changed;
  }

  async changeKey(keyring: string, keyId: string, input: KeyInput): Promise<KeyringSummary> {
    this.requireKeyring(keyring);
    const facts = this.factsOf(keyring, input);
    const value = input.value?.trim() ? SecretValue.fromString(input.value.trim()) : undefined;
    const change: KeyChange = {
      ...facts,
      ...(input.label === undefined ? {} : { label: input.label }),
      ...(value ? { value } : {}),
    };
    if (keyring === QWEN_KEYRING && (value || facts.baseUrl !== undefined)) await this.checkChangedQwenKey(keyId, change);
    await this.deps.keyrings().changeKey(keyring, keyId, change);
    return this.keyring(keyring);
  }

  async removeKey(keyring: string, keyId: string): Promise<KeyringSummary> {
    this.requireKeyring(keyring);
    await this.deps.keyrings().removeKey(keyring, keyId);
    return this.keyring(keyring);
  }

  async useKey(keyring: string, keyId: string): Promise<KeyringSummary> {
    this.requireKeyring(keyring);
    await this.deps.keyrings().use(keyring, keyId);
    return this.keyring(keyring);
  }

  private ownView(state: VaultState, keyrings: readonly KeyringSummary[]): KeyVaultView {
    const showTestKeys = this.deps.readSetting(VAULT_TEST_KEYS_SETTING)?.trim().toLowerCase() === "true"
      || keyrings.some(({ id }) => TEST_KEYRINGS.includes(id));
    return { vault: { kind: "own", state }, keyrings, showTestKeys };
  }

  /** A keyring without keys is answered too, so the page always gets the one it changed. */
  private async keyring(id: string): Promise<KeyringSummary> {
    return (await this.deps.keyrings().list()).find((keyring) => keyring.id === id) ?? { id, inUse: null, keys: [] };
  }

  private requireKeyring(id: string): void {
    if (!isKeyringId(id)) throw new KeyVaultRefusal("VAULT_KEY_NOT_FOUND", "This node has no such provider or service.");
  }

  /** Only a Qwen key has an address and only a Vertex AI Search key a serving config. */
  private factsOf(keyring: string, input: KeyInput): KeyFacts {
    if (keyring === QWEN_KEYRING && input.baseUrl !== undefined) return { baseUrl: checkedQwenBaseUrl(input.baseUrl) };
    if (keyring === SEARCH_KEYRINGS.vertex_ai_search && input.servingConfig !== undefined) {
      return { servingConfig: required(input.servingConfig, "servingConfig", "Enter the serving config.") };
    }
    return {};
  }

  /** Tries the key as it will be saved: what did not change comes from the saved key. A new label needs no test. */
  private async checkChangedQwenKey(keyId: string, change: KeyChange): Promise<void> {
    const saved = await this.deps.keyrings().readKey(QWEN_KEYRING, keyId);
    if (!saved) throw new KeyVaultRefusal("VAULT_KEY_NOT_FOUND", "This key no longer exists.");
    if (!change.value && change.baseUrl === checkedQwenBaseUrl(saved.baseUrl ?? "")) return;
    await this.deps.checkQwenKey({ baseUrl: change.baseUrl ?? saved.baseUrl, value: change.value ?? saved.value });
  }

  /** The first key of a Gemini option or a search service makes it the active one; an earlier choice stays. */
  private async useItsServiceWhenNoneChosen(keyring: string): Promise<void> {
    switch (keyring) {
      case providerSecretId("GEMINI", "geminiAiStudioApiKey"): return this.deps.gemini.activateWhenNoneChosen("AI_STUDIO");
      case providerSecretId("GEMINI", "geminiVertexExpressApiKey"): return this.deps.gemini.activateWhenNoneChosen("VERTEX_EXPRESS");
      case SEARCH_KEYRINGS.serper: return this.deps.search.useWhenNoneChosen("serper");
      case SEARCH_KEYRINGS.serpapi: return this.deps.search.useWhenNoneChosen("serpapi");
      case SEARCH_KEYRINGS.vertex_ai_search: return this.deps.search.useWhenNoneChosen("vertex_ai_search");
    }
  }
}
