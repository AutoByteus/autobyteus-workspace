import { afterEach, describe, expect, it, vi } from 'vitest';
import type { TurnFailureSegment } from '~/types/segments';
import { continueFailedTurn } from '../continueFailedTurn';

const card = (overrides: Partial<TurnFailureSegment> = {}): TurnFailureSegment => ({
  type: 'turn_failure', turnId: 't1', code: 'CODEX_USAGE_LIMIT', message: 'limit', errorKind: 'usage_limit', runtimeKind: 'codex_app_server',
  llmModelIdentifier: 'gpt-5.5', pending: null, refusal: null, continued: false, ...overrides,
});

afterEach(() => vi.restoreAllMocks());

describe('continueFailedTurn (autobyteus-83 DS-007)', () => {
  it('is pending while the command is in flight, then waits for the answer frame to end it', async () => {
    const segment = card({ refusal: { outcome: 'not_accepted', reason: null } });
    let release: () => void = () => undefined;
    const send = vi.fn((_turnId: string, _switchTo: unknown) => new Promise<void>((resolve) => { release = resolve; }));
    const done = continueFailedTurn(segment, null, send);
    expect(segment).toMatchObject({ pending: 'continue', refusal: null });
    release();
    await done;
    // Sent is not answered: the card stays pending until `CONTINUE_TURN_RESULT` folds into it.
    expect(send).toHaveBeenCalledExactlyOnceWith('t1', null);
    expect(segment.pending).toBe('continue');
  });

  it('a Continue with a picked model is a switch, and sends the model', async () => {
    const segment = card();
    const send = vi.fn(async () => undefined);
    await continueFailedTurn(segment, { runtimeKind: 'claude_agent_sdk', llmModelIdentifier: 'sonnet-5', llmConfig: { reasoning_effort: 'high' } }, send);
    expect(segment.pending).toBe('switch');
    expect(send).toHaveBeenCalledWith('t1', { runtimeKind: 'claude_agent_sdk', llmModelIdentifier: 'sonnet-5', llmConfig: { reasoning_effort: 'high' } });
  });

  it('a command that cannot be sent ends the pending state at once with the "nothing changed" line', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const segment = card();
    await continueFailedTurn(segment, null, async () => { throw new Error('The Team stream is connecting.'); });
    expect(segment).toMatchObject({ pending: null, refusal: { outcome: 'not_accepted', reason: null }, continued: false });
  });

  it('a run that takes no Continue here sends nothing and says so the same way', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const segment = card();
    await continueFailedTurn(segment, null, null);
    expect(segment).toMatchObject({ pending: null, refusal: { outcome: 'not_accepted' } });
  });

  it('one click is one command: a pending card and a card whose continue was taken send nothing', async () => {
    const send = vi.fn(async () => undefined);
    await continueFailedTurn(card({ pending: 'continue' }), null, send);
    await continueFailedTurn(card({ continued: true }), null, send);
    expect(send).not.toHaveBeenCalled();
  });
});
