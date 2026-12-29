// A picture is loaded first, then put in, and the feed's place is corrected in the same step. Measures where the reader's
// line stands on the screen in every frame, in Chromium and WebKit. `mode: 'none'` puts the src in with no correction.
// Run from the repository root: node <this file>
import http from 'node:http';
import zlib from 'node:zlib';
import { randomBytes } from 'node:crypto';
import { createRequire } from 'node:module';
const require = createRequire(process.cwd() + '/autobyteus-web/package.json');
const pw = require('playwright-core');
const png = (w, h) => {
  const chunk = (t, d) => { const b = Buffer.concat([Buffer.from(t, 'ascii'), d]); const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const c = Buffer.alloc(4); c.writeUInt32BE(zlib.crc32(b) >>> 0); return Buffer.concat([l, b, c]); };
  const hd = Buffer.alloc(13); hd.writeUInt32BE(w, 0); hd.writeUInt32BE(h, 4); hd[8] = 8; hd[9] = 2;
  const raw = randomBytes(h * (1 + w * 3)); for (let y = 0; y < h; y += 1) raw[y * (1 + w * 3)] = 0;
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', hd), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
};
const big = png(900, 600);
const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="900" height="600"><rect width="900" height="600" fill="#46a"/></svg>');
const asked = [];
const server = http.createServer((q, r) => {
  if (q.url.startsWith('/p')) { asked.push(q.url); r.setHeader('content-type', q.url.includes('svg') ? 'image/svg+xml' : 'image/png'); r.setHeader('cache-control', 'no-cache'); r.setHeader('etag', '"1"'); r.end(q.url.includes('svg') ? svg : big); return; }
  r.setHeader('content-type', 'text/html'); r.end('<!doctype html><style>*{margin:0}p{padding:8px 0}img{max-width:100%;height:auto;display:block}</style><div id=f style="height:600px;overflow-y:auto"><div id=c></div></div>');
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const url = `http://127.0.0.1:${server.address().port}`;
for (const engine of ['chromium', 'webkit']) {
  const b = engine === 'chromium' ? await pw.chromium.launch({ channel: 'chrome' }) : await pw.webkit.launch();
  for (const kind of ['blob', 'address']) for (const reader of ['at the latest', 'scrolled up, pictures above', 'pictures below']) for (const mode of ['none', 'keep']) {
    const p = await b.newPage({ viewport: { width: 390, height: 844 } }); await p.goto(url); asked.length = 0;
    const out = await p.evaluate(async ({ kind, reader, mode }) => {
      const f = document.getElementById('f'), c = document.getElementById('c'); const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const pics = '<p><img alt="One"></p><p>between</p><p><img alt="Two"></p><p>between</p><p><img alt="Three"></p>';
      c.innerHTML = reader === 'pictures below' ? '<p>text</p>'.repeat(40) + pics : '<p>head</p>' + pics + Array.from({ length: 40 }, (_, i) => `<p>line ${i}</p>`).join('');
      const near = () => f.scrollHeight - f.scrollTop - f.clientHeight <= 40;
      f.scrollTop = f.scrollHeight; let following = true;
      f.addEventListener('scroll', () => { following = near(); }); // the feed's rule on the base
      await wait(80);
      if (reader !== 'at the latest') { f.scrollTop = reader === 'pictures below' ? 100 : f.scrollTop - 500; await wait(80); }
      const mid = f.getBoundingClientRect().top + 300; const line = [...c.querySelectorAll('p')].find((x) => x.getBoundingClientRect().top >= mid);
      const start = line.getBoundingClientRect().top; let worst = 0, sampling = true;
      (function frame() { worst = Math.max(worst, Math.abs(line.getBoundingClientRect().top - start)); if (sampling) requestAnimationFrame(frame); })();
      const synchronous = [];
      const keep = (img, change) => {
        const top = f.getBoundingClientRect().top;
        if (!near() && img.getBoundingClientRect().top >= top) { change(); return; }
        const before = c.getBoundingClientRect().bottom; change(); const moved = c.getBoundingClientRect().bottom - before; if (moved) f.scrollTop += moved;
      };
      let i = 0; const held = [];
      for (const img of c.querySelectorAll('img')) {
        i += 1; const source = `/p${i}${i === 3 ? '.svg' : ''}`;
        const src = kind === 'blob' ? URL.createObjectURL(await (await fetch(source)).blob()) : source;
        const loaded = new Image(); held.push(loaded); await new Promise((r, j) => { loaded.onload = r; loaded.onerror = j; loaded.src = src; });
        const change = () => { img.src = src; };
        if (mode === 'keep') { keep(img, change); } else change();
        synchronous.push(Math.round(img.getBoundingClientRect().height)); await wait(150);
      }
      sampling = false;
      return { lineMoved: Math.round(line.getBoundingClientRect().top - start), worstFrame: Math.round(worst), fromBottom: Math.round(f.scrollHeight - f.scrollTop - f.clientHeight), following, heightInSameStep: synchronous.join('/') };
    }, { kind, reader, mode });
    console.log(engine.padEnd(9), kind.padEnd(8), reader.padEnd(28), mode.padEnd(5), JSON.stringify(out), kind === 'address' ? `reads ${asked.length}` : '');
    await p.close();
  }
  await b.close();
}
server.close();
