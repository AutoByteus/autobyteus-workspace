import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { it, vi, expect } from 'vitest';
import { Message, MessageRole, ToolCallPayload, ToolResultPayload } from '../../../src/llm/utils/messages.js';
import { MemoryManager } from '../../../src/memory/memory-manager.js';
import { RawTraceItem } from '../../../src/memory/models/raw-trace-item.js';
import { FileMemoryStore } from '../../../src/memory/store/file-store.js';
import { WorkingContextSnapshotStore } from '../../../src/memory/store/working-context-snapshot-store.js';
import { WorkingContextFinalizer, createNaturalUserMessageProvenance } from '../../../src/memory/working-context-finalizer.js';
import { resolveCompactionPlanningBudget } from '../../../src/memory/compaction/compaction-planning-budget.js';
import { PendingCompactionExecutor } from '../../../src/memory/compaction/pending-compaction-executor.js';
import { COMPACTION_SUMMARY_HEADINGS } from '../../../src/memory/compaction/compaction-summary-parser.js';
import { createEnabledMemoryCompactionConfiguration } from "../../../src/memory/compaction/memory-compaction-configuration.js";
import { CompactionPolicy } from "../../../src/memory/policies/compaction-policy.js";
import { estimateMessagesTokens } from '../../../src/memory/compaction/message-budget-strategy.js';
import { WorkingContextMessageWindowPlanner } from '../../../src/memory/compaction/working-context-message-window-planner.js';

const log = (...a: unknown[]) => fs.appendFileSync("/tmp/compaction-overrun-probe.log", a.join(" ") + "\n");
const INPUT = 871_744, TRIGGER = 697_395, OVERHEAD = 12_000;
const summaryOf = (chars: number) => { const per = Math.floor(chars / 9) - 30; return COMPACTION_SUMMARY_HEADINGS.map((h) => `## ${h}\n- ${'s'.repeat(per)}`).join('\n\n'); };
const build = (toolChars: number, targetEstimate: number) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'probe880-')); const store = new FileMemoryStore(dir, 'agent');
  const snapshots = new WorkingContextSnapshotStore(dir, 'agent'); const messages = [new Message(MessageRole.SYSTEM, { content: 'S'.repeat(40_000) })];
  store.add([new RawTraceItem({ id: 'u0', ts: 1, turnId: 't', seq: 1, traceType: 'user', content: 'go', sourceEvent: 'x' })]);
  messages.push(createNaturalUserMessageProvenance(new Message(MessageRole.USER, { content: 'go' }), { kind: 'current_user', rawTraceIds: ['u0'], turnId: 't' }));
  let est = estimateMessagesTokens(messages); let i = 0;
  while (est < targetEstimate) {
    const pair = [new Message(MessageRole.ASSISTANT, { tool_payload: new ToolCallPayload([{ id: `c${i}`, name: 'read', arguments: { p: i } }]) }),
      new Message(MessageRole.TOOL, { tool_payload: new ToolResultPayload(`c${i}`, 'read', 'the quick brown fox jumps. '.repeat(Math.ceil(toolChars / 27)).slice(0, toolChars), null) })];
    messages.push(...pair); est += estimateMessagesTokens(pair); i++;
  }
  const manager = new MemoryManager({ memoryCompaction: createEnabledMemoryCompactionConfiguration(new CompactionPolicy({ triggerRatio: 0.8 })), store, agentId: 'agent', workingContextSnapshotStore: snapshots, workingContext: new WorkingContextFinalizer().finalize({ messages }) });
  manager.persistWorkingContextSnapshot();
  return { dir, manager, messages, est, pairs: i };
};
const budgetAt = (observed: number, est: number) => resolveCompactionPlanningBudget({ inputBudget: INPUT, triggerThresholdTokens: TRIGGER }, observed, { messageEstimateTokens: est, requestOverheadTokens: OVERHEAD });
it('one attempt by unit size and summary length', async () => {
  for (const [label, toolChars] of [['small units', 1_500], ['medium units', 12_000], ['large units', 60_000]] as const) for (const chars of [10_000, 19_631, 30_281]) {
    const h = build(toolChars, 420_000); const budget = budgetAt(699_687, h.est);
    h.manager.evaluateCompactionObservation({ requestedTurnId: 't', planningBudget: budget });
    const plan = new WorkingContextMessageWindowPlanner().plan({ messages: h.manager.getWorkingContextMessages(), planningBudget: budget });
    const a = plan.budgetAssessment;
    const ex = new PendingCompactionExecutor(h.manager, { summaryPort: {} as any, summarizer: { summarize: async () => summaryOf(chars) } as any });
    const out = await ex.execute({ site: 'before_parent_request', turnId: 't', signal: new AbortController().signal, projectedNextRequestTokens: 705_000 });
    const sumCost = Math.ceil(a.calibrationScale * estimateMessagesTokens([new Message(MessageRole.USER, { content: summaryOf(chars) })])); const after = Math.ceil(a.calibrationScale * estimateMessagesTokens(h.manager.getWorkingContextMessages())) + OVERHEAD;
    log(label, 'summary', chars, 'scale', a.calibrationScale.toFixed(3), 'shape', a.planShape, 'target', budget.postCompactionTargetTokens, "summaryCost", sumCost, "slack", budget.postCompactionTargetTokens - a.estimatedPlannedPromptTokens, '→', out.kind, 'message' in out ? out.message.slice(0, 70) : '', 'context now', after);
    fs.rmSync(h.dir, { recursive: true, force: true });
  }
}, 60_000);
it('repeated failures over growing turns', async () => {
  const h = build(1_500, 420_000); const summarize = vi.fn(async () => summaryOf(30_281));
  const ex = new PendingCompactionExecutor(h.manager, { summaryPort: {} as any, summarizer: { summarize } as any });
  for (let observed = 699_687, n = 0; observed < 900_000; observed += 10_000, n++) {
    const d = h.manager.evaluateCompactionObservation({ requestedTurnId: `t${n}`, planningBudget: budgetAt(observed, h.est) });
    if (d.kind !== "requested") { log("observed", observed, d.kind); continue; }
    const out = await ex.execute({ site: 'before_parent_request', turnId: `t${n}`, signal: new AbortController().signal, projectedNextRequestTokens: observed + 5_000 });
    log('observed', observed, d.kind, d.requestKind, '→', out.kind, 'attempts', summarize.mock.calls.length);
    if (out.kind === 'held') break;
  }
  fs.rmSync(h.dir, { recursive: true, force: true }); expect(summarize).toHaveBeenCalled();
}, 60_000);
