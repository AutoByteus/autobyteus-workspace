/**
 * A provider's refusal of kept reasoning that no longer matches its history, through a real native agent with a scripted
 * model (anthropic-thinking-prefix-binding, REQ-003, AC-003, UC-002): the turn removes all kept reasoning once (persisted),
 * records the recovery, and sends again in the same turn; with no reasoning left to remove the refusal ends the turn
 * with the provider's error, as every other failure does. Only the model client is scripted; the loop, the memory
 * manager, the recovery boundary and the snapshot store are real.
 * Run: `pnpm -C autobyteus-ts exec vitest run tests/integration/agent/reasoning-refusal-recovery.test.ts`
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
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
import { parseAnthropicAssistantTurn } from '../../../src/llm/api/anthropic-native-assistant-turn.js';
import { LLMModel } from '../../../src/llm/models.js';
import { LLMProvider } from '../../../src/llm/providers.js';
import { PROVIDER_NATIVE_ASSISTANT_TURN_KEY } from '../../../src/llm/provider-native/provider-native-assistant-turn.js';
import { LLMConfig } from '../../../src/llm/utils/llm-config.js';
import { buildFinish } from '../../../src/llm/utils/llm-response-finish.js';
import { buildLlmTokenUsageObservation } from '../../../src/llm/utils/llm-token-usage-observation.js';
import type { Message } from '../../../src/llm/utils/messages.js';
import { ChunkResponse, CompleteResponse } from '../../../src/llm/utils/response-types.js';
import { LLM_REQUEST_RECOVERY_TRACE_TYPE } from '../../../src/memory/llm-request-recovery-trace.js';
import { FileMemoryStore } from '../../../src/memory/store/file-store.js';
import { ParameterDefinition, ParameterSchema, ParameterType } from '../../../src/utils/parameter-schema.js';
import { FunctionalTool } from '../../../src/tools/functional-tool.js';
import { defaultToolRegistry } from '../../../src/tools/registry/tool-registry.js';
import { resetAgentFactory, waitForCondition, waitForStatus } from './runtime/runtime-test-harness.js';

const REFUSAL_TEXT = 'messages.4.content.0: Invalid `signature` in `thinking` block. The block is bound to a different conversation. '
  + 'Content before this block differs from when it was created.';
const refusal = () => Object.assign(
  new Error(`400 ${JSON.stringify({ type: 'error', error: { type: 'invalid_request_error', message: REFUSAL_TEXT } })}`),
  { status: 400 },
);

type Step = (messages: Message[]) => AsyncGenerator<ChunkResponse>;

const usage = () => buildLlmTokenUsageObservation({ inputTokens: 10, outputTokens: 5, totalTokens: 15, rawUsage: null });
/** A tool call whose assistant turn carries kept (signed) thinking, as Claude returns it. */
const toolCallWithThinking = (callId: string): Step => async function* () {
  yield new ChunkResponse({ content: '', reasoning: `thinking ${callId}` });
  yield new ChunkResponse({ content: '', tool_calls: [{ index: 0, call_id: callId, name: 'get_weather', arguments_delta: '{"city":"Berlin"}' }] });
  yield new ChunkResponse({
    content: '', is_complete: true, usage: usage(), finish: buildFinish('tool_calls', 'tool_use'),
    providerNativeAssistantTurn: parseAnthropicAssistantTurn({ provider: 'anthropic', blocks: [
      { type: 'thinking', thinking: `thinking ${callId}`, signature: `sig-${callId}` },
      { type: 'tool_use', id: callId, name: 'get_weather', input: { city: 'Berlin' } },
    ] }),
  });
};
const refused: Step = async function* () { throw refusal(); };
const answer = (text: string): Step => async function* () {
  yield new ChunkResponse({ content: text });
  yield new ChunkResponse({ content: '', is_complete: true, usage: usage(), finish: buildFinish('stop', 'end_turn') });
};

class ScriptedLLM extends BaseLLM {
  readonly requests: Message[][] = [];

  constructor(private readonly steps: Step[]) {
    super(
      new LLMModel({ name: 'scripted-claude', value: 'scripted-claude', canonicalName: 'scripted-claude', provider: LLMProvider.OPENAI, maxOutputTokens: 4096 }),
      new LLMConfig({ maxTokens: 256 }),
    );
  }

  protected async _sendMessagesToLLM(): Promise<CompleteResponse> {
    return new CompleteResponse({ content: 'unused' });
  }

