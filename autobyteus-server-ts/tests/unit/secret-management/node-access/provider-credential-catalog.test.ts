import { describe, expect, it } from 'vitest';
import { ProviderCredentialCatalog } from '../../../../src/secret-management/catalog/provider-credential-catalog.js';

describe('ProviderCredentialCatalog', () => {
  const catalog = new ProviderCredentialCatalog();

  it.each([
    [{ kind: 'llm', providerId: 'OPENAI', credentialSlot: 'apiKey' }, 'provider.openai.api-key'],
    [{ kind: 'media', mediaKind: 'image', providerId: 'OPENAI', credentialSlot: 'apiKey' }, 'provider.openai.api-key'],
    [{ kind: 'llm', providerId: 'GEMINI', credentialSlot: 'geminiAiStudioApiKey' }, 'provider.google.ai-studio.api-key'],
    [{ kind: 'media', mediaKind: 'audio', providerId: 'GEMINI', credentialSlot: 'geminiVertexExpressApiKey' }, 'provider.google.vertex-express.api-key'],
    [{ kind: 'agentRuntime', runtimeKind: 'claude_agent_sdk', credentialSlot: 'apiKey' }, 'provider.anthropic.api-key'],
    [{ kind: 'search', providerId: 'serper', credentialSlot: 'apiKey' }, 'search.serper.api-key'],
    [{ kind: 'llm', providerId: 'provider_SYNTHETIC', credentialSlot: 'apiKey' }, 'provider.openai-compatible.provider_synthetic.api-key'],
  ] as const)('maps an authorized consumer to its provider-owned SecretId', (consumer, expected) => {
    expect(catalog.resolve(consumer)).toBe(expected);
  });

  it.each([
    { kind: 'llm', providerId: 'AUTOBYTEUS', credentialSlot: 'apiKey' },
    { kind: 'media', mediaKind: 'image', providerId: 'AUTOBYTEUS', credentialSlot: 'apiKey' },
    { kind: 'modelDiscovery', modelKind: 'llm', providerId: 'AUTOBYTEUS', credentialSlot: 'apiKey' },
    { kind: 'llm', providerId: 'GEMINI', credentialSlot: 'apiKey' },
    { kind: 'media', mediaKind: 'image', providerId: 'ANTHROPIC', credentialSlot: 'apiKey' },
    { kind: 'search', providerId: 'tavily', credentialSlot: 'apiKey' },
    { kind: 'search', providerId: 'unknown', credentialSlot: 'apiKey' },
  ] as const)('rejects unauthorized provider/subject/slot combinations', (consumer) => {
    expect(() => catalog.resolve(consumer as never)).toThrow('SECRET_CONSUMER_NOT_AUTHORIZED');
  });

  it('no longer recognizes the removed remote AutoByteus provider secret', () => {
    expect(catalog.isKnownSecretId('provider.autobyteus.api-key' as never)).toBe(false);
    expect(catalog.isKnownSecretId('provider.openai.api-key' as never)).toBe(true);
  });

  it('authorizes an mcpServer consumer for exactly its own mcp.<uuid> entry', () => {
    const id = 'mcp.0c6f2f0a-5b7e-4c1d-9a2b-3e4f5a6b7c8d';
    expect(catalog.resolve({ kind: 'mcpServer', vaultSecretId: id as never })).toBe(id);
  });

  it.each([
    'provider.openai.api-key',
    'test.github.token',
    'test.tavily.api-key',
    'mcp.not-a-uuid',
    'mcp.0c6f2f0a-5b7e-4c1d-9a2b-3e4f5a6b7c8d.extra',
  ])('refuses an mcpServer consumer for %s', (id) => {
    expect(() => catalog.resolve({ kind: 'mcpServer', vaultSecretId: id as never })).toThrow('SECRET_CONSUMER_NOT_AUTHORIZED');
  });

  it('authorizes an applicationConfiguration consumer for exactly its own app-config.<uuid> entry', () => {
    const id = 'app-config.0c6f2f0a-5b7e-4c1d-9a2b-3e4f5a6b7c8d';
    expect(catalog.resolve({ kind: 'applicationConfiguration', vaultSecretId: id as never })).toBe(id);
    expect(catalog.isKnownSecretId(id as never)).toBe(false);
  });

  it.each([
    'provider.openai.api-key',
    'test.github.token',
    'test.tavily.api-key',
    'mcp.0c6f2f0a-5b7e-4c1d-9a2b-3e4f5a6b7c8d',
    'app-config.not-a-uuid',
    'app-config.0c6f2f0a-5b7e-4c1d-9a2b-3e4f5a6b7c8d.extra',
  ])('refuses an applicationConfiguration consumer for %s', (id) => {
    expect(() => catalog.resolve({ kind: 'applicationConfiguration', vaultSecretId: id as never })).toThrow('SECRET_CONSUMER_NOT_AUTHORIZED');
  });

  it('refuses an mcpServer consumer for an app-config.<uuid> entry', () => {
    expect(() => catalog.resolve({ kind: 'mcpServer', vaultSecretId: 'app-config.0c6f2f0a-5b7e-4c1d-9a2b-3e4f5a6b7c8d' as never })).toThrow('SECRET_CONSUMER_NOT_AUTHORIZED');
  });

  it.each(['test.github.token', 'test.tavily.api-key'])('knows and lists %s only for test-vault setup and status', (id) => {
    expect(catalog.isKnownSecretId(id as never)).toBe(true);
    expect(catalog.listFixedSecretIds()).toContain(id);
    expect(catalog.isKnownSecretId('mcp.0c6f2f0a-5b7e-4c1d-9a2b-3e4f5a6b7c8d' as never)).toBe(false);
  });
});

