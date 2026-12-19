/**
 * Golden characterization of the agent loop (agent-loop-structure-refactor, AC-003 / QR-001).
 *
 * Each scenario drives a real agent with a scripted LLM and records ONE ordered log of
 * everything observable: notifier events (segments, statuses, token usage, errors, tool
 * lifecycle, turn lifecycle), memory-manager writes (ingestion, recovery snapshot
 * commit/restore, recovery notes) and the LLM requests. Status events from the event store and
 * the final working context and raw traces are appended. The snapshots were recorded on the
 * unchanged loop and must not be updated by the refactor: any difference is a behavior change.
 *
 * Random identifiers (segment ids, UUIDs, epoch digits) are mapped to stable tokens in
 * first-seen order, so ordering and identity relations are kept (R-4).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CompactionAttempts } from '../../helpers/compaction-summary-request.js';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { AgentConfig } from '../../../src/agent/context/agent-config.js';
import { AgentFactory } from '../../../src/agent/factory/agent-factory.js';
import { AgentInputUserMessage } from '../../../src/agent/message/agent-input-user-message.js';
import { ContextFile } from '../../../src/agent/message/context-file.js';
import { ContextFileType } from '../../../src/agent/message/context-file-type.js';
import { SenderType } from '../../../src/agent/sender-type.js';
import { AgentStatus } from '../../../src/agent/status/status-enum.js';
import type { Agent } from '../../../src/agent/agent.js';
import { EventType } from '../../../src/events/event-types.js';
import { BaseLLM, type LLMInvocationOptions } from '../../../src/llm/base.js';
import { LLMModel } from '../../../src/llm/models.js';
import { LLMProvider } from '../../../src/llm/providers.js';
import { LLMConfig } from '../../../src/llm/utils/llm-config.js';
import { buildFinish, type LlmFinishReason } from '../../../src/llm/utils/llm-response-finish.js';
import { buildLlmTokenUsageObservation } from '../../../src/llm/utils/llm-token-usage-observation.js';
import type { Message } from '../../../src/llm/utils/messages.js';
import { ChunkResponse, CompleteResponse } from '../../../src/llm/utils/response-types.js';
import { estimateMessagesTokens } from '../../../src/memory/compaction/message-budget-strategy.js';
import { assertWorkingContextMessagesStructurallyValid } from '../../../src/memory/compaction/working-context-compaction-output-validator.js';
import { COMPACTION_SUMMARY_HEADINGS } from '../../../src/memory/compaction/compaction-summary-parser.js';
import { createEnabledMemoryCompactionConfiguration } from '../../../src/memory/compaction/memory-compaction-configuration.js';
import { CompactionPolicy } from '../../../src/memory/policies/compaction-policy.js';
import { ParameterDefinition, ParameterSchema, ParameterType } from '../../../src/utils/parameter-schema.js';
import { FunctionalTool } from '../../../src/tools/functional-tool.js';
import { defaultToolRegistry } from '../../../src/tools/registry/tool-registry.js';
import { resetAgentFactory, waitForCondition, waitForStatus } from './runtime/runtime-test-harness.js';
import { FileMemoryStore } from '../../../src/memory/store/file-store.js';
import { RawTraceItem } from '../../../src/memory/models/raw-trace-item.js';

// ---- scripted LLM ------------------------------------------------------------------------

type Step = (ctx: { callIndex: number; messages: Message[] }) => AsyncGenerator<ChunkResponse>;

const usage = (inputTokens = 10, outputTokens = 5) =>
  buildLlmTokenUsageObservation({ inputTokens, outputTokens, totalTokens: inputTokens + outputTokens, rawUsage: null });
const text = (content: string) => new ChunkResponse({ content });
const reasoning = (value: string) => new ChunkResponse({ content: '', reasoning: value });
const toolDelta = (callId: string, args: string, name = 'get_weather') =>
  new ChunkResponse({ content: '', tool_calls: [{ index: 0, call_id: callId, name, arguments_delta: args }] });
const end = (reason: LlmFinishReason, providerReason: string, inputTokens = 10) =>
  new ChunkResponse({ content: '', is_complete: true, usage: usage(inputTokens), finish: buildFinish(reason, providerReason) });
const chunks = (...items: ChunkResponse[]): Step => async function* () { for (const item of items) yield item; };

const summaryText = COMPACTION_SUMMARY_HEADINGS.map((heading) => `## ${heading}\n- Preserve scope.`).join('\n\n');
const taggedSummary = `<compaction_summary>\n${summaryText}\n</compaction_summary>`;

class ScriptedLLM extends BaseLLM {
  callIndex = 0;
  summaryCalls = 0;
  readonly summaryRequests: Message[][] = [];
  summaryResponder: (attempt: number) => Promise<string> = async () => taggedSummary;
  private readonly attempts = new CompactionAttempts();

  constructor(private readonly steps: Step[], private readonly log: LogEntry[], model?: Partial<ConstructorParameters<typeof LLMModel>[0]>, config?: LLMConfig) {
    super(
      new LLMModel({ name: 'golden', value: 'golden', canonicalName: 'golden', provider: LLMProvider.OPENAI, maxOutputTokens: 4096, ...model }),
      config ?? new LLMConfig({ maxTokens: 256 }),
    );
  }

  protected async _sendMessagesToLLM(): Promise<CompleteResponse> {
    return new CompleteResponse({ content: 'unused' });
  }

  protected async *_streamMessagesToLLM(messages: Message[], kwargs: Record<string, unknown> = {}, options: LLMInvocationOptions = {}): AsyncGenerator<ChunkResponse, void, unknown> {
    const attempt = this.attempts.observe(messages, options.signal);
    if (attempt) {
      this.summaryCalls += 1;
      this.summaryRequests.push(messages);
      this.log.push({ kind: 'llm.summary_request', attempt, messageCount: messages.length });
      const content = await this.summaryResponder(attempt);
      yield new ChunkResponse({ content, is_complete: true, usage: usage(50, 20), finish: buildFinish('stop', 'stop') });
      return;
    }
    this.callIndex += 1;
    this.log.push({
      kind: 'llm.request',
      call: this.callIndex,
      messages: messages.map((message) => ({
        role: message.role,
        content: message.content,
        reasoning: message.reasoning_content ?? null,
        tool: message.tool_payload ? JSON.parse(JSON.stringify(message.tool_payload)) : null,
      })),
      tools: Array.isArray(kwargs.tools) ? kwargs.tools.length : 0,
    });
    const step = this.steps[Math.min(this.callIndex - 1, this.steps.length - 1)]!;
    yield* step({ callIndex: this.callIndex, messages });
  }

}

// ---- recording ---------------------------------------------------------------------------

type LogEntry = Record<string, unknown>;

const MEMORY_METHODS = [
  'ingestUserMessage',
  'ingestAssistantResponse',
  'ingestAssistantToolResponse',
  'ingestToolResults',
  'appendOutputLimitRecoveryNote',
  'appendRawTrace',
  'commitLlmRequestRecoverySnapshot',
  'restoreLlmRequestRecoverySnapshot',
  'finalizePendingToolCallsForTurn',
] as const;

const summarizeArg = (value: unknown): unknown => {
  if (value instanceof CompleteResponse) {
    return { content: value.content, reasoning: value.reasoning, finish: value.finish, usage: value.usage?.output_tokens ?? null, native: Boolean(value.providerNativeAssistantTurn) };
  }
  if (Array.isArray(value)) return value.map(summarizeArg);
  if (value && typeof value === 'object') {
    const record = value as Record<string, unknown>;
    if ('toolInvocationId' in record || ('name' in record && 'arguments' in record)) {
      return JSON.parse(JSON.stringify(record));
    }
    if ('requestId' in record && 'turnId' in record) return { snapshotRequestId: record.requestId };
    return JSON.parse(JSON.stringify(record));
  }
  return value;
};

const attachRecorder = (agent: Agent, log: LogEntry[]) => {
  const notifier = agent.context.statusManager!.notifier;
  for (const eventType of Object.values(EventType)) {
    notifier.subscribe(eventType, (payload: unknown) => {
      log.push({ kind: `event.${eventType}`, payload: JSON.parse(JSON.stringify(payload ?? null)) });
    });
  }
  const memory = agent.context.state.memoryManager! as unknown as Record<string, (...args: unknown[]) => unknown>;
  for (const method of MEMORY_METHODS) {
    const original = memory[method]!.bind(memory);
    memory[method] = (...args: unknown[]) => {
      log.push({ kind: `memory.${method}`, args: args.map(summarizeArg) });
      return original(...args);
    };
  }
};

const finalState = (agent: Agent) => {
  const memory = agent.context.state.memoryManager!;
  return {
    statusEvents: (agent.context.state.eventStore?.allEvents() ?? []).map(({ event }) => {
      const record = event as unknown as Record<string, unknown>;
      return {
        type: event.constructor.name,
        turnId: record.turnId ?? null,
        isError: record.isError ?? null,
        toolInvocationId: record.toolInvocationId ?? (record.toolInvocation as any)?.id ?? null,
        error: record.error ?? null,
      };
    }),
    workingContext: memory.getWorkingContextMessages().map((message) => ({
      role: message.role,
      content: message.content,
      reasoning: message.reasoning_content ?? null,
      tool: message.tool_payload ? JSON.parse(JSON.stringify(message.tool_payload)) : null,
    })),
    // Every record of the active file, system instructions included.
    rawTraces: (memory.store as FileMemoryStore).listRawTraceDicts().map((record) => RawTraceItem.fromDict(record)).map((trace) => ({
      traceType: trace.traceType,
      sourceEvent: trace.sourceEvent ?? null,
      turnId: trace.turnId,
      content: trace.content ?? null,
      toolCallId: trace.toolCallId ?? null,
    })),
  };
};

/** Stable tokens for random ids (first-seen order), dropped clocks, truncated long text. */
const normalize = (value: unknown, agentId: string): unknown => {
  const tokens = new Map<string, string>();
  const token = (raw: string, prefix: string) => {
    if (!tokens.has(raw)) tokens.set(raw, `<${prefix}${tokens.size + 1}>`);
    return tokens.get(raw)!;
  };
  const walk = (node: unknown, key?: string): unknown => {
    if (typeof node === 'number') {
      if (key && /(^ts$|timestamp|_at$|At$|duration|elapsed|latency)/i.test(key)) return '<clock>';
      if (node > 1e9 && !Number.isInteger(node)) return '<clock>';
      if (node > 1e12) return '<clock>';
      return node;
    }
    if (typeof node === 'string') {
      if (key && /(^ts$|timestamp|_at$|At$)/i.test(key)) return '<clock>';
      // The throughput method follows the host clock: a generation window shorter than MIN_GENERATION_WINDOW_MS
      // falls back to end to end. Mask it like the durations.
      if (key === 'method' && (node === 'generation' || node === 'end_to_end')) return '<method>';
      let result = node
        .split(agentId).join('<agent>')
        .replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi, (raw) => token(raw, 'uuid'))
        .replace(/[0-9a-f]{32}/gi, (raw) => token(raw, 'hex'))
        .replace(/\d{13}/g, (raw) => token(raw, 'ms'))
        // Date.now().toString(36) ids, e.g. llm_recovery_<t>_1 and compaction_operation_<t>_1.
        .replace(/(llm_recovery|compaction_operation)_([0-9a-z]{6,})_/g, (_raw, prefix: string, time: string) => `${prefix}_${token(time, 't')}_`)
        .replace(/\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z/g, '<iso>');
      if (result.length > 160) result = `${result.slice(0, 120)}…(${result.length} chars)`;
      return result;
    }
    if (Array.isArray(node)) return node.map((item) => walk(item));
    if (node && typeof node === 'object') {
      return Object.fromEntries(Object.entries(node as Record<string, unknown>).map(([k, v]) => [k, walk(v, k)]));
    }
    return node;
  };
  return walk(value);
};

