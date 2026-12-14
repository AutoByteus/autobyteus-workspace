import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { RawTraceItem } from '../../../src/memory/models/raw-trace-item.js';
import { RunMemoryFileStore } from '../../../src/memory/store/run-memory-file-store.js';
import { WorkingContext } from '../../../src/memory/working-context.js';
import { WorkingContextSnapshotStore } from '../../../src/memory/store/working-context-snapshot-store.js';
import { WorkingContextSnapshotSerializer } from '../../../src/memory/working-context-snapshot-serializer.js';
import {
  RAW_TRACES_ACTIVE_MEMORY_FILE_NAME,
  WORKING_CONTEXT_SNAPSHOT_FILE_NAME,
} from '../../../src/memory/store/memory-file-names.js';

const ROTATED_RAW_TRACE_FILE_NAME_PATTERN = /^raw_traces_\d{6}\.jsonl$/;

const tempDirs = new Set<string>();

const mkTempDir = async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'run-memory-file-store-'));
  tempDirs.add(dir);
  return dir;
};

const pathExists = async (filePath: string): Promise<boolean> => {
  try {
    await fs.access(filePath);
    return true;
  } catch {
    return false;
  }
};

afterEach(async () => {
  await Promise.all([...tempDirs].map((dir) => fs.rm(dir, { recursive: true, force: true })));
  tempDirs.clear();
});

const rawTrace = (input: {
  id: string;
  ts: number;
  seq: number;
  traceType: string;
  content: string;
  correlationId?: string;
}) => new RawTraceItem({
  id: input.id,
  ts: input.ts,
  turnId: 'turn-1',
  seq: input.seq,
  traceType: input.traceType,
  content: input.content,
  sourceEvent: 'test',
  correlationId: input.correlationId,
});

const makeNativeSelectionStore = async (): Promise<RunMemoryFileStore> => {
  const store = new RunMemoryFileStore(await mkTempDir());
  store.appendRawTrace(rawTrace({
    id: 'rt-selected-b',
    ts: 1,
    seq: 1,
    traceType: 'user',
    content: 'selected b',
  }));
  store.appendRawTrace(rawTrace({
    id: 'rt-keep',
    ts: 2,
    seq: 2,
    traceType: 'assistant',
    content: 'keep',
  }));
  store.appendRawTrace(rawTrace({
    id: 'rt-selected-a',
    ts: 3,
    seq: 3,
    traceType: 'assistant',
    content: 'selected a',
  }));
  return store;
};

