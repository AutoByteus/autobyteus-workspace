// autobyteus-781 PROBE-01 (throwaway, investigation only): can a phone WebView run an AutoByteus application page the
// way the node serves it — a sandboxed iframe (opaque origin) under the node's own origin, a postMessage handshake with
// the phone page, fetch and WebSocket to its page path — and which ways of proving the caller survive the sandbox?
//
// It mimics the node's rules for application pages (Origin: null admitted only on page paths, CORS grant "null",
// `Content-Security-Policy: sandbox …` on page responses) and compares three ways the page's requests could carry the
// phone's authority:
//   A. a capability in the page path (the token segment), which needs no browser feature;
//   B. cookies set by the phone page (SameSite=Lax, SameSite=None;Secure, no SameSite), HttpOnly;
//   C. an Authorization header — the desktop attaches it in Electron; a phone WebView has no such hook, so the frame
//      sends none (shown as "authorization header seen").
// No AutoByteus code, no credential, no user data. Usage: node webview-app-frame-probe.mjs <port> <results.jsonl>
import http from 'node:http'
import crypto from 'node:crypto'
import fs from 'node:fs'

const port = Number(process.argv[2] || 4781)
const resultsFile = process.argv[3] || 'probe-results.jsonl'
const TOKEN = crypto.randomBytes(32).toString('base64url') // stands in for a phone-bound page token
const PAGE_BASE = `/rest/application-pages/demo/${TOKEN}`
const WS_BASE = `/ws/application-pages/demo/${TOKEN}`
const SANDBOX = 'allow-scripts allow-forms allow-modals'

const cookiesOf = (req) => Object.fromEntries(String(req.headers.cookie || '').split(';').map((p) => p.trim()).filter(Boolean)
  .map((p) => [p.split('=')[0], 'present']))

const phonePage = `<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1">
<title>781 probe</title><style>body{font:14px -apple-system,system-ui;margin:0}#log{padding:8px;white-space:pre-wrap}
iframe{width:100%;height:320px;border:0;border-top:2px solid #1e3a8a}</style></head><body>
<div id="log">phone page loaded; userAgent: ${'${navigator.userAgent}'}</div>
<script>
const log = (s) => { document.getElementById('log').textContent += '\\n' + s }
log('UA: ' + navigator.userAgent)
const report = (r) => fetch('/probe/report', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(r) })
fetch('/probe/set-cookies', { method: 'POST' }).then(() => {
  const f = document.createElement('iframe')
  f.setAttribute('sandbox', '${SANDBOX}')
  f.src = '${PAGE_BASE}/assets/index.html?hostOrigin=' + encodeURIComponent(location.origin)
  window.addEventListener('message', (e) => {
    if (e.source !== f.contentWindow) return
    const m = e.data || {}
    if (m.type === 'ready') { log('ready from origin=' + e.origin); f.contentWindow.postMessage({ type: 'bootstrap', backendBaseUrl: location.origin + '${PAGE_BASE}/backend', wsUrl: location.origin.replace(/^http/, 'ws') + '${WS_BASE}/backend/notifications' }, '*') }
    if (m.type === 'results') { const r = { ...m.results, messageOrigin: e.origin, parentUA: navigator.userAgent }; log(JSON.stringify(r, null, 1)); report(r) }
  })
  document.body.appendChild(f)
})
</script></body></html>`

const framePage = `<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"></head>
<body style="font:13px system-ui"><b>application page (sandboxed)</b><div id="o"></div><script>
const out = (s) => { document.getElementById('o').textContent += s + ' | ' }
const results = { frameOrigin: String(self.origin), innerWidth: innerWidth }
try { localStorage.getItem('x'); results.localStorage = 'readable' } catch (e) { results.localStorage = 'blocked: ' + e.name }
try { results.documentCookie = document.cookie } catch (e) { results.documentCookie = 'blocked: ' + e.name }
window.addEventListener('message', async (e) => {
  if (!e.data || e.data.type !== 'bootstrap') return
  results.bootstrapFrom = e.origin
  const b = e.data
  try { const r = await fetch(b.backendBaseUrl + '/queries/ping', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' }); results.fetchStatus = r.status; results.fetchSeen = await r.json() } catch (err) { results.fetchError = String(err) }
  try { const r = await fetch(b.backendBaseUrl + '/queries/ping', { method: 'POST', credentials: 'include', headers: { 'content-type': 'application/json' }, body: '{}' }); results.fetchIncludeStatus = r.status; results.fetchIncludeSeen = await r.json() } catch (err) { results.fetchIncludeError = String(err) }
  try { const r = await fetch(b.backendBaseUrl.replace('${TOKEN}', 'wrong-token') + '/queries/ping', { method: 'POST', body: '{}' }); results.wrongTokenStatus = r.status } catch (err) { results.wrongTokenError = String(err) }
  await new Promise((resolve) => {
    let done = false; const finish = (v) => { if (!done) { done = true; results.websocket = v; resolve() } }
    try { const ws = new WebSocket(b.wsUrl); ws.onopen = () => ws.send('hello'); ws.onmessage = (m) => { finish(JSON.parse(m.data)); ws.close() }; ws.onerror = () => finish('error'); setTimeout(() => finish('timeout'), 5000) } catch (err) { finish('throw ' + err) }
  })
  out(JSON.stringify(results)); parent.postMessage({ type: 'results', results }, '*')
})
parent.postMessage({ type: 'ready' }, '*')
</script></body></html>`

