import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import type { AIMessage } from '~/types/conversation';
import type { TurnFailureSegment } from '~/types/segments';
import { foldHistory, historyFrame, type HistoryFrame } from '~/test-support/historyFrames';
import { foldAgentFrames } from '../../agentStreamMessageProjector';
import { toAgentProjectionMessage } from '../../teamStreamDtoAdapters';
import { parseServerMessage } from '../../protocol/messageParser';

vi.mock('~/services/runHydration/runFileChangeHydrationService', () => ({
  fetchRunFileChanges: vi.fn(async () => []),
  hydrateRunFileChanges: vi.fn(),
}));

const RUN = 'run-1';
const cards = (frames: readonly HistoryFrame[]): TurnFailureSegment[] => foldHistory(RUN, frames).state.conversation.messages
  .flatMap((message) => message.type === 'ai' ? message.segments : []).filter((segment): segment is TurnFailureSegment => segment.type === 'turn_failure');
const errorRows = (frames: readonly HistoryFrame[]) => foldHistory(RUN, frames).state.conversation.messages
  .flatMap((message) => message.type === 'ai' ? message.segments : []).filter((segment) => segment.type === 'error');

/** What Codex sends for its usage limit (PRB-001): the failure, then the errors that end the turn and the run. */
const codexLimit = (): HistoryFrame[] => [
  historyFrame.turnStarted('t1'),
  ...historyFrame.segment({ turnId: 't1', id: 't1-s0', content: 'Working on it.' }),
  historyFrame.turnFailed({ turnId: 't1' }),
  historyFrame.error({ scope: 'turn', effect: 'terminal', turnId: 't1' }),
  historyFrame.error({ scope: 'runtime', effect: 'terminal' }),
];

beforeEach(() => setActivePinia(createPinia()));

