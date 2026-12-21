import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createGeminiClient, resolveGeminiKey } from '../../../src/utils/gemini-helper.js';
import type { GeminiRuntimeSelection } from '../../../src/utils/gemini-runtime.js';
import { SecretValue } from '../../../src/secrets/secret-value.js';
import type {
  ProviderApiKeyResolver,
  ProviderApiKeySlot,
} from '../../../src/secrets/provider-api-key-resolver.js';

const constructorMock = vi.fn();

vi.mock('@google/genai', () => ({
  GoogleGenAI: class {
    constructor(options: unknown) {
      constructorMock(options);
    }
  },
}));

const resolverFor = (input: {
  aiStudio?: string;
  vertexExpress?: string;
}): ProviderApiKeyResolver => ({
  resolve: vi.fn(async (_providerId: string, slot: ProviderApiKeySlot = 'apiKey') => {
    const value = slot === 'geminiVertexExpressApiKey'
      ? input.vertexExpress
      : slot === 'geminiAiStudioApiKey'
        ? input.aiStudio
        : undefined;
    if (value === undefined) throw new Error('SYNTHETIC_API_KEY_MISSING');
    return SecretValue.fromString(value);
  }),
});

/** The client as GeminiLLM makes it: the active mode's key, then the client with its transport. */
const clientFor = async (
  selection: Parameters<typeof createGeminiClient>[0],
  resolver: Parameters<typeof resolveGeminiKey>[1],
  transport?: Parameters<typeof createGeminiClient>[2],
) => createGeminiClient(selection, await resolveGeminiKey(selection, resolver, transport), transport);

describe('Gemini runtime selection and SDK construction', () => {
  beforeEach(() => constructorMock.mockClear());

  it('constructs exact AI Studio options and resolves only its selected slot', async () => {
    const resolver = resolverFor({ aiStudio: 'synthetic-ai-studio-key' });
    const { runtimeInfo } = await clientFor(
      { kind: 'aiStudio' },
      resolver,
    );

    expect(runtimeInfo).toEqual({ runtime: 'api_key', project: null, location: null });
    expect(constructorMock).toHaveBeenCalledWith({ apiKey: 'synthetic-ai-studio-key' });
    expect(resolver.resolve).toHaveBeenCalledWith('GEMINI', 'geminiAiStudioApiKey');
  });

  it('constructs exact Vertex Express options and resolves only its selected slot', async () => {
    const resolver = resolverFor({ vertexExpress: 'synthetic-vertex-express-key' });
    const { runtimeInfo } = await clientFor(
      { kind: 'vertexExpress' },
      resolver,
    );

    expect(runtimeInfo).toEqual({ runtime: 'vertex', project: null, location: null });
    expect(constructorMock).toHaveBeenCalledWith({
      vertexai: true,
      apiKey: 'synthetic-vertex-express-key',
    });
    expect(resolver.resolve).toHaveBeenCalledWith('GEMINI', 'geminiVertexExpressApiKey');
  });

  it('constructs exact Vertex Project options without resolving any key', async () => {
    const resolver = resolverFor({});
    const { runtimeInfo } = await clientFor(
      {
        kind: 'vertexProject',
        project: 'synthetic-project',
        location: 'synthetic-location',
      },
      resolver,
    );

    expect(runtimeInfo).toEqual({
      runtime: 'vertex',
      project: 'synthetic-project',
      location: 'synthetic-location',
    });
    expect(constructorMock).toHaveBeenCalledWith({
      vertexai: true,
      project: 'synthetic-project',
      location: 'synthetic-location',
    });
    expect(resolver.resolve).not.toHaveBeenCalled();
  });

  it('does not consult ambient Gemini credential aliases', async () => {
    process.env.GEMINI_API_KEY = 'ambient-key-that-must-not-be-used';
    const resolver = resolverFor({ aiStudio: 'explicit-key' });
    await clientFor({ kind: 'aiStudio' }, resolver);
    expect(constructorMock).toHaveBeenCalledWith({ apiKey: 'explicit-key' });
    delete process.env.GEMINI_API_KEY;
  });

  it('fails unconfigured without resolving or constructing a client', async () => {
    const resolver = resolverFor({});
    await expect(
      clientFor({ kind: 'unconfigured' }, resolver),
    ).rejects.toThrow('GEMINI_RUNTIME_UNCONFIGURED');
    expect(resolver.resolve).not.toHaveBeenCalled();
    expect(constructorMock).not.toHaveBeenCalled();
  });
});

const RELAY = 'http://127.0.0.1:45999/relay/fixture';
const SINGLE_ATTEMPT = { retryOptions: { attempts: 1 } };
const VERTEX_PROJECT: GeminiRuntimeSelection = {
  kind: 'vertexProject',
  project: 'synthetic-project',
  location: 'synthetic-location',
};

