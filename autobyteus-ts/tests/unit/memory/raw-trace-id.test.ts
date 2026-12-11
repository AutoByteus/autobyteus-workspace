import { afterEach, describe, expect, it, vi } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { MemoryManager } from '../../../src/memory/memory-manager.js';
import { FileMemoryStore } from '../../../src/memory/store/file-store.js';
import { createRawTraceId, type RawTraceItem } from '../../../src/memory/models/raw-trace-item.js';
import { LLMUserMessage } from '../../../src/llm/user-message.js';

/**
 * ESC-001: a turn records several inputs at one request boundary, so traces can be written in one
 * millisecond. Their ids must still differ: a compaction refuses a selection with a duplicate id.
 */
describe('raw-trace ids written in the same millisecond', () => {
  const UUID = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}';
  const dirs: string[] = [];
  const managerAt = (ms: number) => {
    vi.spyOn(Date, 'now').mockReturnValue(ms);
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'raw-trace-id-'));
    dirs.push(dir);
    const store = new FileMemoryStore(dir, 'agent_ids');
    return { store, manager: new MemoryManager({ store }) };
  };
  afterEach(() => {
    vi.restoreAllMocks();
    for (const dir of dirs.splice(0)) fs.rmSync(dir, { recursive: true, force: true });
  });

  it('createRawTraceId keeps the time and adds a random part', () => {
    expect(createRawTraceId(1500)).toMatch(new RegExp(`^rt_1500_${UUID}$`));
    expect(createRawTraceId(1500)).not.toBe(createRawTraceId(1500));
  });

  it('two user inputs of one turn get different ids', () => {
    const { store, manager } = managerAt(1_796_953_700_237);
    const turnId = manager.startTurn();
    manager.ingestUserMessage(new LLMUserMessage({ content: 'turn input' }), turnId, 'UserInput', []);
    manager.ingestUserMessage(new LLMUserMessage({ content: 'taken message' }), turnId, 'UserInput', []);

    const ids = (store.listTurnRawTracesOrdered() as RawTraceItem[]).map((trace) => trace.id);
    expect(ids).toHaveLength(2);
    expect(new Set(ids).size).toBe(2);
    for (const id of ids) expect(id).toMatch(new RegExp(`^rt_1796953700237_${UUID}$`));
  });

  it('two traces of one type in one turn, appended without an id, get different ids', () => {
    const { store, manager } = managerAt(1_796_953_700_237);
    const turnId = manager.startTurn();
    for (const content of ['first notice', 'second notice']) {
      manager.appendRawTrace({ turnId, traceType: 'system_task_notification', content, sourceEvent: 'UserInput' });
    }

    const ids = (store.listTurnRawTracesOrdered() as RawTraceItem[]).map((trace) => trace.id);
    expect(new Set(ids).size).toBe(2);
  });
});
