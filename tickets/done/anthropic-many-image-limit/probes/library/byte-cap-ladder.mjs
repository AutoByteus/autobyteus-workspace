import { createJimp } from '@jimp/core';
import jpeg from '@jimp/js-jpeg'; import png from '@jimp/js-png';
import * as resize from '@jimp/plugin-resize';
import fs from 'node:fs'; import crypto from 'node:crypto';
const Jimp = createJimp({ formats: [jpeg, png], plugins: [resize.methods] });
const CAP_RAW = Math.floor(5 * 1024 * 1024 / 4) * 3; // 3,932,160
for (const name of ['noise-3000x3000.png', 'noise-2000x2000.png', 'photo-4032x3024.jpg']) {
  const t0 = performance.now(); const src = await Jimp.fromBuffer(fs.readFileSync(`/tmp/ab127/libimgs/${name}`));
  let f = Math.min(1, 2576 / Math.max(src.width, src.height)); const steps = [];
  for (let i = 0; i < 8; i++) {
    const w = Math.max(1, Math.round(src.width * f)), h = Math.max(1, Math.round(src.height * f));
    const img = src.clone(); if (w !== src.width) img.resize({ w, h });
    const out = await img.getBuffer('image/jpeg', { quality: 85 });
    steps.push(`${w}x${h}:${out.length}`);
    if (out.length <= CAP_RAW) { console.log(name, steps.join(' -> '), 'ms', Math.round(performance.now() - t0), crypto.createHash('sha256').update(out).digest('hex').slice(0, 12)); break; }
    f = f * Math.sqrt(CAP_RAW / out.length) * 0.95;
  }
}
