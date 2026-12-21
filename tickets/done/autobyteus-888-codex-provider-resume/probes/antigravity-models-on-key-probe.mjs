// P-2: the models Antigravity offers on an API key, and whether it starts with a model name of its sign-in list.
// Temporary HOME, a made-up key, a local recorder in place of Google. No real key, no sign-in, no call to a provider.
// Run: node antigravity-models-on-key-probe.mjs
import http from 'node:http'; import { spawn } from 'node:child_process'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
const seen = [];
const server = http.createServer((q, r) => { q.resume(); q.on('end', () => {
  seen.push(`${q.method} ${q.url.split('?')[0]}`);
  if (q.url.includes(':streamGenerateContent')) { r.writeHead(200, { 'content-type': 'text/event-stream' });
    return r.end(`data: ${JSON.stringify({ candidates: [{ content: { role: 'model', parts: [{ text: 'ok' }] }, finishReason: 'STOP' }], usageMetadata: { promptTokenCount: 1, candidatesTokenCount: 1, totalTokenCount: 2 } })}\n\n`); }
  r.writeHead(200, { 'content-type': 'application/json' }).end('{}'); }); });
await new Promise((a) => server.listen(0, '127.0.0.1', a));
const home = fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()), 'ab888-agy-')), work = path.join(home, 'work'); fs.mkdirSync(work);
const env = { PATH: process.env.PATH, HOME: home, TMPDIR: process.env.TMPDIR, LANG: 'en_US.UTF-8', AGY_CLI_DISABLE_AUTO_UPDATE: '1', GEMINI_API_KEY: 'made-up', GOOGLE_GEMINI_BASE_URL: `http://127.0.0.1:${server.address().port}` };
const settings = ['--settings', JSON.stringify({ modelProvider: 'gemini' })];
const agy = (args, ms = 40000) => new Promise((done) => { const c = spawn('agy', args, { cwd: work, env, stdio: ['ignore', 'pipe', 'pipe'] }); let o = ''; const t = setTimeout(() => c.kill('SIGKILL'), ms);
  c.stdout.on('data', (d) => o += d); c.stderr.on('data', (d) => o += d); c.on('close', (code) => { clearTimeout(t); done(`exit ${code}\n${o}`); }); });
try {
  console.log('== models on a key\n' + (await agy([...settings, 'models'])).slice(0, 1500), seen.splice(0));
  for (const model of process.argv.slice(2)) console.log(`== start with ${model}\n` + (await agy(['-p', 'hello', ...settings, '--output-format', 'stream-json', '--new-project', '--model', model])).slice(-700), [...new Set(seen.splice(0))]);
} finally { server.close(); fs.rmSync(home, { recursive: true, force: true }); }
