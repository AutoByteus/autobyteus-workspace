import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { MemoryManager } from '../../../src/memory/memory-manager.js';
import { FileMemoryStore } from '../../../src/memory/store/file-store.js';
import { WorkingContextSnapshotStore } from '../../../src/memory/store/working-context-snapshot-store.js';
import { Message, MessageRole } from '../../../src/llm/utils/messages.js';
import { ToolInvocation } from '../../../src/agent/tool-invocation.js';
import { ToolResultEvent } from '../../../src/agent/events/agent-events.js';
import { WorkingContextSnapshotSerializer } from '../../../src/memory/working-context-snapshot-serializer.js';
import { WorkingContextFinalizer, createCompactedMemoryUserMessage } from '../../../src/memory/working-context-finalizer.js';
import { getWorkingContextMessageProvenance } from '../../../src/memory/working-context-provenance.js';

const makeTempDir = () => fs.mkdtempSync(path.join(os.tmpdir(), 'memory-manager-snapshot-'));
const finalized = (...messages: Message[]) =>
  new WorkingContextFinalizer().finalize({ messages });

describe('MemoryManager working context snapshot persistence', () => {
  it('persists on replaceWorkingContext', () => {
    const tempDir = makeTempDir();
    try {
      const store = new FileMemoryStore(tempDir, 'agent_persist');
      const snapshotStore = new WorkingContextSnapshotStore(tempDir, 'agent_persist');
      const manager = new MemoryManager({ store, workingContextSnapshotStore: snapshotStore });

      const context = finalized(new Message(MessageRole.SYSTEM, { content: 'System' }));
      manager.replaceWorkingContext(context);

      const payload = snapshotStore.read('agent_persist');
      expect(payload).not.toBeNull();
      expect((payload as any).messages[0].role).toBe('system');
      expect(WorkingContextSnapshotSerializer.validate(payload!)).toBe(true);
    } finally {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });

  it('persists after ingestAssistantResponse', () => {
    const tempDir = makeTempDir();
    try {
      const store = new FileMemoryStore(tempDir, 'agent_persist');
      const snapshotStore = new WorkingContextSnapshotStore(tempDir, 'agent_persist');
      const manager = new MemoryManager({ store, workingContextSnapshotStore: snapshotStore });

      manager.replaceWorkingContext(finalized(new Message(MessageRole.SYSTEM, { content: 'System' })));

      const turnId = manager.startTurn();
      manager.ingestAssistantResponse({ content: 'Hello', reasoning: null } as any, turnId, 'LLMCompleteResponseReceivedEvent');

      const payload = snapshotStore.read('agent_persist') as any;
      const roles = payload.messages.map((msg: any) => msg.role);
      expect(roles).toEqual(['system', 'assistant']);
      expect(WorkingContextSnapshotSerializer.validate(payload)).toBe(true);
    } finally {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });

  it('persists enriched assistant/tool provenance through controlled message replacement', () => {
    const tempDir = makeTempDir();
    try {
      const store = new FileMemoryStore(tempDir, 'agent_persist_tool_provenance');
      const snapshotStore = new WorkingContextSnapshotStore(tempDir, 'agent_persist_tool_provenance');
      const manager = new MemoryManager({ store, workingContextSnapshotStore: snapshotStore });
      const turnId = manager.startTurn();

      manager.ingestAssistantToolResponse(
        { content: 'I will search.', reasoning: 'Need current results.' } as any,
        [new ToolInvocation('search', { query: 'current' }, 'call-1', turnId)],
        turnId,
      );
      manager.ingestToolResults(
        [new ToolResultEvent(
          'search',
          { matches: ['current'] },
          'call-1',
          undefined,
          { query: 'current' },
          turnId,
        )],
        turnId,
      );

      const persisted = snapshotStore.read('agent_persist_tool_provenance')!;
      const { workingContext } = WorkingContextSnapshotSerializer.deserialize(persisted);
      const messages = workingContext.buildMessages();
      expect(messages).toHaveLength(2);
      const rawTraces = manager.listTurnRawTracesOrdered();
      expect(rawTraces.map((trace) => trace.traceType)).toEqual([
        'reasoning', 'assistant', 'tool_call', 'tool_result',
      ]);
      expect(getWorkingContextMessageProvenance(messages[0]!)).toEqual({
        kind: 'single',
        turnId,
        rawTraceIds: rawTraces.slice(0, 3).map((trace) => trace.id),
      });
      expect(getWorkingContextMessageProvenance(messages[1]!)).toEqual({
        kind: 'single',
        turnId,
        rawTraceIds: [rawTraces[3]!.id],
      });
      const rawTraceIds = messages.flatMap((message) => {
        const provenance = getWorkingContextMessageProvenance(message);
        return provenance?.kind === 'single' ? provenance.rawTraceIds : [];
      });
      expect(new Set(rawTraceIds).size).toBe(4);
      expect(WorkingContextSnapshotSerializer.validate(persisted)).toBe(true);
    } finally {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });
  it('writes exact current keys throughout a summary plus tool batch, including raw-ahead persistence', () => {
    const tempDir = makeTempDir();
    try {
      const agentId = 'writer-cuts';
      const snapshots = new WorkingContextSnapshotStore(tempDir, agentId);
      const manager = new MemoryManager({ store: new FileMemoryStore(tempDir, agentId), workingContextSnapshotStore: snapshots, agentId });
      manager.replaceWorkingContext(finalized(createCompactedMemoryUserMessage('Checkpoint 🧠')));
      const turn = manager.startTurn();
      manager.ingestToolIntents(['a', 'b'].map((id) => new ToolInvocation('inspect', {}, id, turn)), turn);
      for (const complete of [false, false, true]) {
        const saved = snapshots.read(agentId)!;
        expect(Object.keys(saved)).toEqual(['agent_id', 'messages']);
        expect(WorkingContextSnapshotSerializer.validateEnvelope(saved)).toBe(true);
        expect(WorkingContextSnapshotSerializer.validate(saved)).toBe(complete);
        expect(JSON.stringify(saved)).toContain('Checkpoint 🧠');
        if (!complete) {
          const id = (saved.messages as any[]).filter((m) => m.role === 'tool').length ? 'b' : 'a';
          manager.ingestToolResults([new ToolResultEvent('inspect', { id }, id, undefined, {}, turn)], turn);
        }
      }
      manager.ingestToolIntents([new ToolInvocation('inspect', {}, 'c', turn)], turn);
      const before = snapshots.read(agentId);
      manager.ingestToolResults([new ToolResultEvent('inspect', 'raw only', 'c', undefined, {}, turn)], turn, { appendToWorkingContext: false });
      expect(snapshots.read(agentId)).toEqual(before);
    } finally { fs.rmSync(tempDir, { recursive: true, force: true }); }
  });

});
