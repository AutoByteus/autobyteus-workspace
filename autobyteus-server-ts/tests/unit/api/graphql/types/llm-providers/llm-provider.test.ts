import 'reflect-metadata';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockModelCatalogService = vi.hoisted(() => ({
  listProviderModelCatalogSnapshots: vi.fn(),
  ensureProviderModelCatalog: vi.fn(),
  reloadProviderModelCatalog: vi.fn(),
  runtimeModelSelectionCatalog: vi.fn(),
}));

const mockLlmProviderService = vi.hoisted(() => ({
  listProviderCredentialSettings: vi.fn(),
  getGeminiConfigurationStatus: vi.fn(),
  getQwenSetupStatus: vi.fn(),
  saveQwenConfiguration: vi.fn(),
  saveGeminiOptionConfiguration: vi.fn(),
  activateGeminiOption: vi.fn(),
  setProviderApiKey: vi.fn(),
  probeCustomProvider: vi.fn(),
  createCustomProvider: vi.fn(),
  deleteCustomProvider: vi.fn(),
}));

vi.mock('../../../../../../src/llm-management/services/model-catalog-service.js', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  getModelCatalogService: () => mockModelCatalogService,
}));
vi.mock('../../../../../../src/llm-management/llm-providers/services/llm-provider-service.js', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  getLlmProviderService: () => mockLlmProviderService,
}));

import { LlmProviderResolver } from '../../../../../../src/api/graphql/types/llm-provider.js';
import { ModelListUnavailableError } from '../../../../../../src/llm-management/services/model-catalog-service.js';
import { RuntimeKind } from '../../../../../../src/runtime-management/runtime-kind-enum.js';
import {
  QwenConfigurationError,
  QWEN_CONFIGURATION_REPAIR_REQUIRED,
  QWEN_CONFIGURATION_SAVE_FAILED_PREVIOUS_RESTORED,
} from '../../../../../../src/llm-management/llm-providers/services/llm-provider-service.js';

const provider = (id: string, isCustom = false) => ({
  id,
  name: id === 'OPENAI' ? 'OpenAI' : id,
  providerType: isCustom ? 'OPENAI_COMPATIBLE' : id,
  isCustom,
  baseUrl: isCustom ? 'https://gateway.example.com/v1' : null,
  catalogMode: isCustom ? 'DISCOVERED' : 'STATIC',
});
const setting = (id: string, apiKeyConfigured: boolean, isCustom = false) => ({
  provider: provider(id, isCustom),
  apiKeyConfigured,
});
const setupStatus = (overrides: Record<string, unknown> = {}) => ({
  activeMode: null,
  selection: { kind: 'unconfigured' },
  aiStudioStatus: 'MISSING',
  vertexExpressStatus: 'MISSING',
  vertexProjectStatus: 'MISSING',
  project: null,
  location: null,
  ...overrides,
});

