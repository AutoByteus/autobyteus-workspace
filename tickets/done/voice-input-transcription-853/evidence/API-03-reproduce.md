# API-03 · 16 Dec 2026 · X d143a2f + R 4c984bb · Mac ARM64 Node 22.23.1 / MLX

Temporary executable probe, not production edits. Two X module instances, same platform contexts as desktop and ARM container, real bundled R listener and private LAN self-address. A user starts dictating on another node while the service owner changes the key. After restart the other node still has a recently checked key, so can send N-2. The new server sees the stale key; **never log either key or the speech**. Actual 10s result twice: unreachable although the server received the POST, refused the key, then refused the recheck as well. This is timing-dependent (other durations and API-03b received regular 401). The 500 ms pause only lets the asynchronous follow-up finish *after* the error is captured.

Start in W, set X and Y to the extension and runtime worktrees. Only on the test Mac with private network and permission to exercise sharing, after checking load. Use only the isolated 853 model probe. The client timing varies: if needed repeat with a fresh pair. No load or concurrent clients required. Script exits 1 on any mismatch. Stop both parts and discard only D when finished.

```bash
W=$PWD
D=$(mktemp -d /private/tmp/rotation.XXXXXX)
mkdir -p "$D"/{home,tmp,model/local,dist}
cp -cR "$W-probe/runtime" "$W-probe/models" "$D/model/local/"
AUTOBYTEUS_VOICE_RUNTIME_DIST_DIR="$D/dist" bash "$Y/scripts/build-runtime.sh" darwin arm64
tar xzf "$D/dist/voice-input-runtime-darwin-arm64.tar.gz" -C "$D/model/local/runtime"
echo '{"runtimeVersion":"0.4.0","backendKind":"mlx","entrypoint":"bin/voice-input-worker","modelId":"whisper-small-mlx"}' > "$D/model/local/installation.json"
echo '{"language":"auto","provider":{"kind":"built-in","sharing":null}}' > "$D/model/local/settings.json"
python3 - "$W-probe/audio/en16.wav" "$D/clip.wav" <<'PY'
import sys,wave
with wave.open(sys.argv[1]) as a,wave.open(sys.argv[2],'wb') as b:
    b.setparams(a.getparams()); b.writeframes(a.readframes(a.getnframes()))
PY
awk '/^```js$/ {p=1; next} p && /^```$/ {exit} p' tickets/in-progress/voice-input-transcription-853/evidence/API-03-reproduce.md > "$D/probe.mjs"
env -i HOME="$D/home" TMPDIR="$D/tmp" PATH=/usr/bin:/bin HF_HUB_OFFLINE=1 AUTOBYTEUS_VOICE_INPUT_PYTHON="$(which python3.11)" "$(which node)" "$D/probe.mjs" "$X/voice-input/server/index.mjs" "$D/model" "$D/clip.wav"
```

```js
// API-03. Arguments: extension server module, scratch dir containing local/{runtime,models}, synthetic en16.wav.
import { pathToFileURL } from 'node:url'
import { setTimeout as delay } from 'node:timers/promises'
import fs from 'node:fs/promises'
import assert from 'node:assert/strict'
const [, , modulePath, root, audio] = process.argv
import { channel } from 'node:diagnostics_channel'
const wire = []
channel('undici:request:headers').subscribe(({request,response}) => wire.push(request.method+':'+response.statusCode))
channel('undici:request:error').subscribe(({request,error}) => wire.push(request.method+':'+error.code))
const logs = []
const secrets = []
async function node(name, platform) {
  const part = (await import(pathToFileURL(modulePath).href + '?' + name)).default
  const ctx = { dir: root + '/' + name, platform, log(line) { logs.push(JSON.parse(line)) } }
  await fs.mkdir(ctx.dir, { recursive: true })
  await part.start(ctx)
  const call = (action, json) => part.actions[action](ctx, { json })
  async function until(code) {
    const end = Date.now() + 45000
    while (true) {
      const v = await call('getSettings')
      if (v.status.reason.code === code) return v
      if (Date.now() > end || v.status.state !== 'gettingReady') throw Error('Unexpected ' + v.status.reason.code)
      await delay(50)
    }
  }
  return {call, until, part, ctx, send: bytes => part.actions.transcribe(ctx, {bytes})}
}
const clip = await fs.readFile(audio)
function recording(seconds) {
  const wav = Buffer.alloc(44 + 32000 * seconds)
  clip.copy(wav)
  wav.writeUInt32LE(wav.length - 8, 4)
  wav.writeUInt32LE(wav.length - 44, 40)
  return wav
}
const local = await node('local', 'darwin-arm64')
const client = await node('remote', 'linux-arm64')
let failed = 0
try {
  await local.until('ready-here')
  await client.until('enter-server')
  await assert.rejects(client.call('setProvider', {kind:'endpoint', url:'http://192.0.2.1'}), /private network/)
  await assert.rejects(client.call('setProvider', {kind:'built-in'}), /no build/)
  await local.call('setSharing', {on:true})
  const sharing = (await local.until('ready-here')).provider.sharing
  const url = sharing.addresses.find(x => /^http:\/\/(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(x))
  assert.ok(url, 'need local private IPv4')
  const key = async () => {
    const value = (await local.call('revealApiKey')).apiKey
    secrets.push(value)
    return value
  }
  const setKey = async apiKey => {
    await client.call('setProvider', {kind:'endpoint',url,apiKey})
    await client.until('ready-server')
  }
  await setKey(await key())
  assert.equal((await fetch(url+'/v1/models')).status,401)
  const expected = async bytes => {
    const r = await client.send(bytes)
    assert.ok(!r.noSpeech && /review|thursday/i.test(r.text))
    console.log('actual speech: expected words confirmed',r.detectedLanguage)
  }
  await expected(clip)
  console.log('ready: remote using private interface, missing key 401, public http and no-build refused')
  for(const seconds of [10, 60, 600, 5, 15, 30, 45, 120]) {
    const wav = recording(seconds)
    await local.call('newApiKey')
    assert.equal((await local.until('ready-here')).provider.sharing.port,sharing.port)
    assert.equal((await client.part.status(client.ctx)).ready,true)
    const n = logs.length; wire.length = 0
    const cause = await client.send(wav).then(()=> 'unexpected success', e=>e.message)
    await delay(500)
    const state = (await client.call('getSettings')).status.reason.code
    const meta = logs.slice(n).map(x=>x.outcome)
    console.log(JSON.stringify({seconds,bytes:wav.length, priorReady:true,wire, error:cause.replace(new URL(url).host,'<host>'),state,meta}))
    if(cause!=='The transcription server refused the key.' || state!=='key-refused') failed++
    await setKey(await key())
  }
  await expected(clip)
  for(const n of [local,client]){
    assert.equal((await fs.stat(n.ctx.dir+'/settings.json')).mode & 0o777,0o600)
    assert.ok(!secrets.some(s=>JSON.stringify(logs).includes(s)))
  }
  assert.ok(logs.every(x=>Object.keys(x).sort().join(',')==='at,from,outcome,seconds,type'))
  console.log('mode=0600; metadata-only records',logs.length)
  await local.call('setSharing',{on:false})
  await local.until('ready-here')
  await assert.rejects(fetch(url+'/v1/models'))
  assert.ok(/review|thursday/i.test((await local.send(clip)).text))
  console.log('old port closed after sharing off; local dictation passed')
} finally { await client.part.stop(); await local.part.stop() }
assert.equal(failed,0,'stale key must be reported as refused, not a connection failure')
```
