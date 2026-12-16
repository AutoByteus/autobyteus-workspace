// Synthetic PNG files for the autobyteus-127 probes: no image library, no real content.
// `gradient` compresses well (small files at large dimensions); `noise` does not (large files).
import crypto from 'node:crypto';
import fs from 'node:fs';
import zlib from 'node:zlib';

const chunk = (type: string, data: Buffer): Buffer => {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const typed = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(zlib.crc32(typed) >>> 0);
  return Buffer.concat([length, typed, crc]);
};

export const writeSyntheticPng = (
  file: string,
  width: number,
  height: number,
  kind: 'gradient' | 'noise' = 'gradient',
  seed = 0,
): { file: string; width: number; height: number; bytes: number } => {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header[8] = 8; // bit depth
  header[9] = 2; // RGB
  const rowBytes = width * 3 + 1;
  const raw = Buffer.alloc(rowBytes * height);
  if (kind === 'noise') {
    const noise = crypto.randomBytes(width * 3 * height);
    for (let y = 0; y < height; y += 1) {
      raw[y * rowBytes] = 0;
      noise.copy(raw, y * rowBytes + 1, y * width * 3, (y + 1) * width * 3);
    }
  } else {
    for (let y = 0; y < height; y += 1) {
      raw[y * rowBytes] = 0;
      for (let x = 0; x < width; x += 1) {
        const o = y * rowBytes + 1 + x * 3;
        raw[o] = (x * 255 / width + seed * 37) & 0xff;
        raw[o + 1] = (y * 255 / height) & 0xff;
        raw[o + 2] = (seed * 91) & 0xff;
      }
    }
  }
  const png = Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
  fs.writeFileSync(file, png);
  return { file, width, height, bytes: png.length };
};