describe('LlmProviderResolver', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockModelCatalogService.listProviderModelCatalogSnapshots.mockResolvedValue([]);
    mockLlmProviderService.listProviderCredentialSettings.mockResolvedValue([]);
    mockLlmProviderService.getGeminiConfigurationStatus.mockResolvedValue(setupStatus());
    mockLlmProviderService.getQwenSetupStatus.mockResolvedValue({
      effectiveBaseUrl: 'https://default.example/v1',
      endpointSource: 'DEFAULT',
    });
  });

  it('returns credential settings separately from credential-free catalog providers', async () => {
    mockLlmProviderService.listProviderCredentialSettings.mockResolvedValue([
      setting('OPENAI', true),
    ]);

    await expect(new LlmProviderResolver().providerCredentialSettings('autobyteus'))
      .resolves.toEqual([{ provider: provider('OPENAI'), apiKeyConfigured: true }]);
    expect(mockLlmProviderService.listProviderCredentialSettings).toHaveBeenCalledWith('autobyteus');
    expect(mockModelCatalogService.listProviderModelCatalogSnapshots).not.toHaveBeenCalled();
  });

  it('maps tight Gemini setup state and preserves unavailable option status as null', async () => {
    mockLlmProviderService.getGeminiConfigurationStatus.mockResolvedValue(setupStatus({
      activeMode: 'VERTEX_PROJECT',
      selection: { kind: 'vertexProject', project: 'project-id', location: 'global' },
      aiStudioStatus: 'UNAVAILABLE',
      vertexExpressStatus: 'CONFIGURED',
      vertexProjectStatus: 'CONFIGURED',
      project: 'project-id',
      location: 'global',
    }));
    await expect(new LlmProviderResolver().getGeminiSetupConfig()).resolves.toEqual({
      activeMode: 'VERTEX_PROJECT',
      aiStudioConfigured: null,
      vertexExpressConfigured: true,
      vertexProject: { project: 'project-id', location: 'global' },
    });
  });

  it('maps compound Gemini save and activation results without refetch', async () => {
    const setup = setupStatus({
      activeMode: 'AI_STUDIO', selection: { kind: 'aiStudio' }, aiStudioStatus: 'CONFIGURED',
    });
    const commandResult = { setup, credentialSetting: setting('GEMINI', true) };
    mockLlmProviderService.saveGeminiOptionConfiguration.mockResolvedValue(commandResult);
    mockLlmProviderService.activateGeminiOption.mockResolvedValue(commandResult);
    const expected = {
      setup: {
        activeMode: 'AI_STUDIO', aiStudioConfigured: true,
        vertexExpressConfigured: false, vertexProject: null,
      },
      credentialSetting: setting('GEMINI', true),
    };
    const resolver = new LlmProviderResolver();
    await expect(resolver.saveGeminiAiStudio('synthetic-key', true)).resolves.toEqual(expected);
    await expect(resolver.useGeminiMode('AI_STUDIO' as any)).resolves.toEqual(expected);
  });

  it('returns the exact credential setting from an ordinary save', async () => {
    mockLlmProviderService.setProviderApiKey.mockResolvedValue(setting('OPENAI', true));
    await expect(new LlmProviderResolver().saveProviderApiKey('OPENAI', 'synthetic-key'))
      .resolves.toEqual(setting('OPENAI', true));
    expect(mockLlmProviderService.setProviderApiKey).toHaveBeenCalledWith('OPENAI', 'synthetic-key');
  });

  it('maps Qwen setup without a duplicate Boolean and returns compound save state', async () => {
    const commandResult = {
      setup: { effectiveBaseUrl: 'https://regional.example/v1', endpointSource: 'CONFIGURED' },
      credentialSetting: setting('QWEN', true),
    };
    mockLlmProviderService.saveQwenConfiguration.mockResolvedValue(commandResult);
    const resolver = new LlmProviderResolver();

    await expect(resolver.qwenSetupStatus()).resolves.toEqual({
      effectiveBaseUrl: 'https://default.example/v1', endpointSource: 'DEFAULT',
    });
    await expect(resolver.saveQwenConfiguration({
      baseUrl: 'https://regional.example/v1', apiKey: 'synthetic-key',
    })).resolves.toEqual(commandResult);
  });

  it.each([
    [QWEN_CONFIGURATION_SAVE_FAILED_PREVIOUS_RESTORED, 'previous configuration is still active'],
    [QWEN_CONFIGURATION_REPAIR_REQUIRED, 'needs repair'],
  ] as const)('allowlists sanitized Qwen failure code %s', async (code, message) => {
    mockLlmProviderService.saveQwenConfiguration.mockRejectedValue(new QwenConfigurationError(code));
    await expect(new LlmProviderResolver().saveQwenConfiguration({
      baseUrl: 'https://regional.example/v1', apiKey: 'synthetic-key',
    })).rejects.toMatchObject({
      message: expect.stringContaining(message),
      extensions: { code },
    });
  });

  it('keeps custom command contracts exact and credential-free on probe', async () => {
    mockLlmProviderService.probeCustomProvider.mockResolvedValue({
      discoveredModels: [{ id: 'model-a', name: 'Model A' }],
    });
    mockLlmProviderService.createCustomProvider.mockResolvedValue(
      setting('provider_gateway', true, true),
    );
    mockLlmProviderService.deleteCustomProvider.mockResolvedValue({
      providerId: 'provider_gateway', deleted: true,
    });
    const resolver = new LlmProviderResolver();
    const input = {
      name: 'Internal Gateway', baseUrl: 'https://gateway.example.com/v1', apiKey: 'synthetic-key',
    };
    await expect(resolver.probeCustomProvider(input)).resolves.toEqual({
      discoveredModels: [{ id: 'model-a', name: 'Model A' }],
    });
    await expect(resolver.createCustomProvider(input))
      .resolves.toEqual(setting('provider_gateway', true, true));
    await expect(resolver.deleteCustomProvider('provider_gateway'))
      .resolves.toEqual({ providerId: 'provider_gateway', deleted: true });
  });

  it('maps local provider snapshots without coupling credential reads', async () => {
    const snapshot = {
      runtimeKind: 'autobyteus',
      ownerProvider: provider('OPENAI'),
      sources: [],
      llmModels: [{
        model_identifier: 'gpt', display_name: 'GPT', description: null,
        value: 'gpt', canonical_name: 'gpt', provider_id: 'OPENAI',
        provider_name: 'OpenAI', provider_type: 'OPENAI', runtime: 'api',
        max_context_tokens: null, active_context_tokens: null,
        max_input_tokens: null, max_output_tokens: null, resolved_model_metadata: null,
      }],
      audioModels: [], imageModels: [], videoModels: [],
    };
    mockModelCatalogService.listProviderModelCatalogSnapshots.mockResolvedValue([snapshot]);

    await expect(new LlmProviderResolver().providerModelCatalogSnapshots('autobyteus'))
      .resolves.toEqual([expect.objectContaining({
        runtimeKind: 'autobyteus',
        ownerProvider: provider('OPENAI'),
        llmModels: [expect.objectContaining({ modelIdentifier: 'gpt', name: 'GPT' })],
      })]);
    expect(mockModelCatalogService.listProviderModelCatalogSnapshots)
      .toHaveBeenCalledWith('autobyteus');
    expect(mockLlmProviderService.listProviderCredentialSettings).not.toHaveBeenCalled();
  });

  it('maps normalized offered rows without an alias target transport', async () => {
    const claudeRow = (id: string, name: string, extra: Record<string, unknown> = {}) => ({
      model_identifier: id, display_name: name, description: null,
      value: id, canonical_name: 'claude-opus-5-5[1m]', provider_id: 'ANTHROPIC',
      provider_name: 'Anthropic', provider_type: 'ANTHROPIC', runtime: 'api',
      max_context_tokens: null, active_context_tokens: null,
      max_input_tokens: null, max_output_tokens: null, resolved_model_metadata: null,
      ...extra,
    });
    mockModelCatalogService.listProviderModelCatalogSnapshots.mockResolvedValue([{
      runtimeKind: 'claude_agent_sdk',
      ownerProvider: provider('ANTHROPIC'),
      sources: [],
      llmModels: [
        claudeRow('opus[1m]', 'Opus (1M context)', {
          selection_presentation: { recommended: true, aliasOfModelIdentifier: null },
        }),
        claudeRow('plain', 'Plain'),
      ],
      audioModels: [], imageModels: [], videoModels: [],
    }]);

    const [snapshot] = await new LlmProviderResolver().providerModelCatalogSnapshots('claude_agent_sdk');
    expect(snapshot?.llmModels.map((model) => [
      model.modelIdentifier, model.canonicalName, model.selectionPresentation,
    ])).toEqual([
      ['opus[1m]', 'claude-opus-5-5[1m]', { recommended: true }],
      ['plain', 'claude-opus-5-5[1m]', null],
    ]);
  });

  it('resolves exact current descriptors separately without adding them to offered snapshots', async () => {
    const raw = { model_identifier: 'default', display_name: 'Default', description: null,
      value: 'default', canonical_name: 'claude-opus-5-5[1m]', provider_id: 'ANTHROPIC',
      provider_name: 'Anthropic', provider_type: 'ANTHROPIC', runtime: 'api', config_schema: null };
    mockModelCatalogService.runtimeModelSelectionCatalog.mockResolvedValue({ offeredModels: [],
      findExactCurrent: (id: string) => id === 'default' ? raw : null });
    await expect(new LlmProviderResolver().runtimeCurrentModelDescriptors('claude_agent_sdk',
      ['default', 'default', 'missing'])).resolves.toEqual([
      { identifier: 'default', model: expect.objectContaining({ modelIdentifier: 'default', canonicalName: 'claude-opus-5-5[1m]' }) },
      { identifier: 'missing', model: null },
    ]);
    expect(mockModelCatalogService.runtimeModelSelectionCatalog).toHaveBeenCalledExactlyOnceWith('claude_agent_sdk');
  });

  it('fails the descriptor query when the runtime list could not be read, instead of answering "not offered" (model: null)', async () => {
    mockModelCatalogService.runtimeModelSelectionCatalog.mockRejectedValue(new ModelListUnavailableError(RuntimeKind.CLAUDE_AGENT_SDK));
    await expect(new LlmProviderResolver().runtimeCurrentModelDescriptors('claude_agent_sdk', ['opus']))
      .rejects.toThrow('Claude Agent SDK returned no models.');
  });

  it('delegates exact-provider ensure and reload mutations', async () => {
    const snapshot = {
      runtimeKind: 'autobyteus',
      ownerProvider: { ...provider('OLLAMA'), catalogMode: 'DISCOVERED' },
      sources: [{
        state: 'READY', modelCount: 0,
        successfulUnitCount: 1, failedUnitCount: 0, safeMessage: null,
      }],
      llmModels: [], audioModels: [], imageModels: [], videoModels: [],
    };
    mockModelCatalogService.ensureProviderModelCatalog.mockResolvedValue(snapshot);
    mockModelCatalogService.reloadProviderModelCatalog.mockResolvedValue(snapshot);
    const resolver = new LlmProviderResolver();

    await expect(resolver.ensureProviderModelCatalog('OLLAMA', 'autobyteus'))
      .resolves.toMatchObject({ ownerProvider: { id: 'OLLAMA' } });
    await expect(resolver.reloadProviderModelCatalog('OLLAMA', 'autobyteus'))
      .resolves.toMatchObject({ sources: [expect.objectContaining({ state: 'READY' })] });
    expect(mockModelCatalogService.ensureProviderModelCatalog)
      .toHaveBeenCalledWith('OLLAMA', 'autobyteus');
    expect(mockModelCatalogService.reloadProviderModelCatalog)
      .toHaveBeenCalledWith('OLLAMA', 'autobyteus');
  });
});
