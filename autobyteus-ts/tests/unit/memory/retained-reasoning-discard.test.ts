/**
 * Removing all kept prefix-bound reasoning on request (anthropic-thinking-prefix-binding, REQ-003, AC-003):
 * `MemoryManager.discardPrefixBoundReasoning()` strips every native turn once, persists the stripped context and tells
 * whether anything was removed, which is what bounds the resend after a reasoning refusal. The strip on a changed
 * request prefix (`bindRetainedReasoningToRequestPrefix`) is unchanged.
 * Run: `pnpm -C autobyteus-ts exec vitest run tests/unit/memory/retained-reasoning-discard.test.ts`
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ToolInvocation } from '../../../src/agent/tool-invocation.js';
import { ToolResultEvent } from '../../../src/agent/events/agent-events.js';
import { parseAnthropicAssistantTurn } from '../../../src/llm/api/anthropic-native-assistant-turn.js';
import { PROVIDER_NATIVE_ASSISTANT_TURN_KEY } from '../../../src/llm/provider-native/provider-native-assistant-turn.js';
import { CompleteResponse } from '../../../src/llm/utils/response-types.js';
import { MemoryManager } from '../../../src/memory/memory-manager.js';
import { FileMemoryStore } from '../../../src/memory/store/file-store.js';
import { WorkingContextSnapshotStore } from '../../../src/memory/store/working-context-snapshot-store.js';

const AGENT_ID = 'agent_discard';

describe('MemoryManager.discardPrefixBoundReasoning', () => {
  let dir: string;
  let snapshots: WorkingContextSnapshotStore;
  let manager: MemoryManager;

  const toolCycle = (id: string, kind: 'thinking' | 'redacted_thinking' = 'thinking') => {
    const turnId = `turn_${id}`;
    const reasoningBlock = kind === 'thinking'
      ? { type: 'thinking', thinking: `reasoning ${id}`, signature: `sig-${id}` }
      : { type: 'redacted_thinking', data: `redacted-${id}` };
    const turn = parseAnthropicAssistantTurn({ provider: 'anthropic', blocks: [
      reasoningBlock,
      { type: 'tool_use', id, name: 'run_bash', input: { command: 'pwd' } },
    ] });
    manager.ingestAssistantToolResponse(
      new CompleteResponse({ content: '', reasoning: `reasoning ${id}`, providerNativeAssistantTurn: turn }),
      [new ToolInvocation('run_bash', { command: 'pwd' }, id, turnId)], turnId,
    );
    manager.ingestToolResults([new ToolResultEvent('run_bash', { stdout: '/tmp' }, id, undefined, { command: 'pwd' }, turnId)], turnId);
  };
  const nativeBlockTypes = (): string[] => manager.getWorkingContextMessages().flatMap((message) => {
    const native = message.metadata?.[PROVIDER_NATIVE_ASSISTANT_TURN_KEY];
    return native === undefined ? [] : parseAnthropicAssistantTurn(native).blocks.map((block) => block.type);
  });
  const snapshotHasReasoning = () => /"type":"(redacted_)?thinking"/.test(JSON.stringify(snapshots.read(AGENT_ID)));

  beforeEach(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'retained-reasoning-discard-'));
    snapshots = new WorkingContextSnapshotStore(dir, AGENT_ID);
    manager = new MemoryManager({ store: new FileMemoryStore(dir, AGENT_ID), workingContextSnapshotStore: snapshots });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it('removes the thinking of every kept turn, keeps the rest of each turn, persists, and returns true', () => {
    toolCycle('toolu_1');
    toolCycle('toolu_2');
    expect(nativeBlockTypes()).toEqual(['thinking', 'tool_use', 'thinking', 'tool_use']);
    expect(snapshotHasReasoning()).toBe(true);

    expect(manager.discardPrefixBoundReasoning()).toBe(true);

    expect(nativeBlockTypes()).toEqual(['tool_use', 'tool_use']);
    expect(snapshotHasReasoning()).toBe(false);
  });

  it('removes redacted thinking too', () => {
    toolCycle('toolu_1', 'redacted_thinking');

    expect(manager.discardPrefixBoundReasoning()).toBe(true);

    expect(nativeBlockTypes()).toEqual(['tool_use']);
    expect(snapshotHasReasoning()).toBe(false);
  });

  it('returns false and writes nothing when no reasoning is kept; a second discard finds none', () => {
    toolCycle('toolu_1');
    expect(manager.discardPrefixBoundReasoning()).toBe(true);
    const write = vi.spyOn(snapshots, 'write');

    expect(manager.discardPrefixBoundReasoning()).toBe(false);

    expect(write).not.toHaveBeenCalled();
  });

  it('returns false for a history without native turns', () => {
    manager.appendWorkingContextUserMessage('hello');

    expect(manager.discardPrefixBoundReasoning()).toBe(false);
  });

  it('does not disturb the strip on a changed request prefix: it still strips once per digest, then leaves new thinking alone', () => {
    toolCycle('toolu_1');
    expect(manager.bindRetainedReasoningToRequestPrefix('digest-a')).toBe(true);
    toolCycle('toolu_2');
    expect(manager.bindRetainedReasoningToRequestPrefix('digest-a')).toBe(false);
    expect(nativeBlockTypes()).toEqual(['tool_use', 'thinking', 'tool_use']);

    expect(manager.discardPrefixBoundReasoning()).toBe(true);
    expect(manager.bindRetainedReasoningToRequestPrefix('digest-a')).toBe(false);
    expect(nativeBlockTypes()).toEqual(['tool_use', 'tool_use']);
  });
});
