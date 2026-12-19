import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, it, vi, expect } from 'vitest';
import { Message, MessageRole, ToolCallPayload, ToolResultPayload } from '../../../src/llm/utils/messages.js';
import { MemoryManager } from '../../../src/memory/memory-manager.js';
import { RawTraceItem } from '../../../src/memory/models/raw-trace-item.js';
import { FileMemoryStore } from '../../../src/memory/store/file-store.js';
import { WorkingContextSnapshotStore } from '../../../src/memory/store/working-context-snapshot-store.js';
import { WorkingContextFinalizer, createNaturalUserMessageProvenance } from '../../../src/memory/working-context-finalizer.js';
import { resolveCompactionPlanningBudget } from '../../../src/memory/compaction/compaction-planning-budget.js';
import { PendingCompactionExecutor } from '../../../src/memory/compaction/pending-compaction-executor.js';
import { COMPACTION_SUMMARY_HEADINGS } from '../../../src/memory/compaction/compaction-summary-parser.js';
import { createEnabledMemoryCompactionConfiguration } from '../../../src/memory/compaction/memory-compaction-configuration.js';
import { CompactionPolicy } from '../../../src/memory/policies/compaction-policy.js';
import { estimateMessagesTokens, calibratedMessagesTokens } from '../../../src/memory/compaction/message-budget-strategy.js';
import { CompactionRuntimeReporter } from '../../../src/agent/compaction/compaction-runtime-reporter.js';
import type { SummaryAttemptResult } from '../../../src/memory/compaction/conversation-summary-port.js';

const INPUT = 871_744, TRIGGER = 697_395, OVERHEAD = 12_000;
const summaryOf = (chars: number) => COMPACTION_SUMMARY_HEADINGS
  .map((heading) => '## ' + heading + '\n- ' + 's'.repeat(Math.floor(chars / 9) - 30)).join('\n\n');
const dirs: string[] = [];
afterEach(() => {
  vi.restoreAllMocks();
  dirs.splice(0).forEach((dir) => fs.rmSync(dir, { recursive: true, force: true }));
});

const build = (toolChars: number) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'compaction-tools-'));
  dirs.push(dir);
  const store = new FileMemoryStore(dir, 'agent');
  const snapshots = new WorkingContextSnapshotStore(dir, 'agent');
  const messages = [new Message(MessageRole.SYSTEM, { content: 'S'.repeat(40_000) })];
  store.add([new RawTraceItem({ id: 'u0', ts: 1, turnId: 't', seq: 1, traceType: 'user', content: 'go', sourceEvent: 'x' })]);
  messages.push(createNaturalUserMessageProvenance(
    new Message(MessageRole.USER, { content: 'go' }),
    { kind: 'current_user', rawTraceIds: ['u0'], turnId: 't' },
  ));
  const result = 'the quick brown fox jumps. '.repeat(Math.ceil(toolChars / 27)).slice(0, toolChars);
  let est = estimateMessagesTokens(messages);
  for (let i = 0; est < 420_000; i++) {
    const pair = [
      new Message(MessageRole.ASSISTANT, {
        tool_payload: new ToolCallPayload([{ id: `c${i}`, name: 'read', arguments: { p: i } }]),
      }),
      new Message(MessageRole.TOOL, { tool_payload: new ToolResultPayload(`c${i}`, 'read', result, null) }),
    ];
    messages.push(...pair);
    est += estimateMessagesTokens(pair);
  }
  const manager = new MemoryManager({
    memoryCompaction: createEnabledMemoryCompactionConfiguration(new CompactionPolicy({ triggerRatio: 0.8 })),
    store,
    agentId: 'agent',
    workingContextSnapshotStore: snapshots,
    workingContext: new WorkingContextFinalizer().finalize({ messages }),
  });
  manager.persistWorkingContextSnapshot();

  const observe = (observed = 699_687) => manager.evaluateCompactionObservation({
    requestedTurnId: 't',
    planningBudget: resolveCompactionPlanningBudget({ inputBudget: INPUT, triggerThresholdTokens: TRIGGER },
      observed, { messageEstimateTokens: est, requestOverheadTokens: OVERHEAD }),
  });
  const reply = (content: string): SummaryAttemptResult => ({
    content, hasToolCalls: false, metadata: { mode: 'cached', modelIdentifier: 'test', provider: 'test',
      invocationId: 'call', completionStatus: 'complete', completionReason: null, usage: null },
  });
  const answer = vi.fn(async () => reply(summaryOf(30_281)));
  const executor = new PendingCompactionExecutor(manager, {
    summaryPort: { usesCachedSummary: () => true, fitsInputBudget: () => true,
      requestCachedSummary: answer, requestTranscriptSummary: answer },
    reporter: new CompactionRuntimeReporter('agent'),
  });
  const execute = (projected = 705_000) => executor.execute({
    site: 'before_parent_request', turnId: 't', signal: new AbortController().signal, projectedNextRequestTokens: projected,
  });
  return { manager, observe, reply, answer, execute };
};

