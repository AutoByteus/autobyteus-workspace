import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import axios from 'axios';
import { fixturePng } from '../../../helpers/fixture-png.js';
import { LLMModel } from '../../../../src/llm/models.js';
import { anthropicSupportedModelDefinitions } from '../../../../src/llm/anthropic-supported-model-definitions.js';
import { Message, MessageRole } from '../../../../src/llm/utils/messages.js';
import {
  INLINE_MEDIA_MAX_BYTES,
  sanitizeMediaInputMessages,
} from '../../../../src/llm/utils/media-input-sanitizer.js';

const ALL = {
  multimodalCapabilities: { image: 'supported', audio: 'supported', video: 'supported' },
  imageSendLimits: null,
} as const;
const INVALID_IMAGE = 'The image input was invalid or empty and was omitted from this request.';
const MiB = 1024 * 1024;
const GIF_1PX = 'R0lGODlhAQABAIAAAO/v7////yH5BAAHAP8ALAAAAAABAAEAAAICRAEAOw==';

describe('media input sanitizer: inline size cap (AC-011)', () => {
  let dir: string;
  beforeEach(async () => { dir = await fs.mkdtemp(path.join(os.tmpdir(), 'media-sanitizer-')); });
  afterEach(async () => { vi.restoreAllMocks(); await fs.rm(dir, { recursive: true, force: true }); });

  const sparse = async (name: string, bytes: number): Promise<string> => {
    const file = path.join(dir, name);
    await fs.writeFile(file, '');
    await fs.truncate(file, bytes);
    return file;
  };
  const sanitize = (message: Message) => sanitizeMediaInputMessages([message], ALL);

  it('caps inline media at 25 MiB', () => {
    expect(INLINE_MEDIA_MAX_BYTES).toBe(25 * MiB);
  });

  it('keeps a local video at exactly 25 MiB and omits one byte more with a size warning', async () => {
    const atLimit = await sparse('exact.mp4', 25 * MiB);
    const over = await sparse('over.mp4', 25 * MiB + 1);
    const result = await sanitize(new Message(MessageRole.USER, { content: 'see', video_urls: [atLimit, over] }));
    expect(result.outboundMessages[0]!.video_urls).toEqual([atLimit]);
    expect(result.diagnostics).toEqual([
      'The video file is larger than 25 MB and was not sent inline; the agent can open it from its path.',
    ]);
    expect(result.outboundMessages[0]!.content).toBe('see');
  });

  it('applies the cap to local audio and to local images, and never reads an oversized image', async () => {
    const readFile = vi.spyOn(fs, 'readFile');
    const audio = await sparse('talk.mp3', 26 * MiB);
    const image = await sparse('photo.png', 26 * MiB);
    const result = await sanitize(new Message(MessageRole.USER, { content: '', audio_urls: [audio], image_urls: [image] }));
    expect(result.outboundMessages[0]!.audio_urls).toEqual([]);
    expect(result.outboundMessages[0]!.image_urls).toEqual([]);
    expect(result.diagnostics).toEqual([
      'The image file is larger than 25 MB and was not sent inline; the agent can open it from its path.',
      'The audio file is larger than 25 MB and was not sent inline; the agent can open it from its path.',
    ]);
    expect(readFile).not.toHaveBeenCalled();
  });

  it('leaves non-local sources untouched: URLs, data URIs and raw base64 are not sized or read here', async () => {
    const url = 'https://example.com/clip.mp4';
    const dataUri = `data:video/mp4;base64,${Buffer.alloc(30 * MiB, 1).toString('base64').slice(0, 64)}`;
    const result = await sanitize(new Message(MessageRole.USER, { content: '', video_urls: [url, dataUri], image_urls: [GIF_1PX] }));
    expect(result.outboundMessages[0]!.video_urls).toEqual([url, dataUri]);
    expect(result.outboundMessages[0]!.image_urls).toEqual([GIF_1PX]);
    expect(result.diagnostics).toEqual([]);
  });

  it('keeps media at or below the cap exactly as before, and a missing path falls through to the existing handling', async () => {
    const small = await sparse('small.mp4', 1 * MiB);
    const png = path.join(dir, 'ok.png');
    await fs.writeFile(png, Buffer.from(GIF_1PX, 'base64'));
    const missing = path.join(dir, 'missing.png');
    const result = await sanitize(new Message(MessageRole.USER, { content: '', video_urls: [small], image_urls: [png, missing] }));
    expect(result.outboundMessages[0]!.video_urls).toEqual([small]);
    expect(result.outboundMessages[0]!.image_urls).toEqual([png]);
    expect(result.diagnostics).toEqual([INVALID_IMAGE]);
  });

  it('does not size media a model cannot take (the unsupported diagnostic is the only one)', async () => {
    const over = await sparse('over.mp4', 26 * MiB);
    const result = await sanitizeMediaInputMessages(
      [new Message(MessageRole.USER, { content: '', video_urls: [over] })],
      { ...ALL, multimodalCapabilities: { ...ALL.multimodalCapabilities, video: 'unsupported' } },
    );
    expect(result.diagnostics).toEqual([
      'The selected model does not support video input; the video was omitted from this request.',
    ]);
  });
});

