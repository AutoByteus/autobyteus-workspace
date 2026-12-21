// P-3: does one conversation of Antigravity / Grok continue when its account changes: sign-in -> API key -> sign-in, and
// key -> sign-in? Real command lines, one short message each. Grok runs as the product runs it (`agent --no-leader stdio`, ACP)
// with xAI's key. The Gemini test key has no quota (429 for six models, 2026-12-21), so for Antigravity the relay answers
// itself and shows what it was sent; Google's own answer to such a conversation on a key stays unproven. The key comes from the test vault and stays in
// this process: the command line gets a made-up pass for a local relay, as in the product. Prints no key.
// Run (real HOME for the sign-in): env -i PATH="$PATH" HOME="$HOME" USER="$USER" LOGNAME="$USER" TMPDIR="$TMPDIR"
//   AUTOBYTEUS_TEST_VAULT=<address> TS_DIST=<autobyteus-ts/dist> node account-switch-same-conversation-probe.mjs agy|grok <model> [prefer-key]
// Without `prefer-key` a signed-in Grok never uses the key (nothing goes through the relay), as in the product today.
import http from 'node:http'; import { spawn } from 'node:child_process'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import readline from 'node:readline';
const [cli, model] = process.argv.slice(2);
const { resolveProviderApiKeyResolver } = await import(path.join(process.env.TS_DIST, 'secrets/provider-api-key-resolver.js'));
const [provider, field, upstream] = cli === 'agy' ? ['GEMINI', 'geminiAiStudioApiKey', 'https://generativelanguage.googleapis.com'] : ['GROK', 'apiKey', 'https://api.x.ai'];
const key = (await resolveProviderApiKeyResolver().resolve(provider, field)).revealToTrustedConsumer();
const word = 'pelican-42', pass = 'rp_probe-pass', seen = [];
const relay = http.createServer(async (q, r) => {
  const body = []; for await (const c of q) body.push(c);
  const given = q.headers['x-goog-api-key'] ?? q.headers.authorization?.replace(/^Bearer /, '');
  if (given !== pass) { seen.push(`${q.url} NO PASS`); return r.writeHead(403).end('{}'); }
  const sent = Buffer.concat(body).toString();
  if (cli === 'agy') {
    seen.push(`${q.url.split('?')[0]} has the word: ${sent.includes(word)}; thought signatures: ${(sent.match(/"thoughtSignature"/g) ?? []).length}; turns: ${JSON.parse(sent).contents?.length}`);
    r.writeHead(200, { 'content-type': 'text/event-stream' });
    return r.end(`data: ${JSON.stringify({ candidates: [{ content: { role: 'model', parts: [{ text: `local answer ${sent.includes(word) ? word : ''}` }] }, finishReason: 'STOP' }], usageMetadata: { promptTokenCount: 1, candidatesTokenCount: 1, totalTokenCount: 2 } })}\n\n`);
  }
  const auth = { authorization: `Bearer ${key}` };
  const up = await fetch(upstream + q.url, { method: q.method, headers: { 'content-type': 'application/json', ...auth }, body: q.method === 'POST' ? Buffer.concat(body) : undefined });
  const answer = Buffer.from(await up.arrayBuffer());
  seen.push(`${q.method} ${q.url.split('?')[0]} ${up.status} encrypted reasoning: ${(sent.match(/"encrypted_content"/g) ?? []).length}${up.ok ? '' : ` ${answer.toString().replaceAll(key, '[KEY]').replace(/\s+/g, ' ').slice(0, 260)}`}`);
  r.writeHead(up.status, { 'content-type': up.headers.get('content-type') ?? 'application/json' }).end(answer);
});
await new Promise((a) => relay.listen(0, '127.0.0.1', a));
const address = `http://127.0.0.1:${relay.address().port}`;
const work = fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()), 'ab888-switch-'));
const { AUTOBYTEUS_TEST_VAULT: _v, TS_DIST: _d, ...own } = process.env;
const env = { 'sign-in': own, 'api-key': cli === 'agy' ? { ...own, GEMINI_API_KEY: pass, GOOGLE_GEMINI_BASE_URL: address } : { ...own, XAI_API_KEY: pass, GROK_XAI_API_BASE_URL: `${address}/v1`,
  ...(process.argv[4] === 'prefer-key' ? { GROK_CONFIG: JSON.stringify({ auth: { preferred_method: 'api_key' } }) } : {}) } };
