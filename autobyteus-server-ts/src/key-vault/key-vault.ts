import type { KeyFacts } from "autobyteus-ts/secrets/resolved-key.js";
import { SecretValue } from "autobyteus-ts/secrets/secret-value.js";
import type { KeyringSummary } from "autobyteus-ts/secrets/shared-vault-messages.js";
import { providerSecretId } from "autobyteus-ts/secrets/vault/provider-secret-id.js";
import { SecretVaultError, type SecretVaultHealth } from "autobyteus-ts/secrets/vault/secret-vault-types.js";
import { SEARCH_KEYRINGS, TEST_ONLY_SECRET_IDS, isKeyringId } from "../secret-management/catalog/provider-credential-catalog.js";
import { VAULT_TEST_KEYS_SETTING } from "../secret-management/catalog/vault-test-keys-setting.js";
import type { VaultSharing } from "../secret-management/sharing/vault-sharing.js";
import type { NodeCertificate } from "../node-https/node-certificate.js";
import { nodeHttpsAddresses } from "../node-https/node-https-addresses.js";
import type { NodeNetwork } from "../remote-access/domain/models.js";
import type { ConnectedView, NodeKeyrings } from "../secret-management/keyrings/node-keyrings.js";
import { organizationGone } from "../secret-management/keyrings/keyring-index.js";
import type { OrganizationChange } from "../secret-management/keyrings/own-keyrings.js";
import type { SearchProvisioningService } from "../agent-tools/search/search-provisioning-service.js";
import type { GeminiConfigurationService } from "../llm-management/services/gemini-configuration-service.js";
import { KeyVaultRefusal } from "./key-vault-refusal.js";
import { checkedQwenBaseUrl, type QwenKeyCheck } from "./qwen-key-check.js";

