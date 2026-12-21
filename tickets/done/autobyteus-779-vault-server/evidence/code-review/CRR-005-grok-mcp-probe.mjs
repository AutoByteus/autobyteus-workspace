// Probe: does Grok send _x.ai/mcp/server_status for an HTTP MCP server after session/new? No prompt, dummy key.
import http from 'node:http';
import { spawn } from 'node:child_process';
const toolsCalled = [];
const mcp = http.createServer((req, res) => {
  if (req.method !== 'POST') { res.writeHead(405).end(); return; }
  let body = ''; req.on('data', (c) => body += c); req.on('end', () => {
    const msg = JSON.parse(body || '{}');
    toolsCalled.push(msg.method);
    if (msg.id === undefined) { res.writeHead(202).end(); return; }
    const result = msg.method === 'initialize'
      ? { protocolVersion: msg.params?.protocolVersion ?? '2025-03-26', capabilities: { tools: {} }, serverInfo: { name: 'probe', version: '0.0.1' } }
      : msg.method === 'tools/list'
        ? { tools: [{ name: 'echo', description: 'echo', inputSchema: { type: 'object', properties: { message: { type: 'string' } } } }] }
        : {};
    res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify({ jsonrpc: '2.0', id: msg.id, result }));
  });
});
await new Promise((r) => mcp.listen(0, '127.0.0.1', r));
const port = mcp.address().port;
const run = (label, url) => new Promise((resolve) => {
  const child = spawn('grok', ['agent', '--no-leader', 'stdio'], { env: {
    PATH: process.env.PATH, HOME: '/tmp/cr779f/home', TMPDIR: '/tmp/cr779f/',
    XAI_API_KEY: 'synthetic-not-a-key', GROK_XAI_API_BASE_URL: 'http://127.0.0.1:9/v1',
    GROK_SUBAGENTS: '0', GROK_WORKFLOWS: '0', GROK_ASK_USER_QUESTION: '0', GROK_FOLDER_TRUST: '0' } });
  let buf = '';
  const send = (m) => child.stdin.write(JSON.stringify(m) + '\n');
  child.stdout.on('data', (d) => {
    buf += d; let i;
    while ((i = buf.indexOf('\n')) >= 0) {
      const line = buf.slice(0, i); buf = buf.slice(i + 1);
      let m; try { m = JSON.parse(line); } catch { continue; }
      if (m.method) {
        const p = { ...(m.params ?? {}) }; delete p.sessionId;
        console.log(label, 'in', m.method, /mcp/i.test(m.method) ? JSON.stringify(p).slice(0, 300) : '');
        if (m.id !== undefined) send({ jsonrpc: '2.0', id: m.id, result: {} });
      } else console.log(label, 'in response', m.id, m.error ? JSON.stringify(m.error).slice(0, 200) : '');
      if (m.id === 1 && !m.method) send({ jsonrpc: '2.0', id: 2, method: 'session/new', params: { cwd: '/tmp/cr779f/ws',
        mcpServers: [{ type: 'http', name: 'autobyteus_probe_tools', url, headers: [] }], _meta: { yoloMode: true, rules: 'probe' } } });
    }
  });
  child.stderr.on('data', () => {});
  send({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: 1,
    clientCapabilities: { fs: { readTextFile: false, writeTextFile: false }, terminal: false }, clientInfo: { name: 'cr-probe', version: '0.0.1' } } });
  setTimeout(() => { child.kill(); resolve(); }, 25_000);
});
await run('reachable', `http://127.0.0.1:${port}/mcp`);
console.log('mcp server saw:', JSON.stringify(toolsCalled));
await run('unreachable', 'http://127.0.0.1:9/mcp');
mcp.close();
