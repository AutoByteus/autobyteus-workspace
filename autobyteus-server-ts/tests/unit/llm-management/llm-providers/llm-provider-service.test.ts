import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SecretValue } from 'autobyteus-ts';
import { LLMProvider } from 'autobyteus-ts/llm/providers.js';
import {
  LlmProviderService,
} from '../../../../src/llm-management/llm-providers/services/llm-provider-service.js';

describe('LlmProviderService', () => {
  const provider = (id: LLMProvider, name: string, catalogMode: 'STATIC' | 'DISCOVERED' = 'STATIC') => ({
    id, name, providerType: id, isCustom: false, baseUrl: null, catalogMode,
  });
  const openAiProvider = provider(LLMProvider.OPENAI, 'OpenAI');
  const geminiProvider = provider(LLMProvider.GEMINI, 'Gemini');
  const lmStudioProvider = provider(LLMProvider.LMSTUDIO, 'LM Studio', 'DISCOVERED');
  const qwenProvider = provider(LLMProvider.QWEN, 'Qwen');
  const builtInProviders = [openAiProvider, geminiProvider, lmStudioProvider, qwenProvider];
  const customEndpoint = {
    id: 'provider_internal_gateway',
    name: 'Internal Gateway',
    providerType: LLMProvider.OPENAI_COMPATIBLE,
    baseUrl: 'https://gateway.example.com/v1',
  };

  const builtInCatalog = {
    listProviders: vi.fn(), getProvider: vi.fn(), isBuiltInProviderId: vi.fn(),
  };
  const customProviderStore = {
    listProviders: vi.fn(), getProviderById: vi.fn(), createProvider: vi.fn(), deleteProvider: vi.fn(),
  };
  const modelCatalogService = {
    seedCustomProvider: vi.fn(), removeCustomProvider: vi.fn(),
  };
  const discovery = { probeEndpoint: vi.fn() };
  const secretManagement = {
    saveForConsumer: vi.fn(), removeForConsumer: vi.fn(),
    getStatusForConsumer: vi.fn(), resolveForUse: vi.fn(),
  };
  const secretVaultRuntime = {
    requireService: vi.fn(() => secretManagement), getHealth: vi.fn(),
  };
  const geminiConfigurationService = {
    getSetupStatus: vi.fn(), activateOption: vi.fn(),
  };

  const createService = () => new LlmProviderService(
    builtInCatalog as never,
    customProviderStore as never,
    modelCatalogService as never,
    discovery,
    secretVaultRuntime as never,
    geminiConfigurationService as never,
  );
  const missingGeminiSetup = () => ({
    activeMode: null,
    selection: { kind: 'unconfigured' },
    aiStudioStatus: 'MISSING',
    vertexExpressStatus: 'MISSING',
    vertexProjectStatus: 'MISSING',
    project: null,
    location: null,
  });

  beforeEach(() => {
    vi.clearAllMocks();
    builtInCatalog.listProviders.mockReturnValue(builtInProviders);
    builtInCatalog.getProvider.mockImplementation((id: string) =>
      builtInProviders.find((candidate) => candidate.id === id));
    builtInCatalog.isBuiltInProviderId.mockImplementation((id: string) =>
      builtInProviders.some((candidate) => candidate.id === id));
    customProviderStore.listProviders.mockResolvedValue([]);
    customProviderStore.getProviderById.mockResolvedValue(null);
    customProviderStore.createProvider.mockResolvedValue(customEndpoint);
    customProviderStore.deleteProvider.mockResolvedValue(undefined);
    modelCatalogService.seedCustomProvider.mockResolvedValue(undefined);
    discovery.probeEndpoint.mockResolvedValue([{ id: 'model-a', name: 'Model A' }]);
    secretManagement.saveForConsumer.mockResolvedValue(undefined);
    secretManagement.removeForConsumer.mockResolvedValue(undefined);
    secretManagement.getStatusForConsumer.mockResolvedValue('CONFIGURED');
    secretManagement.resolveForUse.mockResolvedValue(SecretValue.fromString('previous-key'));
    secretVaultRuntime.getHealth.mockResolvedValue({ state: 'READY', instructionCode: null });
    geminiConfigurationService.getSetupStatus.mockResolvedValue(missingGeminiSetup());
  });

  it('lists credential settings from local authorities with credential-free catalog descriptors', async () => {
    const result = await createService().listProviderCredentialSettings('autobyteus');

    expect(result.find(({ provider: descriptor }) => descriptor.id === LLMProvider.OPENAI))
      .toEqual({ provider: openAiProvider, apiKeyConfigured: true });
    expect(result.find(({ provider: descriptor }) => descriptor.id === LLMProvider.LMSTUDIO))
      .toEqual({ provider: lmStudioProvider, apiKeyConfigured: true });
    expect(result[0]?.provider).not.toHaveProperty('apiKeyConfigured');
    expect(modelCatalogService.seedCustomProvider).not.toHaveBeenCalled();
  });

  it('probes custom providers with normalized input and no returned credential', async () => {
    await expect(createService().probeCustomProvider({
      name: ' Internal Gateway ', baseUrl: 'https://gateway.example.com/v1/', apiKey: ' key ',
    })).resolves.toEqual({ discoveredModels: [{ id: 'model-a', name: 'Model A' }] });
    expect(discovery.probeEndpoint).toHaveBeenCalledWith({
      baseUrl: 'https://gateway.example.com/v1', apiKey: 'key',
    });
  });

  it('creates a custom provider from one probe and seeds that exact prepared result', async () => {
    const result = await createService().createCustomProvider({
      name: 'Internal Gateway', baseUrl: 'https://gateway.example.com/v1', apiKey: 'synthetic-key',
    });

    expect(result).toEqual({
      provider: { ...customEndpoint, isCustom: true, catalogMode: 'DISCOVERED' },
      apiKeyConfigured: true,
    });
    expect(discovery.probeEndpoint).toHaveBeenCalledTimes(1);
    expect(modelCatalogService.seedCustomProvider).toHaveBeenCalledWith(
      customEndpoint, [{ id: 'model-a', name: 'Model A' }],
    );
    expect(secretManagement.saveForConsumer).toHaveBeenCalledWith({
      consumer: { kind: 'llm', providerId: customEndpoint.id, credentialSlot: 'apiKey' },
      value: expect.any(SecretValue),
    });
  });

  it('compensates custom metadata and credential state when persistence or seeding fails', async () => {
    secretManagement.saveForConsumer.mockRejectedValueOnce(new Error('synthetic vault failure'));
    await expect(createService().createCustomProvider({
      name: 'Internal Gateway', baseUrl: customEndpoint.baseUrl, apiKey: 'synthetic-key',
    })).rejects.toThrow('synthetic vault failure');
    expect(customProviderStore.deleteProvider).toHaveBeenCalledWith(customEndpoint.id);
    expect(modelCatalogService.seedCustomProvider).not.toHaveBeenCalled();

    secretManagement.saveForConsumer.mockResolvedValueOnce(undefined);
    modelCatalogService.seedCustomProvider.mockRejectedValueOnce(new Error('synthetic mapping failure'));
    await expect(createService().createCustomProvider({
      name: 'Internal Gateway', baseUrl: customEndpoint.baseUrl, apiKey: 'synthetic-key',
    })).rejects.toThrow('synthetic mapping failure');
    expect(secretManagement.removeForConsumer).toHaveBeenCalledWith({
      kind: 'llm', providerId: customEndpoint.id, credentialSlot: 'apiKey',
    });
  });

  it('removes only the exact custom provider source and rejects built-in deletion', async () => {
    customProviderStore.getProviderById.mockResolvedValueOnce(customEndpoint);
    await expect(createService().deleteCustomProvider(customEndpoint.id)).resolves.toEqual({
      providerId: customEndpoint.id, deleted: true,
    });
    expect(secretManagement.removeForConsumer).toHaveBeenCalledBefore(customProviderStore.deleteProvider);
    expect(modelCatalogService.removeCustomProvider).toHaveBeenCalledWith(customEndpoint.id);
    await expect(createService().deleteCustomProvider('OPENAI'))
      .rejects.toThrow("Deleting built-in providers is not supported. Received 'OPENAI'.");
  });

  it('checks a replacement key against the saved custom address before saving; built-ins are not eligible', async () => {
    const service = createService();
    await expect(service.replaceCustomProviderKey('OPENAI', 'synthetic')).rejects.toThrow('Unknown provider');
    customProviderStore.getProviderById.mockResolvedValue(customEndpoint);
    customProviderStore.listProviders.mockResolvedValue([customEndpoint]);
    discovery.probeEndpoint.mockRejectedValueOnce(new Error('rejected'));
    await expect(service.replaceCustomProviderKey(customEndpoint.id, 'bad')).rejects.toThrow('rejected');
    expect(secretManagement.saveForConsumer).not.toHaveBeenCalled();
    await expect(service.replaceCustomProviderKey(customEndpoint.id, 'synthetic')).resolves.toMatchObject({
      provider: { id: customEndpoint.id }, apiKeyConfigured: true,
    });
    expect(discovery.probeEndpoint).toHaveBeenLastCalledWith({ baseUrl: customEndpoint.baseUrl, apiKey: 'synthetic' });
    expect(secretManagement.saveForConsumer).toHaveBeenCalledOnce();
  });

  it('returns Gemini command state without dynamic catalog activity', async () => {
    const configured = {
      ...missingGeminiSetup(), activeMode: 'AI_STUDIO', selection: { kind: 'aiStudio' },
      aiStudioStatus: 'CONFIGURED',
    };
    geminiConfigurationService.activateOption.mockResolvedValue(configured);
    const expected = {
      setup: configured,
      credentialSetting: { provider: geminiProvider, apiKeyConfigured: true },
    };
    const service = createService();
    await expect(service.activateGeminiOption('AI_STUDIO')).resolves.toEqual(expected);
    expect(modelCatalogService.seedCustomProvider).not.toHaveBeenCalled();
  });
});