it.each([1_500, 12_000, 60_000])('keeps the full over-reserve summary with %i-character tool results', async (size) => {
  const h = build(size);
  const { planningBudget } = h.observe();
  expect(await h.execute()).toEqual({ kind: 'compacted' });
  const messages = h.manager.getWorkingContextMessages();
  expect(messages.some((m) => m.content?.includes(summaryOf(30_281)))).toBe(true);
  const tokens = calibratedMessagesTokens(messages, planningBudget) + OVERHEAD;
  expect(tokens).toBeLessThan(TRIGGER);
  if (size < 60_000) expect(tokens).toBeGreaterThan(planningBudget.postCompactionTargetTokens);
}, 30_000);

it('commits even above the trigger and suppresses another automatic attempt', async () => {
  const h = build(12_000);
  const summary = summaryOf(986_000);
  h.answer.mockResolvedValueOnce(h.reply(summary));
  const { planningBudget } = h.observe();
  expect(await h.execute()).toEqual({ kind: 'compacted' });
  const messages = h.manager.getWorkingContextMessages();
  expect(messages.some((m) => m.content?.includes(summary))).toBe(true);
  const after = calibratedMessagesTokens(messages, planningBudget) + OVERHEAD;
  expect(after).toBeGreaterThan(TRIGGER);
  expect(after).toBeLessThan(planningBudget.observedPromptTokens);
  expect(h.observe(after).kind).toBe('suppressed');
  expect(h.observe(after + 1).kind).toBe('remain_suppressed');
  expect(h.answer).toHaveBeenCalledTimes(1);
}, 30_000);

it('retries once at the announced size and commits when the context shrinks', async () => {
  const h = build(60_000);
  h.answer.mockResolvedValueOnce(h.reply(summaryOf(1_500_000)));
  h.observe();
  expect(await h.execute()).toMatchObject({
    kind: 'failed_continue', message: expect.stringContaining('about 769,427 tokens'),
  });
  expect(h.observe(769_426).kind).toBe('none');
  const retry = h.observe(769_427);
  expect(retry.kind).toBe('requested');
  expect(await h.execute(769_427)).toEqual({ kind: 'compacted' });
  const after = calibratedMessagesTokens(h.manager.getWorkingContextMessages(), retry.planningBudget) + OVERHEAD;
  expect(after).toBeLessThan(TRIGGER);
  expect(h.answer).toHaveBeenCalledTimes(2);
}, 30_000);

it('logs the failed check without the invalid reply or tool text', async () => {
  const h = build(60_000);
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  h.answer.mockResolvedValueOnce(h.reply('## Private heading\n- Private reply'));
  h.observe();
  expect(await h.execute()).toEqual({ kind: 'compacted' });
  expect(warn).toHaveBeenCalledWith('compaction_summary_attempt_failed', expect.objectContaining({
    code: 'invalid_summary', reason: 'Summary requires the 9 exact headings in the approved order.',
  }));
  expect(JSON.stringify(warn.mock.calls)).not.toMatch(/Private|quick brown fox/);
});

it('preserves history on no progress and retries only at each announced size through the hard cap', async () => {
  const h = build(60_000);
  const original = h.manager.getWorkingContextMessages();
  h.answer.mockResolvedValue(h.reply(summaryOf(1_500_000)));
  for (const [at, next] of [[699_687, 769_427], [769_427, 839_167], [839_167, INPUT]] as const) {
    expect(h.observe(at).kind).toBe('requested');
    const outcome = await h.execute(at);
    expect(outcome).toMatchObject({ kind: 'failed_continue', message: expect.stringContaining(
      'about ' + next.toLocaleString('en-US') + ' tokens. [compaction_no_progress]') });
    expect(h.manager.getWorkingContextMessages()).toEqual(original);
    expect(h.observe(next - 1).kind).toBe('none');
  }
  expect(h.observe(INPUT).kind).toBe('requested');
  expect(await h.execute(INPUT)).toMatchObject({ kind: 'held' });
  expect(h.answer).toHaveBeenCalledTimes(4);
  expect(h.manager.getCompactionRecovery()?.message).toContain('send a message to retry');
}, 30_000);