describe('RunMemoryFileStore', () => {
  it('does not create a missing run directory for read-only complete-corpus reads', async () => {
    const rootDir = await mkTempDir();
    const missingRunDir = path.join(rootDir, 'missing-run');
    const store = new RunMemoryFileStore(missingRunDir);

    expect(store.readCompleteRawTraceCorpusDicts()).toEqual([]);
    expect(store.getRawTraceArchiveRevisionInfo()).toBeNull();
    expect(await pathExists(missingRunDir)).toBe(false);
  });

  it('owns standard raw-trace and snapshot file IO for a direct memory directory', async () => {
    const memoryDir = await mkTempDir();
    const store = new RunMemoryFileStore(memoryDir);

    store.appendRawTrace(new RawTraceItem({
      id: 'rt-1',
      ts: 1,
      turnId: 'turn-1',
      seq: 1,
      traceType: 'user',
      content: 'hello',
      sourceEvent: 'test',
    }));
    // The run's snapshot is written through the snapshot store, in the explicit memory folder's flat layout.
    new WorkingContextSnapshotStore(memoryDir, 'agent-1', { agentRootSubdir: '' }).write(
      'agent-1',
      WorkingContextSnapshotSerializer.serialize(new WorkingContext(), { agent_id: 'agent-1' }),
      [],
    );

    expect(store.getRawTracesPath()).toBe(path.join(memoryDir, RAW_TRACES_ACTIVE_MEMORY_FILE_NAME));
    expect(store.getWorkingContextSnapshotPath()).toBe(path.join(memoryDir, WORKING_CONTEXT_SNAPSHOT_FILE_NAME));
    expect(store.listTurnRawTracesOrdered()).toEqual([
      expect.objectContaining({ id: 'rt-1', traceType: 'user', content: 'hello' }),
    ]);
    expect(store.readWorkingContextSnapshot()).toMatchObject({ agent_id: 'agent-1' });
    expect(store.readWorkingContextSnapshotState()?.workingContext.buildMessages()).toEqual([]);
  });

  it('archives pruned raw traces with the shared segmented archive manifest', async () => {
    const memoryDir = await mkTempDir();
    const store = new RunMemoryFileStore(memoryDir);
    store.appendRawTrace(new RawTraceItem({
      id: 'rt-remove',
      ts: 1,
      turnId: 'turn-1',
      seq: 1,
      traceType: 'user',
      content: 'remove',
      sourceEvent: 'test',
    }));
    store.appendRawTrace(new RawTraceItem({
      id: 'rt-keep',
      ts: 2,
      turnId: 'turn-1',
      seq: 2,
      traceType: 'assistant',
      content: 'keep',
      sourceEvent: 'test',
    }));

    store.pruneRawTracesById(['rt-remove']);

    expect(store.listRawTraceDicts().map((trace) => trace.id)).toEqual(['rt-keep']);
    expect(store.listArchiveTurnRawTracesOrdered()).toEqual([
      expect.objectContaining({ id: 'rt-remove', traceType: 'user' }),
    ]);
    const manifest = store.readRawTraceArchiveManifest();
    expect(manifest.segments).toHaveLength(1);
    expect(manifest.segments[0]).toMatchObject({ boundary_type: 'native_compaction', runtime_kind: 'autobyteus', status: 'complete', record_count: 1 });
    expect(manifest.segments[0].file_name).toMatch(ROTATED_RAW_TRACE_FILE_NAME_PATTERN);
    expect(await pathExists(path.join(memoryDir, manifest.segments[0].file_name))).toBe(true);
    expect(await pathExists(store.getRawTracesArchiveDirPath())).toBe(false);
    expect(store.readCompleteArchiveRawTraceDicts().map((trace) => trace.id)).toEqual(['rt-remove']);
  });

  it('archives an exact native selection under its canonical full selection digest', async () => {
    const store = await makeNativeSelectionStore();
    const reversedInputStore = await makeNativeSelectionStore();

    expect(store.prepareCompactionArchive(['rt-selected-b', 'rt-selected-a'])).toBeDefined();
    expect(reversedInputStore.prepareCompactionArchive(['rt-selected-a', 'rt-selected-b']))
      .toBeDefined();

    const selectionDigest = createHash('sha256')
      .update(JSON.stringify(['rt-selected-a', 'rt-selected-b']), 'utf8')
      .digest('hex');
    const segments = store.readRawTraceArchiveManifest().segments;
    const reversedInputSegments = reversedInputStore.readRawTraceArchiveManifest().segments;
    expect(segments).toEqual([
      expect.objectContaining({
        boundary_type: 'native_compaction',
        boundary_key: `native_compaction_selection:${selectionDigest}`,
        runtime_kind: 'autobyteus',
        record_count: 2,
        status: 'complete',
      }),
    ]);
    expect(reversedInputSegments[0]?.boundary_key).toBe(segments[0]?.boundary_key);
    expect(store.listRawTraceDicts().map((trace) => trace.id)).toEqual(['rt-selected-b', 'rt-keep', 'rt-selected-a']);
    expect(store.readCompleteArchiveRawTraceDicts().map((trace) => trace.id)).toEqual([
      'rt-selected-b',
      'rt-selected-a',
    ]);
  });

  it('rejects an inexact native selection without changing active or archive storage', async () => {
    const store = await makeNativeSelectionStore();
    const activeBefore = store.listRawTraceDicts();

    expect(() => store.prepareCompactionArchive(['rt-selected-a', 'rt-missing']))
      .toThrow('Selected raw traces are missing from active storage: rt-missing.');

    expect(store.listRawTraceDicts()).toEqual(activeBefore);
    expect(store.readRawTraceArchiveManifest().segments).toEqual([]);
    expect(store.readCompleteArchiveRawTraceDicts()).toEqual([]);
  });

  it('rotates active traces before a provider boundary marker and keeps complete corpus ordered', async () => {
    const memoryDir = await mkTempDir();
    const store = new RunMemoryFileStore(memoryDir);
    store.appendRawTrace(new RawTraceItem({
      id: 'rt-before',
      ts: 1,
      turnId: 'turn-1',
      seq: 1,
      traceType: 'assistant',
      content: 'before',
      sourceEvent: 'test',
    }));
    store.appendRawTrace(new RawTraceItem({
      id: 'rt-marker',
      ts: 2,
      turnId: 'turn-1',
      seq: 2,
      traceType: 'provider_compaction_boundary',
      content: 'marker',
      sourceEvent: 'COMPACTION_STATUS',
    }));
    store.appendRawTrace(new RawTraceItem({
      id: 'rt-after',
      ts: 3,
      turnId: 'turn-1',
      seq: 3,
      traceType: 'assistant',
      content: 'after',
      sourceEvent: 'test',
    }));

    store.rotateActiveRawTracesBeforeBoundary({
      boundaryType: 'provider_compaction_boundary',
      boundaryKey: 'codex:thread:boundary',
      boundaryTraceId: 'rt-marker',
      runtimeKind: 'codex_app_server',
      sourceEvent: 'codex.thread_compacted',
    });

    expect(store.listRawTraceDicts().map((trace) => trace.id)).toEqual(['rt-marker', 'rt-after']);
    expect(store.readCompleteArchiveRawTraceDicts().map((trace) => trace.id)).toEqual(['rt-before']);
    const manifest = store.readRawTraceArchiveManifest();
    expect(manifest.segments[0].file_name).toMatch(ROTATED_RAW_TRACE_FILE_NAME_PATTERN);
    expect(await pathExists(path.join(memoryDir, manifest.segments[0].file_name))).toBe(true);
    expect(await pathExists(store.getRawTracesArchiveDirPath())).toBe(false);
    expect(store.readCompleteRawTraceCorpusDicts().map((trace) => trace.id)).toEqual([
      'rt-before',
      'rt-marker',
      'rt-after',
    ]);
  });

  it('keeps active plus archive complete when the same boundary is replayed after post-boundary records', async () => {
    const memoryDir = await mkTempDir();
    const store = new RunMemoryFileStore(memoryDir);
    store.appendRawTrace(rawTrace({ id: 'rt-before', ts: 1, seq: 1, traceType: 'assistant', content: 'before' }));
    store.appendRawTrace(rawTrace({
      id: 'rt-marker-1',
      ts: 2,
      seq: 2,
      traceType: 'provider_compaction_boundary',
      content: 'marker 1',
      correlationId: 'codex:thread:boundary',
    }));

    store.rotateActiveRawTracesBeforeBoundary({
      boundaryType: 'provider_compaction_boundary',
      boundaryKey: 'codex:thread:boundary',
      boundaryTraceId: 'rt-marker-1',
      runtimeKind: 'codex_app_server',
      sourceEvent: 'codex.thread_compacted',
    });

    store.appendRawTrace(rawTrace({ id: 'rt-after', ts: 3, seq: 3, traceType: 'assistant', content: 'after' }));
    store.appendRawTrace(rawTrace({
      id: 'rt-marker-2',
      ts: 4,
      seq: 4,
      traceType: 'provider_compaction_boundary',
      content: 'marker 2',
      correlationId: 'codex:thread:boundary',
    }));

    store.rotateActiveRawTracesBeforeBoundary({
      boundaryType: 'provider_compaction_boundary',
      boundaryKey: 'codex:thread:boundary',
      boundaryTraceId: 'rt-marker-2',
      runtimeKind: 'codex_app_server',
      sourceEvent: 'codex.thread_compacted',
    });

    expect(store.readRawTraceArchiveManifest().segments).toHaveLength(1);
    expect(store.listRawTraceDicts().map((trace) => trace.id)).toEqual([
      'rt-marker-1',
      'rt-after',
      'rt-marker-2',
    ]);
    expect(store.readCompleteRawTraceCorpusDicts().map((trace) => trace.id)).toEqual([
      'rt-before',
      'rt-marker-1',
      'rt-after',
      'rt-marker-2',
    ]);
  });

});