  protected async *_streamMessagesToLLM(messages: Message[], _kwargs: Record<string, unknown> = {}, _options: LLMInvocationOptions = {}): AsyncGenerator<ChunkResponse, void, unknown> {
    this.requests.push(structuredClone(messages));
    const step = this.steps[Math.min(this.requests.length - 1, this.steps.length - 1)]!;
    yield* step(messages);
  }
}

const weatherCalls: unknown[] = [];
const weatherTool = () => new FunctionalTool(
  (city: unknown) => { weatherCalls.push(city); return { city, weather: 'sunny' }; },
  'get_weather', 'Weather lookup',
  new ParameterSchema([new ParameterDefinition({ name: 'city', type: ParameterType.STRING, description: 'City', required: true })]),
  null, false, false, false, ['city'], ['city'],
);

type Harness = {
  agent: Agent;
  llm: ScriptedLLM;
  dir: string;
  errors: Array<{ code: string; message: string }>;
  completedTurns: () => number;
};
let harness: Harness | null = null;

const startAgent = async (steps: Step[]): Promise<Harness> => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'reasoning-refusal-'));
  const llm = new ScriptedLLM(steps);
  const config = new AgentConfig('refusal', 'tester', 'Reasoning refusal recovery', llm, 'You are a test agent.', [weatherTool()]);
  config.memoryDir = dir;
  const agent = new AgentFactory().createAgent(config);
  agent.start();
  expect(await waitForStatus(agent.context, (status) => status === AgentStatus.IDLE)).toBe(true);
  const errors: Harness['errors'] = [];
  let completed = 0;
  const notifier = agent.context.statusManager!.notifier;
  notifier.subscribe(EventType.AGENT_ERROR_OUTPUT_GENERATION, (payload: unknown) => { errors.push(payload as { code: string; message: string }); });
  notifier.subscribe(EventType.AGENT_TURN_COMPLETED, () => { completed += 1; });
  harness = { agent, llm, dir, errors, completedTurns: () => completed };
  return harness;
};

const runTurn = async (h: Harness, input: string | AgentInputUserMessage, expectedCompletedTurns = 1) => {
  await h.agent.postUserMessage(typeof input === 'string' ? new AgentInputUserMessage(input) : input);
  expect(await waitForCondition(
    () => h.completedTurns() >= expectedCompletedTurns && h.agent.context.state.activeTurn === null
      && h.agent.currentStatus !== AgentStatus.PROCESSING_USER_INPUT,
    10_000,
  )).toBe(true);
};

const thinkingBlocksIn = (messages: Message[]): number => messages.reduce((count, message) => {
  const native = message.metadata?.[PROVIDER_NATIVE_ASSISTANT_TURN_KEY];
  return native === undefined ? count : count + parseAnthropicAssistantTurn(native).blocks.filter((block) => block.type === 'thinking').length;
}, 0);
const memoryOf = (h: Harness) => h.agent.context.state.memoryManager!;
const recoveryTraces = (h: Harness) => (memoryOf(h).store as FileMemoryStore).listRawTraceDicts()
  .filter((trace) => trace.trace_type === LLM_REQUEST_RECOVERY_TRACE_TYPE);
// An explicit memory folder is the run's own folder: its snapshot and media folder lie directly in it.
const snapshotText = (h: Harness) => fs.readFileSync(path.join(h.dir, 'working_context_snapshot.json'), 'utf-8');

