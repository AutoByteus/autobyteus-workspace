import { readFileSync } from 'node:fs';
import { WorkingContextSnapshotSerializer } from '/home/autobyteus/workspace/autobyteus-workspace/autobyteus-ts/src/memory/working-context-snapshot-serializer.ts';
import { WorkingContextMessageUnitBuilder } from '/home/autobyteus/workspace/autobyteus-workspace/autobyteus-ts/src/memory/compaction/working-context-message-unit-builder.ts';
import { estimateUnitTokens } from '/home/autobyteus/workspace/autobyteus-workspace/autobyteus-ts/src/memory/compaction/message-budget-strategy.ts';
const path = process.argv[2];
const payload = JSON.parse(readFileSync(path, 'utf8'));
const { workingContext } = WorkingContextSnapshotSerializer.deserialize(payload);
const messages = workingContext.buildMessages();
const units = new WorkingContextMessageUnitBuilder().build(messages);
let total = 0; const byKind: Record<string, number> = {};
for (const u of units) { const c = estimateUnitTokens(u); total += c; byKind[u.kind] = (byKind[u.kind] ?? 0) + c; }
const last = units[units.length - 1];
let reasoningChars = 0, contentChars = 0, toolChars = 0, metaChars = 0, images = 0;
for (const m of messages) {
  reasoningChars += (m.reasoning_content ?? '').length; contentChars += (m.content ?? '').length;
  if (m.tool_payload) toolChars += JSON.stringify(m.tool_payload).length;
  if ((m as any).metadata) metaChars += JSON.stringify((m as any).metadata).length;
  images += m.image_urls.length;
}
console.log(JSON.stringify({ messages: messages.length, units: units.length, estimatedTokens: total, byKind, lastUnitKind: last?.kind, lastUnitCost: last ? estimateUnitTokens(last) : 0, reasoningChars, contentChars, toolChars, metaChars, images, fileChars: readFileSync(path,'utf8').length }, null, 1));
