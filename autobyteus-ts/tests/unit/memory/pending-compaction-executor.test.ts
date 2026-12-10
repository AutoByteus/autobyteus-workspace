import fs from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { makeHarness, summary } from './direct-compaction-harness.js';
import { countCompactedMemoryRegions, collectMessageRawTraceIds } from '../../../src/memory/working-context-provenance.js';
import { WorkingContextSnapshotBootstrapper } from '../../../src/memory/restore/working-context-snapshot-bootstrapper.js';
import { MemoryManager } from '../../../src/memory/memory-manager.js';
import { resolveCompactionPlanningBudget } from '../../../src/memory/compaction/compaction-planning-budget.js';
import { compactionCannotFitMessage } from '../../../src/agent/loop/turn-failure-messages.js';
const harnesses: ReturnType<typeof makeHarness>[] = [];
const setup = () => { const h = makeHarness(); harnesses.push(h); return h; };
afterEach(() => { harnesses.splice(0).forEach((h) => h.dispose()); vi.restoreAllMocks(); });
describe('PendingCompactionExecutor direct path', () => {
  it('commits first/repeated summaries once, keeps the head/recent tail and creates no categories', async () => {
    const h = setup();
    await expect(h.executor.execute(h.input)).resolves.toEqual({ kind: 'compacted' });
    expect(h.summarize).toHaveBeenCalledOnce();
    const first = h.manager.getWorkingContextMessages();
    expect(first[0].content).toBe('System'); expect(first.at(-1)?.content).toBe('ack-11');
    expect(countCompactedMemoryRegions(first)).toBe(1);
    expect(JSON.stringify(first)).not.toContain('request-0:');
    expect(h.manager.getPendingCompactionGate()).toEqual({ kind: 'none' });
    expect(h.emitStatus.mock.calls.at(-1)?.[0]).toMatchObject({ phase: 'completed', compaction_operation_id: h.operationId });
    for (const file of ['episodic.jsonl', 'semantic.jsonl', 'compaction_lineage.jsonl']) expect(fs.existsSync(path.join(h.store.agentDir, file))).toBe(false);
    h.request();
    await h.executor.execute({ ...h.input, turnId: 'execute-2' });
    expect(countCompactedMemoryRegions(h.manager.getWorkingContextMessages())).toBe(1);
    expect(h.summarize.mock.calls[1]?.[0].transcriptContent.split(summary)).toHaveLength(2);
    // The summarizer receives the whole settled baseline conversation for the cached summary request.
    expect(h.summarize.mock.calls[1]?.[0]).toMatchObject({ operationId: expect.any(String), executionTurnId: 'execute-2' });
    expect(h.summarize.mock.calls[0]?.[0].baselineMessages.map(({ content }: { content: string | null }) => content).at(-1)).toBe('ack-11');
    expect(h.store.listTurnRawTraceCorpusOrdered()).toHaveLength(12);
  });
  it('a failure whose next request still fits continues the turn: no block, the operation is cleared (DS-004)', async () => {
    const h = setup(); const before = h.snapshotStore.read('agent');
    h.summarize.mockRejectedValueOnce(new Error('provider failed'));
    const outcome = await h.executor.execute(h.input);
    expect(outcome).toMatchObject({ kind: 'failed_continue', message: expect.stringContaining('provider failed') });
    expect(h.snapshotStore.read('agent')).toEqual(before); expect(h.store.listTurnRawTracesOrdered()).toHaveLength(12);
    expect(h.manager.getCompactionRecovery()).toBeNull();
    expect(h.manager.hasPendingCompaction()).toBe(false);
    expect(h.emitStatus.mock.calls.at(-1)?.[0]).toMatchObject({ phase: 'failed', error_message: expect.stringContaining('provider failed') });
  });
  it('a failure whose next request cannot fit holds the turn; only the held turn retries, after the user', async () => {
    const h = setup(); const before = h.snapshotStore.read('agent');
    h.summarize.mockRejectedValueOnce(new Error('provider failed'));
    await expect(h.executor.execute({ ...h.input, projectedNextRequestTokens: 10_000 })).resolves.toMatchObject({ kind: 'held' });
    expect(h.snapshotStore.read('agent')).toEqual(before);
    const block = h.manager.getCompactionRecovery()!;
    expect(block).toMatchObject({ heldTurnId: 'execute-1', state: 'awaiting_user', message: 'Compaction failed — send a message to retry' });
    await expect(h.executor.execute(h.input)).resolves.toMatchObject({ kind: 'held' });
    expect(h.summarize).toHaveBeenCalledOnce();
    expect(h.manager.authorizeCompactionRetry({ block, userAdmissionId: 'later-B' })).toBe('accepted');
    await expect(h.executor.execute({ ...h.input, turnId: 'other-turn' })).rejects.toThrow('retry_not_bound');
    await expect(h.executor.execute(h.input)).resolves.toEqual({ kind: 'compacted' });
    expect(h.manager.getCompactionRecovery()).toBeNull();
  });
  it('a held turn that settles drops its block and operation (retireTurn)', async () => {
    const h = setup();
    h.summarize.mockRejectedValueOnce(new Error('provider failed'));
    await h.executor.execute({ ...h.input, projectedNextRequestTokens: 10_000 });
    h.manager.retireCompactionTurn('another-turn');
    expect(h.manager.getCompactionRecovery()).not.toBeNull();
    h.manager.retireCompactionTurn('execute-1');
    expect(h.manager.getCompactionRecovery()).toBeNull();
    expect(h.manager.hasPendingCompaction()).toBe(false);
  });
  it('an oldest message too large for any summary request is cannot_fit, naming it, without a summary call (SR-005)', async () => {
    const h = setup(); const before = h.snapshotStore.read('agent');
    // A 2,400-token budget: the summary prompt and reserve leave a summary request less room than one ~390-token message.
    h.manager.requestHardCapCompaction({ requestedTurnId: 'turn-request',
      planningBudget: resolveCompactionPlanningBudget({ inputBudget: 2_400, triggerThresholdTokens: 2_000 }, 0, { messageEstimateTokens: 0, requestOverheadTokens: 0 }) });

    const outcome = await h.executor.execute({ ...h.input, projectedNextRequestTokens: 5_000 });

    expect(outcome).toEqual({ kind: 'cannot_fit', requiredTokens: expect.any(Number), inputBudgetTokens: 2_400, oversizedMessage: 'a user message' });
    expect(compactionCannotFitMessage(outcome as Extract<typeof outcome, { kind: 'cannot_fit' }>))
      .toMatch(/^The conversation cannot fit this model's input budget, even after compaction: one message in it \(a user message\) alone needs about [\d,]+ tokens, too many to summarize within the budget of 2,400 tokens\. Start a new run/);
    expect(h.summarize).not.toHaveBeenCalled();
    expect(h.snapshotStore.read('agent')).toEqual(before);
    expect(h.manager.getCompactionRecovery()).toBeNull();
  });
  it('after a final answer a failure never holds, whatever the size (DS-004)', async () => {
    const h = setup();
    h.summarize.mockRejectedValueOnce(new Error('provider failed'));
    await expect(h.executor.execute({ ...h.input, site: 'after_final_response', projectedNextRequestTokens: null }))
      .resolves.toMatchObject({ kind: 'failed_continue' });
    expect(h.manager.getCompactionRecovery()).toBeNull();
    expect(h.manager.hasPendingCompaction()).toBe(false);
  });
  it.each(['', '<compaction_summary>' + summary + '</compaction_summary>', summary.replace('## Current state', '## Other')])('rejects malformed independent body without host re-invocation: %s', async value => {
    const h = setup(); const before = h.snapshotStore.read('agent');
    h.summarize.mockResolvedValue(value);
    await expect(h.executor.execute(h.input)).resolves.toMatchObject({ kind: 'failed_continue' });
    expect(h.summarize).toHaveBeenCalledOnce(); expect(h.snapshotStore.read('agent')).toEqual(before);
  });
  it('cannot commit a late cancelled result', async () => {
    const h = setup(); const before = h.snapshotStore.read('agent');
    h.summarize.mockImplementationOnce(async () => { h.controller.abort(); return summary; });
    await expect(h.executor.execute(h.input)).rejects.toThrow();
    expect(h.snapshotStore.read('agent')).toEqual(before); expect(h.store.listTurnRawTracesOrdered()).toHaveLength(12);
  });
  it('treats postcommit prune/reporter failure as committed and restores from that same snapshot', async () => {
    const h = setup(); vi.spyOn(h.store, 'prunePreparedCompactionArchive').mockImplementation(() => { throw new Error('prune'); });
    h.emitStatus.mockImplementation(() => { throw new Error('report'); });
    await expect(h.executor.execute(h.input)).resolves.toEqual({ kind: 'compacted' });
    expect(h.manager.hasPendingCompaction()).toBe(false); expect(h.store.listTurnRawTracesOrdered()).toHaveLength(12);
    const resumed = new MemoryManager({ store: h.store, workingContextSnapshotStore: h.snapshotStore, agentId: 'agent' });
    new WorkingContextSnapshotBootstrapper().bootstrap(resumed, '', { maxItemChars: null });
    expect(resumed.getWorkingContextMessages()).toEqual(h.manager.getWorkingContextMessages());
    expect(collectMessageRawTraceIds(resumed.getWorkingContextMessages()).length).toBeGreaterThan(0);
  });
});

describe('terminal activity is scoped to an authorized executor call', () => {
  it.each(['resolve', 'reject'])('emits stopped before an ignoring provider settles (%s), never commits late', async (mode) => {
    const h = setup(); const before = h.snapshotStore.read('agent');
    let resolve!: (value: string) => void; let reject!: (reason: Error) => void;
    h.summarize.mockImplementationOnce(() => new Promise((yes, no) => { resolve = yes; reject = no; }));
    const execution = h.executor.execute(h.input);
    const failed = expect(execution).rejects.toThrow();
    h.controller.abort();
    expect(h.emitStatus.mock.calls.map(([status]) => status.phase)).toEqual(['started', 'stopped']);
    expect(h.emitStatus.mock.calls.at(-1)?.[0]).toMatchObject({ compaction_operation_id: h.operationId,
      requested_turn_id: 'turn-request', execution_turn_id: 'execute-1', selected_block_count: expect.any(Number) });
    if (mode === 'resolve') resolve(summary); else reject(new Error('late provider failure'));
    await failed;
    expect(h.snapshotStore.read('agent')).toEqual(before);
    expect(h.emitStatus.mock.calls.map(([status]) => status.phase)).toEqual(['started', 'stopped']);
  });
  it('reports an already aborted owner once without invoking the provider and removes the listener', async () => {
    const h = setup(); h.controller.abort();
    const removed = vi.spyOn(h.input.signal, 'removeEventListener');
    await expect(h.executor.execute(h.input)).rejects.toThrow();
    expect(h.summarize).not.toHaveBeenCalled();
    expect(h.emitStatus.mock.calls.map(([status]) => status.phase)).toEqual(['stopped']);
    expect(removed).toHaveBeenCalledWith('abort', expect.any(Function));
  });
  it('latches committed success before a synchronous observer abort, even if that observer throws', async () => {
    const h = setup();
    h.emitStatus.mockImplementation((status) => {
      if (status.phase === 'completed') { h.controller.abort(); throw new Error('observer'); }
    });
    await expect(h.executor.execute(h.input)).resolves.toEqual({ kind: 'compacted' });
    expect(h.manager.hasPendingCompaction()).toBe(false);
    expect(h.emitStatus.mock.calls.map(([status]) => status.phase)).toEqual(['started', 'completed']);
  });
  it('does not infer stopped from a provider error string or emit it after a failed call has ended', async () => {
    const h = setup(); h.summarize.mockRejectedValueOnce(new Error('cancelled timeout abort'));
    await expect(h.executor.execute(h.input)).resolves.toMatchObject({ kind: 'failed_continue', message: expect.stringContaining('cancelled timeout abort') });
    h.controller.abort();
    expect(h.emitStatus.mock.calls.map(([status]) => status.phase)).toEqual(['started', 'failed']);
  });
  it('a Stop is not a failure: the operation stays pending and the next boundary runs it automatically', async () => {
    const h = setup(); h.summarize.mockImplementationOnce(async () => { h.controller.abort(); return summary; });
    await expect(h.executor.execute(h.input)).rejects.toThrow();
    expect(h.manager.getCompactionRecovery()).toBeNull();
    expect(h.manager.getPendingCompactionGate()).toMatchObject({ kind: 'initial_attempt_ready', operationId: h.operationId });
    await expect(h.executor.execute({ ...h.input, turnId: 'next-turn', signal: new AbortController().signal }))
      .resolves.toEqual({ kind: 'compacted' });
    expect(h.emitStatus.mock.calls.map(([status]) => status.phase)).toEqual(['started', 'stopped', 'started', 'completed']);
  });
  it('a Stop releases the attempt at once while the summary request has not answered; its late answer changes nothing', async () => {
    const h = setup(); let answer!: (body: string) => void;
    h.summarize.mockImplementationOnce(() => new Promise<string>((resolve) => { answer = resolve; }));
    const stopped = h.executor.execute(h.input);
    await vi.waitFor(() => expect(answer).toBeTypeOf('function'));
    h.controller.abort();
    expect(h.manager.getPendingCompactionGate()).toMatchObject({ kind: 'initial_attempt_ready', operationId: h.operationId });
    const before = h.manager.getWorkingContextMessages();
    answer(summary);
    await expect(stopped).rejects.toThrow();
    expect(h.manager.getWorkingContextMessages()).toEqual(before);
    expect(h.manager.getPendingCompactionGate()).toMatchObject({ kind: 'initial_attempt_ready', operationId: h.operationId });
    expect(h.emitStatus.mock.calls.map(([status]) => status.phase)).toEqual(['started', 'stopped']);
  });
});
