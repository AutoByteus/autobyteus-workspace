import { MissingApiKeyError } from './provider-api-key-error.js';
import type { SecretValue } from './secret-value.js';
import { TEST_VAULT_SETTING_NAME } from './test-vault-setting.js';

export type ProviderApiKeySlot =
  | 'apiKey'
  | 'geminiAiStudioApiKey'
  | 'geminiVertexExpressApiKey';

/** Storage-neutral point-of-use capability injected into provider clients. */
export interface ProviderApiKeyResolver {
  resolve(providerId: string, slot?: ProviderApiKeySlot): Promise<SecretValue>;
  /** The address that belongs to a key this resolver handed out, when the key has one of its own (Qwen). */
  baseUrlOf?(key: SecretValue): string | undefined;
  /** The provider refused this key, which the resolver handed out. */
  noteRefused?(key: SecretValue): Promise<void>;
}

// The server disables the default: only an explicit resolver may select a provider key for its runs.
// Direct TS clients open the test connection lazily, once per selected address; a failed open is not cached.
let environmentSourceEnabled = true;
type Client = import('./shared-vault-client.js').SharedVaultClient;
const clients = new Map<string, Client>();
const issued = new WeakMap<SecretValue, { client: Client; baseUrl?: string }>();

/**
 * A vault that could not be opened, reported for one provider: same name,
 * `code` and `instructionCode` (callers classify by code), message naming the
 * provider, the original as `cause`.
 */
const namingProvider = (error: unknown, providerId: string): unknown => {
  if (!(error instanceof Error)) return error;
  const named = new Error(`${error.message} (key for ${providerId})`, { cause: error });
  named.name = error.name;
  const { code, instructionCode } = error as { code?: unknown; instructionCode?: unknown };
  return Object.assign(named, { code, instructionCode });
};

export const disableEnvironmentProviderApiKeySource = (): void => {
  environmentSourceEnabled = false;
  clients.clear();
};

const environmentProviderApiKeyResolver: ProviderApiKeyResolver = Object.freeze({
  async resolve(providerId: string, slot: ProviderApiKeySlot = 'apiKey'): Promise<SecretValue> {
    const address = environmentSourceEnabled ? process.env[TEST_VAULT_SETTING_NAME]?.trim() : undefined;
    if (!address) throw new MissingApiKeyError(providerId);
    const { providerSecretId } = await import('./vault/provider-secret-id.js');
    const { testSharedVault } = await import('./test-shared-vault.js');
    const id = providerSecretId(providerId, slot);
    try {
      const client = clients.get(address) ?? testSharedVault(address);
      clients.set(address, client);
      const key = await client.resolve(id);
      issued.set(key.value, { client, baseUrl: key.baseUrl });
      return key.value;
    } catch (error) {
      if ((error as { code?: string }).code === 'NOT_FOUND') {
        const missing = new MissingApiKeyError(providerId);
        missing.message = `missing capability ${id} for ${providerId} at ${address}: ${(error as Error).message}`;
        throw missing;
      }
      throw namingProvider(error, providerId);
    }
  },
  baseUrlOf: (value: SecretValue) => issued.get(value)?.baseUrl,
  async noteRefused(value: SecretValue) { issued.get(value)?.client.askAnew(); },
});

/**
 * The resolver a client uses: the one it was given, else the environment
 * default (the test vault named by `AUTOBYTEUS_TEST_VAULT`, looked up when a
 * key is needed). With neither, resolution fails with `MissingApiKeyError`.
 */
export const resolveProviderApiKeyResolver = (
  explicit?: ProviderApiKeyResolver,
): ProviderApiKeyResolver => explicit ?? environmentProviderApiKeyResolver;
