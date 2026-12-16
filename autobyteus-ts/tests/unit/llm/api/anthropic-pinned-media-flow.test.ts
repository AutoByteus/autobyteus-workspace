/**
 * The real native path (MemoryManager -> LLMRequestAssembler -> AnthropicLLM) with an image file that a tool overwrites
 * between two requests (anthropic-thinking-prefix-binding, AC-001, AC-002, UC-001): every later request must carry
 * the bytes the model first saw in that message, so the kept thinking after it stays bound to an unchanged prefix.
 * Only the Anthropic SDK client is substituted, so the captured bodies are the real requests.
 * Run: `pnpm -C autobyteus-ts exec vitest run tests/unit/llm/api/anthropic-pinned-media-flow.test.ts`
 */
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AnthropicLLM } from '../../../../src/llm/api/anthropic-llm.js';
import { parseAnthropicAssistantTurn } from '../../../../src/llm/api/anthropic-native-assistant-turn.js';
import { LLMModel } from '../../../../src/llm/models.js';
import { anthropicSupportedModelDefinitions } from '../../../../src/llm/anthropic-supported-model-definitions.js';
import { WORKING_CONTEXT_MEDIA_FOLDER_NAME } from '../../../../src/memory/store/memory-file-names.js';
import { fixturePng } from '../../../helpers/fixture-png.js';
import { LLMConfig } from '../../../../src/llm/utils/llm-config.js';
import { CompleteResponse } from '../../../../src/llm/utils/response-types.js';
import { LLMUserMessage } from '../../../../src/llm/user-message.js';
import { LLMRequestAssembler } from '../../../../src/agent/llm-request-assembler.js';
import { ToolInvocation } from '../../../../src/agent/tool-invocation.js';
import { ToolResultEvent } from '../../../../src/agent/events/agent-events.js';
import { MemoryManager } from '../../../../src/memory/memory-manager.js';
import { FileMemoryStore } from '../../../../src/memory/store/file-store.js';
import { WorkingContextSnapshotStore } from '../../../../src/memory/store/working-context-snapshot-store.js';
import {
  WorkingContextSnapshotBootstrapOptions,
  WorkingContextSnapshotBootstrapper,
} from '../../../../src/memory/restore/working-context-snapshot-bootstrapper.js';
import { providerApiKeyResolver } from '../../provider-api-key-resolver-test-helpers.js';
import { assembleTestRequest } from '../../../helpers/assemble-test-request.js';

const mockCreate = vi.hoisted(() => vi.fn());
vi.mock('@anthropic-ai/sdk', () => {
  const Anthropic = vi.fn();
  Anthropic.prototype.messages = { create: mockCreate };
  return { default: Anthropic };
});

const AGENT_ID = 'agent_pinned_media';
const SYSTEM_PROMPT = 'You are a computer-use agent.';
const TOOLS = [{ name: 'run_bash', description: 'Run a command.', input_schema: { type: 'object', properties: { command: { type: 'string' } } } }];
const BEFORE = fixturePng(8, 8, 1);
const AFTER = fixturePng(8, 8, 2);
const sonnet = anthropicSupportedModelDefinitions.find((row) => row.value === 'claude-sonnet-5-5')!;

type Body = Record<string, any>;
const imageData = (body: Body): string[] => body.messages.flatMap((message: any) =>
  Array.isArray(message.content)
    ? message.content.filter((block: any) => block.type === 'image').map((block: any) => block.source.data as string)
    : []);
const mediaTypes = (body: Body): string[] => body.messages.flatMap((message: any) =>
  Array.isArray(message.content)
    ? message.content.filter((block: any) => block.type === 'image').map((block: any) => block.source.media_type as string)
    : []);
const hasThinking = (body: Body) => body.messages.some((message: any) =>
  Array.isArray(message.content) && message.content.some((block: any) => block.type === 'thinking'));

class Agent {
  readonly memory: MemoryManager;
  private readonly snapshots: WorkingContextSnapshotStore;
  private readonly llm = new AnthropicLLM(
    new LLMModel({ ...sonnet, multimodalCapabilities: sonnet.staticMetadata.multimodalCapabilities }),
    new LLMConfig(),
    providerApiKeyResolver('synthetic-anthropic-key'),
  );
  private requestCount = 0;

  constructor(private readonly dir: string, restore = false) {
    this.snapshots = new WorkingContextSnapshotStore(dir, AGENT_ID);
    this.memory = new MemoryManager({ store: new FileMemoryStore(dir, AGENT_ID), workingContextSnapshotStore: this.snapshots });
    if (restore) {
      new WorkingContextSnapshotBootstrapper().bootstrap(this.memory, SYSTEM_PROMPT, new WorkingContextSnapshotBootstrapOptions());
    }
  }

  /** One conversation request the way `LlmPhase` sends it; returns the body the SDK received. */
  async request(turnId: string, input: LLMUserMessage | null): Promise<Body> {
    const request = await assembleTestRequest(new LLMRequestAssembler(this.memory, this.llm.model), input,
      { turnId, requestId: `${turnId}:llm:${++this.requestCount}` }, SYSTEM_PROMPT, TOOLS);
    await this.llm.sendMessages(request.outboundMessages, { tools: request.tools }, { promptCacheScope: 'conversation' });
    return structuredClone(mockCreate.mock.calls.at(-1)![0]);
  }

