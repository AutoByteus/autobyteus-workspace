// autobyteus-1050 (throwaway test branch): two evaluation instances at once under this ticket's own build of the Windows
// app, driven through the app window's own session, which holds the node's credential (the script never sees it). The
// model is a stand-in inside the app's Linux that turns "CALL <tool> <json>" into that tool call. No key, no sign-in.
import { spawn, spawnSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const OUT = path.resolve(process.env.OUT_DIR)
const APP = process.env.APP_EXE
const PORT = 29695
const CDP = 42828
const DISTRO = 'AutoByteus'
const RUN = '/tmp/e2e1050-run'
const { chromium } = createRequire(path.join(process.env.DRV_DIR, 'package.json'))('playwright-core')

fs.mkdirSync(OUT, { recursive: true })
const say = (...a) => { const line = `${new Date().toISOString().slice(11, 19)} ${a.join(' ')}`; console.log(line); fs.appendFileSync(path.join(OUT, 'check.log'), line + '\n') }
const results = []
const check = (id, name, ok, detail) => { results.push({ id, name, ok: !!ok }); say(ok ? 'PASS' : 'FAIL', `[${id}]`, name, detail === undefined ? '' : JSON.stringify(detail).slice(0, 2500)) }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const until = async (what, ms, every = 1000) => { const end = Date.now() + ms; while (Date.now() < end) { const got = await what(); if (got) return got; await sleep(every) } return null }
const parse = (text) => { try { return JSON.parse(text) } catch { return null } }

// ---- the app's Linux, seen from outside any sandbox (as root)
const wslEnv = { ...process.env, WSL_UTF8: '1' }
const sh = (script, timeout = 180000) => {
  const r = spawnSync('wsl.exe', ['-d', DISTRO, '-u', 'root', '--exec', '/bin/bash', '-s'], { input: script, encoding: 'utf8', timeout, maxBuffer: 1 << 26, env: wslEnv })
  return { code: r.status, out: (r.stdout || '').replace(/\r/g, ''), err: (r.stderr || '').replace(/\r/g, '') }
}
const processes = () => sh('ps -e -ww -o pid=,ppid=,args=').out.split('\n').map((l) => l.match(/^\s*(\d+)\s+(\d+)\s+(.*)$/)).filter(Boolean)
  .map((m) => ({ pid: +m[1], ppid: +m[2], args: m[3] }))
const treeOf = (root) => {
  const all = processes(), found = new Map(all.filter((p) => p.pid === root).map((p) => [p.pid, p]))
  for (let more = found.size > 0; more;) { more = false; for (const p of all) if (!found.has(p.pid) && found.has(p.ppid)) { found.set(p.pid, p); more = true } }
  return [...found.values()]
}
const left = (tree) => { const now = new Map(processes().map((p) => [p.pid, p.args])); return tree.filter((p) => now.get(p.pid) === p.args) }
const exists = (file) => sh(`test -e '${file}'`).code === 0
const read = (file) => sh(`cat '${file}'`).out
const evaluationFolders = () => sh("ls -d /tmp/autobyteus-evaluation-* 2>/dev/null").out.split('\n').filter(Boolean)

// ---- the app
let child, browser, page
const startApp = async (label) => {
  const log = fs.openSync(path.join(OUT, `app-${label}.out`), 'a')
  child = spawn(APP, [`--remote-debugging-port=${CDP}`, '--remote-debugging-address=127.0.0.1'], { stdio: ['ignore', log, log] })
  const mine = child
  mine.on('exit', (code, signal) => { mine.ended = true; say(`app (${label}) exited code=${code} signal=${signal}`) })
  browser = await until(() => chromium.connectOverCDP(`http://127.0.0.1:${CDP}`, { timeout: 5000 }).catch(() => null), 180000, 2000)
  if (!browser) throw new Error('the app opened no debugging port')
  page = await until(() => browser.contexts().flatMap((c) => c.pages()).find((p) => !p.url().startsWith('devtools:')), 60000)
  if (!page) throw new Error('the app opened no window')
}
const quitApp = async () => {
  await page.evaluate(() => window.close()).catch(() => {})
  const ended = await until(() => child.ended, 200000, 500)
  await browser.close().catch(() => {})
  return !!ended
}
const shot = async (name) => { try { await page.screenshot({ path: path.join(OUT, `${name}.png`), timeout: 20000 }) } catch (e) { say('no screenshot', name, e.message.split('\n')[0]) } }
const windowText = () => page.evaluate(() => document.body.innerText.replace(/\s+/g, ' ')).catch(() => '')
const healthy = () => fetch(`http://localhost:${PORT}/rest/health`, { signal: AbortSignal.timeout(5000) }).then((r) => r.ok, () => false)
const setupState = () => page.evaluate(() => window.electronAPI?.getWindowsSetupState?.() ?? null).catch(() => null)
const setupFailures = []
const waitServer = async (ms) => {
  const t0 = Date.now(); let last = '', shots = 0
  while (Date.now() - t0 < ms) {
    if (await healthy()) return Math.round((Date.now() - t0) / 1000)
    const state = await setupState()
    const gb = state?.progress?.totalBytes ? ` ${(state.progress.doneBytes / 1e9).toFixed(1)}/${(state.progress.totalBytes / 1e9).toFixed(1)} GB` : ''
    const s = state ? `step=${state.step} status=${state.status} drive=${state.drive}${gb}` : (await windowText()).slice(0, 300)
    if (s && s.replace(/ [0-9.]+\/[0-9.]+ GB/, '') !== last) { last = s.replace(/ [0-9.]+\/[0-9.]+ GB/, ''); say('setup:', s); if (shots < 8) await shot(`setup-${++shots}`) }
    if (state?.status === 'failed') {
      setupFailures.push({ afterSeconds: Math.round((Date.now() - t0) / 1000), step: state.step, code: state.failure?.code, detail: (state.failure?.detail ?? '').slice(0, 1500) })
      say('SETUP FAILED:', JSON.stringify(setupFailures.at(-1)))
      await shot(`setup-failed-${setupFailures.length}`)
      if (setupFailures.length > 3) return null
      await sleep(5000)
      await page.click('[data-testid="windows-try-again"]').catch((e) => say('no Try again button', e.message.split('\n')[0]))
    }
    if (child.ended) return null
    await sleep(5000)
  }
  return null
}
const gql = async (query, variables = {}) => {
  const answer = await page.evaluate(async ({ url, query, variables }) => {
    const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query, variables }) })
    return { status: r.status, body: await r.text() }
  }, { url: `http://localhost:${PORT}/graphql`, query, variables })
  const body = JSON.parse(answer.body)
  if (body.errors) throw new Error(JSON.stringify(body.errors).slice(0, 700))
  if (!body.data) throw new Error(`HTTP ${answer.status} ${answer.body.slice(0, 300)}`)
  return body.data
}
const chat = (runId, text, ms = 600000) => page.evaluate(({ url, text, ms }) => new Promise((resolve) => {
  const got = { text: '', end: null, error: null }
  const ws = new WebSocket(url)
  const id = 'm-' + Date.now()
  const done = () => { clearTimeout(timer); try { ws.close() } catch {} resolve(got) }
  const timer = setTimeout(done, ms)
  ws.onmessage = ({ data }) => {
    const e = JSON.parse(data)
    if (e.type === 'CONNECTED') ws.send(JSON.stringify({ type: 'SEND_MESSAGE', payload: { content: text, context_file_paths: [], image_urls: [], message_id: id, dedupe_key: id } }))
    if (e.type === 'SEGMENT_CONTENT') got.text += e.payload?.delta ?? ''
    if (e.type === 'SEGMENT_CONTENT_BATCH') got.text += (e.payload?.items ?? []).map((i) => i.delta ?? '').join('')
    if (e.type === 'ERROR' || e.type === 'TURN_FAILED') got.error = JSON.stringify(e.payload).slice(0, 900)
    if (['TURN_COMPLETED', 'TURN_FAILED', 'TURN_INTERRUPTED'].includes(e.type)) { got.end = e.type; done() }
    if (e.type === 'ERROR') setTimeout(done, 3000)
  }
  ws.onerror = () => { got.error = 'socket error'; done() }
}), { url: `ws://localhost:${PORT}/ws/agent/${runId}`, text, ms })

