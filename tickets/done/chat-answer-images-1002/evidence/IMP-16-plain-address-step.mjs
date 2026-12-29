// Is a picture of a plain address (no object URL) of its full height in the step that puts it in, when the node answers
// `Cache-Control: no-cache` as GET /rest/node-files/content does? Chromium (Google Chrome) and WebKit, no interception.
// usage: node <this file> <repository root>
import http from 'node:http'; import path from 'node:path'; import { createRequire } from 'node:module';
const require = createRequire(path.join(process.argv[2], 'autobyteus-web/package.json'));
const pw = require('playwright-core'); const sharp = require('sharp');
const base = sharp({ create: { width: 900, height: 600, channels: 3, background: '#4466aa' } });
const files = { png: ['image/png', await base.clone().png().toBuffer()], jpg: ['image/jpeg', await base.clone().jpeg().toBuffer()], gif: ['image/gif', await base.clone().gif().toBuffer()], webp: ['image/webp', await base.clone().webp().toBuffer()],
  svg: ['image/svg+xml', Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="900" height="600"><rect width="900" height="600" fill="#4466aa"/></svg>')] };
let requests = [];
const server = http.createServer((request, response) => {
  const url = new URL(request.url, 'http://x'); const file = files[url.searchParams.get('path')];
  if (!file) { response.setHeader('content-type', 'text/html'); response.end('<!doctype html><style>img{max-width:100%;height:auto}</style><div id=c></div>'); return; }
  requests.push(url.searchParams.get('path')); setTimeout(() => { response.writeHead(200, { 'content-type': file[0], 'content-length': file[1].length, 'cache-control': 'no-cache', 'last-modified': 'Mon, 28 Dec 2026 10:00:00 GMT' }); response.end(file[1]); }, 200);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
for (const [name, launch] of [['chromium', () => pw.chromium.launch({ headless: true, channel: 'chrome', args: ['--use-mock-keychain', '--password-store=basic'] })], ['webkit', () => pw.webkit.launch({ headless: true })]]) {
  const browser = await launch(); const page = await browser.newPage({ viewport: { width: 390, height: 844 } }); requests = [];
  await page.goto(`http://127.0.0.1:${server.address().port}/`); await page.waitForTimeout(1500); // the document's own load is over
  const result = await page.evaluate(async (names) => {
    const c = document.getElementById('c'); const out = {}; const held = [];
    for (const n of names) {
      const address = `/content?path=${n}`; const image = new Image(); held.push(image);
      await new Promise((r) => { image.onload = r; image.src = address; });
      await new Promise((r) => setTimeout(r, 300)); out[n] = [];
      for (let i = 0; i < 4; i += 1) { c.innerHTML = '<img>'; const img = c.firstChild; img.src = address; out[n].push(Math.round(img.getBoundingClientRect().height)); await new Promise((r) => setTimeout(r, i === 2 ? 3000 : 150)); }
    }
    globalThis.held = held; return out;
  }, Object.keys(files));
  console.log(name, browser.version(), JSON.stringify(result), 'requests', JSON.stringify(requests)); await browser.close();
}
server.close();