const pageHeaders = { 'content-security-policy': `sandbox ${SANDBOX}`, 'access-control-allow-origin': 'null', 'cache-control': 'no-store' }

const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x')
  const origin = req.headers.origin
  if (req.method === 'OPTIONS') {
    res.writeHead(204, { 'access-control-allow-origin': 'null', 'access-control-allow-methods': 'GET,POST', 'access-control-allow-headers': 'content-type', 'access-control-allow-credentials': 'true' }); return res.end()
  }
  if (url.pathname === '/mobile') { res.writeHead(200, { 'content-type': 'text/html' }); return res.end(phonePage) }
  if (url.pathname === '/probe/set-cookies') {
    res.writeHead(204, { 'set-cookie': ['c_lax=1; Path=/; HttpOnly; SameSite=Lax', 'c_none=1; Path=/; HttpOnly; SameSite=None; Secure', 'c_default=1; Path=/; HttpOnly'] }); return res.end()
  }
  if (url.pathname === '/probe/report') {
    let body = ''; req.on('data', (c) => { body += c }); req.on('end', () => { fs.appendFileSync(resultsFile, JSON.stringify({ at: new Date().toISOString(), ...JSON.parse(body) }) + '\n'); res.writeHead(204); res.end() }); return
  }
  if (url.pathname.startsWith('/rest/application-pages/demo/')) {
    const token = url.pathname.split('/')[4]
    if (token !== TOKEN) { res.writeHead(404, pageHeaders); return res.end('{"code":"APPLICATION_PAGE_NOT_FOUND"}') }
    if (url.pathname.endsWith('/assets/index.html')) { res.writeHead(200, { ...pageHeaders, 'content-type': 'text/html' }); return res.end(framePage) }
    if (url.pathname.endsWith('/backend/queries/ping')) {
      const seen = { origin: origin ?? '(none)', pathCapability: 'valid', cookies: cookiesOf(req), authorizationHeader: req.headers.authorization ? 'present' : 'absent' }
      res.writeHead(200, { ...pageHeaders, 'access-control-allow-credentials': 'true', 'content-type': 'application/json' }); return res.end(JSON.stringify(seen))
    }
  }
  res.writeHead(404); res.end()
})

// Minimal RFC 6455 handshake and one text frame each way (enough for the probe).
server.on('upgrade', (req, socket) => {
  const url = new URL(req.url, 'http://x')
  if (url.pathname !== `${WS_BASE}/backend/notifications`) { socket.end('HTTP/1.1 404 Not Found\r\n\r\n'); return }
  const accept = crypto.createHash('sha1').update(req.headers['sec-websocket-key'] + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64')
  socket.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${accept}\r\n\r\n`)
  const seen = { origin: req.headers.origin ?? '(none)', pathCapability: 'valid', cookies: cookiesOf(req), authorizationHeader: req.headers.authorization ? 'present' : 'absent' }
  socket.once('data', () => {
    const payload = Buffer.from(JSON.stringify(seen))
    socket.write(Buffer.concat([Buffer.from([0x81, payload.length < 126 ? payload.length : 126]), payload.length < 126 ? Buffer.alloc(0) : Buffer.from([payload.length >> 8, payload.length & 255]), payload]))
  })
  socket.on('error', () => {})
})

server.listen(port, '0.0.0.0', () => console.log(`probe listening on ${port}`))
