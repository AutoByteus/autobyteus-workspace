// Premise check for the design's calibration rule (REQ-004, AC-004): the real planner with a calibrated
// budget strategy on the designer's context at the failure, then Anthropic's count_tokens on the planned
// result (system + an 8,192-token summary stand-in + retained messages with prefix-bound reasoning removed).
// Usage: node vite-node.mjs calibrated-plan.ts <working_context_snapshot.json> <lastTurnId> [toolSchemaTokens...]
// The key comes from the test vault (AUTOBYTEUS_TEST_VAULT); it is never printed. count_tokens is free.
import { readFileSync } from 'node:fs';
import Anthropic from '@anthropic-ai/sdk';
const S = '/home/autobyteus/workspace/autobyteus-workspace/autobyteus-ts/src';
const { WorkingContextSnapshotSerializer } = await import(`${S}/memory/working-context-snapshot-serializer.ts`);
const { WorkingContextMessageWindowPlanner } = await import(`${S}/memory/compaction/working-context-message-window-planner.ts`);
const { WorkingContextMessageUnitBuilder } = await import(`${S}/memory/compaction/working-context-message-unit-builder.ts`);
const { resolveCompactionPlanningBudget } = await import(`${S}/memory/compaction/compaction-planning-budget.ts`);
const { messageWithoutPrefixBoundReasoning } = await import(`${S}/llm/provider-native/provider-native-history.ts`);
const { AnthropicPromptRenderer } = await import(`${S}/llm/prompt-renderers/anthropic-prompt-renderer.ts`);
const { Message, MessageRole, ToolCallPayload, ToolResultPayload } = await import(`${S}/llm/utils/messages.ts`);
const { formatToCleanString } = await import(`${S}/utils/llm-output-formatter.ts`);
const { resolveProviderApiKeyResolver } = await import(`${S}/secrets/provider-api-key-resolver.ts`);

const IMAGE_TOKENS = 1_600; // the design's per-image estimate
const estimate = (m: any): number => { // today's estimate, with each image counted as IMAGE_TOKENS
  const parts: string[] = [m.role];
  if (m.content) parts.push(m.content);
  if (m.reasoning_content) parts.push(m.reasoning_content);
  if (m.tool_payload instanceof ToolCallPayload) parts.push(formatToCleanString(m.tool_payload.toolCalls));
  if (m.tool_payload instanceof ToolResultPayload) parts.push(formatToCleanString({ toolName: m.tool_payload.toolName, toolResult: m.tool_payload.toolResult, toolError: m.tool_payload.toolError }));
  parts.push(...m.audio_urls, ...m.video_urls);
  return Math.max(16, Math.ceil(parts.join('\n').length / 4) + 12) + IMAGE_TOKENS * m.image_urls.length;
};
const unitCost = (u: any) => u.messages.reduce((s: number, m: any) => s + estimate(m), 0);

const payload = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const lastTurn = process.argv[3];
const toolTokensList = (process.argv.slice(4).length ? process.argv.slice(4) : ['0', '20000', '40000']).map(Number);
const turnOf = (m: any) => { const p = m.metadata?.autobyteus_memory_provenance; return p?.turnId ?? p?.constituents?.[0]?.turnId ?? null; };
payload.messages = payload.messages.filter((m: any) => { const t = turnOf(m); return t === null || t <= lastTurn; });
const messages = WorkingContextSnapshotSerializer.deserialize(payload).workingContext.buildMessages();
const units = new WorkingContextMessageUnitBuilder().build(messages);
const Eobs = units.reduce((s: number, u: any) => s + unitCost(u), 0);

const key = (await resolveProviderApiKeyResolver().resolve('ANTHROPIC')).revealToTrustedConsumer();
const client = new Anthropic({ apiKey: key });
const renderer = new AnthropicPromptRenderer();
const countTokens = async (msgs: any[]) => {
  const system = msgs.filter((m) => m.role === MessageRole.SYSTEM).map((m) => m.content).join('\n');
  const rest = msgs.filter((m) => m.role !== MessageRole.SYSTEM);
  const rendered = await renderer.render(rest);
  const names = new Set<string>();
  for (const m of rest) if (m.tool_payload instanceof ToolCallPayload) for (const c of m.tool_payload.toolCalls) names.add(c.name);
  const tools = [...names].map((name) => ({ name, input_schema: { type: 'object' as const } }));
  const withTools = await client.messages.countTokens({ model: 'claude-sonnet-5-5', system, messages: rendered as any, tools });
  const toolsOnly = tools.length ? (await client.messages.countTokens({ model: 'claude-sonnet-5-5', messages: [{ role: 'user', content: 'x' }], tools })).input_tokens
    - (await client.messages.countTokens({ model: 'claude-sonnet-5-5', messages: [{ role: 'user', content: 'x' }] })).input_tokens : 0;
  return withTools.input_tokens - toolsOnly;
};

const summaryStandIn = new Message(MessageRole.USER, { content: 'memory summary '.repeat(8_192 / 2) });
for (const toolTokens of toolTokensList) {
  for (const observed of [697_395, 750_000, 800_000]) {
    const scale = Math.max(1, (observed - toolTokens) / Eobs);
    const strategy = { calculate: ({ units: us, protectedSuffixUnits, planningBudget }: any) => {
      const costByUnitId: Record<string, number> = {};
      for (const u of us) costByUnitId[u.id] = Math.ceil(unitCost(u) * scale);
      const sum = (list: any[]) => list.reduce((s, u) => s + costByUnitId[u.id], 0);
      const requiredSystemTokens = sum(us.filter((u: any) => u.kind === 'system'));
      const protectedSuffixTokens = sum(protectedSuffixUnits);
      const mandatory = requiredSystemTokens + protectedSuffixTokens + toolTokens + planningBudget.replacementMemoryReserveTokens;
      return { costByUnitId, estimatedCurrentWorkingContextTokens: sum(us), estimatedUntrackedOverheadTokens: toolTokens,
        requiredSystemTokens, protectedSuffixTokens, replacementMemoryReserveTokens: planningBudget.replacementMemoryReserveTokens,
        recentSuffixBudgetTokens: Math.max(0, planningBudget.postCompactionTargetTokens - mandatory) };
    } };
    const budget = resolveCompactionPlanningBudget({ inputBudget: 871_744, triggerThresholdTokens: 697_395 }, observed);
    try {
      const plan = new WorkingContextMessageWindowPlanner(new WorkingContextMessageUnitBuilder(), strategy as any).plan({ messages, planningBudget: budget });
      const system = messages.filter((m: any) => m.role === MessageRole.SYSTEM);
      const retained = plan.retainedMessages.filter((m: any) => m.role !== MessageRole.SYSTEM).map(messageWithoutPrefixBoundReasoning);
      const real = await countTokens([...system, summaryStandIn, ...retained]);
      console.log(JSON.stringify({ toolTokens, observed, scale: +scale.toFixed(3), planned: plan.budgetAssessment.estimatedPlannedPromptTokens,
        target: budget.postCompactionTargetTokens, retainedUnits: plan.retainedUnits.length, compactedUnits: plan.compactableUnits.length,
        realMessagesTokens: real, realPromptWithTools: real + toolTokens, trigger: 697_395 }));
    } catch (e: any) { console.log(JSON.stringify({ toolTokens, observed, scale, fail: e.code ?? String(e) })); }
  }
}
console.log(JSON.stringify({ Eobs, images: messages.reduce((n: number, m: any) => n + m.image_urls.length, 0) }));