describe('the failed-turn card (autobyteus-83 DS-006)', () => {
  it('a failed turn is one card after what the turn produced; the errors that end the turn add no row', () => {
    const context = foldHistory(RUN, codexLimit());
    const messages = context.state.conversation.messages as AIMessage[];
    expect(messages).toHaveLength(1);
    expect(messages[0]!.segments.map((segment) => segment.type)).toEqual(['text', 'turn_failure']);
    expect(messages[0]!.isComplete).toBe(true);
    expect(cards(codexLimit())[0]).toMatchObject({
      turnId: 't1', code: 'CODEX_USAGE_LIMIT', errorKind: 'usage_limit', runtimeKind: 'codex_app_server', llmModelIdentifier: 'gpt-5.5',
      pending: null, refusal: null, continued: false,
    });
    expect(errorRows(codexLimit())).toEqual([]);
  });

  it('accepts a strict key problem on an owner diagnostic and preserves it from the team frame', () => {
    const key_problem = {
      keyring: 'provider.anthropic.api-key', label: 'Work', problem: 'KEY_REJECTED_BY_PROVIDER',
      vault: { name: 'Studio', address: 'https://studio.example' },
    } as const;
    const payload = {
      key_problem, code: 'LLM_ERROR', message: 'Anthropic refused the key “Work”. Key Vault: Studio (https://studio.example).',
      error_scope: 'turn', error_effect: 'diagnostic', turn_id: 't1', occurred_at: '2026-11-23T16:55:09.697Z',
    } as const;
    const frame = { type: 'ERROR', payload } as const;
    expect(parseServerMessage(JSON.stringify(frame))).toEqual(frame);
    expect(toAgentProjectionMessage({
      type: 'ERROR', payload: { ...payload, change_sequence: 1, agent_run_id: RUN },
    }, RUN)).toEqual(frame);
    expect(() => parseServerMessage(JSON.stringify({ type: 'ERROR', payload: { ...payload, key_problem: {} } }))).toThrow();
  });

  it('keeps the same key problem on a live and a reopened card, replacing it on a later classification', () => {
    const keyProblem = {
      keyring: 'provider.openai.api-key', label: 'Work', problem: 'KEY_REJECTED_BY_PROVIDER', vault: null,
    };
    const failed = historyFrame.turnFailed({ turnId: 't1', code: 'LLM_PROVIDER_ERROR', errorKind: null });
    const frames = [historyFrame.turnStarted('t1'), { ...failed, payload: { ...failed.payload, key_problem: keyProblem } }];
    const live = foldHistory(RUN, []);
    for (const frame of frames) foldAgentFrames(live, [parseServerMessage(JSON.stringify(frame))]);
    expect(cards(frames)[0]?.keyProblem).toEqual(keyProblem);
    expect(live.state.conversation.messages).toEqual(foldHistory(RUN, frames).state.conversation.messages);
    expect(cards([...frames, failed])[0]?.keyProblem).toBeUndefined();
  });

  it('a live view and a reloaded view hold the same card: the same frames, folded one by one or all at once', () => {
    const frames = codexLimit();
    const all = foldHistory(RUN, frames).state.conversation;
    const live = foldHistory(RUN, []);
    for (const frame of frames) foldAgentFrames(live, [parseServerMessage(JSON.stringify(frame))]);
    expect(JSON.stringify(live.state.conversation.messages)).toBe(JSON.stringify(all.messages));
  });

  it('the native runtime\'s diagnostic row with the failure\'s code is the card\'s own text, so it is removed; another code stays', () => {
    const frames: HistoryFrame[] = [
      historyFrame.turnStarted('t1'),
      historyFrame.error({ code: 'LLM_PROVIDER_ERROR', message: 'provider said no', scope: 'turn', effect: 'diagnostic', turnId: 't1' }),
      historyFrame.error({ code: 'SOMETHING_ELSE', message: 'other diagnostic', scope: 'turn', effect: 'diagnostic', turnId: 't1' }),
      historyFrame.turnFailed({ turnId: 't1', code: 'LLM_PROVIDER_ERROR', message: 'provider said no', errorKind: null, runtimeKind: 'autobyteus', model: 'claude-sonnet' }),
    ];
    expect(errorRows(frames).map((segment) => (segment as { code: string }).code)).toEqual(['SOMETHING_ELSE']);
    expect(cards(frames)).toHaveLength(1);
    expect(cards(frames)[0]).toMatchObject({ code: 'LLM_PROVIDER_ERROR', errorKind: null });
  });

  it('the same turn failing again is the failure classified later: one card, updated, keeping what the user did with it', () => {
    const context = foldHistory(RUN, [historyFrame.turnStarted('t1'), historyFrame.turnFailed({ turnId: 't1', errorKind: null, message: 'first words' })]);
    const card = (context.state.conversation.messages[0] as AIMessage).segments.find((segment): segment is TurnFailureSegment => segment.type === 'turn_failure')!;
    card.pending = 'continue';
    foldAgentFrames(context, [parseServerMessage(JSON.stringify(historyFrame.turnFailed({ turnId: 't1', errorKind: 'usage_limit', message: 'limit words' })))]);
    const segments = (context.state.conversation.messages[0] as AIMessage).segments;
    expect(segments.filter((segment) => segment.type === 'turn_failure')).toHaveLength(1);
    expect(card).toMatchObject({ errorKind: 'usage_limit', message: 'limit words', pending: 'continue' });
  });

  it('two failed turns are two cards, each at its turn', () => {
    const frames: HistoryFrame[] = [
      historyFrame.turnStarted('t1'), historyFrame.turnFailed({ turnId: 't1' }), historyFrame.error({ scope: 'turn', effect: 'terminal', turnId: 't1' }),
      historyFrame.user({ turnId: 't2', messageId: 'u2', content: 'Continue the task where it was left off.' }),
      historyFrame.turnStarted('t2'), historyFrame.turnFailed({ turnId: 't2', message: 'again' }), historyFrame.error({ scope: 'turn', effect: 'terminal', turnId: 't2' }),
    ];
    expect(cards(frames).map((card) => card.turnId)).toEqual(['t1', 't2']);
  });

  // The three runtimes' turn ends (autobyteus-83 residual risk): Codex above; Claude with a compaction in the middle of the turn;
  // the native runtime, whose diagnostic row and failure share a code. Live and after a reload are the same frames in the same fold.
  it('Claude with a compaction in the middle of the failed turn: the block ends at the compaction, the card follows the rest of the turn', () => {
    const frames: HistoryFrame[] = [
      historyFrame.turnStarted('t1'),
      ...historyFrame.segment({ turnId: 't1', id: 't1-s0', content: 'before the compaction' }),
      historyFrame.providerCompaction({ turnId: 't1' }),
      ...historyFrame.segment({ turnId: 't1', id: 't1-s1', content: 'after the compaction' }),
      historyFrame.turnFailed({ turnId: 't1', code: 'CLAUDE_USAGE_LIMIT', runtimeKind: 'claude_agent_sdk', model: 'opus' }),
      historyFrame.error({ code: 'CLAUDE_USAGE_LIMIT', scope: 'turn', effect: 'terminal', turnId: 't1' }),
    ];
    const reloaded = foldHistory(RUN, frames).state.conversation;
    const messages = reloaded.messages as AIMessage[];
    expect(messages.map((message) => message.segments.map((segment) => segment.type))).toEqual([['text'], ['text', 'turn_failure']]);
    expect(messages[0]).toMatchObject({ endedAtCompaction: true, isComplete: true });
    expect(messages[1]!.isComplete).toBe(true);
    expect(cards(frames)).toHaveLength(1);
    expect(errorRows(frames)).toEqual([]);
    const live = foldHistory(RUN, []);
    for (const frame of frames) foldAgentFrames(live, [parseServerMessage(JSON.stringify(frame))]);
    expect(JSON.stringify(live.state.conversation.messages)).toBe(JSON.stringify(reloaded.messages));
  });

  it('the native runtime: the call\'s diagnostic row and the failure share a code; the card replaces the row, live and reloaded alike', () => {
    const frames: HistoryFrame[] = [
      historyFrame.user({ turnId: 't1', messageId: 'u1', content: 'do the task' }),
      historyFrame.turnStarted('t1'),
      historyFrame.error({ code: 'LLM_PROVIDER_ERROR', message: '429 rate limit', scope: 'turn', effect: 'diagnostic', turnId: 't1' }),
      historyFrame.turnFailed({ turnId: 't1', code: 'LLM_PROVIDER_ERROR', message: '429 rate limit', errorKind: null, runtimeKind: 'autobyteus', model: 'claude-sonnet' }),
      historyFrame.error({ code: 'LLM_PROVIDER_ERROR', message: '429 rate limit', scope: 'turn', effect: 'terminal', turnId: 't1' }),
    ];
    expect(errorRows(frames)).toEqual([]);
    expect(cards(frames)).toHaveLength(1);
    const reloaded = foldHistory(RUN, frames).state.conversation;
    const live = foldHistory(RUN, []);
    for (const frame of frames) foldAgentFrames(live, [parseServerMessage(JSON.stringify(frame))]);
    expect(JSON.stringify(live.state.conversation.messages)).toBe(JSON.stringify(reloaded.messages));
    expect(reloaded.messages.map((message) => message.type)).toEqual(['user', 'ai']);
  });

  it('a runtime error that ends no turn is still a row of its own (nothing to continue)', () => {
    const frames = [historyFrame.error({ code: 'RUNTIME_START_FAILED', message: 'could not start', scope: 'runtime', effect: 'terminal' })];
    expect(errorRows(frames)).toHaveLength(1);
    expect(cards(frames)).toEqual([]);
  });

  it('a diagnostic error with no failure stays a row', () => {
    const frames = [historyFrame.turnStarted('t1'), historyFrame.error({ code: 'TOOL_NOTE', message: 'note', scope: 'turn', effect: 'diagnostic', turnId: 't1' })];
    expect(errorRows(frames)).toHaveLength(1);
  });
});

