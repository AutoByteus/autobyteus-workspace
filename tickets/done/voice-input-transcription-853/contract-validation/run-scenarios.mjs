// Walks the data contract's flows (autobyteus-853 data-contract.md §8) with the real voice runtime 0.3.2 and a real
// third-party endpoint. Throwaway validation code. Usage:
//   node run-scenarios.mjs <probe dir> <lan ip> [<autobyteus-ts dist dir for the test vault>]
// The probe dir holds runtime/ (prepared 0.3.2) and models/whisper-small-mlx. Audio is synthesized with macOS `say`.
import { spawn, execFileSync } from 'node:child_process'
import fs from 'node:fs'
import net from 'node:net'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { checkEndpointUrl, checkReadiness, transcribe, TranscriptionError } from './voice-input-provider-client.mjs'

const [probe, lanIp, tsDist] = process.argv.slice(2)
const here = path.dirname(fileURLToPath(import.meta.url))
const audio = path.join(probe, 'audio'); fs.mkdirSync(audio, { recursive: true })
const serverTmp = path.join(probe, 'server-tmp'); fs.mkdirSync(serverTmp, { recursive: true })
const results = []
const record = (id, flow, pass, observed) => { results.push({ id, flow, pass, observed }); console.log(`${pass ? 'PASS' : 'FAIL'} ${id} ${flow}: ${JSON.stringify(observed)}`) }
const attempt = async (call) => { try { return { result: await call() } } catch (error) { return { error: error instanceof TranscriptionError ? { cause: error.cause, message: error.message } : { message: String(error) } } } }

// ------------------------------------------------------------------------------------------------- synthesized audio

const synth = (name, voice, text, rate) => {
  const file = path.join(audio, `${name}.wav`)
  if (!fs.existsSync(file)) {
    const aiff = path.join(audio, `${name}.aiff`)
    execFileSync('say', ['-v', voice, '-o', aiff, text])
    execFileSync('afconvert', ['-f', 'WAVE', '-d', `LEI16@${rate}`, '-c', '1', aiff, file])
    fs.rmSync(aiff)
  }
  return fs.readFileSync(file)
}
const pcmWav = (seconds, rate, sample) => {
  const samples = new Int16Array(seconds * rate).map((_, i) => sample(i))
  const header = Buffer.alloc(44)
  header.write('RIFF', 0); header.writeUInt32LE(36 + samples.byteLength, 4); header.write('WAVE', 8); header.write('fmt ', 12)
  header.writeUInt32LE(16, 16); header.writeUInt16LE(1, 20); header.writeUInt16LE(1, 22); header.writeUInt32LE(rate, 24)
  header.writeUInt32LE(rate * 2, 28); header.writeUInt16LE(2, 32); header.writeUInt16LE(16, 34); header.write('data', 36); header.writeUInt32LE(samples.byteLength, 40)
  return Buffer.concat([header, Buffer.from(samples.buffer)])
}
const EN = 'Please schedule the design review for Thursday afternoon.'
const ZH = '请帮我安排星期四下午的设计评审。'
const en16 = synth('en16', 'Samantha', EN, 16000)
const en48 = synth('en48', 'Samantha', EN, 48000)
const zh16 = synth('zh16', 'Eddy (Chinese (China mainland))', ZH, 16000)
const silence = pcmWav(2, 16000, () => 0)
const LONG = Array.from({ length: 70 }, (_, i) => `Item ${i + 1}. ${EN} The budget report is due on Friday.`).join(' ')
const long48 = synth('long48', 'Samantha', LONG, 48000)
const oversized = pcmWav(14 * 60, 16000, (i) => Math.round(3000 * Math.sin(i / 7)))

// ------------------------------------------------------------------------------------------------- the server (C-2)

