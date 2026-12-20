// usage: node acp-mcp.mjs <grok executable> <cwd> <seconds>   env comes from the caller. No prompt is sent: 0 tokens.
import http from 'node:http'; import { spawn } from 'node:child_process'; import readline from 'node:readline';
const [exe, cwd, secs = '25'] = process.argv.slice(2); const t0 = Date.now(); const log = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(2), ...a);
const show = p => p?.name ? (p.name === 'autobyteus_agent_tools' ? JSON.stringify({ ...p, sessionId: undefined }).slice(0, 400) : '(another server)') : JSON.stringify({ keys: Object.keys(p ?? {}), total: p?.total, connected: p?.connected, mcpToolCount: p?.mcpToolCount, ours: JSON.stringify(p ?? {}).includes('autobyteus_agent_tools') });
const server = http.createServer((req, res) => { let b = ''; const wait = Number(process.env.SLOW ?? 0); req.on('data', d => b += d).on('end', () => {
  let m; try { m = JSON.parse(b); } catch {} log('  MCP', req.method, m?.method ?? '', m?.params?.protocolVersion ?? '');
  if (req.method !== 'POST') { res.writeHead(405).end(); return; }
  if (m.id === undefined) { res.writeHead(202).end(); return; }
  const result = m.method === 'initialize' ? { protocolVersion: m.params.protocolVersion, capabilities: { tools: {} }, serverInfo: { name: 'p', version: '1' } }
    : m.method === 'tools/list' ? { tools: [{ name: 'echo', description: 'echo', inputSchema: { type: 'object', properties: {} } }] } : {};
  setTimeout(() => res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify({ jsonrpc: '2.0', id: m.id, result })), m.method === 'tools/list' ? wait : 0); }); });
await new Promise(r => server.listen(0, '127.0.0.1', r)); const url = process.env.DEAD ? 'http://127.0.0.1:9/mcp' : `http://127.0.0.1:${server.address().port}/mcp`;
const child = spawn(exe, ['agent', '--no-leader', 'stdio'], { cwd, stdio: ['pipe', 'pipe', 'pipe'] });
child.stderr.on('data', d => log('ERR', String(d).length, 'chars')); child.on('exit', c => log('exit', c));
const send = m => child.stdin.write(JSON.stringify({ jsonrpc: '2.0', ...m }) + '\n');
readline.createInterface({ input: child.stdout }).on('line', l => { let m; try { m = JSON.parse(l); } catch { return log('RAW', l.slice(0, 120)); }
  if (m.id === 1 && m.result) { log('initialize', 'agent', JSON.stringify(m.result.agentInfo ?? null), 'caps', JSON.stringify(m.result.agentCapabilities).slice(0, 500), 'auth', JSON.stringify((m.result.authMethods ?? []).map(a => a.id)));
    log('meta', Object.keys(m.result._meta ?? {}).join(','));
    m = { id: 9 }; }
  if (m.id === 9) { log('authenticate', JSON.stringify(m.error ?? 'ok').slice(0, 200));
    send({ id: 2, method: 'session/new', params: { cwd, mcpServers: [{ type: 'http', name: 'autobyteus_agent_tools', url, headers: [] }] } }); return; }
  if (typeof m.id === 'number' && m.id >= 100) { const text = JSON.stringify(m.error ?? m.result); const list = (m.result?.result?.servers ?? m.result?.servers ?? m.result?.mcpServers ?? (Array.isArray(m.result) ? m.result : null));
    const ours = Array.isArray(list) ? list.find(x => (x.name ?? x.serverName) === 'autobyteus_agent_tools') : null;
    log('LIST', m.id, m.error ? 'ERROR ' + text.slice(0, 200) : 'keys ' + Object.keys(m.result ?? {}) + ' ours ' + (ours ? JSON.stringify(ours).slice(0, 700) : 'absent; mentioned=' + text.includes('autobyteus_agent_tools'))); return; }
  if (m.id === 2 && m.result) { const sessionId = m.result.sessionId; let n = 100; const ask = () => send({ id: n++, method: '_x.ai/mcp/list', params: { sessionId } }); ask(); setTimeout(ask, 1000); setTimeout(ask, 4000); setTimeout(ask, 7500); }
  if (m.id === 2) { log('session/new', m.error ? 'ERROR ' + JSON.stringify(m.error).slice(0, 300) : 'ok'); return; }
  if (m.method && m.id !== undefined) { log('REQUEST', m.method); send({ id: m.id, error: { code: -32601, message: 'no' } }); return; }
  if (/mcp/i.test(m.method ?? '')) log(m.method, show(m.params)); else log('.', m.method ?? `reply ${m.id}`, m.params?.update?.sessionUpdate ?? ''); });
send({ id: 1, method: 'initialize', params: { protocolVersion: 1, clientCapabilities: { fs: { readTextFile: false, writeTextFile: false }, terminal: false } } });
setTimeout(() => { child.kill(); server.close(); setTimeout(() => process.exit(0), 300); }, Number(secs) * 1000);