describe('the answer to a Continue (autobyteus-83 DS-007)', () => {
  const failed = () => {
    const context = foldHistory(RUN, [historyFrame.turnStarted('t1'), historyFrame.turnFailed({ turnId: 't1' })]);
    const card = (context.state.conversation.messages[0] as AIMessage).segments.find((segment): segment is TurnFailureSegment => segment.type === 'turn_failure')!;
    card.pending = 'continue';
    return { context, card };
  };
  const answer = (context: ReturnType<typeof failed>['context'], outcome: string, reason: string | null = null, turnId = 't1') => foldAgentFrames(context, [
    { type: 'CONTINUE_TURN_RESULT', payload: { agent_run_id: RUN, turn_id: turnId, outcome, reason } } as never]);

  it('accepted ends the pending state and takes the buttons away', () => {
    const { context, card } = failed();
    answer(context, 'accepted');
    expect(card).toMatchObject({ pending: null, continued: true, refusal: null });
  });

  it('already continued and no longer continuable end it with their line and take the buttons away', () => {
    for (const outcome of ['already_continued', 'not_continuable']) {
      const { context, card } = failed();
      answer(context, outcome);
      expect(card).toMatchObject({ pending: null, continued: true, refusal: { outcome, reason: null } });
    }
  });

  it('every other refusal is one line and changes nothing: the buttons stay, and a refused switch carries the node\'s words', () => {
    for (const outcome of ['already_switched', 'not_accepted', 'switched_not_continued']) {
      const { context, card } = failed();
      answer(context, outcome);
      expect(card).toMatchObject({ pending: null, continued: false, refusal: { outcome } });
    }
    const { context, card } = failed();
    answer(context, 'switch_refused', 'gpt-x can\'t run now');
    expect(card).toMatchObject({ pending: null, continued: false, refusal: { outcome: 'switch_refused', reason: 'gpt-x can\'t run now' } });
  });

  it('a later accepted answer clears an earlier refusal; an answer for a turn the view does not hold changes nothing', () => {
    const { context, card } = failed();
    answer(context, 'not_accepted');
    answer(context, 'accepted');
    expect(card.refusal).toBeNull();
    const before = JSON.stringify(context.state.conversation.messages);
    answer(context, 'accepted', null, 'unknown-turn');
    expect(JSON.stringify(context.state.conversation.messages)).toBe(before);
  });
});

it('folds a live switch update onto its failed turn without adding a row or regressing the revision', () => {
  const context = foldHistory(RUN, codexLimit());
  const frame = (turn_id: string, revision: number) => parseServerMessage(JSON.stringify({
    type: 'SWITCH_PROPOSAL_UPDATED', payload: {
      turn_id, revision, status: revision === 1 ? 'asking' : 'ready', ask_ms_left: revision === 1 ? 825 : null, proposed_by: 'agent_history', proposal: null, reason: null,
      router_failure: { code: 'TIME_LIMIT', detail: 'answering' },
    },
  }));
  foldAgentFrames(context, [frame('t1', 1)]);
  const messages = context.state.conversation.messages as AIMessage[];
  expect(messages[0]!.segments[1]).toMatchObject({ switchProposal: { askMsLeft: 825 } });
  foldAgentFrames(context, [frame('t1', 2), frame('other', 3), frame('t1', 1)]);
  expect(messages).toHaveLength(1);
  expect(messages[0]!.segments[1]).toMatchObject({
    type: 'turn_failure', switchProposal: { revision: 2, askMsLeft: null, routerFailure: { code: 'TIME_LIMIT', detail: 'answering' } },
  });
  expect(() => frame('t1', -1)).toThrow();
});
