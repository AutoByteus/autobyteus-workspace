import { createJimp } from '@jimp/core';
import jpeg from '@jimp/js-jpeg';
import png from '@jimp/js-png';
import gif from '@jimp/js-gif';
import webp from '@jimp/wasm-webp';
import * as resize from '@jimp/plugin-resize';
import { imageSize } from 'image-size';
import crypto from 'node:crypto';
import fs from 'node:fs';
const Jimp = createJimp({ formats: [jpeg, png, gif, webp], plugins: [resize.methods] });
const out = process.argv[2]; fs.mkdirSync(out, { recursive: true });
const sha = (b) => crypto.createHash('sha256').update(b).digest('hex').slice(0, 16);
function lcg(seed) { let s = seed >>> 0; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }
function bitmap(w, h, kind) {
  const r = lcg(7); const data = Buffer.alloc(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4;
    if (kind === 'noise') { data[i] = r() * 256; data[i + 1] = r() * 256; data[i + 2] = r() * 256; }
    else if (kind === 'screen') { const band = Math.floor(y / 40) % 3; const t = (x % 97 < 3 && y % 40 < 20) ? 20 : 240 - band * 15; data[i] = t; data[i + 1] = t; data[i + 2] = t + 10; }
    else { data[i] = (x * 255 / w + r() * 30) & 255; data[i + 1] = (y * 255 / h + r() * 30) & 255; data[i + 2] = ((x + y) * 128 / (w + h) + r() * 30) & 255; }
    data[i + 3] = 255;
  }
  return new Jimp({ width: w, height: h, data });
}
const MAX = 2576, MAXB64 = 5 * 1024 * 1024;
async function reduce(buf) {
  const dim = imageSize(buf); const mime = { jpg: 'image/jpeg', png: 'image/png', gif: 'image/gif', webp: 'image/webp' }[dim.type];
  const t0 = performance.now();
  const img = await Jimp.fromBuffer(buf);
  const t1 = performance.now();
  const long = Math.max(img.width, img.height); const f = Math.min(1, MAX / long);
  const w = Math.max(1, Math.round(img.width * f)), h = Math.max(1, Math.round(img.height * f));
  if (f < 1) img.resize({ w, h });
  const t2 = performance.now();
  let outMime = mime === 'image/png' ? 'image/png' : 'image/jpeg';
  let enc = outMime === 'image/png' ? await img.getBuffer('image/png') : await img.getBuffer('image/jpeg', { quality: 90 });
  if (Math.ceil(enc.length / 3) * 4 > MAXB64) { outMime = 'image/jpeg'; enc = await img.getBuffer('image/jpeg', { quality: 90 }); }
  const t3 = performance.now();
  return { inDim: `${dim.width}x${dim.height} ${dim.type}`, inBytes: buf.length, outDim: `${img.width}x${img.height}`, outMime, outBytes: enc.length, sha: sha(enc), ms: { decode: Math.round(t1 - t0), resize: Math.round(t2 - t1), encode: Math.round(t3 - t2) } };
}
const cases = [
  ['photo-4032x3024.jpg', () => bitmap(4032, 3024, 'photo').getBuffer('image/jpeg', { quality: 92 })],
  ['photo-3024x4032.jpg', () => bitmap(3024, 4032, 'photo').getBuffer('image/jpeg', { quality: 92 })],
  ['screen-1440x3200.png', () => bitmap(1440, 3200, 'screen').getBuffer('image/png')],
  ['noise-3000x3000.png', () => bitmap(3000, 3000, 'noise').getBuffer('image/png')],
  ['noise-2000x2000.png', () => bitmap(2000, 2000, 'noise').getBuffer('image/png')],
  ['photo-4000x3000.webp', () => bitmap(4000, 3000, 'photo').getBuffer('image/webp', { quality: 90 })],
  ['photo-3500x2000.gif', () => bitmap(3500, 2000, 'screen').getBuffer('image/gif')],
];
const results = [];
for (const [name, make] of cases) {
  const p = `${out}/${name}`;
  if (!fs.existsSync(p)) fs.writeFileSync(p, await make());
  const buf = fs.readFileSync(p);
  const a = await reduce(buf); const b = await reduce(buf);
  results.push({ name, ...a, sameInProcess: a.sha === b.sha, ms2: b.ms, rssMB: Math.round(process.memoryUsage().rss / 1e6) });
}
console.log(JSON.stringify(results, null, 1));
