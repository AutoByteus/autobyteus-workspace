/**
 * A run's history keeps the bytes of the media it took in (anthropic-thinking-prefix-binding, REQ-001, REQ-005, REQ-007):
 * - an accepted input's local media is pinned into the run's media folder before the finalizer merges the message, and
 *   the message names the pinned file (AC-001, AC-002, AC-005);
 * - every snapshot write removes the pinned files no message names any more: a persist after a rollback, a
 *   compaction commit with no later persist (AC-006);
 * - a snapshot written before the upgrade loads with its paths unchanged (AC-008).
 * Run: `pnpm -C autobyteus-ts exec vitest run tests/unit/memory/pinned-media-history.test.ts`
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { LLMRequestAssembler } from '../../../src/agent/llm-request-assembler.js';
import { LLMUserMessage } from '../../../src/llm/user-message.js';
import { Message, MessageRole } from '../../../src/llm/utils/messages.js';
import { CompleteResponse } from '../../../src/llm/utils/response-types.js';
import { MemoryManager } from '../../../src/memory/memory-manager.js';
import { FileMemoryStore } from '../../../src/memory/store/file-store.js';
import { WORKING_CONTEXT_MEDIA_FOLDER_NAME } from '../../../src/memory/store/memory-file-names.js';
import { WorkingContextSnapshotStore } from '../../../src/memory/store/working-context-snapshot-store.js';
import {
  WorkingContextSnapshotBootstrapOptions,
  WorkingContextSnapshotBootstrapper,
} from '../../../src/memory/restore/working-context-snapshot-bootstrapper.js';
import { WorkingContextSnapshotSerializer } from '../../../src/memory/working-context-snapshot-serializer.js';
import { assembleTestRequest, UNKNOWN_MEDIA_FACTS } from '../../helpers/assemble-test-request.js';
import { makeHarness } from './direct-compaction-harness.js';

const AGENT_ID = 'agent_history';
const SYSTEM_PROMPT = 'You are a careful agent.';

describe('history pins the media it takes in', () => {
  let dir: string;
  let workDir: string;
  let snapshots: WorkingContextSnapshotStore;
  let manager: MemoryManager;

  const mediaDir = () => path.join(dir, 'agents', AGENT_ID, WORKING_CONTEXT_MEDIA_FOLDER_NAME);
  const filesInMediaDir = () => (fs.existsSync(mediaDir()) ? fs.readdirSync(mediaDir()).sort() : []);
  const localFile = (name: string, content: string) => {
    const filePath = path.join(workDir, name);
    fs.writeFileSync(filePath, content);
    return filePath;
  };
  const newManager = () => new MemoryManager({
    store: new FileMemoryStore(dir, AGENT_ID),
    workingContextSnapshotStore: snapshots,
  });
  const userMessages = (m: MemoryManager = manager) => m.getWorkingContextMessages().filter((message) => message.role === MessageRole.USER);
  const snapshotImageUrls = () => (snapshots.read(AGENT_ID) as { messages: Array<{ image_urls?: string[] }> })
    .messages.flatMap((message) => message.image_urls ?? []);
  const restoredManager = () => {
    const restored = newManager();
    new WorkingContextSnapshotBootstrapper().bootstrap(restored, SYSTEM_PROMPT, new WorkingContextSnapshotBootstrapOptions());
    return restored;
  };
  /** The request boundary's steps: the inputs are accepted (and pinned), then a recovery snapshot is taken. */
  const acceptInput = async (input: LLMUserMessage, requestId = 'turn_1:llm:1') => {
    const request = await assembleTestRequest(new LLMRequestAssembler(manager, UNKNOWN_MEDIA_FACTS), input, { turnId: 'turn_1', requestId }, SYSTEM_PROMPT, []);
    return request.recoverySnapshot;
  };

  /** An assistant reply: the next accepted input is a new user message, not merged into the previous one. */
  const reply = (text = 'Seen.') => manager.ingestAssistantResponse(new CompleteResponse({ content: text }), 'turn_1', 'test');

  beforeEach(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pinned-media-history-'));
    workDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pinned-media-history-work-'));
    snapshots = new WorkingContextSnapshotStore(dir, AGENT_ID);
    manager = newManager();
  });

  afterEach(() => {
    fs.rmSync(dir, { recursive: true, force: true });
    fs.rmSync(workDir, { recursive: true, force: true });
  });

  describe('append', () => {
    it('replaces each local media url of an accepted input by its pinned file, and persists them (REQ-001)', async () => {
      const screen = localFile('screen.png', 'first picture');

      await acceptInput(new LLMUserMessage({ content: 'Look.', image_urls: [screen] }));

      const [pinned] = userMessages()[0]!.image_urls;
      expect(path.dirname(pinned!)).toBe(mediaDir());
      expect(path.extname(pinned!)).toBe('.png');
      expect(fs.readFileSync(pinned!, 'utf-8')).toBe('first picture');
      expect(snapshotImageUrls()).toEqual([pinned]);
    });

    it('keeps the length and order of every media list when sources are mixed (I-4)', async () => {
      const a = localFile('a.png', 'picture a');
      const b = localFile('b.jpg', 'picture b');
      const voice = localFile('voice.m4a', 'voice');
      const sources = [a, 'https://example.com/y.png', 'data:image/png;base64,AAAA', b, '/no/such/screen.png'];

      await acceptInput(new LLMUserMessage({ content: 'Look.', image_urls: sources, audio_urls: [voice, 'https://example.com/v.mp3'] }));

      const message = userMessages()[0]!;
      expect(message.image_urls).toHaveLength(5);
      expect(message.image_urls[0]).toMatch(new RegExp(`${WORKING_CONTEXT_MEDIA_FOLDER_NAME}/[0-9a-f]{64}\\.png$`));
      expect(message.image_urls.slice(1, 3)).toEqual(['https://example.com/y.png', 'data:image/png;base64,AAAA']);
      expect(message.image_urls[3]).toMatch(/\.jpg$/);
      expect(message.image_urls[4]).toBe('/no/such/screen.png');
      expect(message.audio_urls).toHaveLength(2);
      expect(message.audio_urls[0]).toMatch(/\.m4a$/);
      expect(message.audio_urls[1]).toBe('https://example.com/v.mp3');
    });

    it('keeps the first bytes when the original is overwritten afterwards, and pins the new bytes in the new message (AC-001)', async () => {
      const screen = localFile('screen.png', 'before the click');
      await acceptInput(new LLMUserMessage({ content: 'Look.', image_urls: [screen] }), 'turn_1:llm:1');
      reply();
      fs.writeFileSync(screen, 'after the click');
      await acceptInput(new LLMUserMessage({ content: 'Look again.', image_urls: [screen] }), 'turn_1:llm:2');

      const [first, second] = userMessages().map((message) => message.image_urls[0]!);
      expect(fs.readFileSync(first!, 'utf-8')).toBe('before the click');
      expect(fs.readFileSync(second!, 'utf-8')).toBe('after the click');
    });

    it('pins two reads of one path with the bytes it has at that moment: both name one file', async () => {
      const screen = localFile('screen.png', 'what the file holds when the batch is appended');

      await acceptInput(new LLMUserMessage({ content: 'Both reads.', image_urls: [screen, screen] }));

      const urls = userMessages()[0]!.image_urls;
      expect(urls).toHaveLength(2);
      expect(urls[0]).toBe(urls[1]);
      expect(filesInMediaDir()).toHaveLength(1);
    });

    it('does not pin when the run has no snapshot store: the url stays as given', async () => {
      const inMemory = new MemoryManager({ store: new FileMemoryStore(dir, AGENT_ID) });
      const screen = localFile('screen.png', 'not pinned');

      inMemory.appendWorkingContextUserMessage(new LLMUserMessage({ content: 'Look.', image_urls: [screen] }));

      expect(userMessages(inMemory)[0]!.image_urls).toEqual([screen]);
      expect(filesInMediaDir()).toEqual([]);
    });

    it('a restored run still carries the first bytes for the earlier message (AC-002)', async () => {
      const screen = localFile('screen.png', 'before the click');
      await acceptInput(new LLMUserMessage({ content: 'Look.', image_urls: [screen] }));
      const [pinned] = userMessages()[0]!.image_urls;
      fs.writeFileSync(screen, 'after the click');

      const restored = restoredManager();

      expect(userMessages(restored)[0]!.image_urls).toEqual([pinned]);
      expect(fs.readFileSync(pinned!, 'utf-8')).toBe('before the click');
      expect(filesInMediaDir()).toEqual([path.basename(pinned!)]);
    });

    it('does not copy a restored or re-appended pinned message onto itself', async () => {
      const screen = localFile('screen.png', 'one picture');
      await acceptInput(new LLMUserMessage({ content: 'Look.', image_urls: [screen] }));
      const [pinned] = userMessages()[0]!.image_urls;
      reply();

      manager.appendWorkingContextUserMessage(new LLMUserMessage({ content: 'The same again.', image_urls: [pinned!] }));

      expect(userMessages().map((message) => message.image_urls)).toEqual([[pinned], [pinned]]);
      expect(filesInMediaDir()).toEqual([path.basename(pinned!)]);
    });
  });

  describe('snapshot writes remove the pinned files no message names (REQ-005)', () => {
    it('a persist after the history no longer names a file removes it, and keeps the files still named', async () => {
      const kept = localFile('kept.png', 'kept picture');
      const gone = localFile('gone.png', 'gone picture');
      await acceptInput(new LLMUserMessage({ content: 'Keep.', image_urls: [kept] }), 'turn_1:llm:1');
      reply();
      await acceptInput(new LLMUserMessage({ content: 'Drop.', image_urls: [gone] }), 'turn_1:llm:2');
      const [keptPinned] = userMessages()[0]!.image_urls;
      const [gonePinned] = userMessages()[1]!.image_urls;

      const context = manager.getWorkingContext();
      const messages = context.buildMessages();
      const dropIndex = messages.findIndex((message) => message.content === 'Drop.');
      context.replaceMessage(dropIndex, new Message(MessageRole.USER, { content: 'Drop.', image_urls: [] }));
      manager.replaceWorkingContext(context);

      expect(fs.existsSync(gonePinned!)).toBe(false);
      expect(fs.existsSync(keptPinned!)).toBe(true);
    });

    it('a rollback that drops the inputs\' media removes their pinned files (UC-006)', async () => {
      const screen = localFile('screen.png', 'dropped by the rollback');
      const snapshot = await acceptInput(new LLMUserMessage({ content: 'Look.', image_urls: [screen] }));
      expect(filesInMediaDir()).toHaveLength(1);

      manager.restoreLlmRequestRecoverySnapshot(snapshot, { reason: 'provider failed', acceptedInputMedia: 'drop' });

      expect(userMessages()[0]!.image_urls).toEqual([]);
      expect(filesInMediaDir()).toEqual([]);
    });

    it('a rollback keeps a file another message still names (identical bytes are one file)', async () => {
      const screen = localFile('screen.png', 'the same bytes twice');
      await acceptInput(new LLMUserMessage({ content: 'First.', image_urls: [screen] }), 'turn_1:llm:1');
      reply();
      const [first] = userMessages().map((message) => message.image_urls[0]!);
      const snapshot = await acceptInput(new LLMUserMessage({ content: 'Second.', image_urls: [screen] }), 'turn_1:llm:2');
      expect(userMessages().map((message) => message.image_urls[0])).toEqual([first, first]);

      manager.restoreLlmRequestRecoverySnapshot(snapshot, { reason: 'provider failed', acceptedInputMedia: 'drop' });

      expect(userMessages().map((message) => message.image_urls)).toEqual([[first], []]);
      expect(fs.existsSync(first)).toBe(true);
      expect(filesInMediaDir()).toEqual([path.basename(first)]);
    });

    it('two inputs merged into one user message keep their order and media; a rollback drops only the second input\'s', async () => {
      const a = localFile('a.png', 'picture a');
      const b = localFile('b.png', 'picture b');
      await acceptInput(new LLMUserMessage({ content: 'First.', image_urls: [a] }), 'turn_1:llm:1');
      const snapshot = await acceptInput(new LLMUserMessage({ content: 'Second.', image_urls: [b] }), 'turn_1:llm:2');
      const [pinnedA, pinnedB] = userMessages()[0]!.image_urls;
      expect(userMessages()).toHaveLength(1);
      expect(fs.readFileSync(pinnedA!, 'utf-8')).toBe('picture a');
      expect(fs.readFileSync(pinnedB!, 'utf-8')).toBe('picture b');

      manager.restoreLlmRequestRecoverySnapshot(snapshot, { reason: 'provider failed', acceptedInputMedia: 'drop' });

      expect(userMessages()[0]!.image_urls).toEqual([pinnedA]);
      expect(filesInMediaDir()).toEqual([path.basename(pinnedA!)]);
    });

    it('a rollback that keeps the media keeps the pinned files, and a restore after it reads them (R-003)', async () => {
      const screen = localFile('screen.png', 'kept by a classified refusal');
      const snapshot = await acceptInput(new LLMUserMessage({ content: 'Look.', image_urls: [screen] }));
      const [pinned] = userMessages()[0]!.image_urls;

      manager.restoreLlmRequestRecoverySnapshot(snapshot, { reason: 'refused', acceptedInputMedia: 'keep' });

      expect(userMessages()[0]!.image_urls).toEqual([pinned]);
      expect(fs.readFileSync(pinned!, 'utf-8')).toBe('kept by a classified refusal');
      expect(userMessages(restoredManager())[0]!.image_urls).toEqual([pinned]);
    });

    it('a restore after a rollback that dropped the media loads a history without those files', async () => {
      const screen = localFile('screen.png', 'dropped');
      const snapshot = await acceptInput(new LLMUserMessage({ content: 'Look.', image_urls: [screen] }));
      manager.restoreLlmRequestRecoverySnapshot(snapshot, { reason: 'provider failed', acceptedInputMedia: 'drop' });

      expect(userMessages(restoredManager())[0]!.image_urls).toEqual([]);
    });
  });

  describe('a compaction commit removes the files of the messages it compacted, with no later persist (AR-001, AC-006)', () => {
    it('removes the compacted messages\' unused pinned files and keeps those a kept message names', async () => {
      const compactedFile = localFile('compacted.png', 'seen only by compacted turns');
      const keptFile = localFile('kept.png', 'seen by the kept tail');
      const pinned: Record<string, string> = {};
      // The first user message is compacted away; the last stays in the kept tail.
      const h = makeHarness({
        userImages: (turn, snapshotStore) => {
          if (turn === 0) return [pinned.compacted = snapshotStore.pinMedia('agent', compactedFile)];
          if (turn === 11) return [pinned.kept = snapshotStore.pinMedia('agent', keptFile)];
          return [];
        },
      });
      try {
        expect(fs.readdirSync(path.dirname(pinned.compacted!)).sort()).toEqual([path.basename(pinned.compacted!), path.basename(pinned.kept!)].sort());

        await expect(h.executor.execute(h.input)).resolves.toEqual({ kind: 'compacted' });

        expect(fs.existsSync(pinned.compacted!)).toBe(false);
        expect(fs.existsSync(pinned.kept!)).toBe(true);
        expect(h.manager.getWorkingContextMessages().flatMap((message) => message.image_urls)).toEqual([pinned.kept]);
      } finally {
        h.dispose();
      }
    });
  });

  describe('a snapshot written before the upgrade (REQ-007, AC-008)', () => {
    it('loads with its original paths unchanged, and nothing outside the media folder is removed', () => {
      const original = localFile('screen.png', 'the original file, still in the workspace');
      // No snapshot store: nothing is pinned, so the snapshot is what the base code wrote.
      const legacy = new MemoryManager({ store: new FileMemoryStore(dir, AGENT_ID) });
      legacy.ensureWorkingContextSystemMessage(SYSTEM_PROMPT);
      legacy.appendWorkingContextUserMessage(new LLMUserMessage({ content: 'Look.', image_urls: [original] }));
      const agentFolder = path.join(dir, 'agents', AGENT_ID);
      fs.mkdirSync(agentFolder, { recursive: true });
      fs.writeFileSync(
        path.join(agentFolder, 'working_context_snapshot.json'),
        JSON.stringify(WorkingContextSnapshotSerializer.serialize(legacy.getWorkingContext(), { agent_id: AGENT_ID })),
      );
      fs.writeFileSync(path.join(agentFolder, 'sentinel.txt'), 'must stay');

      const restored = restoredManager();

      expect(userMessages(restored).flatMap((message) => message.image_urls)).toEqual([original]);
      expect(snapshotImageUrls()).toEqual([original]);
      expect(fs.readFileSync(path.join(agentFolder, 'sentinel.txt'), 'utf-8')).toBe('must stay');
      expect(fs.existsSync(mediaDir())).toBe(false);
    });
  });
});