export type VaultState = SecretVaultHealth["state"] | "KEY_INDEX_MISSING";
/** What the page shows (data contract C13). */
export type KeyVaultView = Readonly<{
  vault: Readonly<{ kind: "own"; state: VaultState }> | ConnectedView["vault"];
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
 * decide labels and the organization in use, the Gemini and search services their active choice.
 */
export class KeyVault {
  constructor(private readonly deps: Readonly<{
    /** Looked up per command: the vault opens after the composition. */
    keyrings: () => NodeKeyrings;
    health: () => Promise<SecretVaultHealth>;
    gemini: Pick<GeminiConfigurationService, "activateWhenNoneChosen">;
    search: Pick<SearchProvisioningService, "useWhenNoneChosen">;
    checkQwenKey: QwenKeyCheck;
    sharing: VaultSharing;
    certificate: NodeCertificate;
    network: () => Promise<NodeNetwork>;
    readSetting: (key: string) => string | undefined;
  }>) {}

  private lastChange: Promise<unknown> = Promise.resolve();

  // An owner can act in two windows. A connect may take five seconds; sharing must not start meanwhile.
  private serialized<T>(work: () => Promise<T>): Promise<T> {
    const next = this.lastChange.then(work);
    this.lastChange = next.catch(() => undefined);
    return next;
  }

  private change<T>(work: (keys: NodeKeyrings) => Promise<T>): Promise<T> {
    return this.serialized(() => work(this.deps.keyrings()));
  }

  private editable(): void {
    const target = this.deps.keyrings().testTarget;
    if (target) throw new KeyVaultRefusal("VAULT_SET_BY_TEST_ADDRESS",
      `This test instance uses the key vault at ${target.address}, set by AUTOBYTEUS_TEST_VAULT.`);
  }

  private own<T>(work: () => Promise<T>): Promise<T> {
    return this.change(async keys => {
      if (await keys.connected()) throw new KeyVaultRefusal("VAULT_IS_ANOTHER_NODES", "Change this key on the node that shares it.");
      return work();
    });
  }

  async sharing(address?: string) {
    const { sharing } = this.deps;
    return {
      sharing: sharing.enabled,
      accessKeys: sharing.listAccessKeys(),
      ...nodeHttpsAddresses(await this.deps.network(), address, this.deps.readSetting("AUTOBYTEUS_SERVER_HOST")),
    };
  }

  setSharing(enabled: boolean, address?: string) {
    return this.change(async keys => {
      this.editable();
      if (await keys.connected()) throw new KeyVaultRefusal("VAULT_SHARING_AND_CONNECTION", "Disconnect before enabling sharing.");
      if (enabled) this.deps.certificate.ensure();
      this.deps.sharing.setEnabled(enabled);
      return this.sharing(address);
    });
  }

  createAccessKey(name: string) {
    return this.change(async () => {
      this.editable();
      if (!this.deps.sharing.enabled) throw new KeyVaultRefusal("VAULT_INPUT_INVALID", "Enable sharing first.");
      return this.deps.sharing.create(name, this.deps.certificate.ensure());
    });
  }

  renameAccessKey(id: string, name: string) {
    this.editable();
    return this.deps.sharing.rename(id, name);
  }

  revokeAccessKey(id: string) {
    this.editable();
    return this.deps.sharing.revoke(id);
  }

  connect(address: string, accessKey?: string) {
    return this.change(async keys => {
      this.editable();
      if (this.deps.sharing.enabled) throw new KeyVaultRefusal("VAULT_SHARING_AND_CONNECTION", "Turn off sharing before connecting.");
      const rings = await keys.connect(address.trim(), accessKey?.trim());
      const available = rings.filter(ring => ring.organizations.some(item => item.key && item.id === (ring.choice ?? ring.inUse)));
      for (const prefix of ["provider.google.", "search."]) {
        const options = available.filter(ring => ring.id.startsWith(prefix));
        if (options.length === 1) await this.useItsServiceWhenNoneChosen(options[0]!.id);
      }
      return this.page();
    });
  }

  disconnect() {
    return this.change(async keys => {
      this.editable();
      await keys.disconnect();
      return this.page();
    });
  }

  view(check = false): Promise<KeyVaultView> {
    // A list can tell us the other node was renamed. Persisting that must not race a disconnect or a choice.
    return this.serialized(() => this.page(check));
  }

  private async page(check = false): Promise<KeyVaultView> {
    const { state } = await this.deps.health();
    if (state !== "READY") return this.ownView(state, []);
    try {
      const result = await this.deps.keyrings().view(check);
      return { ...result, showTestKeys: this.showTestKeys(result.keyrings) };
    } catch (error) {
      if (!(error instanceof SecretVaultError)) throw error;
      if (error.code === "KEY_INDEX_MISSING") return this.ownView("KEY_INDEX_MISSING", []);
      const health = await this.deps.health();
      if (health.state === "READY") throw error;
      return this.ownView(health.state, []);
    }
  }

  addOrganization(keyring: string, input: KeyInput) {
    return this.own(() => this.add(keyring, input));
  }

  changeOrganization(keyring: string, organizationId: string, input: KeyInput) {
    return this.own(() => this.edit(keyring, organizationId, input));
  }

  private async add(keyring: string, input: KeyInput): Promise<KeyringSummary> {
    this.requireKeyring(keyring);
    const value = SecretValue.fromString(required(input.value, "value", "Enter a key."));
    const facts = this.newKeyFacts(keyring, input);
    if (keyring === QWEN_KEYRING) await this.deps.checkQwenKey({ baseUrl: facts.baseUrl, value });
    await this.deps.keyrings().addOrganization(keyring, { label: input.label ?? "", value, ...facts });
    const changed = await this.keyring(keyring);
    if (changed.inUse) await this.useItsServiceWhenNoneChosen(keyring);
    return changed;
  }

  private async edit(keyring: string, organizationId: string, input: KeyInput): Promise<KeyringSummary> {
    this.requireKeyring(keyring);
    const item = (await this.keyring(keyring)).organizations.find(org => org.id === organizationId);
    if (!item) throw organizationGone();
    const entering = !item.key && (input.value !== undefined || input.baseUrl !== undefined
      || input.servingConfig !== undefined || input.label === undefined);
    const value = entering ? SecretValue.fromString(required(input.value, "value", "Enter a key."))
      : input.value?.trim() ? SecretValue.fromString(input.value.trim()) : undefined;
    const facts = entering ? this.newKeyFacts(keyring, input) : this.factsOf(keyring, input);
    const change: OrganizationChange = {
      ...facts,
      ...(input.label === undefined ? {} : { label: input.label }),
      ...(value ? { value } : {}),
    };
    if (keyring === QWEN_KEYRING && (value || facts.baseUrl !== undefined)) {
      if (entering && value) await this.deps.checkQwenKey({ baseUrl: facts.baseUrl, value });
      else await this.checkChangedQwenKey(organizationId, change);
    }
    await this.deps.keyrings().changeOrganization(keyring, organizationId, change);
    return this.keyring(keyring);
  }

  removeOrganization(keyring: string, organizationId: string): Promise<KeyringSummary> {
    return this.own(async () => {
      this.requireKeyring(keyring);
      await this.deps.keyrings().removeOrganization(keyring, organizationId);
      return this.keyring(keyring);
    });
  }

  removeKey(keyring: string, organizationId: string): Promise<KeyringSummary> {
    return this.own(async () => {
      this.requireKeyring(keyring);
      await this.deps.keyrings().removeKey(keyring, organizationId);
      return this.keyring(keyring);
    });
  }

  useOrganization(keyring: string, organizationId: string): Promise<KeyringSummary> {
    return this.change(async keys => {
      this.editable();
      this.requireKeyring(keyring);
      await keys.useOrganization(keyring, organizationId);
      return this.keyring(keyring);
    });
  }

  private ownView(state: VaultState, keyrings: readonly KeyringSummary[]): KeyVaultView {
    return { vault: { kind: "own", state }, keyrings, showTestKeys: this.showTestKeys(keyrings) };
  }

  private showTestKeys(keyrings: readonly KeyringSummary[]): boolean {
    return this.deps.readSetting(VAULT_TEST_KEYS_SETTING)?.trim().toLowerCase() === "true"
      || keyrings.some(({ id, organizations }) => TEST_KEYRINGS.includes(id) && organizations.some(item => item.key));
  }

  /** A keyring without organizations is answered too, so the page always gets the one it changed. */
  private async keyring(id: string): Promise<KeyringSummary> {
    return (await this.deps.keyrings().list()).find((keyring) => keyring.id === id) ?? { id, inUse: null, organizations: [] };
  }

  private requireKeyring(id: string): void {
    if (!isKeyringId(id)) throw new KeyVaultRefusal("VAULT_KEY_NOT_FOUND", "This node has no such provider or service.");
  }

  private newKeyFacts(keyring: string, input: KeyInput): KeyFacts {
    return this.factsOf(keyring, keyring === SEARCH_KEYRINGS.vertex_ai_search
      ? { servingConfig: input.servingConfig ?? "" } : input);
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
  private async checkChangedQwenKey(organizationId: string, change: OrganizationChange): Promise<void> {
    const saved = await this.deps.keyrings().readKey(QWEN_KEYRING, organizationId);
    if (!saved) throw organizationGone();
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
