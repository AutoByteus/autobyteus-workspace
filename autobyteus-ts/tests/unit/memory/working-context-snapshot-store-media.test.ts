/**
 * Pinned media in the run's working-context folder (anthropic-thinking-prefix-binding, REQ-001, REQ-002, REQ-005):
 * - `pinMedia` copies a local media file into `working_context_media/<sha256><ext>` and returns that absolute path;
 *   a source that is not a local media file the readers read, is over the inline limit, is unreadable or already is a
 *   file of this folder comes back unchanged (AC-005).
 * - `write` writes the snapshot, then removes the media-folder files no media string of the written context names,
 *   by name, so a folder moved without rewriting the strings keeps its bytes (I-3, I-5, AC-006).
 * Run: `pnpm -C autobyteus-ts exec vitest run tests/unit/memory/working-context-snapshot-store-media.test.ts`
 */
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Message, MessageRole } from '../../../src/llm/utils/messages.js';
import { INLINE_MEDIA_MAX_BYTES } from '../../../src/llm/utils/media-input-sanitizer.js';
import { WORKING_CONTEXT_MEDIA_FOLDER_NAME } from '../../../src/memory/store/memory-file-names.js';
import { WorkingContextSnapshotStore, mediaSourcesOf } from '../../../src/memory/store/working-context-snapshot-store.js';

const AGENT_ID = 'agent_media';
const sha256 = (bytes: Buffer): string => createHash('sha256').update(bytes).digest('hex');

