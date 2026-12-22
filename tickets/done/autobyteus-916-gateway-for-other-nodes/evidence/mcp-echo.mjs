// Test-only stdio MCP server with one tool.
import readline from 'node:readline';
const who = process.argv[2] ?? 'A';
const send = (m) => process.stdout.write(JSON.stringify(m) + '\n');
readline.createInterface({ input: process.stdin }).on('line', (line) => {
  let m; try { m = JSON.parse(line); } catch { return; }
  if (m.id === undefined) return;
  const ok = (result) => send({ jsonrpc: '2.0', id: m.id, result });
  if (m.method === 'initialize') return ok({ protocolVersion: m.params.protocolVersion, capabilities: { tools: {} }, serverInfo: { name: 'poc', version: '1' } });
  if (m.method === 'tools/list') return ok({ tools: [{ name: 'poc_echo', description: 'echo', inputSchema: { type: 'object', properties: { text: { type: 'string', description: 't' } }, required: ['text'] } }] });
  if (m.method === 'tools/call') return ok({ content: [{ type: 'text', text: `from ${who} pid ${process.pid}: ${m.params.arguments.text}` }] });
  ok({});
});
