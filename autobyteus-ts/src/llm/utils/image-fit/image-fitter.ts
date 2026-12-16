import { createHash } from 'node:crypto';
import path from 'node:path';
import { Worker } from 'node:worker_threads';
import { imageSize } from 'image-size';
import type { FitJob, FitResult } from './image-fit-worker.js';
import type { ImageSendLimits } from './image-send-limits.js';

export type ImageFileIdentity = { absolutePath: string; size: number; mtimeMs: number };
type PrepareImage = { base64: string; fileIdentity: ImageFileIdentity | null; limits: ImageSendLimits };
type PreparedImage = { ok: true; dataUri: string } | { ok: false; reason: string };
type Pending = { job: FitJob; resolve: (result: FitResult) => void; reject: (error: unknown) => void };

const HEADER_BASE64_LENGTH = 256 * 1024;
const MAX_PIXELS = 64_000_000;
const CACHE_BYTES = 128 * 1024 * 1024;
const IDLE_MS = 60_000;
const mimeTypes = new Map([
  ['jpg', 'image/jpeg'], ['png', 'image/png'], ['gif', 'image/gif'], ['webp', 'image/webp'],
]);

function dimensions(base64: string) {
  try {
    return imageSize(Buffer.from(base64, 'base64'));
  } catch {
    return null;
  }
}

function readHeader(base64: string) {
  // Large metadata (e.g. JPEG APP segments) can push the dimensions past the prefix.
  const header = dimensions(base64.slice(0, HEADER_BASE64_LENGTH));
  return !header && base64.length > HEADER_BASE64_LENGTH ? dimensions(base64) : header;
}

function cacheKey({ fileIdentity, limits, base64 }: PrepareImage): string {
  const identity = fileIdentity
    ? [fileIdentity.absolutePath, fileIdentity.size, fileIdentity.mtimeMs]
    : createHash('sha256').update(base64).digest('hex');
  return JSON.stringify([limits.maxLongEdgePx, limits.maxBase64Bytes, identity]);
}

const prepared = (mimeType: string, base64: string): PreparedImage =>
  ({ ok: true, dataUri: `data:${mimeType};base64,${base64}` });

// Refusals have no payload; charge them too so the LRU stays bounded.
const charge = (result: FitResult): number => result.ok ? result.base64.length : 4096;

/** One process-wide reduction queue shared by agent requests and cached summaries. */
export class ImageFitter {
  private readonly cache = new Map<string, FitResult>();
  private cacheBytes = 0;
  private readonly inFlight = new Map<string, Promise<FitResult>>();
  private worker: Worker | null = null;
  private idleTimer?: NodeJS.Timeout;
  private readonly queue: Pending[] = [];

  async prepare(input: PrepareImage): Promise<PreparedImage> {
    const { base64, limits } = input;
    const header = readHeader(base64);
    const mimeType = header?.type && mimeTypes.get(header.type);
    if (!mimeType || !header.width || !header.height) {
      return { ok: false, reason: 'Unrecognised image header.' };
    }
    if (Math.max(header.width, header.height) <= limits.maxLongEdgePx && base64.length <= limits.maxBase64Bytes) {
      return prepared(mimeType, base64);
    }

    const key = cacheKey(input);
    let result = this.cache.get(key);
    if (result) {
      this.cache.delete(key);
      this.cache.set(key, result);
    } else {
      let pending = this.inFlight.get(key);
      if (!pending) {
        pending = this.reduce(key, input, header.width * header.height).finally(() => this.inFlight.delete(key));
        this.inFlight.set(key, pending);
      }
      result = await pending;
    }
    return result.ok ? prepared(result.mimeType, result.base64) : result;
  }

  private async reduce(key: string, { base64, limits }: PrepareImage, pixels: number): Promise<FitResult> {
    let result: FitResult;
    if (pixels > MAX_PIXELS) {
      result = { ok: false, reason: 'Image exceeds the decode limit.' };
    } else {
      try {
        result = await this.enqueue({ bytes: Buffer.from(base64, 'base64'), ...limits });
      } catch (error) {
        // Unlike a decoder refusal this is transient. Retry the image on the next request.
        console.warn('[media-input] Image worker failed:', error);
        return { ok: false, reason: 'Image worker failed.' };
      }
    }

    this.cache.set(key, result);
    this.cacheBytes += charge(result);
    while (this.cacheBytes > CACHE_BYTES) {
      const oldest = this.cache.keys().next().value!;
      this.cacheBytes -= charge(this.cache.get(oldest)!);
      this.cache.delete(oldest);
    }
    return result;
  }

  private enqueue(job: FitJob): Promise<FitResult> {
    return new Promise((resolve, reject) => {
      clearTimeout(this.idleTimer);
      const worker = this.worker ??= this.startWorker();
      this.queue.push({ job, resolve, reject });
      if (this.queue.length === 1) {
        worker.ref();
        this.dispatch(worker);
      }
    });
  }

  // The head is the only job sent to the worker. A reply always settles that job.
  private dispatch(worker: Worker): void {
    const { job } = this.queue[0];
    try {
      worker.postMessage(job);
    } catch (error) {
      this.fail(worker, error);
    }
  }

  private startWorker(): Worker {
    const ext = path.extname(new URL(import.meta.url).pathname);
    const worker = new Worker(new URL(`./image-fit-worker${ext}`, import.meta.url));
    worker.on('error', (error) => this.fail(worker, error));
    worker.on('exit', (code) => this.fail(worker, new Error(`Image worker exited (${code}).`)));
    worker.on('message', (result: FitResult) => {
      if (worker !== this.worker) return;
      this.queue.shift()!.resolve(result);
      if (this.queue.length) {
        this.dispatch(worker);
      } else {
        worker.unref();
        this.idleTimer = setTimeout(() => {
          this.worker = null;
          void worker.terminate();
        }, IDLE_MS).unref();
      }
    });
    return worker;
  }

  private fail(worker: Worker, error: unknown): void {
    if (worker !== this.worker) return; // stopped for idleness, or already handled the error
    clearTimeout(this.idleTimer);
    this.worker = null;
    void worker.terminate();
    for (const pending of this.queue.splice(0)) pending.reject(error);
  }
}

export const imageFitter = new ImageFitter();
