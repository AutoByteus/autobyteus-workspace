import { crc32, deflateSync } from 'node:zlib';

const chunk = (type: string, data: Buffer) => {
  const size = Buffer.alloc(4);
  size.writeUInt32BE(data.length);
  const bytes = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(bytes));
  return Buffer.concat([size, bytes, crc]);
};

/** Real RGB PNG without an encoder dependency. Each row begins with a zero filter byte. */
export function fixturePng(width: number, height: number, fill: number | 'noise' = 0): Buffer {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width);
  header.writeUInt32BE(height, 4);
  header[8] = 8;
  header[9] = 2;
  const stride = 1 + width * 3;
  const rows = Buffer.alloc(stride * height, fill === 'noise' ? 0 : fill);
  if (fill === 'noise') {
    // Deterministic high entropy data for the base64 limit, not a stored large fixture.
    let seed = 7;
    for (let i = 0; i < rows.length; i++) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      rows[i] = seed >>> 24;
    }
  }
  for (let offset = 0; offset < rows.length; offset += stride) rows[offset] = 0;
  return Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(rows)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}
