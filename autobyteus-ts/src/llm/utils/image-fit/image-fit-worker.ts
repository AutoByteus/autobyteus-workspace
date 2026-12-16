import { parentPort } from 'node:worker_threads';
import { createJimp } from '@jimp/core';
import jpeg from '@jimp/js-jpeg';
import png from '@jimp/js-png';
import gif from '@jimp/js-gif';
import webp from '@jimp/wasm-webp';
import { methods as resize } from '@jimp/plugin-resize';
import type { ImageSendLimits } from './image-send-limits.js';

export type FitJob = ImageSendLimits & { bytes: Uint8Array };
export type FitResult =
  | { ok: true; mimeType: 'image/png' | 'image/jpeg'; base64: string }
  | { ok: false; reason: string };

const Jimp = createJimp({ formats: [jpeg, png, gif, webp], plugins: [resize] });

async function reduce({ bytes, maxLongEdgePx, maxBase64Bytes }: FitJob): Promise<FitResult> {
  // fromBuffer auto-orients and reads just the first frame. Do not copy EXIF to the output.
  const original = await Jimp.fromBuffer(Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength));
  const { width, height } = original;
  let scale = Math.min(1, maxLongEdgePx / Math.max(width, height));
  const byteCap = Math.floor(maxBase64Bytes / 4) * 3;

  for (let attempt = 0; attempt < 6; attempt++) {
    // Always resample from the decoded original, never from an earlier attempt.
    const image = scale === 1 ? original : original.clone().resize({
      w: Math.max(1, Math.round(width * scale)),
      h: Math.max(1, Math.round(height * scale)),
    });
    if (attempt === 0 && original.mime === 'image/png') {
      const encoded = await image.getBuffer('image/png');
      if (encoded.length <= byteCap) {
        return { ok: true, mimeType: 'image/png', base64: encoded.toString('base64') };
      }
    }

    image.background = 0xffffffff; // composite transparent pixels over white for JPEG
    const encoded = await image.getBuffer('image/jpeg', { quality: 85 });
    if (encoded.length <= byteCap) {
      return { ok: true, mimeType: 'image/jpeg', base64: encoded.toString('base64') };
    }
    scale *= Math.sqrt(byteCap / encoded.length) * 0.95;
  }
  return { ok: false, reason: 'Image exceeds the byte limit after reduction.' };
}

const port = parentPort!;
port.on('message', async (job: FitJob) => {
  let result: FitResult;
  try {
    result = await reduce(job);
  } catch {
    result = { ok: false, reason: 'Could not decode or reduce the image.' };
  }
  port.postMessage(result);
});
