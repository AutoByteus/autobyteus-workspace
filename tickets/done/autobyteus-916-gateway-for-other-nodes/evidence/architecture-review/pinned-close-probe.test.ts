import net from 'node:net'; import tls from 'node:tls'; import https from 'node:https'; import { execFileSync } from 'node:child_process'; import { mkdtempSync, readFileSync } from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { X509Certificate } from 'node:crypto';
import { it, expect } from 'vitest';
import { HttpManagedMcpServer } from '../../../../src/tools/mcp/server/http-managed-mcp-server.js';
import { StreamableHttpMcpServerConfig } from '../../../../src/tools/mcp/types.js';
import { certificateFingerprint } from '../../../../src/node-certificate/certificate-fingerprint.js';
import { pinnedFetchFor } from '../../../../src/tools/mcp/server/pinned-fetch.js';
const d = mkdtempSync(path.join(os.tmpdir(), 'c-'));
execFileSync('openssl', ['req','-x509','-newkey','ec','-pkeyopt','ec_paramgen_curve:prime256v1','-nodes','-days','2','-subj','/CN=t','-keyout',d+'/k','-out',d+'/c'],{stdio:'ignore'});
const key = readFileSync(d+'/k'), cert = readFileSync(d+'/c'); const fp = certificateFingerprint(new X509Certificate(cert).raw);
const listen = (s: net.Server) => new Promise<number>((r) => s.listen(0,'127.0.0.1',()=>r((s.address() as net.AddressInfo).port)));
const sleep = (n: number) => new Promise((r) => setTimeout(r, n));
const srv = (port: number) => new HttpManagedMcpServer(new StreamableHttpMcpServerConfig({ server_id:'x', url:`https://127.0.0.1:${port}/mcp#cert-sha256=${fp}`, token:'dummy-token' } as never));
const unhandled: unknown[] = []; process.on('unhandledRejection', (e) => unhandled.push(e));
it('close while TLS never answers', async () => {
  const s = net.createServer(() => {}); const p = await listen(s); const m = srv(p); const c = m.connect().catch((e) => String(e)); await sleep(300);
  const t = Date.now(); await m.close(); console.log('Q1 close ms', Date.now()-t, 'connect ended:', await c, 'after', Date.now()-t);
  s.close();
});
it('right certificate arrives after close: nothing sent', async () => {
  let bytes = 0, up: net.Socket | null = null; const t = tls.createServer({ key, cert }, (k) => { k.on('data', (b) => { bytes += b.length; }); k.on('error', () => {}); }); const tp = await listen(t);
  const gate = net.createServer((k) => { k.pause(); k.on('error', () => {}); setTimeout(() => { up = net.connect(tp,'127.0.0.1'); up.on('error', () => {}); k.pipe(up); up.pipe(k); }, 1000); }); const p = await listen(gate);
  const m = srv(p); const c = m.connect().catch((e) => String(e)); await sleep(300); await m.close(); await c; await sleep(1500); console.log('Q2 application bytes after a late handshake', bytes); expect(bytes).toBe(0);
  gate.close(); t.close();
});
it('call in flight, then close', async () => {
  let hung = 0; const s = https.createServer({ key, cert }, (q, r) => { let b=''; q.on('data',(x)=>b+=x); q.on('end',()=>{ if (q.method==='GET') { r.writeHead(200,{'content-type':'text/event-stream'}); r.write(': hi\n\n'); return; }
    const j = JSON.parse(b||'{}'); if (j.method==='initialize') { r.writeHead(200,{'content-type':'application/json'}); r.end(JSON.stringify({jsonrpc:'2.0',id:j.id,result:{protocolVersion:j.params.protocolVersion,capabilities:{tools:{}},serverInfo:{name:'a',version:'1'}}})); }
    else if (j.method==='tools/call') { hung++; } else { r.writeHead(202); r.end(); } }); });
  const p = await listen(s); const m = srv(p); await m.connect(); const call = m.callTool('x', {}).then(() => 'ok', (e) => String(e)); await sleep(300);
  const t = Date.now(); await m.close(); console.log('Q3 in flight', hung, 'close ms', Date.now()-t, 'call:', await call, 'after', Date.now()-t); s.closeAllConnections(); s.close();
});
it('destroy twice, unused', async () => { const f = pinnedFetchFor(`https://127.0.0.1:1/#cert-sha256=${fp}`)!; await f.close(); console.log('Q4 second', await f.close().then(() => 'ok', String)); await sleep(100); console.log('unhandled', unhandled.length); });
