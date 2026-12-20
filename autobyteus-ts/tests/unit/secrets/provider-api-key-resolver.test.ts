import { SecretValue } from '../../../src/secrets/secret-value.js';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { providerApiKeyResolver } from '../provider-api-key-resolver-test-helpers.js';

const SETTING = 'AUTOBYTEUS_TEST_VAULT';
const SYNTHETIC_DEEPSEEK = 'synthetic-deepseek-environment-value';

type ResolverModule = typeof import('../../../src/secrets/provider-api-key-resolver.js');

/** A fresh copy of the module, so `disableEnvironmentProviderApiKeySource` and the cache start clean. */
const freshResolverModule = async (): Promise<ResolverModule> => {
  vi.resetModules();
  return import('../../../src/secrets/provider-api-key-resolver.js');
};

const reveal = async (promise: Promise<{ revealToTrustedConsumer(): string }>) =>
  (await promise).revealToTrustedConsumer();

describe('provider API key resolution order: explicit, then AUTOBYTEUS_TEST_VAULT', () => {
  const address = 'https://other.invalid';
  let previous: string | undefined;

  beforeEach(() => {
    previous = process.env[SETTING];
    delete process.env[SETTING];
    vi.doMock('../../../src/secrets/test-shared-vault.js', () => ({ testSharedVault: () => ({
      resolve: async (id: string) => {
        if (id === 'provider.deepseek.api-key') return { value: SecretValue.fromString(SYNTHETIC_DEEPSEEK) };
        if (id === 'provider.qwen.api-key') return { value: SecretValue.fromString('synthetic-qwen'), baseUrl: 'https://qwen.invalid' };
        throw Object.assign(new Error('NO_KEY_IN_USE'), { code: 'NOT_FOUND' });
      },
    }) }));
  });

  afterEach(() => {
    if (previous === undefined) delete process.env[SETTING];
    else process.env[SETTING] = previous;
    vi.doUnmock('../../../src/secrets/test-shared-vault.js');
  });

  it('uses the explicit resolver when one is given, even with the variable set', async () => {
    const { resolveProviderApiKeyResolver } = await freshResolverModule();
    process.env[SETTING] = address;
    const resolver = resolveProviderApiKeyResolver(providerApiKeyResolver('synthetic-explicit'));
    await expect(reveal(resolver.resolve('DEEPSEEK'))).resolves.toBe('synthetic-explicit');
  });

  it('fails with MissingApiKeyError for the provider when the variable is unset', async () => {
    const { resolveProviderApiKeyResolver } = await freshResolverModule();
    const failure = await resolveProviderApiKeyResolver().resolve('DEEPSEEK').catch((error: unknown) => error);
    expect(failure).toMatchObject({ kind: 'missing_api_key', providerId: 'DEEPSEEK' });
  });

  it('reads the key from the test vault the variable names, at the moment it is needed', async () => {
    const { resolveProviderApiKeyResolver } = await freshResolverModule();
    const resolver = resolveProviderApiKeyResolver();
    process.env[SETTING] = address;
    await expect(reveal(resolver.resolve('DEEPSEEK'))).resolves.toBe(SYNTHETIC_DEEPSEEK);
  });

  it('takes the Qwen address from the same answer and names a missing key', async () => {
    const { resolveProviderApiKeyResolver } = await freshResolverModule();
    process.env[SETTING] = address;
    const resolver = resolveProviderApiKeyResolver();
    const key = await resolver.resolve('QWEN');
    expect(resolver.baseUrlOf?.(key)).toBe('https://qwen.invalid');
    await expect(resolver.resolve('OPENAI')).rejects.toThrow('missing capability provider.openai.api-key');
    await expect(resolver.resolve('UNKNOWN')).rejects.toThrow('SECRET_PROVIDER_UNKNOWN');
  });

  it('is off after disableEnvironmentProviderApiKeySource (applications that own a vault)', async () => {
    const { disableEnvironmentProviderApiKeySource, resolveProviderApiKeyResolver } = await freshResolverModule();
    process.env[SETTING] = address;
    disableEnvironmentProviderApiKeySource();
    const failure = await resolveProviderApiKeyResolver().resolve('DEEPSEEK').catch((error: unknown) => error);
    expect(failure).toMatchObject({ kind: 'missing_api_key', providerId: 'DEEPSEEK' });
  });

  it('lets a client built without a resolver use the test vault (no extra key code)', async () => {
    vi.resetModules();
    const { DeepSeekLLM } = await import('../../../src/llm/api/deepseek-llm.js');
    const { LLMModel } = await import('../../../src/llm/models.js');
    const { LLMProvider } = await import('../../../src/llm/providers.js');
    const { LLMConfig } = await import('../../../src/llm/utils/llm-config.js');
    process.env[SETTING] = address;
    const llm = new DeepSeekLLM(new LLMModel({
      name: 'deepseek-v4-flash',
      value: 'deepseek-v4-flash',
      canonicalName: 'deepseek-v4-flash',
      provider: LLMProvider.DEEPSEEK,
    }), new LLMConfig());
    try {
      const client = await (llm as unknown as { providerClient: { get(): Promise<{ apiKey: string }> } }).providerClient.get();
      expect(client.apiKey).toBe(SYNTHETIC_DEEPSEEK);
    } finally {
      await llm.cleanup();
    }
  });
});