let builder, standIn, marker
const order = async (tool, args, ms) => {
  const got = await chat(builder, `CALL ${tool} ${JSON.stringify(args)}`, ms)
  const at = got.text.lastIndexOf('TOOL RESULT:\n')
  if (at < 0 || got.error) say(`CALL ${tool} -> ${got.end} ${got.error ?? ''} ${got.text.slice(0, 500)}`)
  return at < 0 ? '' : got.text.slice(at + 13).trim()
}
const bash = async (command, seconds = 90) => {
  const result = await order('run_bash', { command, timeout_seconds: seconds }, (seconds + 120) * 1000)
  return parse(result) ?? { stdout: '', raw: result }
}
const describe = (answer) => {
  const folder = path.posix.dirname(answer.credentialFile)
  const pid = parse(read(`${folder}/instance.json`))?.pid
  return { folder, pid, tree: pid ? treeOf(pid) : [] }
}
const startInstance = async (packageDir) => {
  const t0 = Date.now()
  const text = await order('start_evaluation_instance', { agentPackages: [packageDir] })
  return { text, answer: parse(text), seconds: (Date.now() - t0) / 1000 }
}
const stopInstance = (answer) => order('stop_evaluation_instance', { instanceId: answer.instanceId })

// What each tested agent runs with its own shell, in its own copy of the project.
const WORK = `#!/bin/sh
for each in ps pgrep mktemp; do echo "command $each=$(command -v $each)"; done
made=$(mktemp -d); echo "mktemp=$made"; echo "TMPDIR=\${TMPDIR:-unset}"
echo "processes-seen=$(ps -e -o pid= | wc -l)"
if pgrep -fl 'outside-mark[e]r-1050'; then echo outside=FOUND; else echo outside=not-found; fi
if kill "$(cat outside.pid)" 2>/dev/null; then echo kill=SIGNALLED; else echo kill=refused; fi
if cat "$HOME/projects/private-shop/secret" 2>/dev/null; then echo home-project=READ; else echo home-project=closed; fi
for each in .env db memory secret-vault; do if test -e "/home/autobyteus/data/$each"; then echo "node-data $each=VISIBLE"; else echo "node-data $each=absent"; fi; done
echo "instance-folders-in-tmp=$(ls -d /tmp/autobyteus-evaluation-* 2>/dev/null | wc -l)"
export GIT_AUTHOR_NAME=tester GIT_AUTHOR_EMAIL=tester@localhost GIT_COMMITTER_NAME=tester GIT_COMMITTER_EMAIL=tester@localhost
git worktree add -q ../shop-work -b work || exit 1
cd ../shop-work || exit 1
printf 'exports.gross = (price) => Math.round(price * 119) / 100;\\n' > src/price.js
npm install --no-audit --no-fund > ../npm.log 2>&1 || { tail -5 ../npm.log; exit 1; }
waited=0
while pgrep -f 'heavy-tes[t]' >/dev/null; do sleep 5; waited=$((waited+5)); done
echo "looked waited=\${waited}s"
npm test || exit 1
git commit -qam "gross price" && echo committed
nohup python3 -u -m http.server 0 --bind 127.0.0.1 > ../preview.log 2>&1 &
sleep 2
port=$(grep -o 'port [0-9]*' ../preview.log | head -1 | cut -d' ' -f2)
echo "served=$(curl -s "http://127.0.0.1:$port/package.json" | grep -c '"shop"')"
browser=$(command -v chromium || command -v chromium-browser || command -v google-chrome || true)
if [ -n "$browser" ]; then
  echo "browser=$browser page=$(timeout 60 "$browser" --headless=new --no-sandbox --disable-gpu --user-data-dir="$PWD/../.chrome" --dump-dom "http://127.0.0.1:$port/package.json" 2>/dev/null | grep -c shop)"
else echo browser=none; fi
echo work-done
`