const python = path.join(probe, 'runtime/.venv/bin/python')
const startServer = (host, port, apiKey) => new Promise((resolve, reject) => {
  const env = { PATH: '/usr/bin:/bin', HOME: path.join(probe, 'home'), TMPDIR: serverTmp, LANG: 'en_US.UTF-8', ...(apiKey ? { AUTOBYTEUS_TRANSCRIPTION_API_KEY: apiKey } : {}) }
  const child = spawn(python, [path.join(here, 'serve_http.py'), '--runtime', path.join(probe, 'runtime'), '--backend', 'mlx',
    '--model-path', path.join(probe, 'models/whisper-small-mlx'), '--host', host, '--port', String(port)], { env, stdio: ['pipe', 'pipe', 'pipe'] })
  const stderrLines = []
  child.stderr.on('data', (chunk) => stderrLines.push(...chunk.toString().split('\n').filter(Boolean)))
  child.stdout.once('data', (chunk) => {
    const line = JSON.parse(chunk.toString().split('\n')[0])
    line.type === 'listening' ? resolve({ child, port: line.port, stderrLines }) : reject(new Error(chunk.toString()))
  })
  child.once('exit', (code) => reject(new Error(`server exited ${code}: ${stderrLines.slice(-3).join(' | ')}`)))
})
const stop = (server) => new Promise((resolve) => { server.child.once('exit', resolve); server.child.kill('SIGTERM') })

// ------------------------------------------------------------------------------------------------- flows

const mentions = (text, words) => words.every((word) => text.toLowerCase().includes(word))

// S1–S5, S9, S10: provider this-computer (127.0.0.1, no key)
let t0 = Date.now()
const local = await startServer('127.0.0.1', 0, null)
record('S0', 'C-2 start: listening line after the model loaded', true, { port: local.port, startSeconds: (Date.now() - t0) / 1000 })
const self = { url: `http://127.0.0.1:${local.port}`, apiKey: null, model: null }
record('S1a', 'readiness, this computer', (await checkReadiness(self)).ready, await checkReadiness(self))
let r = await attempt(() => transcribe(self, en16, 'auto'))
record('S1b', 'en 16 kHz, auto', !!r.result && mentions(r.result.text, ['design review', 'thursday']) && r.result.noSpeech === false, r)
r = await attempt(() => transcribe(self, en48, 'en'))
record('S2', 'desktop 48 kHz resampled, en', !!r.result && mentions(r.result.text, ['design review']), { ...r, sentBytes: (await import('./voice-input-provider-client.mjs')).toSixteenKilohertz(en48).length, originalBytes: en48.length })
r = await attempt(() => transcribe(self, zh16, 'zh'))
record('S3', 'zh audio, language zh', !!r.result && /设计|评审|星期四/.test(r.result.text), r)
r = await attempt(() => transcribe(self, zh16, 'auto'))
record('S4', 'zh audio, auto detects', !!r.result && r.result.detectedLanguage === 'zh', r)
r = await attempt(() => transcribe(self, silence, 'auto'))
record('S5', 'silence → noSpeech', !!r.result && r.result.noSpeech === true && r.result.text === '', r)
r = await attempt(() => transcribe(self, oversized, 'auto'))
record('S9a', '14 min at 16 kHz (26.9 MB) → Voice Input refuses before sending → too-large', r.error?.cause === 'too-large', r)
// S9b: the server's own limit, for clients that send anyway: headers announcing 26.9 MB, no body → 413 before reading.
const announced = await new Promise((resolve) => {
  const socket = net.connect(local.port, '127.0.0.1', () => socket.write(`POST /v1/audio/transcriptions HTTP/1.1\r\nHost: 127.0.0.1\r\nContent-Type: multipart/form-data; boundary=x\r\nContent-Length: ${oversized.length}\r\n\r\n`))
  let reply = ''
  socket.on('data', (chunk) => { reply += chunk })
  socket.on('close', () => resolve(reply)); socket.on('error', () => resolve(reply))
  setTimeout(() => socket.destroy(), 5000)
})
record('S9b', 'the server answers 413 to an announced body over 25 MB without reading it', announced.startsWith('HTTP/1.0 413') || announced.startsWith('HTTP/1.1 413'), { statusLine: announced.split('\r\n')[0], body: announced.split('\r\n\r\n')[1] })
// S14: a recording in another format, sent past Voice Input → 400 with the server's message.
{
  const form = new FormData()
  form.append('file', new Blob([en48], { type: 'audio/wav' }), 'recording.wav')
  form.append('response_format', 'json')
  const response = await fetch(`${self.url}/v1/audio/transcriptions`, { method: 'POST', body: form })
  record('S14', 'a 48 kHz WAV sent directly → 400 with the server\'s message', response.status === 400, { status: response.status, body: await response.json() })
}
t0 = Date.now()
const longSent = (await import('./voice-input-provider-client.mjs')).toSixteenKilohertz(long48)
r = await attempt(() => transcribe(self, long48, 'en'))
const longSeconds = (longSent.length - 44) / 32000
record('S10', `long desktop recording ${Math.round(longSeconds)} s at 48 kHz → resampled ≤ 25 MB → text`, !!r.result && mentions(r.result.text, ['budget report']) && longSent.length <= 25 * 1024 * 1024,
  { audioSeconds: Math.round(longSeconds), sentMB: +(longSent.length / 1048576).toFixed(1), originalMB: +(long48.length / 1048576).toFixed(1), transcribeSeconds: (Date.now() - t0) / 1000, textChars: r.result?.text.length, error: r.error })
