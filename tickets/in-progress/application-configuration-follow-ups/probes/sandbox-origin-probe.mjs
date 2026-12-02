import http from 'node:http';
import { createRequire } from 'node:module';
const require = createRequire('/home/autobyteus/workspace/autobyteus-workspace/autobyteus-web/package.json');
const { chromium } = require('playwright-core');
const log = [];
const NODE = 47811, HOST = 47812;
const nodeBase = `http://127.0.0.1:${NODE}`;
const appBase = `${nodeBase}/rest/application-bundles/app1/assets/`;
const gw = `${nodeBase}/rest/app-session/TOKEN/backend/`;
const csp = (withConnect) => ["sandbox allow-scripts", "default-src 'none'", `script-src ${appBase}`, `style-src 'unsafe-inline' ${appBase}`,
  withConnect ? `connect-src ${gw} ws://127.0.0.1:${NODE}/ws/app-session/TOKEN/` : "connect-src *"].join('; ');
const appHtml = `<!doctype html><script type="module" src="./app.js"></script>`;
const appJs = `
const out = {};
const tryFetch = async (k,u,o) => { try { const r = await fetch(u,o); out[k] = r.status; } catch(e){ out[k] = 'ERR '+e.message; } };
await tryFetch('gateway', '${gw}graphql', {method:'POST', headers:{'content-type':'application/json'}, body:'{}'});
await tryFetch('graphql', '${nodeBase}/graphql', {method:'POST', headers:{'content-type':'application/json'}, body:'{}'});
try { localStorage.setItem('a','b'); out.localStorage='ok'; } catch(e){ out.localStorage='ERR '+e.name; }
out.origin = self.origin;
await new Promise(res => { try { const ws = new WebSocket('ws://127.0.0.1:${NODE}/ws/app-session/TOKEN/notifications'); ws.onopen=()=>{out.ws='open';res()}; ws.onerror=()=>{out.ws='error';res()}; } catch(e){ out.ws='ERR '+e.message; res(); } setTimeout(res, 1500); });
parent.postMessage({probe: out}, '*');
`;
const mode = process.argv[2];
const nodeSrv = http.createServer((req, res) => {
  log.push({ url: req.url, method: req.method, origin: req.headers.origin ?? '(none)' });
  const cors = { 'access-control-allow-origin': req.headers.origin ?? '*', 'access-control-allow-headers': 'content-type', 'access-control-allow-methods': 'POST,GET' };
  if (req.method === 'OPTIONS') { res.writeHead(204, cors); return res.end(); }
  if (req.url.startsWith('/rest/application-bundles/app1/assets/index.html')) { res.writeHead(200, {'content-type':'text/html', ...(mode==='cspOnly'||mode==='both' ? {'content-security-policy': csp(true)} : {})}); return res.end(appHtml); }
  if (req.url.startsWith('/rest/application-bundles/app1/assets/app.js')) { res.writeHead(200, {'content-type':'text/javascript', ...cors}); return res.end(appJs); }
  res.writeHead(200, {'content-type':'application/json', ...cors}); res.end('{}');
});
nodeSrv.on('upgrade', (req, socket) => { log.push({ url: req.url, upgrade: true, origin: req.headers.origin ?? '(none)' }); socket.destroy(); });
const hostSrv = http.createServer((req, res) => {
  const sandboxAttr = (mode === 'attrOnly' || mode === 'both') ? 'sandbox="allow-scripts"' : '';
  res.writeHead(200, {'content-type':'text/html'});
  res.end(`<!doctype html><iframe ${sandboxAttr} src="${appBase}index.html"></iframe><script>window.addEventListener('message', e => { window.__probe = {data: e.data, origin: e.origin}; });</script>`);
});
await new Promise(r => nodeSrv.listen(NODE, '127.0.0.1', r));
await new Promise(r => hostSrv.listen(HOST, '127.0.0.1', r));
const browser = await chromium.launch({ executablePath: '/usr/bin/chromium', args: ['--no-sandbox'] });
const page = await browser.newPage();
await page.goto(`http://127.0.0.1:${HOST}/`);
await page.waitForFunction(() => window.__probe, null, { timeout: 8000 }).catch(() => {});
const probe = await page.evaluate(() => window.__probe ?? null);
console.log(JSON.stringify({ mode, probe, serverLog: log }, null, 1));
await browser.close(); nodeSrv.close(); hostSrv.close();
