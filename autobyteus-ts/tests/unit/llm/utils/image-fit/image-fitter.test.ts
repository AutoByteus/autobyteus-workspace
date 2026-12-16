import { Worker } from 'node:worker_threads';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { imageSize } from 'image-size';
import { ImageFitter } from '../../../../../src/llm/utils/image-fit/image-fitter.js';
import { fixturePng } from '../../../../helpers/fixture-png.js';

const limits = { maxLongEdgePx: 2576, maxBase64Bytes: 5 * 1024 * 1024 };
const input = (bytes: Buffer) => ({ base64: bytes.toString('base64'), limits, fileIdentity: null });
const wide = input(fixturePng(8001, 200));

async function fitted(fitter: ImageFitter, source: ReturnType<typeof input>) {
  const result = await fitter.prepare(source);
  if (!result.ok) throw new Error(result.reason);
  const payload = result.dataUri.split(',')[1]!;
  expect(payload.length).toBeLessThanOrEqual(source.limits.maxBase64Bytes);
  return { payload, ...imageSize(Buffer.from(payload, 'base64')) };
}

describe('image fitting for the outbound copy', () => {
  afterEach(() => vi.restoreAllMocks());

  it('keeps bytes at both ceilings, rejects >64 MP and unknown headers without starting pixel work', async () => {
    const fitter = new ImageFitter();
    const post = vi.spyOn(Worker.prototype, 'postMessage');
    const exact = input(fixturePng(2576, 12));
    expect(await fitter.prepare({ ...exact, limits: { ...limits, maxBase64Bytes: exact.base64.length } }))
      .toEqual({ ok: true, dataUri: `data:image/png;base64,${exact.base64}` });
    const huge = fixturePng(1, 1);
    huge.writeUInt32BE(8001, 16);
    huge.writeUInt32BE(8000, 20);
    expect((await fitter.prepare(input(huge))).ok).toBe(false);
    expect((await fitter.prepare(input(Buffer.from('not an image')))).ok).toBe(false);
    expect(post).not.toHaveBeenCalled();
  });

  it('reduces an 8001 px image once across overlapping calls and repeats the bytes on a fresh worker', async () => {
    const post = vi.spyOn(Worker.prototype, 'postMessage');
    const fitter = new ImageFitter();
    const [first, concurrent] = await Promise.all([fitted(fitter, wide), fitted(fitter, wide)]);
    expect(first).toMatchObject({ width: 2576, height: 64, type: 'png' });
    expect(concurrent).toEqual(first);
    expect(await fitted(fitter, wide)).toEqual(first);
    expect(post).toHaveBeenCalledTimes(1);
    expect(await fitted(new ImageFitter(), wide)).toEqual(first);
    expect(post).toHaveBeenCalledTimes(2);
  });

  it('fits a noisy 11.6 MB base64 PNG by changing format, then scales further only if needed', async () => {
    const fitter = new ImageFitter();
    const noise = input(fixturePng(1700, 1700, 'noise'));
    expect(noise.base64.length).toBeGreaterThan(11_500_000);
    const result = await fitted(fitter, noise);
    expect(result).toMatchObject({ width: 1700, height: 1700, type: 'jpg' });
    const tighter = await fitted(fitter, { ...noise, limits: { ...limits, maxBase64Bytes: 1_000_000 } });
    expect(tighter.type).toBe('jpg');
    expect(tighter.width).toBeLessThan(1700);
    expect(tighter.height).toBe(tighter.width);
  }, 30_000);

  it('uses the pre-read file identity and limits, including for cached decode refusals', async () => {
    const fitter = new ImageFitter();
    const post = vi.spyOn(Worker.prototype, 'postMessage');
    const bytes = fixturePng(3001, 9).subarray(0, 33);
    const fileIdentity = { absolutePath: '/images/screen.png', size: bytes.length, mtimeMs: 1 };
    const source = { ...input(bytes), fileIdentity };
    expect((await fitter.prepare(source)).ok).toBe(false);
    expect((await fitter.prepare(source)).ok).toBe(false);
    expect(post).toHaveBeenCalledTimes(1);
    await fitter.prepare({ ...source, fileIdentity: { ...fileIdentity, mtimeMs: 2 } });
    await fitter.prepare({ ...source, limits: { ...limits, maxLongEdgePx: 1024 } });
    expect(post).toHaveBeenCalledTimes(3);
  });

  it('evicts the least recently used copy at 128 MiB, counting refusals too', async () => {
    const fitter = new ImageFitter();
    // Simulate 32 distinct encodings sharing one test string rather than allocating 128 MiB.
    const result = { ok: true, mimeType: 'image/png', base64: 'a'.repeat(4 * 1024 * 1024) };
    const post = vi.spyOn(Worker.prototype, 'postMessage').mockImplementation(function (this: Worker) {
      queueMicrotask(() => this.emit('message', result));
    });
    const file = (id: number) => ({ ...wide, fileIdentity: { absolutePath: '/test.png', size: 100, mtimeMs: id } });
    for (let id = 0; id < 32; id++) await fitter.prepare(file(id));
    await fitter.prepare(file(0)); // refresh entry 0; 1 is now oldest
    expect(post).toHaveBeenCalledTimes(32);
    post.mockImplementationOnce(function (this: Worker) {
      queueMicrotask(() => this.emit('message', { ok: false, reason: 'decode failed' }));
    });
    await fitter.prepare(file(32));
    await fitter.prepare(file(0));
    expect(post).toHaveBeenCalledTimes(33);
    await fitter.prepare(file(1));
    expect(post).toHaveBeenCalledTimes(34);
  });

  it('settles the active and queued requests on worker exit and retries on a new worker', async () => {
    const fitter = new ImageFitter();
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const post = vi.spyOn(Worker.prototype, 'postMessage').mockImplementationOnce(function (this: Worker) {
      void this.terminate();
    });
    const results = await Promise.all([fitter.prepare(wide), fitter.prepare(input(fixturePng(3500, 3)))]);
    expect(results.map((r) => r.ok)).toEqual([false, false]);
    expect(warn).toHaveBeenCalled();
    expect(post).toHaveBeenCalledTimes(1);
    expect(await fitted(fitter, wide)).toMatchObject({ width: 2576 });
    expect(post).toHaveBeenCalledTimes(2);
  });
});
