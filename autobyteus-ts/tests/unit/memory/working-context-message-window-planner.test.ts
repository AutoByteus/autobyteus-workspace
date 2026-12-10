import { describe, expect, it } from 'vitest';
import {
  Message,
  MessageRole,
  ToolCallPayload,
  ToolResultPayload,
} from '../../../src/llm/utils/messages.js';
import {
  CompactionCannotFitError,
  CompactionPlanningError,
  WorkingContextMessageWindowPlanner,
} from '../../../src/memory/compaction/working-context-message-window-planner.js';
import {
  createCompactedMemoryUserMessage,
  createNaturalUserMessageProvenance,
} from '../../../src/memory/working-context-finalizer.js';
import {
  estimateMessagesTokens,
  projectRequestTokens,
  type MessageBudgetStrategy,
  type MessageBudgetStrategyResult,
} from '../../../src/memory/compaction/message-budget-strategy.js';
import { resolveCompactionPlanningBudget } from '../../../src/memory/compaction/compaction-planning-budget.js';
import { CompactionContentBuilder } from '../../../src/memory/compaction/compaction-content-builder.js';
import { COMPACTION_SUMMARY_PROMPT } from '../../../src/memory/compaction/compaction-summary-prompt.js';
import { calibratedMessagesTokens } from '../../../src/memory/compaction/message-budget-strategy.js';

const planningBudget = (inputBudget = 10_000, trigger = 8_000, observed = 9_000) =>
  resolveCompactionPlanningBudget(
    { inputBudget, triggerThresholdTokens: trigger },
    observed, { messageEstimateTokens: 0, requestOverheadTokens: 0 },
  );

const rawUser = (content: string, id: string) => createNaturalUserMessageProvenance(
  new Message(MessageRole.USER, { content }),
  { kind: 'retained_user', rawTraceIds: [id], turnId: id },
);

class FixedBudgetStrategy implements MessageBudgetStrategy {
  constructor(private readonly recentSuffixBudgetTokens = 250) {}

  calculate(input: { units: Array<{ id: string }> }): MessageBudgetStrategyResult {
    return {
      costByUnitId: Object.fromEntries(input.units.map((unit) => [unit.id, 100])),
      recentSuffixBudgetTokens: this.recentSuffixBudgetTokens,
      estimatedCurrentWorkingContextTokens: input.units.length * 100,
      calibrationScale: 1,
      requestOverheadTokens: 0,
      requiredSystemTokens: 0,
      protectedSuffixTokens: 0,
      replacementMemoryReserveTokens: 0,
    };
  }
}