const grok = async (account, text, id) => {
  const c = spawn('grok', ['agent', '--no-leader', 'stdio'], { cwd: work, env: { ...env[account], GROK_FOLDER_TRUST: '0', GROK_SUBAGENTS: '0' }, stdio: ['pipe', 'pipe', 'pipe'] });
  let n = 0, o = '', e = ''; const waiting = new Map(); c.stderr.on('data', (d) => e += d);
  readline.createInterface({ input: c.stdout }).on('line', (line) => { let m; try { m = JSON.parse(line); } catch { return; }
    if (m.id !== undefined && !m.method) { waiting.get(m.id)?.(m); return; }
    if (m.method === 'session/update' && m.params.update.sessionUpdate === 'agent_message_chunk') o += m.params.update.content.text ?? '';
    else if (m.id !== undefined) c.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', id: m.id, error: { code: -32601, message: 'no' } })}\n`); });
  const ask = (method, params) => new Promise((ok, no) => { const i = ++n; waiting.set(i, (m) => m.error ? no(new Error(`${method}: ${JSON.stringify(m.error)}`)) : ok(m.result));
    setTimeout(() => no(new Error(`${method}: timeout`)), 45000).unref(); c.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', id: i, method, params })}\n`); });
  try {
    await ask('initialize', { protocolVersion: 1, clientCapabilities: {}, clientInfo: { name: 'ab888', version: '0' } });
    const session = id ? (await ask('session/load', { sessionId: id, cwd: work, mcpServers: [] }), id) : (await ask('session/new', { cwd: work, mcpServers: [] })).sessionId;
    await ask('session/set_model', { sessionId: session, modelId: model }).catch((x) => { e += x.message; });
    o = ''; await ask('session/prompt', { sessionId: session, prompt: [{ type: 'text', text }] });
    return { code: 0, o, e, id: session };
  } catch (error) { return { code: 1, o, e: error.message, id: id ?? null }; } finally { c.kill(); }
};
const run = (account, text, id) => cli === 'grok' ? grok(account, text, id) : new Promise((done) => {
  const args = ['-p', text, ...(account === 'api-key' ? ['--settings', JSON.stringify({ modelProvider: 'gemini' })] : []), '--output-format', 'stream-json', ...(id ? ['--conversation', id] : ['--new-project']), '--model', model];
  const c = spawn(cli, args, { cwd: work, env: env[account], stdio: ['ignore', 'pipe', 'pipe'] }); let o = '', e = '';
  const t = setTimeout(() => c.kill('SIGKILL'), 40000);
  c.stdout.on('data', (d) => o += d); c.stderr.on('data', (d) => e += d);
  c.on('close', (code) => { clearTimeout(t); done({ code, o, e, id: /"(?:conversation_id|session_id|sessionId)":\s*"([^"]+)"/.exec(o)?.[1] ?? null }); });
});
const ids = new Set();
const step = async (name, account, text, id) => {
  const r = await run(account, text, id); if (r.id) ids.add(r.id);
  console.log(`\n${name} [${account}] exit ${r.code}; same conversation: ${id ? r.id === id : 'new'}; knows the word: ${id ? r.o.includes(word) : '-'}`);
  if (r.code !== 0 || (id && !r.o.includes(word))) console.log(`${r.o.slice(-500)}\n${r.e.slice(-300)}`.replaceAll(key, '[KEY]'));
  console.log('  through the key:', JSON.stringify([...new Set(seen.splice(0))]));
  return r.id;
};
const remember = `Remember this word: ${word}. Think briefly, then answer only OK.`, ask = 'Which word did I ask you to remember? Answer with the word only.';
try {
  const a = await step('1 start', 'sign-in', remember);
  if (a) { await step('2 continue', 'api-key', ask, a); await step('3 back', 'sign-in', ask, a); }
  const b = await step('4 start', 'api-key', remember);
  if (b) await step('5 continue', 'sign-in', ask, b);
} finally { relay.close(); fs.rmSync(work, { recursive: true, force: true }); console.log('\nconversations made:', [...ids].join(' '), '| folder:', work); }
