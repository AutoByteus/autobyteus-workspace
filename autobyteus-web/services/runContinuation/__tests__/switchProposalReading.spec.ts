import { beforeEach, describe, expect, it, vi } from 'vitest';

const query = vi.hoisted(() => vi.fn());
vi.mock('~/utils/apolloClient', () => ({ getApolloClient: () => ({ query }) }));

import { readSwitchProposal } from '../switchProposalReading';

const ROOT = { kind: 'agent_org' as const, runId: 'org-1' };
const answer = (overrides: Record<string, unknown> = {}) => ({ data: { switchProposal: {
  __typename: 'SwitchProposal', status: 'READY', askMsLeft: null, revision: 2, proposedBy: 'model_router', reason: 'Sonnet fits.', routerFailure: null,
  proposal: { __typename: 'ProposedLaunch', runtimeKind: 'claude_agent_sdk', llmModelIdentifier: 'sonnet', llmConfig: { reasoning_effort: 'high' } },
  ...overrides,
} } });

beforeEach(() => { query.mockReset(); });

describe('readSwitchProposal (autobyteus-771 DS-B)', () => {
  it('asks for the conversation\'s root, the run and the turn, fresh every time, and returns the proposal with who proposed it', async () => {
    query.mockResolvedValue(answer());
    await expect(readSwitchProposal(ROOT, 'run-1', 'turn-1')).resolves.toEqual({
      status: 'ready', askMsLeft: null, revision: 2, proposedBy: 'model_router', reason: 'Sonnet fits.', routerFailure: null,
      proposal: { runtimeKind: 'claude_agent_sdk', llmModelIdentifier: 'sonnet', llmConfig: { reasoning_effort: 'high' } },
    });
    expect(query).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({
      variables: { root: ROOT, agentRunId: 'run-1', turnId: 'turn-1' }, fetchPolicy: 'network-only',
    }));
  });

  it('ASKING is "asking"; a proposal with no settings ({}) carries null (the model\'s defaults)', async () => {
    query.mockResolvedValue(answer({ status: 'ASKING', askMsLeft: 2200, proposedBy: 'agent_history', reason: null,
      proposal: { runtimeKind: 'codex_app_server', llmModelIdentifier: 'gpt-5.4', llmConfig: {} } }));
    await expect(readSwitchProposal(ROOT, 'run-1', 'turn-1')).resolves.toMatchObject({
      status: 'asking', askMsLeft: 2200, proposal: { runtimeKind: 'codex_app_server', llmModelIdentifier: 'gpt-5.4', llmConfig: null },
    });
  });

  it('nothing usable now: READY with no proposal', async () => {
    query.mockResolvedValue(answer({ proposal: null, proposedBy: null, reason: null }));
    await expect(readSwitchProposal(ROOT, 'run-1', 'turn-1')).resolves.toMatchObject({ status: 'ready', proposal: null });
  });

  it('a GraphQL error or a node that cannot answer: null, never a rejection', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    query.mockResolvedValueOnce({ data: null, errors: [{ message: 'boom' }] });
    await expect(readSwitchProposal(ROOT, 'run-1', 'turn-1')).resolves.toBeNull();
    query.mockRejectedValueOnce(new Error('offline'));
    await expect(readSwitchProposal(ROOT, 'run-1', 'turn-1')).resolves.toBeNull();
    expect(warn).toHaveBeenCalledOnce();
    warn.mockRestore();
  });
});