describe('WorkingContextMessageWindowPlanner', () => {
  it('compacts old canonical messages while retaining a budget-bounded recent suffix', () => {
    const planner = new WorkingContextMessageWindowPlanner(undefined, new FixedBudgetStrategy(250));
    const messages = [
      new Message(MessageRole.SYSTEM, { content: 'System' }),
      rawUser('old user', 'raw-old'),
      new Message(MessageRole.ASSISTANT, { content: 'old assistant' }),
      new Message(MessageRole.USER, { content: 'recent user' }),
      new Message(MessageRole.ASSISTANT, { content: 'recent assistant' }),
    ];

    const plan = planner.plan({ messages, planningBudget: planningBudget() });

    expect(plan.units.filter(({ kind }) => kind === 'system')
      .flatMap(({ messages: unitMessages }) => unitMessages)
      .map(({ role }) => role)).toEqual([MessageRole.SYSTEM]);
    expect(plan.compactableUnits.flatMap((unit) => unit.messages.map((message) => message.content))).toEqual([
      'old user',
      'old assistant',
    ]);
    expect(plan.retainedMessages.map((message) => message.content)).toEqual(['recent user', 'recent assistant']);
  });

  it('includes M1 in the recurrent compactor prefix while archiving only raw-backed R2', () => {
    const planner = new WorkingContextMessageWindowPlanner(undefined, new FixedBudgetStrategy(100));
    const memory = createCompactedMemoryUserMessage('M1 current compacted memory');
    const r2 = createNaturalUserMessageProvenance(
      new Message(MessageRole.USER, { content: 'R2 newly selected work' }),
      { kind: 'retained_user', rawTraceIds: ['raw-r2'], turnId: 'turn-r2' },
    );

    const plan = planner.plan({
      messages: [
        new Message(MessageRole.SYSTEM, { content: 'System' }),
        memory,
        r2,
        new Message(MessageRole.ASSISTANT, { content: 'Retained tail' }),
      ],
      planningBudget: planningBudget(),
    });

    expect(plan.compactableUnits.map(({ kind }) => kind)).toEqual([
      'compacted_memory',
      'message',
    ]);
    expect(plan.compactableUnits.flatMap(({ messages }) =>
      messages.map(({ content }) => content))).toEqual([
      'M1 current compacted memory',
      'R2 newly selected work',
    ]);
    expect(plan.rawTraceIdsToArchive).toEqual(['raw-r2']);
    expect(plan.retainedMessages.map(({ content }) => content)).toEqual(['Retained tail']);
  });

  it('protects only the latest live tool-call/result group as structured messages', () => {
    const planner = new WorkingContextMessageWindowPlanner(undefined, new FixedBudgetStrategy(0));
    const firstToolCall = new Message(MessageRole.ASSISTANT, {
      content: 'I will search first.',
      tool_payload: new ToolCallPayload([{ id: 'call_1', name: 'search', arguments: { q: 'a' } }]),
    });
    const firstToolResult = new Message(MessageRole.TOOL, {
      tool_payload: new ToolResultPayload('call_1', 'search', { first: true }),
    });
    const latestToolCall = new Message(MessageRole.ASSISTANT, {
      content: 'I will search again.',
      tool_payload: new ToolCallPayload([{ id: 'call_2', name: 'search', arguments: { q: 'b' } }]),
    });
    const latestToolResult = new Message(MessageRole.TOOL, {
      tool_payload: new ToolResultPayload('call_2', 'search', { second: true }),
    });

    const plan = planner.plan({
      messages: [
        new Message(MessageRole.SYSTEM, { content: 'System' }),
        rawUser('Please investigate.', 'raw-investigate'),
        firstToolCall,
        firstToolResult,
        latestToolCall,
        latestToolResult,
      ],
      planningBudget: planningBudget(),
    });

    expect(plan.protectedSuffixUnits).toHaveLength(1);
    expect(plan.protectedSuffixUnits[0].messages).toEqual([latestToolCall, latestToolResult]);
    expect(plan.compactableUnits.some((unit) => unit.messages.includes(firstToolCall))).toBe(true);
    expect(plan.retainedMessages).toContain(latestToolCall);
    expect(plan.retainedMessages).toContain(latestToolResult);
  });

  it('keeps a multi-call protocol group protected until every call has a result', () => {
    const planner = new WorkingContextMessageWindowPlanner(undefined, new FixedBudgetStrategy(0));
    const toolCalls = new Message(MessageRole.ASSISTANT, {
      tool_payload: new ToolCallPayload([
        { id: 'call_a', name: 'first_tool', arguments: {} },
        { id: 'call_b', name: 'second_tool', arguments: {} },
      ]),
    });
    const resultB = new Message(MessageRole.TOOL, {
      tool_payload: new ToolResultPayload('call_b', 'second_tool', 'done'),
    });

    const plan = planner.plan({
      messages: [
        new Message(MessageRole.SYSTEM, { content: 'System' }),
        rawUser('Run both.', 'raw-both'),
        toolCalls,
        resultB,
      ],
      planningBudget: planningBudget(),
    });

    expect(plan.protectedSuffixUnits).toHaveLength(1);
    expect(plan.protectedSuffixUnits[0]).toMatchObject({
      kind: 'tool_protocol_group',
      toolCallIds: ['call_a', 'call_b'],
      matchedToolCallIds: ['call_b'],
      isComplete: false,
    });
    expect(plan.compactableUnits.flatMap((unit) => unit.messages)).not.toContain(toolCalls);
  });

  it('does not let the default recent-unit floor retain all oversized natural units', () => {
    const planner = new WorkingContextMessageWindowPlanner();
    const huge = 'x'.repeat(20_000);

    const plan = planner.plan({
      messages: [
        new Message(MessageRole.SYSTEM, { content: 'System' }),
        rawUser(`old ${huge}`, 'raw-huge'),
        new Message(MessageRole.ASSISTANT, { content: `latest ${huge}` }),
      ],
      planningBudget: planningBudget(100_000, 50_000, 12_000),
    });

    expect(plan.compactableUnits.length).toBeGreaterThan(0);
    expect(plan.retainedUnits.length).toBeLessThan(2);
    expect(plan.budgetAssessment.estimatedPlannedPromptTokens)
      .toBeLessThanOrEqual(plan.budgetAssessment.planningBudget.postCompactionTargetTokens);
  });

  it('compacts a large settled active-turn prefix while protecting the live tool suffix', () => {
    const planner = new WorkingContextMessageWindowPlanner();
    const huge = 'x'.repeat(12_000);
    const liveToolCall = new Message(MessageRole.ASSISTANT, {
      content: 'I need the latest result before continuing.',
      tool_payload: new ToolCallPayload([{ id: 'call_live', name: 'search', arguments: { q: 'live' } }]),
    });
    const liveToolResult = new Message(MessageRole.TOOL, {
      tool_payload: new ToolResultPayload('call_live', 'search', { live: true }),
    });

    const plan = planner.plan({
      messages: [
        new Message(MessageRole.SYSTEM, { content: 'System' }),
        rawUser(`active turn consumed prefix ${huge}`, 'raw-active'),
        new Message(MessageRole.ASSISTANT, { content: `consumed assistant reasoning ${huge}` }),
        liveToolCall,
        liveToolResult,
      ],
      planningBudget: planningBudget(100_000, 50_000, 12_000),
    });

    expect(plan.protectedSuffixUnits).toHaveLength(1);
    expect(plan.protectedSuffixUnits[0].messages).toEqual([liveToolCall, liveToolResult]);
    expect(plan.compactableUnits.flatMap((unit) => unit.messages).some((message) => message.content?.includes('consumed'))).toBe(true);
    expect(plan.retainedMessages).toContain(liveToolCall);
    expect(plan.retainedMessages).toContain(liveToolResult);
  });

  it('fails closed (cannot_fit) when the trigger-derived target is zero and the reserve exceeds the input budget', () => {
    const planner = new WorkingContextMessageWindowPlanner();

    expect(() => planner.plan({
      messages: [
        new Message(MessageRole.SYSTEM, { content: 'System' }),
        rawUser('old work', 'raw-old'),
      ],
      planningBudget: planningBudget(1_000, 200, 300),
    })).toThrowError(expect.objectContaining<Partial<CompactionPlanningError>>({
      code: 'cannot_fit',
    }));
  });

  it('fails before child work when no compactable unit is backed by a raw trace', () => {
    const planner = new WorkingContextMessageWindowPlanner(undefined, new FixedBudgetStrategy(0));

    expect(() => planner.plan({
      messages: [
        new Message(MessageRole.SYSTEM, { content: 'System' }),
        new Message(MessageRole.USER, { content: 'untracked old work' }),
      ],
      planningBudget: planningBudget(),
    })).toThrowError(expect.objectContaining<Partial<CompactionPlanningError>>({
      code: 'no_compactable_prefix',
    }));
  });

  describe('calibrated planning (REQ-004, REQ-005)', () => {
    const toolCall = (id: string, args: Record<string, unknown>) => new Message(MessageRole.ASSISTANT, {
      content: null, tool_payload: new ToolCallPayload([{ id, name: 'read_file', arguments: args }]),
    });
    const toolResult = (id: string, result: unknown) => new Message(MessageRole.TOOL, {
      tool_payload: new ToolResultPayload(id, 'read_file', result),
    });
    /** The designer's shape (autobyteus-90 case 1): a ~5k-token system prompt, JSON-heavy tool turns, 34 images, a live tool step. */
    const designerShapedContext = (): Message[] => {
      const messages = [new Message(MessageRole.SYSTEM, { content: 'You are the product designer. '.repeat(690) })];
      for (let turn = 0; turn < 60; turn += 1) {
        const json = Array.from({ length: 70 }, (_, i) => ({ id: `${turn}-${i}`, path: `/repo/src/screens/s${i}.vue`, props: { tone: 'warm', size: i } }));
        messages.push(createNaturalUserMessageProvenance(
          new Message(MessageRole.USER, { content: `Step ${turn}: review the screens.`,
            image_urls: turn < 34 ? [`/tmp/screens/screen-${turn}.png`] : [] }),
          { kind: 'retained_user', rawTraceIds: [`raw-${turn}`], turnId: 'turn_0036' },
        ));
        messages.push(toolCall(`call_${turn}`, { path: `/repo/spec-${turn}.json` }));
        messages.push(toolResult(`call_${turn}`, { files: json }));
      }
      messages.push(toolCall('call_live', { path: '/repo/live.json' }), toolResult('call_live', { ok: true }));
      return messages;
    };
    const designerBudget = (observed: number, messageEstimateTokens: number) => resolveCompactionPlanningBudget(
      { inputBudget: 871_744, triggerThresholdTokens: 697_395 }, observed, { messageEstimateTokens, requestOverheadTokens: 20_000 });

    it.each([697_395, 800_000])('plans the designer-shaped context under the target at observed %s (AC-004)', (observed) => {
      const messages = designerShapedContext();
      const estimate = estimateMessagesTokens(messages);
      const budget = designerBudget(observed, estimate);
      expect(budget.postCompactionTargetTokens).toBe(305_110);

      const plan = new WorkingContextMessageWindowPlanner().plan({ messages, planningBudget: budget });

      expect(plan.budgetAssessment).toMatchObject({ planShape: 'normal', requestOverheadTokens: 20_000 });
      expect(plan.budgetAssessment.calibrationScale).toBeCloseTo((observed - 20_000) / estimate, 6);
      expect(plan.budgetAssessment.estimatedPlannedPromptTokens).toBeLessThanOrEqual(305_110);
      // In observed-consistent tokens, the request after compaction (without its summary) is within the target less the summary reserve.
      const kept = [...plan.units.filter(({ kind }) => kind === 'system').flatMap((unit) => unit.messages), ...plan.retainedMessages];
      expect(projectRequestTokens({ messageEstimateTokens: estimateMessagesTokens(kept), requestOverheadTokens: budget.requestOverheadTokens }, budget)).toBeLessThanOrEqual(305_110 - budget.replacementMemoryReserveTokens);
      expect(plan.retainedMessages.slice(-2).map(({ role }) => role)).toEqual([MessageRole.ASSISTANT, MessageRole.TOOL]);
      expect(plan.compactableUnits.length).toBeGreaterThan(0);
    });

    it('counts each image as 1,600 tokens', () => {
      const withImage = new Message(MessageRole.USER, { content: 'x', image_urls: ['/tmp/a.png'] });
      const without = new Message(MessageRole.USER, { content: 'x' });
      expect(estimateMessagesTokens([withImage]) - estimateMessagesTokens([without])).toBe(1_600);
    });

    it('plans keeping no recent messages when only that reaches the target (no_recent)', () => {
      const big = 'y'.repeat(4_000);
      const messages = [
        new Message(MessageRole.SYSTEM, { content: 'System' }),
        rawUser(`old ${big}`, 'raw-old'),
        rawUser(`recent ${big}`, 'raw-recent'),
        toolCall('call_live', { q: big }), toolResult('call_live', { result: big }),
      ];
      // input 20,000, trigger 8,000 → target 7,000; the live step (~2,000) + tools (5,000) + reserve (1,400) ≥ target.
      const budget = resolveCompactionPlanningBudget({ inputBudget: 20_000, triggerThresholdTokens: 8_000 }, 9_000,
        { messageEstimateTokens: estimateMessagesTokens(messages), requestOverheadTokens: 5_000 });

      const plan = new WorkingContextMessageWindowPlanner().plan({ messages, planningBudget: budget });

      expect(plan.budgetAssessment.planShape).toBe('no_recent');
      expect(plan.retainedMessages.map(({ role }) => role)).toEqual([MessageRole.ASSISTANT, MessageRole.TOOL]);
      expect(plan.rawTraceIdsToArchive).toEqual(['raw-old', 'raw-recent']);
    });

    it('fails with cannot_fit, naming the numbers, when even the no-recent plan exceeds the input budget', () => {
      const messages = [
        new Message(MessageRole.SYSTEM, { content: 'System' }),
        rawUser('old', 'raw-old'),
        toolCall('call_live', { q: 'z'.repeat(40_000) }), toolResult('call_live', { ok: true }),
      ];
      const budget = resolveCompactionPlanningBudget({ inputBudget: 12_000, triggerThresholdTokens: 8_000 }, 9_000,
        { messageEstimateTokens: estimateMessagesTokens(messages), requestOverheadTokens: 1_000 });

      const error = (() => { try { new WorkingContextMessageWindowPlanner().plan({ messages, planningBudget: budget }); } catch (e) { return e; } })();

      expect(error).toBeInstanceOf(CompactionCannotFitError);
      expect(error).toMatchObject({ code: 'cannot_fit', inputBudgetTokens: 12_000 });
      expect((error as CompactionCannotFitError).requiredTokens).toBeGreaterThanOrEqual(12_000);
      expect((error as Error).message).toContain('12000');
    });

    describe('a history larger than one summary request can carry (partial, SR-005)', () => {
      const budgetFor = (messages: Message[], inputBudget = 20_000, scale = 1) => resolveCompactionPlanningBudget(
        { inputBudget, triggerThresholdTokens: 16_000 },
        Math.ceil(scale * estimateMessagesTokens(messages)),
        { messageEstimateTokens: estimateMessagesTokens(messages), requestOverheadTokens: 0 },
      );
      /** What the transcript request of a plan costs, exactly as the summary port measures it. */
      const transcriptRequestTokens = (
        plan: ReturnType<WorkingContextMessageWindowPlanner['plan']>,
        budget: ReturnType<typeof budgetFor>,
      ) => calibratedMessagesTokens([
        new Message(MessageRole.SYSTEM, { content: COMPACTION_SUMMARY_PROMPT }),
        new Message(MessageRole.USER, { content: new CompactionContentBuilder().build(plan.compactableUnits, { maxItemChars: 2_000 }) }),
      ], budget);
      const history = (count: number, chars: number) => [
        new Message(MessageRole.SYSTEM, { content: 'System' }),
        ...Array.from({ length: count }, (_, i) => rawUser(`step ${i} ${'w'.repeat(chars)}`, `raw-${i}`)),
        toolCall('call_live', { path: '/repo/live.json' }), toolResult('call_live', { ok: true }),
      ];

      it('compacts only the oldest units that fit and keeps the newer ones unchanged and in order', () => {
        const messages = history(80, 2_000);
        const budget = budgetFor(messages);

        const plan = new WorkingContextMessageWindowPlanner().plan({ messages, planningBudget: budget });

        expect(plan.budgetAssessment.planShape).toBe('partial');
        const compacted = plan.rawTraceIdsToArchive;
        expect(compacted.length).toBeGreaterThan(0);
        expect(compacted).toEqual(Array.from({ length: compacted.length }, (_, i) => `raw-${i}`));
        const kept = plan.retainedMessages.filter(({ role }) => role === MessageRole.USER);
        expect(kept.map(({ content }) => content)).toEqual(
          messages.slice(1 + compacted.length, 81).map(({ content }) => content));
        expect(plan.retainedMessages.slice(-2).map(({ role }) => role)).toEqual([MessageRole.ASSISTANT, MessageRole.TOOL]);
        expect(transcriptRequestTokens(plan, budget)).toBeLessThanOrEqual(20_000);
      });

      it('keeps the transcript of a near-capacity plan of many small tool calls within the input budget', () => {
        const messages: Message[] = [new Message(MessageRole.SYSTEM, { content: 'System' }), rawUser('Look at every file.', 'raw-ask')];
        for (let i = 0; i < 700; i += 1) {
          messages.push(toolCall(`call_${i}`, { path: `/r/f${i}` }), toolResult(`call_${i}`, 'ok'));
        }
        messages.push(toolCall('call_live', { path: '/r/live' }), toolResult('call_live', 'ok'));

        for (const scale of [1, 1.3, 2.5]) {
          const budget = budgetFor(messages, 20_000, scale);
          const plan = new WorkingContextMessageWindowPlanner().plan({ messages, planningBudget: budget });

          expect(plan.budgetAssessment.planShape).toBe('partial');
          expect(plan.compactableUnits.length).toBeGreaterThan(100);
          // Near the capacity (input budget less the summary prompt, frame and reserve, about 17,400).
          expect(plan.estimatedCompactedTokens).toBeGreaterThan(15_000);
          expect(transcriptRequestTokens(plan, budget)).toBeLessThanOrEqual(20_000);
        }
      });

      it.each([
        ['a user message', () => rawUser(`huge ${'h'.repeat(120_000)}`, 'raw-huge')],
        ["the call and result of tool 'read_file'", () => [
          toolCall('call_huge', { path: '/big' }), toolResult('call_huge', 'h'.repeat(120_000))]],
      ])('is cannot_fit, naming %s, when the oldest unit alone is larger than a summary request can carry', (named, oldest) => {
        const messages = [
          new Message(MessageRole.SYSTEM, { content: 'System' }),
          ...[oldest()].flat(),
          ...Array.from({ length: 10 }, (_, i) => rawUser(`later ${i}`, `raw-later-${i}`)),
          toolCall('call_live', { path: '/repo/live.json' }), toolResult('call_live', { ok: true }),
        ];

        let error: unknown;
        try { new WorkingContextMessageWindowPlanner().plan({ messages, planningBudget: budgetFor(messages) }); } catch (e) { error = e; }

        expect(error).toBeInstanceOf(CompactionCannotFitError);
        expect(error).toMatchObject({ code: 'cannot_fit', inputBudgetTokens: 20_000, oversizedMessage: named });
        expect((error as CompactionCannotFitError).requiredTokens).toBeGreaterThan(20_000);
      });
    });
  });
});
