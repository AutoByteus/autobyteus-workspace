import { beforeEach, describe, expect, it, vi } from 'vitest';

const query = vi.hoisted(() => vi.fn());
vi.mock('~/utils/apolloClient', () => ({ getApolloClient: () => ({ query }) }));

import { readFallbackSuggestion } from '../fallbackSuggestionReading';

const FAILED = { runtimeKind: 'codex_app_server', llmModelIdentifier: 'gpt-5.5' };

beforeEach(() => { query.mockReset(); });

describe('readFallbackSuggestion (autobyteus-83 REQ-010)', () => {
  it('asks the node for the agent and the failed launch, fresh every time, and returns the suggested launch', async () => {
    query.mockResolvedValue({ data: { fallbackLaunchSuggestion: { __typename: 'FallbackLaunchSuggestion', runtimeKind: 'claude_agent_sdk', llmModelIdentifier: 'sonnet' } } });
    await expect(readFallbackSuggestion('agent-def-1', FAILED)).resolves.toEqual({ runtimeKind: 'claude_agent_sdk', llmModelIdentifier: 'sonnet' });
    expect(query).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({
      variables: { agentDefinitionId: 'agent-def-1', failedRuntimeKind: 'codex_app_server', failedLlmModelIdentifier: 'gpt-5.5' },
      fetchPolicy: 'network-only',
    }));
  });

  it('nothing fits: null', async () => {
    query.mockResolvedValue({ data: { fallbackLaunchSuggestion: null } });
    await expect(readFallbackSuggestion('agent-def-1', FAILED)).resolves.toBeNull();
  });

  it('a GraphQL error or a node that cannot answer: null, never a rejection', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    query.mockResolvedValueOnce({ data: null, errors: [{ message: 'boom' }] });
    await expect(readFallbackSuggestion('agent-def-1', FAILED)).resolves.toBeNull();
    query.mockRejectedValueOnce(new Error('offline'));
    await expect(readFallbackSuggestion('agent-def-1', FAILED)).resolves.toBeNull();
    expect(warn).toHaveBeenCalledOnce();
    warn.mockRestore();
  });
});