describe('WorkingContextSnapshotStore pinned media', () => {
  let dir: string;
  let workDir: string;
  let store: WorkingContextSnapshotStore;

  const mediaDir = () => path.join(dir, 'agents', AGENT_ID, WORKING_CONTEXT_MEDIA_FOLDER_NAME);
  const filesInMediaDir = () => (fs.existsSync(mediaDir()) ? fs.readdirSync(mediaDir()).sort() : []);
  const localFile = (name: string, bytes: Buffer) => {
    const filePath = path.join(workDir, name);
    fs.writeFileSync(filePath, bytes);
    return filePath;
  };
  const snapshot = (): Record<string, unknown> => ({ schema_version: 1, agent_id: AGENT_ID, messages: [] });

  beforeEach(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'snapshot-store-media-'));
    workDir = fs.mkdtempSync(path.join(os.tmpdir(), 'snapshot-store-media-work-'));
    store = new WorkingContextSnapshotStore(dir, AGENT_ID);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    fs.rmSync(dir, { recursive: true, force: true });
    fs.rmSync(workDir, { recursive: true, force: true });
  });

  describe('pinMedia', () => {
    it('copies a local media file into the media folder under its content hash and extension', () => {
      const bytes = Buffer.from('first screenshot');
      const original = localFile('screen.png', bytes);

      const pinned = store.pinMedia(AGENT_ID, original);

      expect(pinned).toBe(path.join(mediaDir(), `${sha256(bytes)}.png`));
      expect(fs.readFileSync(pinned)).toEqual(bytes);
    });

    it('keeps the first bytes when the original changes afterwards, and a changed file is a new pinned file', () => {
      const original = localFile('screen.png', Buffer.from('before'));
      const first = store.pinMedia(AGENT_ID, original);
      fs.writeFileSync(original, Buffer.from('after'));
      const second = store.pinMedia(AGENT_ID, original);

      expect(fs.readFileSync(first)).toEqual(Buffer.from('before'));
      expect(fs.readFileSync(second)).toEqual(Buffer.from('after'));
      expect(second).not.toBe(first);
    });

    it('stores identical content once, however many files or reads name it', () => {
      const bytes = Buffer.from('same picture');
      const a = store.pinMedia(AGENT_ID, localFile('a.png', bytes));
      const b = store.pinMedia(AGENT_ID, localFile('b.png', bytes));

      expect(b).toBe(a);
      expect(filesInMediaDir()).toEqual([`${sha256(bytes)}.png`]);
    });

    it('keeps the original extension in lower case, so a reader still finds the media type (audio, video)', () => {
      const audio = Buffer.from('audio bytes');
      const pinnedAudio = store.pinMedia(AGENT_ID, localFile('voice.M4A', audio));
      const video = Buffer.from('video bytes');
      const pinnedVideo = store.pinMedia(AGENT_ID, localFile('clip.mp4', video));

      expect(path.basename(pinnedAudio)).toBe(`${sha256(audio)}.m4a`);
      expect(path.basename(pinnedVideo)).toBe(`${sha256(video)}.mp4`);
    });

    it('stores the same bytes under two extensions as two files', () => {
      const bytes = Buffer.from('ambiguous');
      const png = store.pinMedia(AGENT_ID, localFile('x.png', bytes));
      const jpg = store.pinMedia(AGENT_ID, localFile('x.jpg', bytes));

      expect(png).not.toBe(jpg);
      expect(filesInMediaDir()).toEqual([`${sha256(bytes)}.jpg`, `${sha256(bytes)}.png`].sort());
    });

    it('does not rewrite an existing pinned file (its bytes never change, I-2)', () => {
      const bytes = Buffer.from('pinned once');
      const original = localFile('screen.png', bytes);
      const pinned = store.pinMedia(AGENT_ID, original);
      const before = fs.statSync(pinned);
      const writeSpy = vi.spyOn(fs, 'renameSync');

      store.pinMedia(AGENT_ID, original);

      expect(writeSpy).not.toHaveBeenCalled();
      expect(fs.statSync(pinned).mtimeMs).toBe(before.mtimeMs);
    });

    it('leaves a pinned file already in this media folder as it is (a restored or re-appended message)', () => {
      const pinned = store.pinMedia(AGENT_ID, localFile('screen.png', Buffer.from('once')));

      expect(store.pinMedia(AGENT_ID, pinned)).toBe(pinned);
      expect(filesInMediaDir()).toHaveLength(1);
    });

    it('copies a file of another run\'s media folder into this one (that run removes its own files)', () => {
      const other = new WorkingContextSnapshotStore(dir, 'agent_other');
      const foreign = other.pinMedia('agent_other', localFile('screen.png', Buffer.from('from a peer')));

      const mine = store.pinMedia(AGENT_ID, foreign);

      expect(path.dirname(mine)).toBe(mediaDir());
      expect(fs.readFileSync(mine)).toEqual(Buffer.from('from a peer'));
    });

    it.each([
      ['a data URI', 'data:image/png;base64,AAAA'],
      ['an http URL', 'http://example.com/a.png'],
      ['an https URL', 'https://example.com/a.png'],
      ['a file that does not exist', '/no/such/dir/screen.png'],
      ['a source without a media extension', 'notes.txt'],
    ])('returns %s unchanged and writes nothing (AC-005)', (_label, source) => {
      expect(store.pinMedia(AGENT_ID, source)).toBe(source);
      expect(filesInMediaDir()).toEqual([]);
    });

    it('returns a file without a media extension unchanged', () => {
      const text = localFile('notes.txt', Buffer.from('not media'));

      expect(store.pinMedia(AGENT_ID, text)).toBe(text);
      expect(filesInMediaDir()).toEqual([]);
    });

    it('returns a folder named like an image unchanged', () => {
      const folder = path.join(workDir, 'looks-like.png');
      fs.mkdirSync(folder);

      expect(store.pinMedia(AGENT_ID, folder)).toBe(folder);
      expect(filesInMediaDir()).toEqual([]);
    });

    it('returns a file over the inline limit unchanged: it is not copied (AC-005)', () => {
      const big = path.join(workDir, 'scan.png');
      fs.writeFileSync(big, Buffer.alloc(0));
      fs.truncateSync(big, INLINE_MEDIA_MAX_BYTES + 1);

      expect(store.pinMedia(AGENT_ID, big)).toBe(big);
      expect(filesInMediaDir()).toEqual([]);
    });

    it('pins a file exactly at the inline limit', () => {
      const atLimit = path.join(workDir, 'limit.png');
      fs.writeFileSync(atLimit, Buffer.alloc(0));
      fs.truncateSync(atLimit, INLINE_MEDIA_MAX_BYTES);

      const pinned = store.pinMedia(AGENT_ID, atLimit);

      expect(path.dirname(pinned)).toBe(mediaDir());
    });

    it('returns a file it cannot read unchanged (AC-005)', () => {
      const original = localFile('screen.png', Buffer.from('unreadable'));
      const realRead = fs.readFileSync;
      vi.spyOn(fs, 'readFileSync').mockImplementation(((target: fs.PathOrFileDescriptor, ...rest: unknown[]) => {
        if (target === original) throw Object.assign(new Error('EACCES: permission denied'), { code: 'EACCES' });
        return (realRead as (...args: unknown[]) => unknown)(target, ...rest);
      }) as typeof fs.readFileSync);

      expect(store.pinMedia(AGENT_ID, original)).toBe(original);
      expect(filesInMediaDir()).toEqual([]);
    });

    it('throws when the pinned file cannot be written, as the snapshot write does (a half-written file is never named)', () => {
      const original = localFile('screen.png', Buffer.from('disk full'));
      vi.spyOn(fs, 'renameSync').mockImplementationOnce(() => { throw Object.assign(new Error('ENOSPC'), { code: 'ENOSPC' }); });

      expect(() => store.pinMedia(AGENT_ID, original)).toThrow('ENOSPC');
      expect(filesInMediaDir().filter((name) => !name.endsWith('.tmp'))).toEqual([]);
    });

    it('uses the folder of a flat team-member layout, next to its snapshot', () => {
      const memberDir = path.join(dir, 'agent_teams', 'team_1', 'member_1');
      const flat = new WorkingContextSnapshotStore(memberDir, 'member_1', { agentRootSubdir: '' });

      const pinned = flat.pinMedia('member_1', localFile('screen.png', Buffer.from('member shot')));

      expect(path.dirname(pinned)).toBe(path.join(memberDir, WORKING_CONTEXT_MEDIA_FOLDER_NAME));
    });
  });

  describe('write', () => {
    it('keeps the files a media string names and removes the others (REQ-005, AC-006)', () => {
      const kept = store.pinMedia(AGENT_ID, localFile('kept.png', Buffer.from('kept')));
      const dropped = store.pinMedia(AGENT_ID, localFile('dropped.png', Buffer.from('dropped')));

      store.write(AGENT_ID, snapshot(), [kept]);

      expect(filesInMediaDir()).toEqual([path.basename(kept)]);
      expect(fs.existsSync(dropped)).toBe(false);
      expect(store.read(AGENT_ID)).toEqual(snapshot());
    });

    it('removes everything when no media string is named, and leaves a leftover temporary file out too', () => {
      store.pinMedia(AGENT_ID, localFile('a.png', Buffer.from('a')));
      fs.writeFileSync(path.join(mediaDir(), 'half-written.png.tmp'), 'partial');

      store.write(AGENT_ID, snapshot(), []);

      expect(filesInMediaDir()).toEqual([]);
    });

    it('treats remote and data sources as naming nothing in the folder', () => {
      const pinned = store.pinMedia(AGENT_ID, localFile('a.png', Buffer.from('a')));

      store.write(AGENT_ID, snapshot(), ['https://example.com/a.png', 'data:image/png;base64,AAAA']);

      expect(fs.existsSync(pinned)).toBe(false);
    });

    it('keeps a file named under a different folder prefix: a moved run folder never loses its bytes (I-5)', () => {
      const pinned = store.pinMedia(AGENT_ID, localFile('moved.png', Buffer.from('moved')));
      const name = path.basename(pinned);
      const stringFromTheOldLocation = path.join('/old/data/agents/previous_id', WORKING_CONTEXT_MEDIA_FOLDER_NAME, name);

      store.write(AGENT_ID, snapshot(), [stringFromTheOldLocation]);

      expect(fs.existsSync(pinned)).toBe(true);
    });

    it('does not take a same-named file outside a media folder for a pinned file', () => {
      const pinned = store.pinMedia(AGENT_ID, localFile('x.png', Buffer.from('x')));

      store.write(AGENT_ID, snapshot(), [path.join('/somewhere/else', path.basename(pinned))]);

      expect(fs.existsSync(pinned)).toBe(false);
    });

    it('does nothing to the folder when it does not exist, and creates no folder', () => {
      store.write(AGENT_ID, snapshot(), ['/work/screen.png']);

      expect(fs.existsSync(mediaDir())).toBe(false);
      expect(store.exists(AGENT_ID)).toBe(true);
    });

    it('writes the snapshot first and removes afterwards: a failed snapshot write removes nothing', () => {
      const pinned = store.pinMedia(AGENT_ID, localFile('a.png', Buffer.from('a')));
      vi.spyOn(fs, 'renameSync').mockImplementationOnce(() => { throw new Error('snapshot rename failed'); });

      expect(() => store.write(AGENT_ID, snapshot(), [])).toThrow('snapshot rename failed');

      expect(fs.existsSync(pinned)).toBe(true);
    });

    it('logs a failed removal and does not fail the write; the next write removes the file (I-3)', () => {
      const pinned = store.pinMedia(AGENT_ID, localFile('a.png', Buffer.from('a')));
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
      const realRm = fs.rmSync;
      let failOnce = true;
      vi.spyOn(fs, 'rmSync').mockImplementation(((target: fs.PathLike, ...rest: unknown[]) => {
        if (failOnce && String(target) === pinned) { failOnce = false; throw Object.assign(new Error('EBUSY'), { code: 'EBUSY' }); }
        return (realRm as (...args: unknown[]) => unknown)(target, ...rest);
      }) as typeof fs.rmSync);

      expect(() => store.write(AGENT_ID, snapshot(), [])).not.toThrow();
      expect(fs.existsSync(pinned)).toBe(true);
      expect(warn).toHaveBeenCalledTimes(1);
      expect(String(warn.mock.calls[0]![0])).toContain('EBUSY');

      store.write(AGENT_ID, snapshot(), []);
      expect(fs.existsSync(pinned)).toBe(false);
    });
  });

  describe('mediaSourcesOf', () => {
    it('lists every image, audio and video string of the messages, in order, remote and data sources included', () => {
      const messages = [
        new Message(MessageRole.USER, { content: 'a', image_urls: ['/a.png', 'https://x/y.png'], audio_urls: ['/a.m4a'] }),
        new Message(MessageRole.ASSISTANT, { content: 'no media' }),
        new Message(MessageRole.USER, { content: 'b', image_urls: ['data:image/png;base64,AAAA'], video_urls: ['/v.mp4'] }),
      ];

      expect(mediaSourcesOf(messages)).toEqual([
        '/a.png', 'https://x/y.png', '/a.m4a', 'data:image/png;base64,AAAA', '/v.mp4',
      ]);
    });

    it('is empty for messages without media', () => {
      expect(mediaSourcesOf([new Message(MessageRole.USER, { content: 'hi' })])).toEqual([]);
    });
  });
});