// S8: busy. Six at once: one transcribes, four wait, the sixth is refused.
const six = await Promise.all(Array.from({ length: 6 }, () => attempt(() => transcribe(self, en16, 'en'))))
record('S8', 'six at once: queue of 4, then 503 → busy', six.filter((x) => x.result).length === 5 && six.filter((x) => x.error?.cause === 'busy').length === 1,
  six.map((x) => x.result ? 'ok' : x.error.cause))
await stop(local)

// S6: allow other computers (listens on the LAN address, a key required for every request)
const key = `abt_${Buffer.from(crypto.getRandomValues(new Uint8Array(24))).toString('base64url')}`
const shared = await startServer('0.0.0.0', 0, key)
const other = { url: `http://${lanIp}:${shared.port}`, apiKey: key, model: null }
record('S6a', 'readiness with the key over the network address', (await checkReadiness(other)).ready, await checkReadiness(other))
record('S6b', 'readiness without a key → key refused', !(await checkReadiness({ ...other, apiKey: null })).ready, await checkReadiness({ ...other, apiKey: null }))
record('S6c', 'readiness with a wrong key → key refused', !(await checkReadiness({ ...other, apiKey: 'abt_wrong' })).ready, await checkReadiness({ ...other, apiKey: 'abt_wrong' }))
r = await attempt(() => transcribe(other, en16, 'en'))
record('S6d', 'transcribe with the key over the network address', !!r.result && mentions(r.result.text, ['design review']), r)
r = await attempt(() => transcribe({ ...other, apiKey: 'abt_wrong' }, en16, 'en'))
record('S6e', 'transcribe with a wrong key → key-refused', r.error?.cause === 'key-refused' && /refused the key/.test(r.error.message), r)
const loopbackWithoutKey = await checkReadiness({ url: `http://127.0.0.1:${shared.port}`, apiKey: null })
const loopbackWithKey = await attempt(() => transcribe({ url: `http://127.0.0.1:${shared.port}`, apiKey: key, model: null }, en16, 'en'))
record('S6f', 'once allowed, loopback needs the key too (one rule); this computer\'s own Voice Input uses it', !loopbackWithoutKey.ready && !!loopbackWithKey.result, { loopbackWithoutKey, loopbackWithKey })
await stop(shared)
const metadata = shared.stderrLines.filter((line) => line.startsWith('{"type": "request"'))
record('S6g', 'metadata-only lines for requests from another address, never text', metadata.length >= 2 && metadata.every((line) => !/design|review|thursday/i.test(line)), metadata)

