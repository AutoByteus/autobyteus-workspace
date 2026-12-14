import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { INLINE_MEDIA_MAX_BYTES } from '../../llm/utils/media-input-sanitizer.js';
import { isValidMediaPath } from '../../llm/utils/media-payload-formatter.js';
import type { Message } from '../../llm/utils/messages.js';
import { getMediaFileExtension } from '../../utils/media-file-kind.js';
import { replaceFileDurably } from './durable-file-replace.js';
import { WORKING_CONTEXT_MEDIA_FOLDER_NAME, WORKING_CONTEXT_SNAPSHOT_FILE_NAME } from './memory-file-names.js';

/** Every image, audio and video string of `messages`: the media a snapshot of them refers to. */
export const mediaSourcesOf = (messages: readonly Message[]): string[] =>
  messages.flatMap((message) => [...message.image_urls, ...message.audio_urls, ...message.video_urls]);

/**
 * The file name a media string gives to the media folder: its last two path segments are
 * `working_context_media/<file name>`, whatever folder the string carries before them (a run folder that was moved keeps
 * its strings' old prefix). `null` for any other string.
 */
const pinnedFileNameOf = (source: string): string | null => {
  const separatorBefore = (end: number): number => Math.max(source.lastIndexOf('/', end), source.lastIndexOf('\\', end));
  const nameStart = separatorBefore(source.length) + 1;
  if (nameStart <= 1 || nameStart === source.length) return null;
  const folderEnd = nameStart - 1;
  const folder = source.slice(separatorBefore(folderEnd - 1) + 1, folderEnd);
  return folder === WORKING_CONTEXT_MEDIA_FOLDER_NAME ? source.slice(nameStart) : null;
};

/**
 * The files of a run's working context: its snapshot, and the media files its history refers to.
 *
 * The history keeps the bytes of the local media it took in (a screenshot a tool saved to a fixed path), not the path's
 * current content: `pinMedia` copies the file into `working_context_media/<sha256><extension>` and the message names
 * that copy. `write` is the only way the snapshot is written, and it removes the pinned files no message names any
 * more, so a run keeps media only while its history refers to it.
 */
export class WorkingContextSnapshotStore {
  baseDir: string;
  agentId: string;
  private readonly agentRootSubdir: string;

  constructor(
    baseDir: string,
    agentId: string,
    options: { agentRootSubdir?: string } = {}
  ) {
    this.baseDir = baseDir;
    this.agentId = agentId;
    this.agentRootSubdir = options.agentRootSubdir ?? 'agents';
  }

  exists(agentId: string): boolean {
    return fs.existsSync(this.getPath(agentId));
  }

  read(agentId: string): Record<string, unknown> | null {
    const filePath = this.getPath(agentId);
    if (!fs.existsSync(filePath)) {
      return null;
    }
    const raw = fs.readFileSync(filePath, 'utf-8');
    return JSON.parse(raw) as Record<string, unknown>;
  }

  /**
   * Writes the snapshot durably (it throws when that fails), then removes each media-folder file that no string of
   * `mediaInUse` names (see `pinnedFileNameOf`). `mediaInUse` is the media the written context refers to: every writer
   * states it, so no writer can leave unused files behind. A failed removal is logged and left for the next write; it
   * never fails the snapshot write, whose commit has already happened.
   */
  write(agentId: string, payload: Record<string, unknown>, mediaInUse: Iterable<string>): void {
    replaceFileDurably(this.getPath(agentId), JSON.stringify(payload));
    this.removeUnusedMedia(agentId, mediaInUse);
  }

  /**
   * The absolute path of a pinned copy of `source`, when `source` is a local media file the readers read from disk, at
   * most the inline limit, readable and not already a file of this media folder. Any other source is returned as it is.
   * A copy of the same bytes and extension is the same file, written once and never changed. Throws when the pinned file
   * cannot be written.
   */
  pinMedia(agentId: string, source: string): string {
    if (!isValidMediaPath(source)) return source;
    const mediaDir = this.getMediaDir(agentId);
    if (path.dirname(path.resolve(source)) === path.resolve(mediaDir)) return source;
    let bytes: Buffer;
    try {
      if (fs.statSync(source).size > INLINE_MEDIA_MAX_BYTES) return source;
      bytes = fs.readFileSync(source);
    } catch {
      return source;
    }
    const pinnedPath = path.join(mediaDir, `${crypto.createHash('sha256').update(bytes).digest('hex')}${getMediaFileExtension(source)}`);
    if (!fs.existsSync(pinnedPath)) replaceFileDurably(pinnedPath, bytes);
    return pinnedPath;
  }

  private removeUnusedMedia(agentId: string, mediaInUse: Iterable<string>): void {
    const mediaDir = this.getMediaDir(agentId);
    const named = new Set<string>();
    for (const source of mediaInUse) {
      const name = pinnedFileNameOf(source);
      if (name !== null) named.add(name);
    }
    let entries: string[];
    try {
      entries = fs.readdirSync(mediaDir);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') this.warnUnusedMedia(mediaDir, error);
      return;
    }
    for (const entry of entries) {
      if (named.has(entry)) continue;
      try {
        fs.rmSync(path.join(mediaDir, entry), { force: true });
      } catch (error) {
        this.warnUnusedMedia(path.join(mediaDir, entry), error);
      }
    }
  }

  private warnUnusedMedia(target: string, error: unknown): void {
    const reason = error instanceof Error ? error.message : String(error);
    console.warn(`Could not remove unused pinned media '${target}'; the next snapshot write retries: ${reason}`);
  }

  private getPath(agentId: string): string {
    if (!this.agentRootSubdir) {
      return path.join(this.baseDir, WORKING_CONTEXT_SNAPSHOT_FILE_NAME);
    }
    return path.join(this.baseDir, this.agentRootSubdir, agentId, WORKING_CONTEXT_SNAPSHOT_FILE_NAME);
  }

  /** The media folder lies beside the snapshot file, in the run's working-context folder. */
  private getMediaDir(agentId: string): string {
    return path.join(path.dirname(this.getPath(agentId)), WORKING_CONTEXT_MEDIA_FOLDER_NAME);
  }
}
