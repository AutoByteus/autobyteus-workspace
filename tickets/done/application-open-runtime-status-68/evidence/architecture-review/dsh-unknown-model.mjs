// Architecture review round 4: what the published DeepSeek Harness answers to `session/set_config_option` with a model it does not offer.
// No account, no key: an empty home, a placeholder key as in the product's own model discovery, and a provider on this computer that counts requests.
// Usage: node dsh-unknown-model.mjs <dsh program> <empty home> <empty workspace>
import { spawn } from 'node:child_process'; import http from 'node:http'; import readline from 'node:readline';
const [bin, home, cwd] = process.argv.slice(2); const asked = [];
const provider = http.createServer((q, r) => { let b = ''; q.on('data', (d) => { b += d; }); q.on('end', () => { let model = null; try { model = JSON.parse(b).model ?? null; } catch {} asked.push({ path: q.url, model }); r.writeHead(404, { 'content-type': 'application/json' }).end('{"type":"error","error":{"type":"not_found_error","message":"model not found"}}'); }); });
await new Promise((r) => provider.listen(0, '127.0.0.1', r));
const child = spawn(bin, ['--profile', 'acp'], { cwd, env: { PATH: process.env.PATH, HOME: home, DSH_HOME: `${home}/dsh`, DEEPSEEK_BASE_URL: `http://127.0.0.1:${provider.address().port}/anthropic`, DEEPSEEK_API_KEY: 'autobyteus-model-discovery' }, stdio: ['pipe', 'pipe', 'inherit'] });
const waiting = new Map(); let next = 1;
readline.createInterface({ input: child.stdout }).on('line', (l) => { let m; try { m = JSON.parse(l); } catch { return; } if (m.id !== undefined && !m.method) waiting.get(m.id)?.(m); });
const ask = (method, params) => new Promise((r) => { const id = next++; waiting.set(id, r); child.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', id, method, params })}\n`); setTimeout(() => r({ timeout: true }), 40_000).unref(); });
const init = await ask('initialize', { protocolVersion: 1, clientCapabilities: {}, clientInfo: { name: 'probe', version: '1' } });
console.log('version', JSON.stringify(init.result?.agentInfo ?? init));
const opened = await ask('session/new', { cwd, mcpServers: [] }); const sessionId = opened.result?.sessionId;
const model = opened.result?.configOptions?.find((o) => o.id === 'model');
console.log('current', model?.currentValue, 'offered', JSON.stringify(model?.options ?? opened).slice(0, 600));
const answer = await ask('session/set_config_option', { sessionId, configId: 'model', value: JSON.stringify(['deepseek-official', 'deepseek-gone-1']) });
console.log('answer to a model that is not offered', JSON.stringify(answer.error ?? answer.result?.configOptions?.find((o) => o.id === 'model')?.currentValue ?? answer));
console.log('models asked of the provider', JSON.stringify(asked)); child.kill('SIGKILL'); process.exit();