// ---- harness -----------------------------------------------------------------------------

const weatherCalls: unknown[] = [];
/** 'Slowtown' answers when the test releases it: messages can arrive during that tool call. */
const slowTool = { gate: Promise.resolve(), release: () => undefined as void };
const holdSlowTool = () => { slowTool.gate = new Promise<void>((resolve) => { slowTool.release = resolve; }); };
const weatherTool = () => {
  const schema = new ParameterSchema([
    new ParameterDefinition({ name: 'city', type: ParameterType.STRING, description: 'City', required: true }),
  ]);
  return new FunctionalTool(
    // 'Atlantis' answers with a report larger than the compaction tests' input budget.
    (city: unknown) => {
      weatherCalls.push(city);
      const report = { city, weather: city === 'Atlantis' ? `stormy ${'z'.repeat(60_000)}` : 'sunny' };
      return city === 'Slowtown' ? slowTool.gate.then(() => report) : report;
    },
    'get_weather', 'Weather lookup', schema, null, false, false, false, ['city'], ['city'],
  );
};

type Harness = { agent: Agent; llm: ScriptedLLM; log: LogEntry[]; dir: string };
let harness: Harness | null = null;

const startAgent = async (steps: Step[], options: { compaction?: boolean; model?: Partial<ConstructorParameters<typeof LLMModel>[0]>; config?: LLMConfig } = {}): Promise<Harness> => {
  const log: LogEntry[] = [];
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'agent-loop-golden-'));
  const llm = new ScriptedLLM(steps, log, options.model, options.config);
  const config = new AgentConfig('golden', 'tester', 'Agent loop golden characterization', llm, 'You are a golden test agent.', [weatherTool()]);
  config.memoryDir = dir;
  if (options.compaction) config.memoryCompaction = createEnabledMemoryCompactionConfiguration(new CompactionPolicy());
  const agent = new AgentFactory().createAgent(config);
  agent.start();
  expect(await waitForStatus(agent.context, (status) => status === AgentStatus.IDLE)).toBe(true);
  attachRecorder(agent, log);
  harness = { agent, llm, log, dir };
  return harness;
};

const completedTurns = (log: LogEntry[]) => log.filter((entry) => entry.kind === `event.${EventType.AGENT_TURN_COMPLETED}`).length;

const send = async (h: Harness, content: string, expectedCompletedTurns: number) => {
  await h.agent.postUserMessage(new AgentInputUserMessage(content));
  expect(await waitForCondition(
    () => completedTurns(h.log) >= expectedCompletedTurns && h.agent.context.state.activeTurn === null && h.agent.currentStatus !== AgentStatus.PROCESSING_USER_INPUT,
    10_000,
  )).toBe(true);
};

const settle = () => new Promise((resolve) => setTimeout(resolve, 50));

const snapshotOf = (h: Harness) => normalize({ log: h.log, final: finalState(h.agent) }, h.agent.agentId);