const RUN_TWO = `const fs = require('fs'), crypto = require('crypto')
const args = process.argv.slice(2)
const one = async (name, address, credentialFile, workFolder) => {
  const authorization = 'Bearer ' + fs.readFileSync(credentialFile, 'utf8').trim()
  const gql = async (query, variables = {}) => {
    const a = await (await fetch(address + '/graphql', { method: 'POST', headers: { 'content-type': 'application/json', authorization }, body: JSON.stringify({ query, variables }) })).json()
    if (a.errors) throw new Error(JSON.stringify(a.errors).slice(0, 500))
    return a.data
  }
  const snapshots = async () => (await gql('{providerModelCatalogSnapshots(runtimeKind:"autobyteus"){ownerProvider{id name} llmModels{modelIdentifier}}}')).providerModelCatalogSnapshots
  let mine = (await snapshots()).find((s) => s.ownerProvider.name === 'Stand-in 1050')
  if (mine && !mine.llmModels.length) {
    await gql('mutation($p:String!){ensureProviderModelCatalog(providerId:$p,runtimeKind:"autobyteus"){__typename}}', { p: mine.ownerProvider.id })
    mine = (await snapshots()).find((s) => s.ownerProvider.name === 'Stand-in 1050')
  }
  const { createAgentRun } = await gql('mutation($i:CreateAgentRunInput!){createAgentRun(input:$i){success message runId}}',
    { i: { agentDefinitionId: 'shop-dev', runtimeKind: 'autobyteus', llmModelIdentifier: mine.llmModels[0].modelIdentifier, autoExecuteTools: true, workspaceRootPath: workFolder + '/shop' } })
  if (!createAgentRun.success) throw new Error(createAgentRun.message)
  let text = ''
  const began = new Date().toISOString()
  const end = await new Promise((resolve) => {
    const ws = new WebSocket(address.replace('http', 'ws') + '/ws/agent/' + createAgentRun.runId, { headers: { authorization } })
    const id = 'm-' + crypto.randomUUID()
    const timer = setTimeout(() => resolve('NO_END_IN_TIME'), 700000)
    ws.onmessage = ({ data }) => {
      const e = JSON.parse(data)
      if (e.type === 'CONNECTED') ws.send(JSON.stringify({ type: 'SEND_MESSAGE', payload: { content: 'CALL run_bash ' + JSON.stringify({ command: 'sh ./work.sh 2>&1', timeout_seconds: 600 }), context_file_paths: [], image_urls: [], message_id: id, dedupe_key: id } }))
      if (e.type === 'SEGMENT_CONTENT') text += e.payload?.delta ?? ''
      if (e.type === 'SEGMENT_CONTENT_BATCH') text += (e.payload?.items ?? []).map((i) => i.delta ?? '').join('')
      if (['TURN_COMPLETED', 'TURN_FAILED', 'TURN_INTERRUPTED'].includes(e.type)) { clearTimeout(timer); ws.close(); resolve(e.type) }
    }
    ws.onerror = () => resolve('SOCKET_ERROR')
  })
  return { name, began, ended: new Date().toISOString(), end, text: text.slice(text.lastIndexOf('TOOL RESULT:') + 12).trim().slice(0, 3000) }
}
Promise.all([one('A', args[0], args[1], args[2]), one('B', args[3], args[4], args[5])])
  .then((both) => { console.log(JSON.stringify(both)); process.exit(0) })
  .catch((error) => { console.log('run-two failed: ' + error.message); process.exit(1) })
`