const sonnetRow = anthropicSupportedModelDefinitions.find((row) => row.value === 'claude-sonnet-5-5')!;
const sonnet = new LLMModel({ ...sonnetRow, multimodalCapabilities: sonnetRow.staticMetadata.multimodalCapabilities });

it('prepares every oversized image in a many-image Claude history (AC-001)', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'many-images-'));
  try {
    const file = path.join(dir, 'wide.png');
    await fs.writeFile(file, fixturePng(3001, 100));
    const messages = Array.from({ length: 31 }, (_, i) =>
      new Message(MessageRole.USER, { content: String(i), image_urls: [i % 6 === 0 ? file : GIF_1PX] }));
    const result = await sanitizeMediaInputMessages(messages, sonnet);
    expect(result.diagnostics).toEqual([]);
    const images = result.outboundMessages.flatMap((message) => message.image_urls);
    expect(images).toHaveLength(31);
    images.forEach((source, i) => {
      if (i % 6 === 0) {
        expect(source).toMatch(/^data:image\/png;base64,/);
        const png = Buffer.from(source.split(',')[1]!, 'base64');
        expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([2576, 86]);
      } else {
        expect(source).toBe(`data:image/gif;base64,${GIF_1PX}`);
      }
    });
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

// A synthetic 3 x 2 white JPEG.
const jpeg = Buffer.from('/9j/4AAQSkZJRgABAQAAAQABAAD/2wCEAAEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAf/AABEIAAIAAwMBEQACEQEDEQH/xABKAAEAAAAAAAAAAAAAAAAAAAAKAQEAAAAAAAAAAAAAAAAAAAAAEAEAAAAAAAAAAAAAAAAAAAAAEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIRAxEAPwB/AP/Z', 'base64');

it('labels files, downloads and data URIs by their bytes, leaving other models unchanged (AC-009/012)', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'mislabel-'));
  const png = fixturePng(6, 8);
  const get = vi.spyOn(axios, 'get').mockResolvedValue({ data: png });
  try {
    const files = [path.join(dir, 'a.png'), path.join(dir, 'b.jpg')];
    await fs.writeFile(files[0]!, jpeg);
    await fs.writeFile(files[1]!, png);
    const source = [...files, 'https://example.org/a.jpg', `data:image/jpeg;base64,${png.toString('base64')}`];
    const message = new Message(MessageRole.USER, { image_urls: source });
    const result = await sanitizeMediaInputMessages([message], sonnet);
    const pngUri = `data:image/png;base64,${png.toString('base64')}`;
    expect(result.outboundMessages[0]!.image_urls).toEqual([
      `data:image/jpeg;base64,${jpeg.toString('base64')}`, pngUri, pngUri, pngUri,
    ]);
    expect(get).toHaveBeenCalledTimes(1);
    expect((await sanitizeMediaInputMessages([message], ALL)).outboundMessages[0]!.image_urls).toEqual(source);
  } finally {
    get.mockRestore();
    await fs.rm(dir, { recursive: true, force: true });
  }
});

it('omits only unreadable or oversized undecodable images, retaining damaged within-limit data (AC-008/013)', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'invalid-'));
  try {
    const html = path.join(dir, 'download.jpg');
    await fs.writeFile(html, '<html>Not found</html>');
    const damaged = jpeg.subarray(0, -20).toString('base64');
    const broken = fixturePng(3100, 10).subarray(0, 33).toString('base64');
    for (const invalid of [html, broken]) {
      const message = new Message(MessageRole.USER, { content: 'See.', image_urls: [invalid, damaged] });
      const result = await sanitizeMediaInputMessages([message], sonnet);
      expect(result.diagnostics).toEqual([INVALID_IMAGE]);
      expect(result.outboundMessages[0]).toMatchObject({
        content: 'See.', image_urls: [`data:image/jpeg;base64,${damaged}`],
      });
    }
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});