  /** The assistant's tool call with kept (signed) thinking, and the tool's result. */
  toolCycle(turnId: string, id: string): void {
    const turn = parseAnthropicAssistantTurn({ provider: 'anthropic', blocks: [
      { type: 'thinking', thinking: 'Need a screenshot.', signature: `sig-${id}` },
      { type: 'tool_use', id, name: 'run_bash', input: { command: 'screencapture screen.png' } },
    ] });
    this.memory.ingestAssistantToolResponse(
      new CompleteResponse({ content: '', reasoning: 'Need a screenshot.', providerNativeAssistantTurn: turn }),
      [new ToolInvocation('run_bash', { command: 'screencapture screen.png' }, id, turnId)], turnId,
    );
    this.memory.ingestToolResults([new ToolResultEvent('run_bash', { stdout: 'ok' }, id, undefined, { command: 'screencapture screen.png' }, turnId)], turnId);
  }
}

describe('an image file overwritten between two requests of the native path', () => {
  let dir: string;
  let workDir: string;
  let screen: string;

  beforeEach(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'anthropic-pinned-media-'));
    workDir = fs.mkdtempSync(path.join(os.tmpdir(), 'anthropic-pinned-media-work-'));
    screen = path.join(workDir, 'screen.png');
    mockCreate.mockReset();
    mockCreate.mockResolvedValue({ content: [{ type: 'text', text: 'ok' }], stop_reason: 'end_turn', usage: { input_tokens: 1, output_tokens: 1 } });
  });

  afterEach(() => {
    fs.rmSync(dir, { recursive: true, force: true });
    fs.rmSync(workDir, { recursive: true, force: true });
  });

  it('reduces only the SDK copy and repeats it after restore + Continue (AC-001/003/004/007)', async () => {
    const original = fixturePng(120, 4000, 77);
    fs.writeFileSync(screen, original);
    const input = new LLMUserMessage({ content: 'Observe.', image_urls: Array(21).fill(screen) });
    const first = await new Agent(dir).request('turn_1', input);
    const images = imageData(first);
    expect(images).toHaveLength(21);
    expect(new Set(images).size).toBe(1);
    const png = Buffer.from(images[0]!, 'base64');
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([77, 2576]);
    expect(images[0]!.length).toBeLessThanOrEqual(5 * 1024 * 1024);
    expect(new Set(mediaTypes(first))).toEqual(new Set(['image/png']));

    const restored = await new Agent(dir, true).request('turn_2', new LLMUserMessage({ content: 'Continue.' }));
    expect(imageData(restored)).toEqual(images);
    const snapshot = new WorkingContextSnapshotStore(dir, AGENT_ID).read(AGENT_ID) as {
      messages: Array<{ image_urls?: string[] }>;
    };
    const mediaDir = path.join(dir, 'agents', AGENT_ID, WORKING_CONTEXT_MEDIA_FOLDER_NAME);
    const name = createHash('sha256').update(original).digest('hex') + '.png';
    const pinned = path.join(mediaDir, name);
    expect(snapshot.messages.flatMap((m) => m.image_urls ?? [])).toEqual(Array(21).fill(pinned));
    expect(fs.readdirSync(mediaDir)).toEqual([name]);
    expect(fs.readFileSync(pinned)).toEqual(original);
    expect(fs.readFileSync(screen)).toEqual(original);
  });

  /** The founder's shape: image, tool call with kept thinking, the tool overwrites the file, a new image. */
  const runOverwriteScenario = async (agent: Agent) => {
    fs.writeFileSync(screen, BEFORE);
    const first = await agent.request('turn_1', new LLMUserMessage({ content: 'The screen now:', image_urls: [screen] }));
    agent.toolCycle('turn_1', 'toolu_1');
    fs.writeFileSync(screen, AFTER);
    const second = await agent.request('turn_1', new LLMUserMessage({ content: 'The screen after the click:', image_urls: [screen] }));
    return { first, second };
  };

  it('sends the first bytes for the earlier message and the new bytes only for the new one, keeping the thinking (AC-001)', async () => {
    const { first, second } = await runOverwriteScenario(new Agent(dir));

    expect(imageData(first)).toEqual([BEFORE.toString('base64')]);
    expect(imageData(second)).toEqual([BEFORE.toString('base64'), AFTER.toString('base64')]);
    expect(second.messages.slice(0, first.messages.length)).toEqual(first.messages);
    expect(hasThinking(second)).toBe(true);
  });

  it('keeps the original PNG media type', async () => {
    const { second } = await runOverwriteScenario(new Agent(dir));

    expect(mediaTypes(second)).toEqual(['image/png', 'image/png']);
  });

  it('keeps the first bytes for a request sent after the file is deleted, and after a restart (AC-002)', async () => {
    const { second } = await runOverwriteScenario(new Agent(dir));
    fs.rmSync(screen);

    const restored = await new Agent(dir, true).request('turn_2', null);

    expect(imageData(restored)).toEqual(imageData(second));
  });
});
