import https from 'node:https'; import { createHash, X509Certificate } from 'node:crypto'; import { readdirSync } from 'node:fs';
import { Agent, buildConnector, fetch as uf } from 'undici';
import { Client, StreamableHTTPClientTransport } from '@modelcontextprotocol/client';
const { selfSignedCertificate } = await import('./cert/self-signed-certificate.js');
class OtherNodeAnsweredError extends Error {}
const fp = pem => createHash('sha256').update(new X509Certificate(pem).raw).digest('base64url');
const pinned = f => { const connect = buildConnector({ rejectUnauthorized: false, maxCachedSessions: 0 });
  const d = new Agent({ connect: (o, cb) => connect(o, (e, s) => { if (e) return cb(e, null); const raw = s.getPeerCertificate?.()?.raw;
    if (raw && createHash('sha256').update(raw).digest('base64url') === f) return cb(null, s); s.destroy(); cb(new OtherNodeAnsweredError('Another computer answered'), null); }) });
  return { fetch: (u, i) => uf(u, { ...i, dispatcher: d }), close: () => d.close(), d }; };
const serve = (pem, port, st) => new Promise(r => { const s = https.createServer({ key: pem, cert: pem, minVersion: 'TLSv1.3' }, (q, p) => { st.n++; st.auth ||= q.headers.authorization; st.urls.push(q.method + ' ' + q.url);
  if (q.method === 'GET') { p.writeHead(200, { 'content-type': 'text/event-stream' }); p.write(': hi\n\n'); return; }
  let b = ''; q.on('data', c => b += c); q.on('end', () => { if (!b) return p.writeHead(200).end(); const m = JSON.parse(b); if (m.id === undefined) return p.writeHead(202).end();
    const result = m.method === 'initialize' ? { protocolVersion: m.params.protocolVersion, capabilities: { tools: {} }, serverInfo: { name: 'x', version: '1' } } : { content: [{ type: 'text', text: 'ok' }] };
    p.writeHead(200, { 'content-type': 'application/json' }); p.end(JSON.stringify({ jsonrpc: '2.0', id: m.id, result })); }); });
  s.listen(port, '127.0.0.1', () => r(s)); });
const chain = e => { const a = []; for (let x = e; x; x = x.cause) a.push(`${x.constructor.name}: ${x.message}`); return a.join(' <- '); };
const st = () => ({ n: 0, auth: null, urls: [] }); const A = selfSignedCertificate(), B = selfSignedCertificate();
const open = async (port, f) => { const p = pinned(f); const t = new StreamableHTTPClientTransport(new URL(`https://127.0.0.1:${port}/mcp/gateway#cert-sha256=${f}`), { requestInit: { headers: { Authorization: 'Bearer T' } }, fetch: p.fetch }); const c = new Client({ name: 'a', version: '1' }); return { p, t, c }; };
const timed = async (n, w) => { const t0 = Date.now(); const r = await Promise.race([w().then(() => 'done', e => 'ERR ' + chain(e)), new Promise(r => setTimeout(() => r('HANGS >5s'), 5000))]); console.log(n, r, Date.now() - t0, 'ms'); };
{ const s1 = st(); const s = await serve(A, 0, s1); const port = s.address().port;
  for (const order of ['design/poc order: session, transport, dispatcher', 'dispatcher first']) { const { p, t, c } = await open(port, fp(A)); await c.connect(t); await c.callTool({ name: 'x', arguments: {} }); await new Promise(r => setTimeout(r, 200));
    const steps = [() => c.close(), () => t.close(), () => p.close()]; if (order.startsWith('disp')) steps.reverse();
    await timed('close, ' + order, async () => { for (const x of steps) await x(); }); await p.d.destroy(); }
  console.log(s1.n, s1.urls.slice(0, 4), 'auth arrived', !!s1.auth);
  const w = await open(port, fp(B)); const n = s1.n; try { await w.c.connect(w.t); } catch (e) { console.log('wrong cert connect:', chain(e), '| requests', s1.n - n); } await timed('close after refusal', async () => { await w.t.close(); await w.p.close(); });
  // another node takes the address in an open session
  const m = await open(port, fp(A)); m.t.onerror = () => {}; await m.c.connect(m.t); await m.c.callTool({ name: 'x', arguments: {} }); s.closeAllConnections(); await new Promise(r => s.close(r)); await new Promise(r => setTimeout(r, 300)); const s2 = st(); const o = await serve(B, port, s2);
  try { await m.c.callTool({ name: 'x', arguments: {} }); } catch (e) { console.log('mid-session other cert, tool call:', chain(e), '| requests', s2.n); } await m.t.close(); await m.p.d.destroy(); o.closeAllConnections(); o.close(); }