describe('a reasoning refusal (REQ-003, AC-003)', () => {
  beforeEach(() => {
    resetAgentFactory();
    weatherCalls.length = 0;
    harness = null;
    for (const method of ['debug', 'info', 'warn', 'error'] as const) vi.spyOn(console, method).mockImplementation(() => undefined);
    defaultToolRegistry.snapshot();
  });

  afterEach(async () => {
    if (harness?.agent.isRunning) await harness.agent.stop(2);
    if (harness) fs.rmSync(harness.dir, { recursive: true, force: true });
    resetAgentFactory();
    vi.restoreAllMocks();
  });

  it('removes all kept thinking once, persists it, records the recovery, and sends again in the same turn without an error', async () => {
    const h = await startAgent([toolCallWithThinking('call_1'), refused, answer('It is sunny in Berlin.')]);

    await runTurn(h, 'Weather in Berlin?');

    expect(h.llm.requests).toHaveLength(3);
    expect(thinkingBlocksIn(h.llm.requests[1]!)).toBe(1);
    expect(thinkingBlocksIn(h.llm.requests[2]!)).toBe(0);
    expect(weatherCalls).toEqual(['Berlin']);
    expect(h.errors).toEqual([]);
    expect(h.completedTurns()).toBe(1);
    expect(snapshotText(h)).not.toMatch(/"type":"thinking"/);
    const traces = recoveryTraces(h);
    expect(traces).toHaveLength(1);
    expect(traces[0]).toMatchObject({ source_event: 'LlmPhase.reasoningRefused' });
    expect(String(traces[0]!.content)).toContain('rolled back');
    expect(memoryOf(h).getWorkingContextMessages().at(-1)).toMatchObject({ role: 'assistant', content: 'It is sunny in Berlin.' });
  });

  it('does not send the turn input again: it is already in the history', async () => {
    const h = await startAgent([toolCallWithThinking('call_1'), refused, answer('Done.')]);

    await runTurn(h, 'Weather in Berlin? (asked once)');

    const asked = memoryOf(h).getWorkingContextMessages().filter((message) => String(message.content).includes('(asked once)'));
    expect(asked).toHaveLength(1);
    const lastRequest = h.llm.requests[2]!;
    expect(lastRequest.filter((message) => String(message.content).includes('(asked once)'))).toHaveLength(1);
  });

  it('recovers again when new thinking is refused later in the same turn: the bound is the data, not a counter', async () => {
    const h = await startAgent([
      toolCallWithThinking('call_1'), refused,
      toolCallWithThinking('call_2'), refused,
      answer('Sunny twice.'),
    ]);

    await runTurn(h, 'Weather in Berlin, twice?');

    expect(h.llm.requests).toHaveLength(5);
    expect(h.errors).toEqual([]);
    expect(recoveryTraces(h)).toHaveLength(2);
    expect(weatherCalls).toEqual(['Berlin', 'Berlin']);
  });

  it('ends the turn with the provider\'s error when a refusal finds no kept reasoning to remove', async () => {
    const h = await startAgent([refused]);

    await runTurn(h, 'Weather in Berlin?');

    expect(h.llm.requests).toHaveLength(1);
    expect(h.errors).toHaveLength(1);
    expect(h.errors[0]!.message).toContain('Invalid `signature` in `thinking` block');
    expect(recoveryTraces(h)).toHaveLength(1);
    expect(recoveryTraces(h)[0]).toMatchObject({ source_event: 'LlmPhase.reasoningRefused' });
  });

  it('ends the turn with the provider\'s error when the resend is refused too, with nothing left to remove', async () => {
    const h = await startAgent([toolCallWithThinking('call_1'), refused, refused]);

    await runTurn(h, 'Weather in Berlin?');

    expect(h.llm.requests).toHaveLength(3);
    expect(h.errors).toHaveLength(1);
    expect(h.errors[0]!.message).toContain('bound to a different conversation');
  });

  it('keeps the input\'s image when the refusal is the reason: the media did not cause it', async () => {
    const workDir = fs.mkdtempSync(path.join(os.tmpdir(), 'reasoning-refusal-work-'));
    try {
      const screen = path.join(workDir, 'screen.png');
      fs.writeFileSync(screen, 'a screenshot');
      const h = await startAgent([toolCallWithThinking('call_1'), answer('Sunny.'), refused, answer('Seen.')]);
      await runTurn(h, 'First, the weather.');

      // Turn 2's first call is refused because of the thinking turn 1 left in the history.
      await runTurn(h, new AgentInputUserMessage('Look at this.', SenderType.USER, [new ContextFile(screen, ContextFileType.IMAGE)]), 2);

      expect(h.llm.requests).toHaveLength(4);
      expect(h.errors).toEqual([]);
      const asked = memoryOf(h).getWorkingContextMessages().find((message) => String(message.content).includes('Look at this.'))!;
      expect(asked.image_urls).toHaveLength(1);
      expect(fs.readFileSync(asked.image_urls[0]!, 'utf-8')).toBe('a screenshot');
      expect(h.llm.requests[3]!.find((message) => String(message.content).includes('Look at this.'))!.image_urls).toEqual(asked.image_urls);
    } finally {
      fs.rmSync(workDir, { recursive: true, force: true });
    }
  });
});