describe('agent loop golden event sequences', () => {
  beforeEach(() => {
    resetAgentFactory();
    weatherCalls.length = 0;
    harness = null;
    vi.spyOn(console, 'debug').mockImplementation(() => undefined);
    vi.spyOn(console, 'info').mockImplementation(() => undefined);
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    defaultToolRegistry.snapshot();
  });

  afterEach(async () => {
    if (harness?.agent.isRunning) await harness.agent.stop(2);
    if (harness) fs.rmSync(harness.dir, { recursive: true, force: true });
    resetAgentFactory();
    vi.restoreAllMocks();
  });

  it('final text answer with reasoning', async () => {
    const h = await startAgent([chunks(reasoning('thinking'), text('Hello '), text('there.'), end('stop', 'stop'))]);
    await send(h, 'Say hello.', 1);
    await settle();
    expect(snapshotOf(h)).toMatchSnapshot();
  });

  it('one tool cycle', async () => {
    const h = await startAgent([
      chunks(reasoning('need weather'), text('Checking.'), toolDelta('call_1', '{"city":"Berlin"}'), end('tool_calls', 'tool_calls')),
      chunks(text('It is sunny.'), end('stop', 'stop', 20)),
    ]);
    await send(h, 'Weather in Berlin?', 1);
    await settle();
    expect(weatherCalls).toEqual(['Berlin']);
    expect(snapshotOf(h)).toMatchSnapshot();
  });

  it('output-limit recovery: a cut tool call, then success', async () => {
    const h = await startAgent([
      chunks(reasoning('planning'), toolDelta('call_cut', '{"city":"Ber'), end('output_limit', 'length')),
      chunks(toolDelta('call_ok', '{"city":"Berlin"}'), end('tool_calls', 'tool_calls')),
      chunks(text('Sunny.'), end('stop', 'stop')),
    ]);
    await send(h, 'Weather?', 1);
    await settle();
    expect(weatherCalls).toEqual(['Berlin']);
    expect(snapshotOf(h)).toMatchSnapshot();
  });

  it('output-limit recovery: text cut, then resumed', async () => {
    const h = await startAgent([
      chunks(reasoning('long'), text('Part one'), end('output_limit', 'length')),
      chunks(text(' and part two.'), end('stop', 'stop')),
    ]);
    await send(h, 'Write a long answer.', 1);
    await settle();
    expect(snapshotOf(h)).toMatchSnapshot();
  });

  it('output-limit exhaustion after 3 recoveries', async () => {
    const cut = chunks(toolDelta('call_cut', '{"city":"Ber'), end('output_limit', 'length'));
    const h = await startAgent([cut, cut, cut, cut]);
    await send(h, 'Huge file please.', 1);
    await settle();
    expect(h.llm.callIndex).toBe(4);
    expect(snapshotOf(h)).toMatchSnapshot();
  });

  it('interrupt mid-stream', async () => {
    let release!: () => void;
    const gate = new Promise<void>((resolve) => { release = resolve; });
    const h = await startAgent([async function* () {
      yield reasoning('thinking');
      yield text('partial answer');
      await gate;
      yield end('stop', 'stop');
    }]);
    await h.agent.postUserMessage(new AgentInputUserMessage('Start something long.'));
    expect(await waitForCondition(() => h.log.some((entry) => JSON.stringify(entry).includes('partial answer')), 5000)).toBe(true);
    await h.agent.interrupt({ reason: 'user stop' });
    expect(await waitForCondition(() => h.agent.context.state.activeTurn === null, 5000)).toBe(true);
    release();
    await settle();
    expect(snapshotOf(h)).toMatchSnapshot();
  });

  describe('accepted inputs on a failed call (REQ-013)', () => {
    const withImage = (content: string) =>
      new AgentInputUserMessage(content, SenderType.USER, [new ContextFile('/tmp/ac012/screen.png', ContextFileType.IMAGE)]);
    const contextUsers = (h: Harness) => h.agent.context.state.memoryManager!.getWorkingContextMessages()
      .filter(({ role }) => role === 'user');

    it('a provider error keeps the turn input in the context as text, without its media (AC-012)', async () => {
      const h = await startAgent([
        async function* () { yield text('partial'); throw Object.assign(new Error('Upstream exploded'), { status: 503 }); },
        chunks(text('Seen.'), end('stop', 'stop')),
      ]);
      await h.agent.postUserMessage(withImage('Describe the screen.'));
      expect(await waitForCondition(() => h.agent.context.state.activeTurn === null
        && h.log.some((entry) => entry.kind === `event.${EventType.AGENT_TURN_COMPLETED}`), 10_000)).toBe(true);
      await settle();

      const users = contextUsers(h);
      expect(users).toHaveLength(1);
      expect(users[0]!.content).toContain('Describe the screen.');
      expect(users[0]!.image_urls).toEqual([]);
      // The next turn sees the earlier input, as text.
      await send(h, 'And now?', 2);
      const second = (h.log.filter((entry) => entry.kind === 'llm.request') as any[])[1]!.messages;
      expect(second.some((message: any) => String(message.content).includes('Describe the screen.'))).toBe(true);
    });

    it('a Stop during the call keeps the turn input with its media', async () => {
      let release!: () => void;
      const gate = new Promise<void>((resolve) => { release = resolve; });
      const h = await startAgent([async function* () { yield text('partial answer'); await gate; yield end('stop', 'stop'); }]);
      await h.agent.postUserMessage(withImage('Describe the screen.'));
      expect(await waitForCondition(() => h.log.some((entry) => JSON.stringify(entry).includes('partial answer')), 5000)).toBe(true);
      await h.agent.interrupt({ reason: 'user stop' });
      expect(await waitForCondition(() => h.agent.context.state.activeTurn === null, 5000)).toBe(true);
      release();
      await settle();

      const input = contextUsers(h).find(({ content }) => String(content).includes('Describe the screen.'));
      expect(input?.image_urls).toEqual(['/tmp/ac012/screen.png']);
    });
  });

  it('interrupt at post_llm_stream after reasoning was streamed (R-3)', async () => {
    const h = await startAgent([chunks(reasoning('thinking'), text('Answer text'), end('stop', 'stop'))]);
    // Interrupt exactly when the reasoning segment ends normally: the next fence is post_llm_stream.
    h.agent.context.statusManager!.notifier.subscribe(EventType.AGENT_DATA_SEGMENT_EVENT, (payload: any) => {
      if (payload?.type === 'SEGMENT_END' && String(payload?.segment_id ?? '').includes(':reasoning_')) {
        h.agent.context.state.activeTurn?.interrupt('stop after reasoning');
      }
    });
    await h.agent.postUserMessage(new AgentInputUserMessage('Answer, please.'));
    expect(await waitForCondition(() => h.agent.context.state.activeTurn === null && h.llm.callIndex === 1, 5000)).toBe(true);
    await settle();
    expect(snapshotOf(h)).toMatchSnapshot();
  });

  it('provider error mid-stream', async () => {
    const h = await startAgent([async function* () {
      yield reasoning('thinking');
      yield text('partial');
      throw Object.assign(new Error('Upstream exploded'), { status: 503, code: 'upstream_unavailable' });
    }]);
    await send(h, 'Do it.', 1);
    await settle();
    expect(snapshotOf(h)).toMatchSnapshot();
  });

  it('content_filter stop error', async () => {
    const h = await startAgent([chunks(toolDelta('call_x', '{"city":"Berlin"}'), end('content_filter', 'content_filter'))]);
    await send(h, 'Do something.', 1);
    await settle();
    expect(weatherCalls).toEqual([]);
    expect(snapshotOf(h)).toMatchSnapshot();
  });

  it('malformed tool call is rejected, then the turn continues', async () => {
    const h = await startAgent([
      chunks(toolDelta('call_bad', '{"city": Berlin}'), end('tool_calls', 'tool_calls')),
      chunks(text('Retrying differently.'), end('stop', 'stop')),
    ]);
    await send(h, 'Weather?', 1);
    await settle();
    expect(weatherCalls).toEqual([]);
    expect(snapshotOf(h)).toMatchSnapshot();
  });

  const compactionModel = { maxContextTokens: 12000, activeContextTokens: 12000, compactionSummaryMode: 'cached_conversation' as const };
  const compactionConfig = () => new LLMConfig({ maxTokens: 200, compactionRatio: 0.5, safetyMarginTokens: 10 });
  const answer = (inputTokens: number): Step => async function* ({ callIndex }) {
    yield text(`assistant-turn-${callIndex}`);
    yield end('stop', 'stop', inputTokens);
  };

  it.each([0.8, 0.2])('rearms across three tool-heavy compactions at ratio %s', async (compactionRatio) => {
    const trigger = Math.floor(871_744 * compactionRatio);
    const measure = (messages: Message[]) => Math.ceil(estimateMessagesTokens(messages) * 1.6);
    const requests: Message[][] = [];
    const step: Step = async function* ({ callIndex, messages }) {
      requests.push(messages);
      if (callIndex % 2) {
        yield toolDelta('weather_' + callIndex, '{"city":"Berlin"}');
        yield end('tool_calls', 'tool_calls', measure(messages));
      } else {
        yield text('Sunny.');
        yield end('stop', 'stop', measure(messages));
      }
    };
    const h = await startAgent([step], {
      compaction: true, model: { ...compactionModel, maxContextTokens: 1_000_000, activeContextTokens: 1_000_000 },
      config: new LLMConfig({ maxTokens: 128_000, safetyMarginTokens: 256, compactionRatio }),
    });
    h.llm.summaryResponder = async () => summaryText + ' details'.repeat(3_800);
    let completed = 0;
    for (let turn = 1; turn <= 32 && completed < 3; turn++) {
      const current = 'Weather request ' + turn + ': ';
      await send(h, current + 'context '.repeat(compactionRatio === 0.8 ? 35_000 : 9_000), turn);
      const statuses = compactionStatuses(h);
      expect(statuses.some((s) => s.phase === 'failed')).toBe(false);
      if (statuses.filter((s) => s.phase === 'completed').length === completed) continue;
      completed++;
      expect(h.llm.summaryCalls).toBe(completed);
      const context = h.agent.context.state.memoryManager!.getWorkingContextMessages();
      expect(measure(context)).toBeLessThan(trigger);
      expect(context.some((m) => m.content?.includes(current))).toBe(true);
      expect(JSON.stringify(context)).toContain('weather_' + (turn * 2 - 1));
      expect(context.some((m) => m.content?.includes('Preserve scope.'))).toBe(true);
    }
    expect(completed).toBe(3);
    expect(compactionStatuses(h).map((s) => s.phase)).toEqual(Array(3).fill(['requested', 'started', 'completed']).flat());
    for (const messages of [...requests, ...h.llm.summaryRequests]) assertWorkingContextMessagesStructurallyValid(messages);
  }, 90_000);

  it('after-final compaction requested and executed', async () => {
    const h = await startAgent([answer(200), answer(200), answer(200), answer(7000), answer(200)], {
      compaction: true, model: compactionModel, config: compactionConfig(),
    });
    for (let i = 1; i <= 3; i += 1) await send(h, `Seed ${i}: ${'context '.repeat(1100)}`, i);
    await send(h, 'Complete this turn and compact.', 4);
    expect(await waitForCondition(() => h.log.some((entry) => entry.kind === `event.${EventType.AGENT_COMPACTION_STATUS_UPDATED}` && (entry.payload as any)?.phase === 'completed'), 10_000)).toBe(true);
    await send(h, 'Continue with the approved scope.', 5);
    await settle();
    expect(h.llm.summaryCalls).toBe(1);
    expect(snapshotOf(h)).toMatchSnapshot();
  }, 30_000);

  it('compaction_blocked, then the retry runs the held turn', async () => {
    const h = await startAgent([answer(200), answer(200), answer(200), answer(200), answer(200)], {
      compaction: true, model: compactionModel, config: compactionConfig(),
    });
    for (let i = 1; i <= 3; i += 1) await send(h, `Seed ${i} ${'context '.repeat(1100)}`, i);
    // A's request would not fit the input budget: the boundary requests a hard-cap compaction, and a
    // failure holds the turn because the next request cannot fit (DS-004).
    // Every attempt of the first compaction operation fails; the user's next message retries it.
    h.llm.summaryResponder = async () => {
      if (h.llm.summaryCalls <= 5) throw new Error('fixture host failure');
      return taggedSummary;
    };
    await h.agent.postUserMessage(new AgentInputUserMessage(`ORIGINAL A MUST STAY ${'z'.repeat(21_000)}`));
    expect(await waitForCondition(() => Boolean(h.agent.getCompactionRecovery()?.heldTurnId) && h.agent.currentStatus === AgentStatus.ERROR, 15_000)).toBe(true);
    await h.agent.postUserMessage(new AgentInputUserMessage('LATER B'));
    expect(await waitForCondition(() => h.llm.callIndex === 5 && h.agent.context.state.activeTurn === null && completedTurns(h.log) >= 2, 10_000)).toBe(true);
    await settle();
    expect(snapshotOf(h)).toMatchSnapshot();
  }, 30_000);

  const compactionStatuses = (h: Harness) => h.log
    .filter((entry) => entry.kind === `event.${EventType.AGENT_COMPACTION_STATUS_UPDATED}`)
    .map((entry) => entry.payload as Record<string, unknown>);
  const requestsOf = (h: Harness) => h.log.filter((entry) => entry.kind === 'llm.request') as Array<{ messages: Array<{ role: string; content: string | null; tool: any }> }>;
  const toolTurn = (inputTokens: number): Step => chunks(toolDelta('call_mid', '{"city":"Berlin"}'), end('tool_calls', 'tool_calls', inputTokens));

  it('a compaction requested mid-turn runs before the next request of the same turn (AC-001)', async () => {
    const h = await startAgent([answer(200), answer(200), answer(200), toolTurn(7000), answer(300)], {
      compaction: true, model: compactionModel, config: compactionConfig(),
    });
    for (let i = 1; i <= 3; i += 1) await send(h, `Seed ${i}: ${'context '.repeat(1100)}`, i);
    await send(h, 'Check the weather, then finish.', 4);
    await settle();

    const statuses = compactionStatuses(h);
    const requested = statuses.find((status) => status.phase === 'requested')!;
    const completed = statuses.find((status) => status.phase === 'completed')!;
    expect(completed).toBeDefined();
    // The execution turn is the requested turn: the tool step's own turn, not the next one.
    expect(completed.execution_turn_id).toBe(requested.requested_turn_id);
    expect(h.llm.summaryCalls).toBe(1);
    expect(weatherCalls).toEqual(['Berlin']);
    const after = requestsOf(h)[4]!.messages;
    expect(after.some((message) => String(message.content).includes('Preserve scope.'))).toBe(true);
    expect(after.some((message) => message.role === 'tool' || message.tool?.results)).toBe(true);
    expect(after.some((message) => String(message.content).startsWith('Seed 1:'))).toBe(false);
    expect(completedTurns(h.log)).toBe(4);
    expect(h.agent.getCompactionRecovery()).toBeNull();
  }, 30_000);

  it('a failed mid-turn compaction whose next request fits is reported and the turn continues (AC-006)', async () => {
    const h = await startAgent([answer(200), answer(200), answer(200), toolTurn(7000), answer(7100), answer(200)], {
      compaction: true, model: compactionModel, config: compactionConfig(),
    });
    h.llm.summaryResponder = async () => { throw new Error('fixture host failure'); };
    for (let i = 1; i <= 3; i += 1) await send(h, `Seed ${i}: ${'context '.repeat(1100)}`, i);
    await send(h, 'Check the weather, then finish.', 4);
    await settle();

    expect(compactionStatuses(h).map((status) => status.phase)).toEqual(['requested', 'started', 'failed']);
    expect(h.llm.summaryCalls).toBe(5);
    const failure = compactionStatuses(h).at(-1)!.error_message;
    expect(failure).toContain('continues with its full history. It will try again when the prompt reaches about 7,590 tokens.');
    expect(h.log.find((e) => e.kind === `event.${EventType.AGENT_ERROR_OUTPUT_GENERATION}`)?.payload).toMatchObject({ message: failure });
    expect(h.agent.getCompactionRecovery()).toBeNull();
    expect(requestsOf(h)).toHaveLength(5);
    expect(h.log.some((entry) => entry.kind === `event.${EventType.AGENT_ERROR_OUTPUT_GENERATION}`
      && (entry.payload as any)?.code === 'LLM_COMPACTION_FAILED')).toBe(true);
    // QR-002: 7,100 is less than 10 % of the trigger above the failed attempt's 7,000: no new attempt.
    await send(h, 'And now?', 5);
    await settle();
    expect(h.llm.summaryCalls).toBe(5);
    expect(compactionStatuses(h).filter((status) => status.phase === 'requested')).toHaveLength(1);
  }, 30_000);

  it('a tool step no compaction can make fit ends the turn with the cannot-fit message, without a hold (AC-005)', async () => {
    const h = await startAgent([chunks(toolDelta('call_big', '{"city":"Atlantis"}'), end('tool_calls', 'tool_calls', 200))], {
      compaction: true, model: compactionModel, config: compactionConfig(),
    });
    await send(h, 'Check the weather in Atlantis.', 1);
    await settle();

    expect(weatherCalls).toEqual(['Atlantis']);
    expect(compactionStatuses(h).map((status) => status.phase)).toEqual(['requested', 'failed']);
    expect(h.llm.summaryCalls).toBe(0);
    expect(requestsOf(h)).toHaveLength(1);
    expect(h.agent.getCompactionRecovery()).toBeNull();
    const cannotFit = h.log.find((entry) => entry.kind === `event.${EventType.AGENT_ERROR_OUTPUT_GENERATION}`
      && (entry.payload as any)?.code === 'LLM_COMPACTION_CANNOT_FIT');
    const message = String((cannotFit?.payload as any)?.message);
    expect(message).toContain("cannot fit this model's input budget, even after compaction");
    expect(message).toMatch(/need about [\d,]+ tokens, and the budget is 11,790 tokens/);
    expect(h.agent.context.state.activeTurn).toBeNull();
  }, 30_000);

  describe('messages offered to a running turn (DS-006)', () => {
    const slowStep = (inputTokens = 10): Step => chunks(toolDelta('call_slow', '{"city":"Slowtown"}'), end('tool_calls', 'tool_calls', inputTokens));
    const fromPeer = (content: string) => new AgentInputUserMessage(content, SenderType.AGENT, null, { sender_agent_id: 'peer_agent' });
    const fromUser = (content: string) => new AgentInputUserMessage(content);
    const turnIdOf = (h: Harness) => h.agent.context.state.activeTurn!.turnId;
    const inSlowTool = async (h: Harness) => {
      expect(await waitForCondition(() => weatherCalls.includes('Slowtown'), 10_000)).toBe(true);
      return turnIdOf(h);
    };
    const turnEnded = (h: Harness, turns: number) =>
      waitForCondition(() => completedTurns(h.log) >= turns && h.agent.context.state.activeTurn === null, 10_000);
    const occurrences = (h: Harness, text: string) => requestsOf(h)
      .map((request) => request.messages.filter((message) => String(message.content).includes(text)).length);
    const traceContents = (h: Harness) => h.agent.context.state.memoryManager!.listTurnRawTracesOrdered()
      .map(({ content }) => String(content));
    beforeEach(() => holdSlowTool());
    afterEach(() => slowTool.release());

    it('messages offered during a tool call are in the next request, in arrival order, once each (AC-008)', async () => {
      const h = await startAgent([slowStep(), answer(20)]);
      await h.agent.postUserMessage(new AgentInputUserMessage('Check Slowtown.'));
      const turnId = await inSlowTool(h);
      const peer = h.agent.appendToActiveTurn(turnId, fromPeer('PEER: is the build green?'));
      const user = h.agent.appendToActiveTurn(turnId, fromUser('USER: also check Berlin.'));
      slowTool.release();
      expect(await turnEnded(h, 1)).toBe(true);

      await expect(peer).resolves.toEqual({ kind: 'taken', turnId });
      await expect(user).resolves.toEqual({ kind: 'taken', turnId });
      expect(occurrences(h, 'PEER: is the build green?')).toEqual([0, 1]);
      expect(occurrences(h, 'USER: also check Berlin.')).toEqual([0, 1]);
      const second = requestsOf(h)[1]!.messages;
      const last = String(second.at(-1)!.content);
      expect(last.indexOf('PEER: is the build green?')).toBeLessThan(last.indexOf('USER: also check Berlin.'));
      expect(second.at(-2)?.role).toBe('tool');
      // Each became the turn's: recorded once, in order, in this turn.
      const traces = traceContents(h);
      expect(traces.filter((content) => content.includes('PEER: is the build green?'))).toHaveLength(1);
      expect(traces.findIndex((content) => content.includes('PEER:'))).toBeLessThan(traces.findIndex((content) => content.includes('USER: also')));
    });

    it('when a compaction is due at that boundary, the request has the summary, then the messages (AC-008, REQ-010)', async () => {
      const h = await startAgent([answer(200), answer(200), answer(200), slowStep(7000), answer(300)], {
        compaction: true, model: compactionModel, config: compactionConfig(),
      });
      for (let i = 1; i <= 3; i += 1) await send(h, `Seed ${i}: ${'context '.repeat(1100)}`, i);
      await h.agent.postUserMessage(new AgentInputUserMessage('Check Slowtown, then finish.'));
      const turnId = await inSlowTool(h);
      const peer = h.agent.appendToActiveTurn(turnId, fromPeer('PEER: after the summary.'));
      slowTool.release();
      expect(await turnEnded(h, 4)).toBe(true);

      await expect(peer).resolves.toEqual({ kind: 'taken', turnId });
      expect(compactionStatuses(h).map((status) => status.phase)).toEqual(['requested', 'started', 'completed']);
      const after = requestsOf(h)[4]!.messages.map((message) => String(message.content));
      const summaryAt = after.findIndex((content) => content.includes('Preserve scope.'));
      expect(summaryAt).toBeGreaterThanOrEqual(0);
      expect(summaryAt).toBeLessThan(after.findIndex((content) => content.includes('PEER: after the summary.')));
    }, 30_000);

    it('waiting messages count toward the boundary projection: their size alone makes the compaction due (REQ-010)', async () => {
      const h = await startAgent([answer(200), answer(200), answer(200), slowStep(4400), answer(300)], {
        compaction: true, model: compactionModel, config: compactionConfig(),
      });
      for (let i = 1; i <= 3; i += 1) await send(h, `Seed ${i}: ${'context '.repeat(700)}`, i);
      await h.agent.postUserMessage(new AgentInputUserMessage('Check Slowtown, then finish.'));
      const turnId = await inSlowTool(h);
      expect(compactionStatuses(h)).toEqual([]);
      const peer = h.agent.appendToActiveTurn(turnId, fromPeer(`PEER LARGE: ${'report '.repeat(4500)}`));
      slowTool.release();
      expect(await turnEnded(h, 4)).toBe(true);

      await expect(peer).resolves.toEqual({ kind: 'taken', turnId });
      expect(compactionStatuses(h).map((status) => status.phase)).toEqual(['requested', 'started', 'completed']);
      const after = requestsOf(h)[4]!.messages.map((message) => String(message.content));
      expect(after.some((content) => content.includes('Preserve scope.'))).toBe(true);
      expect(after.some((content) => content.includes('Seed 1:'))).toBe(false);
      expect(after.at(-1)).toContain('PEER LARGE:');
    }, 30_000);

    it('a taken message is settled even when the request assembly then fails', async () => {
      const h = await startAgent([slowStep(), answer(20)]);
      const memory = h.agent.context.state.memoryManager!;
      const append = memory.appendWorkingContextUserMessage.bind(memory);
      vi.spyOn(memory, 'appendWorkingContextUserMessage').mockImplementation((message, ...rest) => {
        if (JSON.stringify(message).includes('APPEND FAILS')) throw new Error('working context write failed');
        return append(message, ...rest);
      });
      await h.agent.postUserMessage(new AgentInputUserMessage('Check Slowtown.'));
      const turnId = await inSlowTool(h);
      const offered = h.agent.appendToActiveTurn(turnId, fromPeer('PEER: APPEND FAILS.'));
      slowTool.release();
      expect(await waitForCondition(() => h.agent.context.state.activeTurn === null, 10_000)).toBe(true);

      // Memory recorded it before the failure: it is the turn's, so it is not offered again as a new turn.
      await expect(offered).resolves.toEqual({ kind: 'taken', turnId });
      expect(requestsOf(h)).toHaveLength(1);
    });

    it('a message offered during the final answer is refused when the turn ends, never entering it (AC-010)', async () => {
      let release!: () => void;
      const gate = new Promise<void>((resolve) => { release = resolve; });
      const h = await startAgent([async function* () { yield text('Done soon'); await gate; yield end('stop', 'stop'); }]);
      await h.agent.postUserMessage(new AgentInputUserMessage('Finish.'));
      expect(await waitForCondition(() => JSON.stringify(h.log).includes('Done soon'), 5_000)).toBe(true);
      const late = h.agent.appendToActiveTurn(turnIdOf(h), fromPeer('PEER: too late for this turn.'));
      release();
      expect(await turnEnded(h, 1)).toBe(true);

      await expect(late).resolves.toEqual({ kind: 'refused', reason: 'turn_ended' });
      expect(traceContents(h).some((content) => content.includes('too late'))).toBe(false);
      expect(occurrences(h, 'too late')).toEqual([0]);
    });

    it('a Stop while a message waits refuses it; it never enters the turn (AC-010, UC-012)', async () => {
      const h = await startAgent([slowStep(), answer(20)]);
      await h.agent.postUserMessage(new AgentInputUserMessage('Check Slowtown.'));
      const waiting = h.agent.appendToActiveTurn(await inSlowTool(h), fromPeer('PEER: waiting.'));
      const stopped = h.agent.interrupt({ reason: 'user stop' });
      await expect(waiting).resolves.toEqual({ kind: 'refused', reason: 'turn_ended' });
      slowTool.release();
      await stopped;
      expect(await waitForCondition(() => h.agent.context.state.activeTurn === null, 5_000)).toBe(true);
      expect(traceContents(h).some((content) => content.includes('PEER: waiting.'))).toBe(false);
    });

    it('a Stop during the boundary compaction with a message waiting: nothing applied, the message refused (AC-010)', async () => {
      const h = await startAgent([answer(200), answer(200), answer(200), chunks(toolDelta('call_mid', '{"city":"Berlin"}'), end('tool_calls', 'tool_calls', 7000)), answer(300)], {
        compaction: true, model: compactionModel, config: compactionConfig(),
      });
      let releaseSummary!: () => void;
      h.llm.summaryResponder = () => new Promise((resolve) => { releaseSummary = () => resolve(taggedSummary); });
      for (let i = 1; i <= 3; i += 1) await send(h, `Seed ${i}: ${'context '.repeat(1100)}`, i);
      await h.agent.postUserMessage(new AgentInputUserMessage('Check the weather, then finish.'));
      expect(await waitForCondition(() => h.llm.summaryCalls >= 1, 10_000)).toBe(true);
      const waiting = h.agent.appendToActiveTurn(turnIdOf(h), fromPeer('PEER: during compaction.'));
      await h.agent.interrupt({ reason: 'user stop' });
      releaseSummary();
      await settle();

      await expect(waiting).resolves.toEqual({ kind: 'refused', reason: 'turn_ended' });
      expect(compactionStatuses(h).map((status) => status.phase)).toContain('stopped');
      const context = h.agent.context.state.memoryManager!.getWorkingContextMessages();
      expect(context.some((message) => String(message.content).includes('Preserve scope.'))).toBe(false);
      expect(context.some((message) => String(message.content).includes('PEER: during compaction.'))).toBe(false);
    }, 30_000);

    it('stopping the agent with a message waiting refuses it as runtime_stopped', async () => {
      const h = await startAgent([slowStep(), answer(20)]);
      await h.agent.postUserMessage(new AgentInputUserMessage('Check Slowtown.'));
      const waiting = h.agent.appendToActiveTurn(await inSlowTool(h), fromPeer('PEER: before shutdown.'));
      const stopping = h.agent.stop(2);
      await expect(waiting).resolves.toEqual({ kind: 'refused', reason: 'runtime_stopped' });
      slowTool.release();
      await stopping;
    });

    it('offers to another turn or with no turn running are refused as turn_not_active', async () => {
      const h = await startAgent([slowStep(), answer(20)]);
      await expect(h.agent.appendToActiveTurn('turn_none', fromPeer('PEER: idle.'))).resolves
        .toEqual({ kind: 'refused', reason: 'turn_not_active' });
      await h.agent.postUserMessage(new AgentInputUserMessage('Check Slowtown.'));
      await inSlowTool(h);
      await expect(h.agent.appendToActiveTurn('turn_other', fromPeer('PEER: wrong turn.'))).resolves
        .toEqual({ kind: 'refused', reason: 'turn_not_active' });
    });

    it('a taken message memory could not record is refused and not sent (DS-006)', async () => {
      const h = await startAgent([slowStep(), answer(20)]);
      const memory = h.agent.context.state.memoryManager!;
      const ingest = memory.ingestUserMessage.bind(memory);
      vi.spyOn(memory, 'ingestUserMessage').mockImplementation((message, ...rest) => {
        if (String(message.content).includes('UNRECORDABLE')) throw new Error('trace store failed');
        return ingest(message, ...rest);
      });
      await h.agent.postUserMessage(new AgentInputUserMessage('Check Slowtown.'));
      const offered = h.agent.appendToActiveTurn(await inSlowTool(h), fromPeer('PEER: UNRECORDABLE.'));
      slowTool.release();
      expect(await turnEnded(h, 1)).toBe(true);

      await expect(offered).resolves.toEqual({ kind: 'refused', reason: 'turn_ended' });
      expect(occurrences(h, 'UNRECORDABLE')).toEqual([0, 0]);
    });

    it('a Stop while a taken message is processed: it is still appended and taken; the turn stops before sending', async () => {
      const h = await startAgent([slowStep(), answer(20)]);
      let releaseProcessing!: () => void;
      let processing = false;
      const gate = new Promise<void>((resolve) => { releaseProcessing = resolve; });
      (h.agent.context.config.inputProcessors as unknown[]).push({
        getName: () => 'SlowTestProcessor', getOrder: () => 100,
        process: async (message: AgentInputUserMessage) => {
          if (message.content.includes('SLOW PROCESSING')) { processing = true; await gate; }
          return message;
        },
      });
      await h.agent.postUserMessage(new AgentInputUserMessage('Check Slowtown.'));
      const turnId = await inSlowTool(h);
      const offered = h.agent.appendToActiveTurn(turnId, fromPeer('PEER: SLOW PROCESSING.'));
      slowTool.release();
      expect(await waitForCondition(() => processing, 5_000)).toBe(true);
      const stopped = h.agent.interrupt({ reason: 'user stop' });
      releaseProcessing();
      await stopped;
      expect(await waitForCondition(() => h.agent.context.state.activeTurn === null, 5_000)).toBe(true);

      await expect(offered).resolves.toEqual({ kind: 'taken', turnId });
      expect(requestsOf(h)).toHaveLength(1);
      expect(h.agent.context.state.memoryManager!.getWorkingContextMessages()
        .some((message) => String(message.content).includes('PEER: SLOW PROCESSING.'))).toBe(true);
    });

    describe('a message taken with the turn input into a failing call (AC-012, REQ-013)', () => {
      const image = (name: string) => [new ContextFile(`/tmp/ac012/${name}.png`, ContextFileType.IMAGE)];
      /** Holds the turn input in the input pipeline, so an offer arrives before the first boundary takes inputs. */
      const holdTurnInput = (h: Harness) => {
        let release!: () => void;
        let holding = false;
        const gate = new Promise<void>((resolve) => { release = resolve; });
        (h.agent.context.config.inputProcessors as unknown[]).push({
          getName: () => 'HoldTurnInput', getOrder: () => 100,
          process: async (message: AgentInputUserMessage) => {
            if (message.content.includes('TURN INPUT')) { holding = true; await gate; }
            return message;
          },
        });
        return { release: () => release(), holding: () => holding };
      };
      /**
       * `priorTurns` completed turns come first (seeds that make the refused size realistic). `beforeRelease` runs
       * just before the held turn input is let through to the boundary, which then takes both inputs.
       */
      const run = async (h: Harness, priorTurns = 0, beforeRelease?: () => void) => {
        const held = holdTurnInput(h);
        await h.agent.postUserMessage(new AgentInputUserMessage('TURN INPUT: describe the screen.', SenderType.USER, image('screen')));
        expect(await waitForCondition(() => held.holding() && h.agent.context.state.activeTurn !== null, 5_000)).toBe(true);
        const turnId = turnIdOf(h);
        const offered = h.agent.appendToActiveTurn(turnId, new AgentInputUserMessage(
          'PEER: compare with this.', SenderType.AGENT, image('peer'), { sender_agent_id: 'peer_agent' }));
        beforeRelease?.();
        held.release();
        expect(await turnEnded(h, priorTurns + 1)).toBe(true);
        await expect(offered).resolves.toEqual({ kind: 'taken', turnId });
        expect(requestsOf(h)[priorTurns]!.messages.map((message) => String(message.content)).join('\n'))
          .toMatch(/TURN INPUT[\s\S]*PEER: compare with this\./);
        return turnId;
      };
      const inputsInContext = (h: Harness) => h.agent.context.state.memoryManager!.getWorkingContextMessages()
        .filter(({ role, content }) => role === 'user' && /TURN INPUT|PEER: compare/.test(String(content)));

      it('a provider error keeps both as text, without their images', async () => {
        const h = await startAgent([async function* () { throw Object.assign(new Error('Upstream exploded'), { status: 503 }); }]);
        await run(h);

        const kept = inputsInContext(h);
        expect(kept.map(({ content }) => String(content)).join('\n')).toMatch(/TURN INPUT[\s\S]*PEER: compare with this\./);
        expect(kept.flatMap(({ image_urls }) => image_urls)).toEqual([]);
      });

      it('a size refusal keeps both with their images for the resend', async () => {
        const h = await startAgent([
          answer(200), answer(200), answer(200),
          async function* () { throw new Error('prompt is too long: 13000 tokens > 12000 maximum'); },
          answer(20),
        ], { compaction: true, model: compactionModel, config: compactionConfig() });
        // A history the refused 13,000 tokens matches, so the compaction it requests can run.
        for (let i = 1; i <= 3; i += 1) await send(h, `Seed ${i}: ${'context '.repeat(1100)}`, i);
        await run(h, 3);

        expect(requestsOf(h)).toHaveLength(5);
        expect(compactionStatuses(h).map((status) => status.phase)).toEqual(['requested', 'started', 'completed']);
        expect(occurrences(h, 'PEER: compare with this.')).toEqual([0, 0, 0, 1, 1]);
        expect(inputsInContext(h).flatMap(({ image_urls }) => image_urls).sort())
          .toEqual(['/tmp/ac012/peer.png', '/tmp/ac012/screen.png']);
      }, 30_000);

      it('both inputs recorded in the same millisecond keep distinct trace ids, so the compaction that selects them runs (ESC-001)', async () => {
        const realNow = Date.now.bind(Date);
        let frozenAt: number | null = null;
        vi.spyOn(Date, 'now').mockImplementation(() => frozenAt ?? realNow());
        const h = await startAgent([
          answer(200), answer(200), answer(200),
          async function* () { frozenAt = null; throw new Error('prompt is too long: 13000 tokens > 12000 maximum'); },
          answer(20),
        ], { compaction: true, model: compactionModel, config: compactionConfig() });
        for (let i = 1; i <= 3; i += 1) await send(h, `Seed ${i}: ${'context '.repeat(1100)}`, i);
        // The clock stands still from the boundary that takes both inputs until the refused request.
        const turnId = await run(h, 3, () => { frozenAt = realNow(); });

        const userTraceIds = h.agent.context.state.memoryManager!.listTurnRawTracesOrdered()
          .filter((trace) => trace.traceType === 'user' && trace.turnId === turnId)
          .map((trace) => trace.id);
        expect(userTraceIds).toHaveLength(2);
        expect(new Set(userTraceIds).size).toBe(2);
        expect(compactionStatuses(h).map((status) => status.phase)).toEqual(['requested', 'started', 'completed']);
        expect(requestsOf(h)).toHaveLength(5);
        expect(h.agent.context.state.compactionRecovery?.snapshot() ?? null).toBeNull();
      }, 30_000);
    });

    it('a message taken into a call refused as too long is sent again with it, once (DS-005)', async () => {
      const refused: Step = async function* () { throw new Error('prompt is too long: 13000 tokens > 12000 maximum'); };
      const h = await startAgent([answer(200), answer(200), answer(200), slowStep(), refused, answer(20)], {
        compaction: true, model: compactionModel, config: compactionConfig(),
      });
      // A history the refused 13,000 tokens matches, so the compaction it requests can run.
      for (let i = 1; i <= 3; i += 1) await send(h, `Seed ${i}: ${'context '.repeat(1100)}`, i);
      await h.agent.postUserMessage(new AgentInputUserMessage('Check Slowtown.'));
      const turnId = await inSlowTool(h);
      const peer = h.agent.appendToActiveTurn(turnId, fromPeer('PEER: resend me once.'));
      slowTool.release();
      expect(await turnEnded(h, 4)).toBe(true);

      await expect(peer).resolves.toEqual({ kind: 'taken', turnId });
      expect(occurrences(h, 'PEER: resend me once.')).toEqual([0, 0, 0, 0, 1, 1]);
    }, 30_000);
  });

  describe('a provider size refusal (REQ-003, AC-003)', () => {
    const refusal = () => Object.assign(
      new Error('400 {"type":"error","error":{"type":"invalid_request_error","message":"prompt is too long: 13000 tokens > 12000 maximum"}}'),
      { status: 400 });
    const refused: Step = async function* () { throw refusal(); };
    const withImage = (content: string) =>
      new AgentInputUserMessage(content, SenderType.USER, [new ContextFile('/tmp/ac003/screen.png', ContextFileType.IMAGE)]);
    const errorOutputs = (h: Harness) => h.log.filter((entry) => entry.kind === `event.${EventType.AGENT_ERROR_OUTPUT_GENERATION}`)
      .map((entry) => entry.payload as { code: string; message: string });
    const inputInContext = (h: Harness) => h.agent.context.state.memoryManager!.getWorkingContextMessages()
      .find(({ content }) => String(content).includes('Look at the screen.'));

    it('is compacted and sent again once, with the input\'s media, and then succeeds', async () => {
      const h = await startAgent([answer(200), answer(200), answer(200), refused, answer(300)], {
        compaction: true, model: compactionModel, config: compactionConfig(),
      });
      for (let i = 1; i <= 3; i += 1) await send(h, `Seed ${i}: ${'context '.repeat(1100)}`, i);
      await h.agent.postUserMessage(withImage('Look at the screen.'));
      expect(await waitForCondition(() => completedTurns(h.log) >= 4 && h.agent.context.state.activeTurn === null, 10_000)).toBe(true);
      await settle();

      expect(requestsOf(h)).toHaveLength(5);
      expect(compactionStatuses(h).map((status) => status.phase)).toEqual(['requested', 'started', 'completed']);
      expect(errorOutputs(h)).toEqual([]);
      expect(h.agent.context.state.memoryManager!.getWorkingContextMessages().at(-1)?.content).toBe('assistant-turn-5');
      expect(inputInContext(h)?.image_urls).toEqual(['/tmp/ac003/screen.png']);
    }, 30_000);

    it('with no compaction configured, ends the turn at once with the size message: the same request is not sent again (REQ-003)', async () => {
      const h = await startAgent([refused, answer(20)]);
      await h.agent.postUserMessage(withImage('Look at the screen.'));
      expect(await waitForCondition(() => completedTurns(h.log) >= 1 && h.agent.context.state.activeTurn === null, 10_000)).toBe(true);
      await settle();

      expect(requestsOf(h)).toHaveLength(1);
      expect(errorOutputs(h).map(({ code }) => code)).toEqual(['LLM_CONTEXT_WINDOW_EXCEEDED']);
      expect(errorOutputs(h)[0]!.message).toContain('(13,000 tokens > 12,000)');
      expect(inputInContext(h)?.image_urls).toEqual(['/tmp/ac003/screen.png']);
    });

    it('with compaction on but the model\'s context window unknown (no token budget), ends the turn at once (REQ-003, CR-MP-01)', async () => {
      const h = await startAgent([refused, answer(20)], { compaction: true });
      expect(h.llm.model.maxContextTokens ?? null).toBeNull();
      await h.agent.postUserMessage(withImage('Look at the screen.'));
      expect(await waitForCondition(() => completedTurns(h.log) >= 1 && h.agent.context.state.activeTurn === null, 10_000)).toBe(true);
      await settle();

      expect(requestsOf(h)).toHaveLength(1);
      expect(compactionStatuses(h)).toEqual([]);
      expect(errorOutputs(h).map(({ code }) => code)).toEqual(['LLM_CONTEXT_WINDOW_EXCEEDED']);
    });

    it('refused again, ends the turn with the size message; the compaction request stays for the next turn', async () => {
      const h = await startAgent([answer(200), answer(200), answer(200), refused, refused, answer(300)], {
        compaction: true, model: compactionModel, config: compactionConfig(),
      });
      for (let i = 1; i <= 3; i += 1) await send(h, `Seed ${i}: ${'context '.repeat(1100)}`, i);
      await h.agent.postUserMessage(withImage('Look at the screen.'));
      expect(await waitForCondition(() => completedTurns(h.log) >= 4 && h.agent.context.state.activeTurn === null, 10_000)).toBe(true);
      await settle();

      expect(requestsOf(h)).toHaveLength(5);
      const errors = errorOutputs(h);
      expect(errors).toHaveLength(1);
      expect(errors[0]).toMatchObject({ code: 'LLM_CONTEXT_WINDOW_EXCEEDED' });
      expect(errors[0]!.message).toBe('The conversation is too long for this model (13,000 tokens > 12,000). '
        + 'Compacting it did not free enough room. Send a message to try again, or start a new run with a model that has a larger context window.');
      expect(errors[0]!.message).not.toContain('prompt is too long');
      expect(inputInContext(h)?.image_urls).toEqual(['/tmp/ac003/screen.png']);
      expect(h.agent.context.state.memoryManager!.hasPendingCompaction()).toBe(true);
    }, 30_000);

    it.each([
      ['its count', 'prompt is too long: 13000 tokens > 12000 maximum', null, 13_000],
      ['its limit + 1 without a count', "This model's maximum context length is 12000 tokens.", null, 12_001],
      ['the context window + 1 without numbers', 'Bad request', 'context_length_exceeded', 12_001],
      ['the latest calibration when that projects more', 'prompt is too long: 500 tokens > 400 maximum', null, 'projected'],
    ] as const)('records the refusal as an observation of %s (AR-009)', async (_name, message, code, expected) => {
      const failure: Step = async function* () { throw Object.assign(new Error(message), code ? { code } : {}); };
      const h = await startAgent([answer(200), answer(200), answer(200), failure], {
        compaction: true, model: compactionModel, config: compactionConfig(),
      });
      for (let i = 1; i <= 3; i += 1) await send(h, `Seed ${i}: ${'context '.repeat(1100)}`, i);
      await send(h, 'Go on.', 4);
      await settle();

      const budget = h.agent.context.state.memoryManager!.latestCompactionBudget()!;
      expect(h.agent.context.state.memoryManager!.hasPendingCompaction()).toBe(true);
      if (expected === 'projected') {
        // The second refusal follows the resend's compaction: the projection of the compacted request.
        expect(budget.observedPromptTokens).toBeGreaterThan(500);
        expect(budget.observedPromptTokens).toBe(budget.requestOverheadTokens + budget.observedMessageEstimateTokens);
      } else {
        expect(budget.observedPromptTokens).toBe(expected);
      }
    }, 30_000);
  });

  it('at the hard cap, a history larger than one summary request can carry is compacted from its oldest part and the turn goes on (SR-005)', async () => {
    // A transcript-mode model: the transcript request is the one SR-005 bounds.
    const h = await startAgent([...Array.from({ length: 3 }, () => answer(200)), answer(300)], {
      compaction: true, model: { ...compactionModel, compactionSummaryMode: 'transcript' }, config: compactionConfig(),
    });
    // Three seeds of about 3,600 tokens each fit the 11,790-token input budget, but a transcript of all
    // three with the summary prompt does not (before SR-005 every attempt failed `input_budget_exceeded`
    // and the turn was held); the next input reaches the budget.
    for (let i = 1; i <= 3; i += 1) await send(h, `Seed ${i}: ${'context '.repeat(1800)}`, i);
    expect(compactionStatuses(h)).toEqual([]);
    const next = `Go on. ${'more '.repeat(1000)}`;
    await send(h, next, 4);
    await settle();

    expect(compactionStatuses(h).map((status) => status.phase)).toEqual(['requested', 'started', 'completed']);
    expect(h.llm.summaryCalls).toBe(1);
    const transcript = String(h.llm.summaryRequests[0]!.at(-1)!.content);
    expect(transcript).toContain('Seed 1:');
    expect(transcript).toContain('Seed 2:');
    expect(transcript).not.toContain('Seed 3:');
    const after = requestsOf(h)[3]!.messages;
    expect(after.some((message) => String(message.content).includes('Preserve scope.'))).toBe(true);
    expect(after.some((message) => String(message.content).includes('Seed 1:'))).toBe(false);
    expect(after.some((message) => String(message.content).includes('Seed 3:'))).toBe(true);
    expect(after.at(-1)!.content).toBe(next);
    expect(completedTurns(h.log)).toBe(4);
    expect(h.agent.getCompactionRecovery()).toBeNull();
  }, 30_000);
});
