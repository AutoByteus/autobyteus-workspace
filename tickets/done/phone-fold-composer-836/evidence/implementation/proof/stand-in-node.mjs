// phone-fold-composer-836 implementation proof (design step 7b/7c): a local stand-in for a node, for the device walks.
// Kept with the ticket as evidence tooling (not a test suite, not product code).
//
// - DEMO_PORT: the production phone build with its sample world in the page (`build:mobile-web --demo`), at `/` and at
//   `/mobile/` (the path a phone app opens on a node). Runs, New run, Files, application settings and the node desktop
//   come from that sample world, so every keyboard-taking phone screen is there without a real node or a provider.
// - PAIRING_PORT: the node's own phone build (`build:mobile-web`, base `/mobile/`), which with no saved session shows the
//   pairing screen and its paste field (UC-011).
// - BASE_VIEWPORT_PORT: the same demo build with only its viewport line put back to Nuxt's default
//   (`width=device-width, initial-scale=1`, what the base build carries, without `interactive-widget=resizes-content`):
//   the A/B of the keyboard setting with nothing else different (IMP-06, the founder's question).
// All answer `GET /rest/remote-access/status` as a node with Phone Access on, so the Android app's "Type an address"
// check passes. The demo build's own route is `/`, so its `/mobile` and `/mobile/` (what a phone app opens on a node)
// redirect there. Loopback only (the emulator reaches it through `adb reverse`).
//
//   node stand-in-node.mjs <dist-mobile-demo/public> <dist-mobile/public> [DEMO_PORT=8836] [PAIRING_PORT=8837] [BASE_VIEWPORT_PORT=8838]
import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';

const [demoRoot, pairingRoot, demoPort = '8836', pairingPort = '8837', baseViewportPort = '8838'] = process.argv.slice(2);
const DEFAULT_VIEWPORT = 'width=device-width, initial-scale=1';
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.webp': 'image/webp', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.woff': 'font/woff',
  '.ttf': 'font/ttf', '.wasm': 'application/wasm', '.txt': 'text/plain; charset=utf-8',
};
const STATUS = JSON.stringify({ phoneAccessEnabled: true, pairingAvailable: true, serverName: 'Fold 836 stand-in', nodeId: 'fold-836' });

const serve = (root, { demo = false, baseViewport = false } = {}) => http.createServer(async (request, response) => {
  const url = new URL(request.url ?? '/', 'http://127.0.0.1');
  if (url.pathname === '/rest/remote-access/status') {
    response.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' });
    response.end(STATUS);
    return;
  }
  if (demo && (url.pathname === '/mobile' || url.pathname === '/mobile/')) {
    response.writeHead(302, { location: '/', 'cache-control': 'no-store' });
    response.end();
    return;
  }
  // Both builds' files sit at their folder's root; a phone app opens `<node>/mobile/`, and the node build's own assets are
  // under `/mobile/_nuxt/`.
  const relative = decodeURIComponent(url.pathname).replace(/^\/mobile(\/|$)/, '/');
  const absoluteRoot = path.resolve(root);
  const candidate = path.join(absoluteRoot, relative.replace(/^\/+/, ''));
  let file = null;
  try { if (candidate.startsWith(absoluteRoot) && (await stat(candidate)).isFile()) file = candidate; } catch { /* not a file */ }
  file ??= path.join(absoluteRoot, relative === '/' ? 'index.html' : '200.html');
  try {
    let body = await readFile(file);
    if (baseViewport && file.endsWith('.html')) {
      body = Buffer.from(body.toString('utf8').replace(/<meta name="viewport" content="[^"]*">/, `<meta name="viewport" content="${DEFAULT_VIEWPORT}">`));
    }
    response.writeHead(200, { 'content-type': MIME[path.extname(file).toLowerCase()] ?? 'application/octet-stream', 'cache-control': 'no-store' });
    response.end(body);
  } catch {
    response.writeHead(404);
    response.end();
  }
});

serve(demoRoot, { demo: true }).listen(Number(demoPort), '127.0.0.1', () => console.log(`demo build: http://127.0.0.1:${demoPort}/ (and /mobile/)`));
serve(demoRoot, { demo: true, baseViewport: true }).listen(Number(baseViewportPort), '127.0.0.1', () => console.log(`demo build, base viewport: http://127.0.0.1:${baseViewportPort}/ (and /mobile/)`));
serve(pairingRoot).listen(Number(pairingPort), '127.0.0.1', () => console.log(`node phone build (pairing): http://127.0.0.1:${pairingPort}/mobile/`));