describe('Gemini client transport: a base URL (a provider relay) and single attempt', () => {
  beforeEach(() => constructorMock.mockClear());

  it('sends AI Studio calls to the base URL and resolves only its slot', async () => {
    const resolver = resolverFor({ aiStudio: 'synthetic-ai-studio-key' });
    const { runtimeInfo } = await clientFor(
      { kind: 'aiStudio' },
      resolver,
      { baseUrl: RELAY },
    );

    expect(runtimeInfo).toEqual({ runtime: 'api_key', project: null, location: null });
    expect(constructorMock).toHaveBeenCalledOnce();
    expect(constructorMock).toHaveBeenCalledWith({
      httpOptions: { baseUrl: RELAY },
      apiKey: 'synthetic-ai-studio-key',
    });
    expect(resolver.resolve).toHaveBeenCalledOnce();
    expect(resolver.resolve).toHaveBeenCalledWith('GEMINI', 'geminiAiStudioApiKey');
  });

  it('keeps the single-attempt retry options next to the base URL', async () => {
    await clientFor(
      { kind: 'aiStudio' },
      resolverFor({ aiStudio: 'synthetic-ai-studio-key' }),
      { singleAttempt: true, baseUrl: RELAY },
    );

    expect(constructorMock).toHaveBeenCalledWith({
      httpOptions: { retryOptions: { attempts: 1 }, baseUrl: RELAY },
      apiKey: 'synthetic-ai-studio-key',
    });
  });

  it.each<[string, GeminiRuntimeSelection]>([
    ['Vertex Express', { kind: 'vertexExpress' }],
    ['Vertex Project', VERTEX_PROJECT],
    ['an unconfigured runtime', { kind: 'unconfigured' }],
  ])('refuses a base URL on %s before resolving a key or constructing a client', async (_name, selection) => {
    // No key is configured: a refusal made after key resolution would surface as SYNTHETIC_API_KEY_MISSING.
    const resolver = resolverFor({});
    await expect(
      clientFor(selection, resolver, { baseUrl: RELAY }),
    ).rejects.toThrow('GEMINI_ENDPOINT_NEEDS_AI_STUDIO');
    expect(resolver.resolve).not.toHaveBeenCalled();
    expect(constructorMock).not.toHaveBeenCalled();
  });

  it.each<[string, GeminiRuntimeSelection, Record<string, unknown>]>([
    ['AI Studio', { kind: 'aiStudio' }, { apiKey: 'synthetic-ai-studio-key' }],
    ['Vertex Express', { kind: 'vertexExpress' }, { vertexai: true, apiKey: 'synthetic-vertex-express-key' }],
    ['Vertex Project', VERTEX_PROJECT, { vertexai: true, project: 'synthetic-project', location: 'synthetic-location' }],
  ])('sets only the retry options for single attempt on %s without a base URL', async (_name, selection, options) => {
    const resolver = resolverFor({
      aiStudio: 'synthetic-ai-studio-key',
      vertexExpress: 'synthetic-vertex-express-key',
    });
    await clientFor(selection, resolver, { singleAttempt: true });

    expect(constructorMock).toHaveBeenCalledOnce();
    expect(constructorMock).toHaveBeenCalledWith({ httpOptions: SINGLE_ATTEMPT, ...options });
  });

  it('treats an explicit single attempt of false and no base URL as no transport', async () => {
    await clientFor(
      { kind: 'aiStudio' },
      resolverFor({ aiStudio: 'synthetic-ai-studio-key' }),
      { singleAttempt: false, baseUrl: undefined },
    );

    expect(constructorMock).toHaveBeenCalledWith({ apiKey: 'synthetic-ai-studio-key' });
  });

  it('counts an empty base URL as given: AI Studio passes it on', async () => {
    await clientFor(
      { kind: 'aiStudio' },
      resolverFor({ aiStudio: 'synthetic-ai-studio-key' }),
      { baseUrl: '' },
    );

    expect(constructorMock).toHaveBeenCalledWith({
      httpOptions: { baseUrl: '' },
      apiKey: 'synthetic-ai-studio-key',
    });
  });

  it('counts an empty base URL as given: Vertex refuses it', async () => {
    const resolver = resolverFor({ vertexExpress: 'synthetic-vertex-express-key' });
    await expect(
      clientFor({ kind: 'vertexExpress' }, resolver, { baseUrl: '' }),
    ).rejects.toThrow('GEMINI_ENDPOINT_NEEDS_AI_STUDIO');
    expect(resolver.resolve).not.toHaveBeenCalled();
    expect(constructorMock).not.toHaveBeenCalled();
  });
});
