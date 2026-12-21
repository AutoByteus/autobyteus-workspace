import { GoogleGenAI } from '@google/genai';
import type { ProviderApiKeyResolver } from '../secrets/provider-api-key-resolver.js';
import type { SecretValue } from '../secrets/secret-value.js';
import type { GeminiRuntimeSelection } from './gemini-runtime.js';

export type GeminiRuntime = 'vertex' | 'api_key';
export interface GeminiRuntimeInfo {
  runtime: GeminiRuntime;
  project: string | null;
  location: string | null;
}

type GeminiTransport = Readonly<{
  singleAttempt?: boolean;
  /** The address calls go to instead of Google's (for example a provider relay); AI Studio only. */
  baseUrl?: string;
}>;

const refuseUnusableEndpoint = (selection: GeminiRuntimeSelection, baseUrl: string | undefined): void => {
  if (baseUrl !== undefined && selection.kind !== 'aiStudio') throw new Error('GEMINI_ENDPOINT_NEEDS_AI_STUDIO');
};

/**
 * The key of the active mode; `null` for a Vertex project, which Google's own login opens. A mode that cannot go to
 * the transport's address is refused before its key is read.
 */
export const resolveGeminiKey = async (
  selection: GeminiRuntimeSelection,
  resolver: ProviderApiKeyResolver,
  transport: Pick<GeminiTransport, 'baseUrl'> = {},
): Promise<SecretValue | null> => {
  refuseUnusableEndpoint(selection, transport.baseUrl);
  switch (selection.kind) {
    case 'aiStudio': return resolver.resolve('GEMINI', 'geminiAiStudioApiKey');
    case 'vertexExpress': return resolver.resolve('GEMINI', 'geminiVertexExpressApiKey');
    case 'vertexProject': return null;
    case 'unconfigured': throw new Error('GEMINI_RUNTIME_UNCONFIGURED');
  }
};

export const createGeminiClient = (
  selection: GeminiRuntimeSelection,
  key: SecretValue | null,
  transport: GeminiTransport = {},
): { client: GoogleGenAI; runtimeInfo: GeminiRuntimeInfo } => {
  refuseUnusableEndpoint(selection, transport.baseUrl);
  const retry = transport.singleAttempt ? { retryOptions: { attempts: 1 } } : {};
  const httpOptions = transport.baseUrl !== undefined
    ? { ...retry, baseUrl: transport.baseUrl }
    : transport.singleAttempt ? retry : undefined;
  if (selection.kind === 'vertexProject') {
    const { project, location } = selection;
    return {
      client: new GoogleGenAI({ httpOptions, vertexai: true, project, location }),
      runtimeInfo: { runtime: 'vertex', project, location },
    };
  }
  const vertex = selection.kind === 'vertexExpress';
  return {
    client: new GoogleGenAI({
      httpOptions, ...(vertex ? { vertexai: true } : {}), apiKey: key?.revealToTrustedConsumer(),
    }),
    runtimeInfo: { runtime: vertex ? 'vertex' : 'api_key', project: null, location: null },
  };
};

export const initializeGeminiClientWithRuntime = async (
  selection: GeminiRuntimeSelection,
  resolver: ProviderApiKeyResolver,
): Promise<{ client: GoogleGenAI; runtimeInfo: GeminiRuntimeInfo }> =>
  createGeminiClient(selection, await resolveGeminiKey(selection, resolver));
