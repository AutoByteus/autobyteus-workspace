// Probe A-1 (2026-12-20, ASM-002): the installed Antigravity CLI with a pass instead of a key, through a local relay that
// adds the Gemini AI Studio key of the test vault. Temporary HOME, so no sign-in. Prints no key: only paths, statuses, counts.
import http from 'node:http'; import { spawn } from 'node:child_process'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'
const { resolveProviderApiKeyResolver } = await import(new URL('../../../../autobyteus-ts/dist/secrets/provider-api-key-resolver.js', import.meta.url))
const key = (await resolveProviderApiKeyResolver().resolve('GEMINI', 'geminiAiStudioApiKey')).revealToTrustedConsumer()
const pass = 'rp_probe-pass', seen = []
const relay = http.createServer(async (q, r) => {
  const body = []; for await (const c of q) body.push(c)
  if (q.headers['x-goog-api-key'] !== pass) { seen.push([q.url, 'NO PASS']); return r.writeHead(403).end('{}') }
  const url = q.url.replace(/^\/relay\/gemini/, '')
  const up = await fetch('https://generativelanguage.googleapis.com' + url, { method: q.method, headers: { 'content-type': 'application/json', 'x-goog-api-key': key }, body: q.method === 'POST' ? Buffer.concat(body) : undefined })
  seen.push([q.method, url.split('?')[0], up.status]); const text = Buffer.from(await up.arrayBuffer())
  r.writeHead(up.status, { 'content-type': up.headers.get('content-type') ?? 'application/json' }).end(text)
}); await new Promise((a) => relay.listen(0, '127.0.0.1', a))
const home = fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()), 'ab779-agy-')), work = path.join(home, 'work'); fs.mkdirSync(work)
const env = { PATH: process.env.PATH, HOME: home, TMPDIR: process.env.TMPDIR, LANG: 'en_US.UTF-8', GEMINI_API_KEY: pass, GOOGLE_GEMINI_BASE_URL: `http://127.0.0.1:${relay.address().port}/relay/gemini` }
const agy = (args, ms = 45_000) => new Promise((done) => { const c = spawn('agy', args, { cwd: work, env, stdio: ['ignore', 'pipe', 'pipe'] }); let o = '', e = ''; const t = setTimeout(() => c.kill('SIGKILL'), ms)
  c.stdout.on('data', (d) => o += d); c.stderr.on('data', (d) => e += d); c.on('close', (code) => { clearTimeout(t); done({ code, o, e }) }) })
const settings = JSON.stringify({ modelProvider: 'gemini' })
const show = (name, r, n = 900) => console.log(`\n== ${name}: exit ${r.code}\n${(r.o + '\n' + r.e).replaceAll(key, '[KEY]').slice(0, n)}\nrelay: ${JSON.stringify(seen.splice(0))}`)
try {
  if (!process.env.PROBE_MODEL) {
  show('models, without settings', await agy(['models'], 40_000), 400)
  show('models, --settings before', await agy(['--settings', settings, 'models'], 40_000))
  }
  fs.mkdirSync(path.join(home, '.gemini', 'antigravity-cli'), { recursive: true })
  const model = process.env.PROBE_MODEL
  const r = await agy(['-p', 'Run the shell command `printenv GEMINI_API_KEY; echo SUM=$((40+2))` and answer with its exact output.', '--settings', settings, '--dangerously-skip-permissions', '--output-format', 'stream-json', '--new-project', ...(model ? ['--model', model] : [])])
  show(`a run with a tool call (${model ?? 'default model'})`, r, 0); console.log('tool output seen:', /SUM=42/.test(r.o), '| pass, not the key, in the agent\'s shell:', r.o.includes(pass) && !r.o.includes(key))
} finally { relay.close(); fs.rmSync(home, { recursive: true, force: true }) }
