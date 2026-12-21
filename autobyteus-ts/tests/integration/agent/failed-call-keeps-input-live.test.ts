/**
 * A failed native call keeps the accepted input, and the next input reaches a real provider (autobyteus-83 REQ-006, AC-007).
 *
 * Purpose: the native runtime used to roll the turn's input back when its LLM call failed, so a user's Continue had nothing to
 * continue from. Now the input stays in the working context and the next input follows it. The memory layer keeps ONE user
 * message where two follow each other; this test proves that sequence against a real provider: a real `LlmPhase` over a real
 * `AnthropicLLM` whose first call fails once (a simulated network failure), then the second call, whose request holds the
 * kept input and "Continue the task where it was left off." as one user message, really reaches Anthropic and the model's
 * answer uses the code word only the first (failed) input carried.
 * Prerequisites: a test vault with an Anthropic key (TESTING.md#test-vault). Small input: two short messages, at most 2048 output tokens.
 * Gate: RUN_LIVE_PROVIDER_TESTS=1 plus AUTOBYTEUS_TEST_VAULT. Model: ANTHROPIC_KEEP_INPUT_LIVE_MODEL (default claude-haiku-5-5).
 * Command:
 * Prepare ISO_HOME and the sharing address first (TESTING.md#test-vault, Private HOME).
 *   env -i PATH="$PATH" HOME="$ISO_HOME" TMPDIR="$TMPDIR" AUTOBYTEUS_TEST_VAULT="$AUTOBYTEUS_TEST_VAULT" RUN_LIVE_PROVIDER_TESTS=1 \
 *     pnpm -C autobyteus-ts exec vitest run tests/integration/agent/failed-call-keeps-input-live.test.ts
 */
import { expect } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { AgentTurn } from '../../../src/agent/agent-turn.js';
import { AgentConfig } from '../../../src/agent/context/agent-config.js';
import { AgentContext } from '../../../src/agent/context/agent-context.js';
import { AgentRuntimeState } from '../../../src/agent/context/agent-runtime-state.js';
import { UserMessageReceivedEvent } from '../../../src/agent/events/agent-events.js';
import { LlmPhase } from '../../../src/agent/loop/llm-phase.js';
import { AgentInputUserMessage } from '../../../src/agent/message/agent-input-user-message.js';
import { AgentToolSearch } from '../../../src/agent/tool-search/agent-tool-search.js';
import { AnthropicLLM } from '../../../src/llm/api/anthropic-llm.js';
import type { LLMInvocationOptions } from '../../../src/llm/base.js';
import { LLMModel } from '../../../src/llm/models.js';
import { LLMProvider } from '../../../src/llm/providers.js';
import { LLMUserMessage } from '../../../src/llm/user-message.js';
import { LLMConfig } from '../../../src/llm/utils/llm-config.js';
import { Message, MessageRole } from '../../../src/llm/utils/messages.js';
import type { ChunkResponse } from '../../../src/llm/utils/response-types.js';
import { MemoryManager } from '../../../src/memory/memory-manager.js';
import { FileMemoryStore } from '../../../src/memory/store/file-store.js';
import { WorkingContext } from '../../../src/memory/working-context.js';
import { liveProviderTest } from '../../../../test-support/test-vault/test-vault.js';

const live = liveProviderTest('Anthropic');
const modelName = process.env.ANTHROPIC_KEEP_INPUT_LIVE_MODEL?.trim() || 'claude-haiku-5-5';
const CODE_WORD = 'pelican-42';

/** The real Anthropic client, whose first call fails the way a lost connection does. */
class FailsOnceAnthropicLLM extends AnthropicLLM {
  readonly sent: Message[][] = [];

  override async *streamMessages(
    messages: Message[],
    kwargs: Record<string, unknown> = {},
    options: LLMInvocationOptions = {},
  ): AsyncGenerator<ChunkResponse, void, unknown> {
    this.sent.push([...messages]);
    if (this.sent.length === 1) throw new Error('simulated network failure');
    yield* super.streamMessages(messages, kwargs, options);
  }
}

live.describe(`Anthropic ${modelName}: a failed call keeps the accepted input (live)`, () => {
  live.it('the next input follows the kept input as one user message, and the provider answers from both', async () => {
    const workspace = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'keep-input-live-')));
    try {
      const llm = new FailsOnceAnthropicLLM(
        new LLMModel({ name: modelName, value: modelName, canonicalName: modelName, provider: LLMProvider.ANTHROPIC }),
        new LLMConfig({ systemMessage: 'You are a concise assistant.', maxTokens: 2048 }),
      );
      const memoryManager = new MemoryManager({ store: new FileMemoryStore(path.join(workspace, '.memory'), 'keep_input_live') });
      memoryManager.replaceWorkingContext(new WorkingContext([
        new Message(MessageRole.SYSTEM, { content: 'You are a concise assistant.' }),
        new Message(MessageRole.USER, { content: 'Hello.' }),
        new Message(MessageRole.ASSISTANT, { content: 'Hello! How can I help?' }),
      ]));
      const state = new AgentRuntimeState('keep_input_live', path.join(workspace, '.memory'));
      state.llmInstance = llm;
      state.memoryManager = memoryManager;
      state.toolSearch = new AgentToolSearch(null, []);
      const context = new AgentContext('keep_input_live', new AgentConfig('LiveKeepInput', 'assistant', 'REQ-006 live check', llm, 'You are a concise assistant.', []), state);
      const run = (turnId: string, text: string) => new LlmPhase().run({
        llmUserMessage: new LLMUserMessage({ content: text }), turnId,
        sourceEvent: new UserMessageReceivedEvent(new AgentInputUserMessage(text)),
        inputRawTraceIds: null,
      }, context, new AgentTurn(turnId), null);

      const failed = await run('turn_failed', `Remember the code word ${CODE_WORD}. When I later say continue, answer with the code word only.`);
      expect(failed).toMatchObject({ kind: 'final', isError: true });

      const continued = await run('turn_continue', 'Continue the task where it was left off.');
      expect('isError' in continued && continued.isError, `the provider took the request (${'response' in continued ? String(continued.response.content) : ''})`).toBe(false);
      // The request that reached Anthropic: one user message after the earlier answer, the kept input first.
      const request = llm.sent[1]!;
      expect(request.map((message) => message.role)).toEqual([MessageRole.SYSTEM, MessageRole.USER, MessageRole.ASSISTANT, MessageRole.USER]);
      const text = String(request.at(-1)?.content);
      expect(text.indexOf(CODE_WORD)).toBeGreaterThanOrEqual(0);
      expect(text.indexOf('Continue the task where it was left off.')).toBeGreaterThan(text.indexOf(CODE_WORD));
      const answer = 'response' in continued ? continued.response : null;
      expect(`${answer?.content ?? ''} ${answer?.reasoning ?? ''}`.toLowerCase(), `the model read the kept input (${JSON.stringify(answer)})`).toContain('pelican');
    } finally {
      fs.rmSync(workspace, { recursive: true, force: true });
    }
  }, 120_000);
});