// S7: unreachable
t0 = Date.now()
const gone = await checkReadiness({ url: `http://${lanIp}:${shared.port}`, apiKey: key })
record('S7a', 'readiness when the server is gone, bounded', !gone.ready && Date.now() - t0 < 3500, { ...gone, ms: Date.now() - t0 })
r = await attempt(() => transcribe(other, en16, 'en'))
record('S7b', 'transcribe when the server is gone → unreachable', r.error?.cause === 'unreachable', r)

// S12: the url rule
const urls = ['http://127.0.0.1:5000', `http://${lanIp}:5000`, 'http://100.101.102.103:5000', 'http://localhost:5000', 'https://api.openai.com', 'http://api.openai.com', 'ftp://x']
const verdicts = Object.fromEntries(await Promise.all(urls.map(async (u) => [u, (await checkEndpointUrl(u)).ok])))
record('S12', 'http only to this computer and private networks', verdicts['http://127.0.0.1:5000'] && verdicts[`http://${lanIp}:5000`] && verdicts['http://100.101.102.103:5000'] && verdicts['http://localhost:5000'] && verdicts['https://api.openai.com'] && !verdicts['http://api.openai.com'] && !verdicts['ftp://x'], verdicts)

// S15: the server ends when its caller's stdin closes (a killed node leaves no server behind)
{
  const orphan = await startServer('127.0.0.1', 0, null)
  const t = Date.now()
  const exited = new Promise((resolve) => orphan.child.once('exit', (code) => resolve(code)))
  orphan.child.stdin.end()
  const code = await Promise.race([exited, new Promise((resolve) => setTimeout(() => resolve('still running'), 5000))])
  if (code === 'still running') await stop(orphan)
  record('S15', 'stdin closed → the server exits', code !== 'still running', { exitCode: code, ms: Date.now() - t })
}

// S13: no recording left behind
const left = fs.readdirSync(serverTmp)
record('S13', 'no temporary recording left on the server', left.length === 0, left)

// S11: a real third-party standard endpoint (OpenAI), key from the test vault
if (tsDist && process.env.AUTOBYTEUS_TEST_VAULT) {
  const { resolveProviderApiKeyResolver } = await import(path.join(tsDist, 'secrets/provider-api-key-resolver.js'))
  const secret = await resolveProviderApiKeyResolver().resolve('OPENAI')
  const openai = { url: 'https://api.openai.com', apiKey: secret.revealToTrustedConsumer(), model: 'gpt-4o-mini-transcribe' }
  record('S11a', 'OpenAI readiness (/v1/models)', (await checkReadiness(openai)).ready, await checkReadiness(openai))
  record('S11b', 'OpenAI readiness with a wrong key → refused', !(await checkReadiness({ ...openai, apiKey: 'sk-wrong' })).ready, await checkReadiness({ ...openai, apiKey: 'sk-wrong' }))
  r = await attempt(() => transcribe(openai, en48, 'en'))
  record('S11c', 'OpenAI transcribes our resampled WAV; no language field → detectedLanguage null', !!r.result && mentions(r.result.text, ['design review']) && r.result.detectedLanguage === null, r)
  r = await attempt(() => transcribe({ ...openai, model: null }, en16, 'en'))
  record('S11d', 'OpenAI without a model → failed, with its own message', r.error?.cause === 'failed', r)
  r = await attempt(() => transcribe(openai, zh16, 'zh'))
  record('S11e', 'OpenAI zh with language zh', !!r.result && /设计|评审|星期四/.test(r.result.text), r)
} else {
  record('S11', 'OpenAI', false, 'skipped: no test vault given')
}

fs.writeFileSync(path.join(here, 'results.json'), `${JSON.stringify({ at: new Date().toISOString(), results }, null, 2)}\n`)
console.log(`${results.filter((x) => x.pass).length}/${results.length} passed`)