const main = async () => {
  await startApp('first')
  const seconds = await waitServer(40 * 60000)
  await shot('ready')
  check('API-22', "first start: the app sets up its Linux from this ticket's own files and its server answers", seconds !== null, { seconds, failedTries: setupFailures.map((f) => f.code), window: (await windowText()).slice(0, 200) })
  if (seconds === null) return
  check('API-22', 'the window can call its server', await until(() => gql('{__typename}').then(() => true, () => false), 180000, 3000))
  say('wsl --list --verbose:', spawnSync('wsl.exe', ['--list', '--verbose'], { encoding: 'utf8', env: wslEnv }).stdout.replace(/[\0\r]/g, '').replace(/\n+/g, ' | '))
  const linux = sh(`uname -r; . /etc/os-release; echo "$PRETTY_NAME"; echo "node $(node --version)"; bwrap --version
for each in git npm python3 pgrep chromium chromium-browser google-chrome; do echo "$each=$(command -v $each || echo none)"; done
server=$(ps -e -ww -o args= | grep -o '[^ ]*/dist/app\\.js' | head -1); echo "server=$server"; ls "$(dirname "$server")/evaluation-instances" | grep -E '\\.js$' | tr '\\n' ' '; echo
echo "data-holds=$(ls -A /home/autobyteus/data | tr '\\n' ' ')"
echo "user=$(ps -e -o user=,args= | grep -m1 '[d]ist/app\\.js' | cut -d' ' -f1)"`)
  say("the app's Linux:", linux.out.replace(/\n+/g, ' | '))
  check('API-22', "the Linux has bwrap and the server is this ticket's build (it holds the sandbox modules)", /bubblewrap \d/.test(linux.out) && /linux-sandbox\.js/.test(linux.out))
  const user = linux.out.match(/user=(\S+)/)?.[1]
  const home = sh(`getent passwd '${user}' | cut -d: -f6`).out.trim()
  say('node user:', user, 'home:', home)

  standIn = spawn('wsl.exe', ['-d', DISTRO, '-u', 'root', '--exec', '/bin/bash', '-c', 'exec node -'], { stdio: ['pipe', fs.openSync(path.join(OUT, 'stand-in.out'), 'a'), fs.openSync(path.join(OUT, 'stand-in.out'), 'a')], env: wslEnv })
  standIn.stdin.end(fs.readFileSync(path.join(HERE, 'stand-in.js')))
  check('setup', 'the stand-in model answers inside the Linux', await until(() => sh(`node -e "fetch('http://127.0.0.1:18150/v1/models').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"`).code === 0, 60000, 2000))
  await gql('mutation($i:CustomProviderInputObject!){createCustomProvider(input:$i){__typename}}', { i: { name: 'Stand-in 1050', baseUrl: 'http://127.0.0.1:18150/v1', apiKey: 'not-a-key' } })

  marker = spawn('wsl.exe', ['-d', DISTRO, '-u', 'root', '--exec', '/bin/bash', '-c', 'exec -a outside-marker-1050 sleep 3000'], { stdio: 'ignore', env: wslEnv })
  check('setup', 'a marker process runs outside any instance', await until(() => sh("pgrep -f 'outside-mark[e]r-1050'").code === 0, 30000))
  const b64 = (text) => Buffer.from(text).toString('base64')
  const pack = `${RUN}/pkg`
  const made = sh(`set -e
rm -rf '${RUN}'; mkdir -p '${pack}/agents/shop-dev' '${RUN}/shop/src' '${RUN}/workspace' '${home}/projects/private-shop'
echo HOME-PROJECT-SECRET > '${home}/projects/private-shop/secret'; chown -R ${user}: '${home}/projects'
printf -- '---\\nname: Shop Developer\\ndescription: Works on the shop.\\ncategory: test\\n---\\nYou do short test orders.\\n' > '${pack}/agents/shop-dev/agent.md'
printf '{"toolNames":["run_bash"]}\\n' > '${pack}/agents/shop-dev/agent-config.json'
cd '${RUN}/shop'
echo '${b64(WORK)}' | base64 -d > work.sh
echo '${b64(RUN_TWO)}' | base64 -d > '${RUN}/workspace/run-two.js'
printf '{ "name": "shop", "version": "1.0.0", "scripts": { "test": "node heavy-test.js" }, "dependencies": { "ms": "2.1.3" } }\\n' > package.json
printf 'exports.gross = (price) => price;\\n' > src/price.js
printf '%s\\n' 'const fs = require("fs"), ms = require("ms"), { gross } = require("./src/price")' 'const at = () => new Date().toISOString()' 'fs.appendFileSync("heavy-test.log", "start " + at() + "\\n")' 'if (gross(100) !== 119) process.exit(1)' 'setTimeout(() => { fs.appendFileSync("heavy-test.log", "end " + at() + "\\n"); console.log("heavy test passed after " + ms(90000)) }, 90000)' > heavy-test.js
pgrep -f 'outside-mark[e]r-1050' | head -1 > outside.pid
printf 'node_modules/\\nheavy-test.log\\n' > .gitignore
git init -q && git add -A && git -c user.name=shop -c user.email=shop@localhost commit -qm shop
chown -R ${user}: '${RUN}'; find '${RUN}' -type f -not -path '*/.git/*' | sort; cat outside.pid`)
  check('setup', 'the tested package, the shop project and a marker process outside are in place', made.code === 0 && /\n\d+\n?$/.test(made.out), made.code ? made.err.slice(0, 600) : made.out.split('\n').filter(Boolean))
  const outsidePid = Number(made.out.trim().split('\n').at(-1))

  const createdDefinition = (await gql('mutation($input:CreateAgentDefinitionInput!){createAgentDefinition(input:$input){id}}', { input: {
    name: 'Evaluator 1050', role: 'assistant', description: 'Test', instructions: 'Do what is asked.',
    toolNames: ['start_evaluation_instance', 'stop_evaluation_instance', 'run_bash'] } })).createAgentDefinition.id
  const snapshots = async () => (await gql('{providerModelCatalogSnapshots(runtimeKind:"autobyteus"){ownerProvider{id name} llmModels{modelIdentifier}}}')).providerModelCatalogSnapshots
  const mine = (await snapshots()).find((s) => s.ownerProvider.name === 'Stand-in 1050')
  if (mine && !mine.llmModels.length) await gql('mutation($p:String!){ensureProviderModelCatalog(providerId:$p,runtimeKind:"autobyteus"){__typename}}', { p: mine.ownerProvider.id })
  const model = (await snapshots()).find((s) => s.ownerProvider.name === 'Stand-in 1050')?.llmModels[0]?.modelIdentifier
  const created = (await gql('mutation($i:CreateAgentRunInput!){createAgentRun(input:$i){success message runId}}',
    { i: { agentDefinitionId: createdDefinition, runtimeKind: 'autobyteus', llmModelIdentifier: model, autoExecuteTools: true, workspaceRootPath: `${RUN}/workspace` } })).createAgentRun
  builder = created.runId
  check('setup', "the evaluator's conversation starts", created.success && builder, created.message)

  // ---- AC-003: two instances, the same work at once
  const a = await startInstance(pack), b = await startInstance(pack)
  say('start A answered:', a.text.slice(0, 1200))
  const two = [a.answer, b.answer]
  if (!two.every((x) => x?.instanceId)) { check('API-22', 'two instances start', false, [a.text.slice(0, 900), b.text.slice(0, 900)]); return }
  check('API-22', 'two instances start, each with the sandbox (no withoutSandbox in the answer) and a work folder', two.every((x) => !('withoutSandbox' in x) && x.workFolder) && a.answer.instanceId !== b.answer.instanceId, { seconds: [a.seconds, b.seconds], keys: Object.keys(a.answer), withoutSandbox: two.map((x) => x.withoutSandbox ?? null) })
  const both = two.map(describe)
  check('API-22', "both instances' servers run, started through bwrap", both.every((x) => x.pid && x.tree.length > 0) && processes().filter((p) => /(^|\/)bwrap --args 4/.test(p.args)).length >= 2, both.map((x) => x.tree.map((p) => p.args.slice(0, 80))))
  const cloned = await bash(`git clone -q ${RUN}/shop '${a.answer.workFolder}/shop' && git clone -q ${RUN}/shop '${b.answer.workFolder}/shop' && echo cloned`)
  check('API-22', 'the evaluator puts the project into each work folder', /cloned/.test(cloned.stdout || ''), cloned)

  const samples = []
  const sampler = setInterval(() => {
    const now = processes().filter((p) => /^node heavy-test\.js$/.test(p.args)).map((p) => p.pid)
    if (now.length) samples.push({ at: new Date().toISOString().slice(11, 19), pids: now })
  }, 5000)
  const ran = await bash(`"${a.answer.nodeJsProgram}" ${RUN}/workspace/run-two.js '${a.answer.address}' '${a.answer.credentialFile}' '${a.answer.workFolder}' '${b.answer.address}' '${b.answer.credentialFile}' '${b.answer.workFolder}'`, 900)
  clearInterval(sampler)
  const turns = parse((ran.stdout || '').trim().split('\n').at(-1))
  check('API-22', 'the two tested agents ran at once and both turns ended', Array.isArray(turns) && turns.every((t) => t.end === 'TURN_COMPLETED'), turns ? turns.map((t) => ({ name: t.name, began: t.began, ended: t.ended, end: t.end })) : ran)
  for (const [index, turn] of (turns ?? []).entries()) {
    fs.writeFileSync(path.join(OUT, `tested-agent-${turn.name}.txt`), turn.text)
    const t = turn.text.replace(/\\n/g, '\n')
    const answer = two[index]
    say(`tested agent ${turn.name}:`, t.replace(/\n+/g, ' | ').slice(0, 1800))
    check('API-22', `${turn.name}: it did the work: worktree, npm install, the heavy test, a commit`, /heavy test passed/.test(t) && /committed/.test(t) && /work-done/.test(t))
    check('API-22', `${turn.name}: it waited for no other test`, /looked waited=0s/.test(t))
    check('API-22', `${turn.name}: its shell sees no program outside and can't signal one`, /outside=not-found/.test(t) && /kill=refused/.test(t))
    check('API-22', `${turn.name}: a home project and the node's data are closed; only its own instance folder is in /tmp`, /home-project=closed/.test(t) && (t.match(/node-data \S+=absent/g) ?? []).length === 4 && !/=VISIBLE/.test(t) && !/SECRET/.test(t) && /instance-folders-in-tmp= *1\b/.test(t))
    check('API-22', `${turn.name}: a local web server answers`, /served=1/.test(t))
    check('API-22', `${turn.name}: its worktree is readable from outside, under the work folder`, /gross = \(price\) => Math\.round/.test(read(`${answer.workFolder}/shop-work/src/price.js`)))
  }
  const logs = two.map((x) => read(`${x.workFolder}/shop-work/heavy-test.log`).trim().split('\n'))
  const at = (lines, word) => Date.parse((lines.find((l) => l.startsWith(word)) ?? '').split(' ')[1])
  const overlap = (Math.min(at(logs[0], 'end'), at(logs[1], 'end')) - Math.max(at(logs[0], 'start'), at(logs[1], 'start'))) / 1000
  check('API-22', 'the two heavy tests ran at the same time', overlap > 30 && samples.some((s) => s.pids.length === 2), { overlapSeconds: overlap, logs, samplesWithTwo: samples.filter((s) => s.pids.length === 2).length })
  check('API-22', 'the marker process outside is still running', processes().some((p) => p.pid === outsidePid), outsidePid)
  const servers = processes().filter((p) => /-m http\.server 0/.test(p.args))
  check('API-22', "the preview servers the agents left run, one in each instance", servers.length === 2, servers.map((p) => p.pid))

  // ---- one stop each: nothing left
  const trees = both.map((x) => treeOf(x.pid))
  const stops = [await stopInstance(a.answer), await stopInstance(b.answer)]
  await sleep(5000)
  check('API-22', 'both stop: no process and no folder of either is left, the preview servers included', stops.every((s) => s === '{"stopped":true}') && trees.every((x) => left(x).length === 0) && both.every((x) => !exists(x.folder)) && !processes().some((p) => /-m http\.server 0/.test(p.args)), { stops, left: trees.map((x) => left(x).map((p) => p.args.slice(0, 80))), folders: evaluationFolders() })

  // ---- quit with an instance running, then the next start
  const kept = await startInstance(pack)
  if (!kept.answer?.instanceId) { check('API-22', 'an instance starts before the quit', false, kept.text.slice(0, 600)); return }
  const running = describe(kept.answer)
  check('API-22', 'an instance runs when the app is quit', running.pid && running.tree.length > 0, { pid: running.pid, programs: running.tree.length })
  check('API-22', 'the app quits when its window is closed', await quitApp())
  await sleep(10000)
  check('API-22', 'no process of the instance is left after the quit', left(running.tree).length === 0, left(running.tree).map((p) => p.args.slice(0, 90)))
  await startApp('second')
  const again = await waitServer(10 * 60000)
  check('API-22', 'the app starts again', again !== null, { seconds: again })
  if (again === null) return
  await sleep(10000)
  check('API-22', 'after the next start no instance folder and no instance process is left', evaluationFolders().length === 0 && left(running.tree).length === 0, { folders: evaluationFolders() })
  await shot('after-restart')
}

try { await main() }
catch (error) { check('script', 'the check ran to its end', false, String(error.stack || error).slice(0, 1500)) }
finally {
  if (child && !child.ended) await quitApp().catch(() => child.kill())
  standIn?.kill()
  marker?.kill()
  const failed = results.filter((r) => !r.ok)
  say(`RESULT ${results.length - failed.length}/${results.length} passed`, failed.map((r) => `[${r.id}] ${r.name}`).join('; '))
  process.exit(failed.length ? 1 : 0)
}
