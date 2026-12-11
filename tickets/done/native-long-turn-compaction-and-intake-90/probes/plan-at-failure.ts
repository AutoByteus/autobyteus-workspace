import { readFileSync } from 'node:fs';
const S = '/home/autobyteus/workspace/autobyteus-workspace/autobyteus-ts/src';
const { WorkingContextSnapshotSerializer } = await import(`${S}/memory/working-context-snapshot-serializer.ts`);
const { WorkingContextMessageWindowPlanner } = await import(`${S}/memory/compaction/working-context-message-window-planner.ts`);
const { WorkingContextMessageUnitBuilder } = await import(`${S}/memory/compaction/working-context-message-unit-builder.ts`);
const { estimateUnitTokens } = await import(`${S}/memory/compaction/message-budget-strategy.ts`);
const { resolveCompactionPlanningBudget } = await import(`${S}/memory/compaction/compaction-planning-budget.ts`);
const payload = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const lastTurn = process.argv[3];
const turnOf = (m: any) => { const p = m.metadata?.autobyteus_memory_provenance; return p?.turnId ?? p?.constituents?.[0]?.turnId ?? null; };
payload.messages = payload.messages.filter((m: any) => { const t = turnOf(m); return t === null || t <= lastTurn; });
const { workingContext } = WorkingContextSnapshotSerializer.deserialize(payload);
const messages = workingContext.buildMessages();
const units = new WorkingContextMessageUnitBuilder().build(messages);
const E = units.reduce((s: number, u: any) => s + estimateUnitTokens(u), 0);
const sys = units.filter((u: any) => u.kind === 'system').reduce((s: number, u: any) => s + estimateUnitTokens(u), 0);
const images = messages.reduce((n: number, m: any) => n + m.image_urls.length, 0);
const budget = (O: number) => resolveCompactionPlanningBudget({ inputBudget: 871_744, triggerThresholdTokens: 697_395 }, O);
const b0 = budget(697_395);
console.log(JSON.stringify({ lastTurn, messages: messages.length, lastUnitKind: units.at(-1)?.kind, estimatedWorkingContext: E, systemTokens: sys, images, target: b0.postCompactionTargetTokens, reserve: b0.replacementMemoryReserveTokens }));
// smallest observed prompt that makes planning fail
for (const O of [697_395, 700_000, 710_000, 720_000, 730_000, 740_000, 760_000, 800_000]) {
  try { const p = new WorkingContextMessageWindowPlanner().plan({ messages, planningBudget: budget(O) });
    console.log(O, 'ok', 'overhead', p.budgetAssessment.estimatedUntrackedOverheadTokens, 'retainedRecent', p.budgetAssessment.retainedRecentTokens, 'compactable units', p.compactableUnits.length);
  } catch (e: any) { console.log(O, 'FAIL', e.code, 'overhead', O - E, 'mandatory', sys + (O - E) + b0.replacementMemoryReserveTokens); }
}
