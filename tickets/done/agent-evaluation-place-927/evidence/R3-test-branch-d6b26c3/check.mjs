// autobyteus-927 (throwaway test branch): the two evaluation tools under the published desktop app, driven through the
// app window's own session, which holds the node's credential (the script never sees it). Runs on a GitHub Windows
// runner; the same file is rehearsed on macOS against a built app. No key and no sign-in: the model is a stand-in.
import { spawn, spawnSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

const WIN = process.platform === 'win32'
const HERE = path.dirname(fileURLToPath(import.meta.url))
const OUT = path.resolve(process.env.OUT_DIR)
const APP = process.env.APP_EXE
const PORT = Number(process.env.APP_PORT || 29695)
const CDP = 42828
const RUN = process.env.RUN_DIR || '/tmp/api927w-run'
const DATA = process.env.DATA_DIR || '/home/autobyteus/data'
const DISTRO = 'AutoByteus'
const ANSWER = 'Stand-in answer 927W'
const SKILL_SHA = { 'instance.mjs': 'f2adfafc2e0c1b11b62e89d3ffbb966189f849a4a6fd45a473cbd965776a769b',
  'scan-transcript.mjs': 'afc87d81b24588478513572930833c1bbd25781f7da321817ec383c703486b59' } // autobyteus-agents 1a98f08
const { chromium } = createRequire(path.join(process.env.DRV_DIR, 'package.json'))('playwright-core')

fs.mkdirSync(OUT, { recursive: true })
const say = (...a) => { const line = `${new Date().toISOString().slice(11, 19)} ${a.join(' ')}`; console.log(line); fs.appendFileSync(path.join(OUT, 'check.log'), line + '\n') }
const results = []
const check = (id, name, ok, detail) => { results.push({ id, name, ok: !!ok }); say(ok ? 'PASS' : 'FAIL', `[${id}]`, name, detail === undefined ? '' : JSON.stringify(detail).slice(0, 2500)) }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const until = async (what, ms, every = 1000) => { const end = Date.now() + ms; while (Date.now() < end) { const got = await what(); if (got) return got; await sleep(every) } return null }

// ---- the Linux the node runs in (on macOS: this computer)
const sh = (script, timeout = 180000) => {
  const [cmd, args] = WIN ? ['wsl.exe', ['-d', DISTRO, '-u', 'root', '--exec', '/bin/bash', '-s']] : ['/bin/bash', ['-s']]
  const r = spawnSync(cmd, args, { input: script, encoding: 'utf8', timeout, maxBuffer: 1 << 26, env: { ...process.env, WSL_UTF8: '1' } })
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
const evaluationFolders = (parent) => sh(`ls -d '${parent}'/autobyteus-evaluation-* 2>/dev/null`).out.split('\n').filter(Boolean)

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
  if (WIN) await page.evaluate(() => window.close()).catch(() => {}) // the window's close button
  else child.kill('SIGTERM')
  const ended = await until(() => child.ended, 200000, 500)
  await browser.close().catch(() => {})
  return !!ended
}
const shot = async (name) => { try { await page.screenshot({ path: path.join(OUT, `${name}.png`), timeout: 20000 }) } catch (e) { say('no screenshot', name, e.message.split('\n')[0]) } }
const windowText = () => page.evaluate(() => document.body.innerText.replace(/\s+/g, ' ')).catch(() => '')
const healthy = () => fetch(`http://localhost:${PORT}/rest/health`, { signal: AbortSignal.timeout(5000) }).then((r) => r.ok, () => false)
// The Windows first-start state as the window itself reads it (null elsewhere).
const setupState = () => page.evaluate(() => window.electronAPI?.getWindowsSetupState?.() ?? null).catch(() => null)
const setupFailures = []
const waitServer = async (ms) => {
  const t0 = Date.now(); let last = '', shots = 0
  while (Date.now() - t0 < ms) {
    if (await healthy()) return Math.round((Date.now() - t0) / 1000)
    const state = WIN ? await setupState() : null
    const gb = state?.progress?.totalBytes ? ` ${(state.progress.doneBytes / 1e9).toFixed(1)}/${(state.progress.totalBytes / 1e9).toFixed(1)} GB` : ''
    const s = state ? `step=${state.step} status=${state.status} drive=${state.drive}${gb}` : (await windowText()).slice(0, 300)
    if (s && s.replace(/ [0-9.]+\/[0-9.]+ GB/, '') !== last) { last = s.replace(/ [0-9.]+\/[0-9.]+ GB/, ''); say('setup:', s); if (shots < 10) await shot(`setup-${++shots}`) }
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
/** One message on the run's socket, as the chat sends it; resolves at the turn's end with the assistant's text. */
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

let builder, standIn
const order = async (tool, args, ms) => {
  const got = await chat(builder, `CALL ${tool} ${JSON.stringify(args)}`, ms)
  const at = got.text.lastIndexOf('TOOL RESULT:\n')
  if (at < 0 || got.error) say(`CALL ${tool} -> ${got.end} ${got.error ?? ''} ${got.text.slice(0, 500)}`)
  return at < 0 ? '' : got.text.slice(at + 13).trim()
}
const bash = async (command, seconds = 90) => {
  const result = await order('run_bash', { command, timeout_seconds: seconds }, (seconds + 120) * 1000)
  try { return JSON.parse(result) } catch { return { stdout: '', raw: result } }
}
const parse = (text) => { try { return JSON.parse(text) } catch { return null } }

/** What an instance is on disk and as processes. */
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

/** The skill's scripts, run by the instance's nodeJsProgram from the builder's terminal. */
const skillTurn = async (answer, name, scripts, model, label) => {
  const file = `${RUN}/${name}.json`
  await order('write_file', { path: file, content: JSON.stringify(answer) })
  const call = `"${answer.nodeJsProgram}" "${scripts}/instance.mjs"`
  const ran = await bash(`${call} run --instance "${file}" --agent echo-927w --runtime autobyteus --model "${model}" --workspace "${RUN}/workspace"`)
  const run = parse(ran.stdout)?.run
  check(label, `${name}: instance.mjs run starts the tested agent`, ran.exitCode === 0 && run, { exitCode: ran.exitCode, run, out: (ran.stdout || ran.raw || '').slice(0, 600), err: (ran.stderr || '').slice(0, 600) })
  const said = await bash(`${call} say --instance "${file}" --run ${run} --text "hello 927w"`)
  check(label, `${name}: instance.mjs say prints sent`, said.exitCode === 0 && said.stdout?.trim() === 'sent', { exitCode: said.exitCode, out: said.stdout, err: said.stderr })
  const waited = await bash(`${call} wait --instance "${file}" --run ${run} --minutes 3`, 240)
  check(label, `${name}: instance.mjs wait prints the tested agent's answer`, waited.exitCode === 0 && (waited.stdout || '').includes(ANSWER), { exitCode: waited.exitCode, out: (waited.stdout || waited.raw || '').slice(0, 500), err: (waited.stderr || '').slice(0, 400) })
  return run
}

const identity = () => {
  const wsl = spawnSync('wsl.exe', ['--list', '--verbose'], { encoding: 'utf8', env: { ...process.env, WSL_UTF8: '1' } }).stdout.replace(/[\0\r]/g, '')
  say('wsl --list --verbose:', wsl.replace(/\n+/g, ' | '))
  check('API-27', 'the app registered its distribution as WSL version 2', /AutoByteus\s+Running\s+2/.test(wsl))
  const reg = spawnSync('powershell.exe', ['-NoProfile', '-Command', "Get-ChildItem HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Lxss | Get-ItemProperty | % { $_.DistributionName + ' -> ' + $_.BasePath }"], { encoding: 'utf8' }).stdout.trim()
  say('registered:', reg.replace(/\r?\n/g, ' | '))
}

const main = async () => {
  await startApp('first')
  const seconds = await waitServer(30 * 60000)
  await shot('ready')
  check('API-27', 'first start: the app sets up its Linux by itself and its server answers', seconds !== null, { seconds, window: (await windowText()).slice(0, 300) })
  if (seconds === null) return
  check('API-27', 'the window can call its server', await until(() => gql('{__typename}').then(() => true, () => false), 180000, 3000))
  if (WIN) identity()
  if (WIN) say(`NOTE (first-start setup, not this ticket): ${setupFailures.length} failed attempt(s) before it worked:`, JSON.stringify(setupFailures.map((f) => ({ ...f, detail: f.detail.slice(0, 120) }))))
  say('the node runs on:', sh('uname -r; . /etc/os-release 2>/dev/null; echo "$PRETTY_NAME"; node --version; ls /usr/local/bin | head -5').out.replace(/\n+/g, ' | '))
  say('node processes:', processes().filter((p) => /node|supervisor/.test(p.args)).map((p) => p.args.slice(0, 120)).join(' || '))

  // ---- the stand-in model, inside the same Linux
  const [cmd, args] = WIN ? ['wsl.exe', ['-d', DISTRO, '-u', 'root', '--exec', '/bin/bash', '-c', 'exec node -']] : [process.execPath, ['-']]
  standIn = spawn(cmd, args, { stdio: ['pipe', fs.openSync(path.join(OUT, 'stand-in.out'), 'a'), fs.openSync(path.join(OUT, 'stand-in.out'), 'a')] })
  standIn.stdin.end(fs.readFileSync(path.join(HERE, 'stand-in.js')))
  const standInUp = () => sh(`node -e "fetch('http://127.0.0.1:18927/v1/models').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"`).code === 0
  check('setup', 'the stand-in model answers inside the Linux', await until(standInUp, 60000, 2000))

  // ---- what the user would set up: the provider, the agent package from GitHub, a small package to test
  await gql('mutation($i:CustomProviderInputObject!){createCustomProvider(input:$i){__typename}}', { i: { name: 'Stand-in 927', baseUrl: 'http://127.0.0.1:18927/v1', apiKey: 'not-a-key' } })
  await gql('mutation($i:ImportAgentPackageInput!){importAgentPackage(input:$i){__typename}}', { i: { sourceKind: 'GITHUB_REPOSITORY', source: 'https://github.com/AutoByteus/autobyteus-agents' } })
  const pack = `${RUN}/package`
  const made = sh(`set -e
rm -rf '${RUN}'; mkdir -p '${pack}/agents/echo-927w' '${pack}/agent-teams/pair-927w' '${RUN}/workspace'
printf -- '---\\nname: Echo 927\\ndescription: Small agent under test for the Windows check.\\ncategory: test\\n---\\nYou answer a short test message.\\n' > '${pack}/agents/echo-927w/agent.md'
printf '{"toolNames":[]}\\n' > '${pack}/agents/echo-927w/agent-config.json'
printf -- '---\\nname: Pair 927\\ndescription: Small team for the Windows check.\\ncategory: test\\n---\\nOne member.\\n' > '${pack}/agent-teams/pair-927w/team.md'
printf '{"coordinatorMemberName":"echo","members":[{"memberName":"echo","ref":"echo-927w","refType":"agent","refScope":"shared"}],"handoffs":[]}\\n' > '${pack}/agent-teams/pair-927w/team-config.json'
chmod -R 777 '${RUN}'; find '${RUN}' -type f`)
  check('setup', 'the small package to test is written', made.code === 0, made.code ? made.err : undefined)
  const definitions = (await gql('{agentDefinitions{id name toolNames}}')).agentDefinitions
  const creator = definitions.find((d) => d.id === 'agent-package-creator')
  check('API-28', 'the published Agent Package Creator is there and lists both tools',
    creator && creator.toolNames.includes('start_evaluation_instance') && creator.toolNames.includes('stop_evaluation_instance'), creator?.toolNames)
  const snapshots = async () => (await gql('{providerModelCatalogSnapshots(runtimeKind:"autobyteus"){ownerProvider{id name} llmModels{modelIdentifier}}}')).providerModelCatalogSnapshots
  const mine = (await snapshots()).find((s) => s.ownerProvider.name === 'Stand-in 927')
  if (mine && !mine.llmModels.length) await gql('mutation($p:String!){ensureProviderModelCatalog(providerId:$p,runtimeKind:"autobyteus"){__typename}}', { p: mine.ownerProvider.id })
  const model = (await snapshots()).find((s) => s.ownerProvider.name === 'Stand-in 927')?.llmModels[0]?.modelIdentifier
  check('setup', "the stand-in's model is offered", model, model)
  const created = (await gql('mutation($i:CreateAgentRunInput!){createAgentRun(input:$i){success message runId}}',
    { i: { agentDefinitionId: 'agent-package-creator', runtimeKind: 'autobyteus', llmModelIdentifier: model, autoExecuteTools: true, workspaceRootPath: `${RUN}/workspace` } })).createAgentRun
  builder = created.runId
  check('API-28', 'a conversation with the Agent Package Creator starts', created.success && builder, created.success ? builder : created.message)

  // ---- API-28: start
  const first = await startInstance(pack)
  const answer = first.answer
  say('start answered:', first.text.slice(0, 1500))
  if (!answer?.instanceId) { check('API-28', 'start_evaluation_instance answers with an instance', false, first.text.slice(0, 900)); return }
  check('API-28', 'the answer has instanceId, address, credentialFile, nodeJsProgram, memoryFolder, agents and teams',
    ['instanceId', 'address', 'credentialFile', 'nodeJsProgram', 'memoryFolder'].every((k) => typeof answer[k] === 'string' && answer[k])
      && answer.agents?.some((a) => a.id === 'echo-927w') && answer.teams?.some((t) => t.id === 'pair-927w'), { seconds: first.seconds, keys: Object.keys(answer) })
  check('API-28', 'no loadIssue and no keysNotCopied', [...(answer.agents ?? []), ...(answer.teams ?? [])].every((d) => !d.loadIssue) && !answer.keysNotCopied, { agents: answer.agents, teams: answer.teams, keysNotCopied: answer.keysNotCopied })
  const one = describe(answer)
  check('API-28', "the instance's server runs in the Linux and its folder is there", one.pid && one.tree.length > 0 && exists(one.folder), { folder: one.folder, pid: one.pid, programs: one.tree.map((p) => p.args.slice(0, 90)) })

  // ---- API-29: the skill's scripts, at the path the app tells the agent
  const told = WIN ? read('/tmp/api927w-stand-in.log') : fs.readFileSync('/tmp/api927w-stand-in.log', 'utf8')
  const skillFile = told.match(/system-prompt names (\S*agent-package-evaluation\/SKILL\.md)/)?.[1]
  const scripts = `${path.posix.dirname(skillFile ?? '')}/scripts`
  check('API-29', "the app tells the agent where the skill is, and the skill's two scripts are there", skillFile && exists(`${scripts}/instance.mjs`), { skillFile })
  const sums = sh(`cd '${scripts}' && (sha256sum instance.mjs scan-transcript.mjs 2>/dev/null || shasum -a 256 instance.mjs scan-transcript.mjs)`).out
  check('API-29', 'the scripts are the ones of autobyteus-agents 1a98f08', Object.entries(SKILL_SHA).every(([name, sha]) => sums.includes(`${sha}  ${name}`)), sums.trim().split('\n'))
  const run = await skillTurn(answer, 'instance', scripts, model, 'API-29')
  const records = sh(`cd '${answer.memoryFolder}/agents/${run}' && ls && grep -c '${ANSWER}' raw_traces*.jsonl`)
  check('API-29', "the tested agent's run record is in memoryFolder, with its answer", records.code === 0 && /raw_traces/.test(records.out), records.out.trim().split('\n'))
  const scanned = await bash(`"${answer.nodeJsProgram}" "${scripts}/scan-transcript.mjs" "${answer.memoryFolder}" --allow "${RUN}" --allow "${one.folder}" --marker "${DATA}"; echo "exit=$?"`)
  check('API-29', 'scan-transcript.mjs reads the records and finds nothing', /[1-9]\d* records, \d+ tool calls, 0 findings\nexit=0/.test(scanned.stdout || ''), (scanned.stdout || scanned.raw || '').slice(0, 900))
  await shot('after-scan')

  // ---- API-28: stop
  const tree = treeOf(one.pid)
  const stopped = await stopInstance(answer)
  check('API-28', 'stop_evaluation_instance answers {"stopped":true}', stopped === '{"stopped":true}', stopped)
  await sleep(5000)
  check('API-28', "the instance's process tree and folder are gone", tree.length > 0 && left(tree).length === 0 && !exists(one.folder), { had: tree.length, left: left(tree).map((p) => p.args.slice(0, 90)), folder: exists(one.folder) })
  const after = await gql('{agentDefinitions{id} agentTeamDefinitions{id} agentPackages{path}}').catch(async () => gql('{agentDefinitions{id} agentTeamDefinitions{id}}'))
  check('API-28', "the app itself has neither the tested agent nor the tested team", !after.agentDefinitions.some((d) => d.id === 'echo-927w') && !after.agentTeamDefinitions.some((d) => d.id === 'pair-927w'))
  const traces = sh(`cd '${DATA}' && grep -rlaE --exclude-dir=node_modules '${answer.instanceId}|echo-927w|echo_927|pair-927w|${ANSWER}' . 2>/dev/null; echo ---; find . -iname '*echo*927*'`)
  const [named, byName] = traces.out.split('---\n').map((t) => (t || '').split('\n').filter(Boolean))
  const elsewhere = named.filter((f) => !f.includes(builder) && !/(^|\/)logs\//.test(f) && !/\.log$/.test(f))
  say("files of the app's data that name the test:", JSON.stringify(named))
  check('API-28', "the app's data holds nothing of the test outside the builder's own conversation and the logs", elsewhere.length === 0 && byName.length === 0, { elsewhere, byName })

  // ---- API-30: two at once
  const a = await startInstance(pack), b = await startInstance(pack)
  const two = [a.answer, b.answer]
  check('API-30', 'a second instance starts beside the first', two.every((x) => x?.instanceId) && a.answer.instanceId !== b.answer.instanceId && a.answer.address !== b.answer.address, two.map((x) => x && [x.instanceId, x.address]))
  if (two.every((x) => x?.instanceId)) {
    const both = two.map(describe)
    check('API-30', 'both servers run', both.every((x) => x.pid && x.tree.length > 0), both.map((x) => x.pid))
    await skillTurn(a.answer, 'instance-a', scripts, model, 'API-30')
    await skillTurn(b.answer, 'instance-b', scripts, model, 'API-30')
    const stops = [await stopInstance(a.answer), await stopInstance(b.answer)]
    await sleep(5000)
    check('API-30', 'both stop, and no process or folder of either is left', stops.every((s) => s === '{"stopped":true}') && both.every((x) => left(x.tree).length === 0 && !exists(x.folder)), { stops, left: both.map((x) => left(x.tree).length) })
  }

  // ---- API-31: quit with an instance running, then the next start
  const kept = await startInstance(pack)
  if (!kept.answer?.instanceId) { check('API-31', 'an instance starts before the quit', false, kept.text.slice(0, 600)); return }
  const run31 = describe(kept.answer)
  check('API-31', 'an instance runs when the app is quit', run31.pid && run31.tree.length > 0 && exists(run31.folder), { pid: run31.pid, folder: run31.folder })
  check('API-31', 'the app quits when its window is closed', await quitApp())
  await sleep(10000)
  if (WIN) say('running distributions after the quit:', spawnSync('wsl.exe', ['--list', '--running', '--quiet'], { encoding: 'utf8', env: { ...process.env, WSL_UTF8: '1' } }).stdout.replace(/[\0\r]/g, '').trim() || '(none)')
  check('API-31', 'no process of the instance is left after the quit', left(run31.tree).length === 0, left(run31.tree).map((p) => p.args.slice(0, 90)))
  say('instance folders after the quit, before the next start:', JSON.stringify(evaluationFolders(path.posix.dirname(run31.folder))))
  check('setup', 'the stand-in, the model provider here, is still up after the quit', standInUp())
  await startApp('second')
  const again = await waitServer(10 * 60000)
  check('API-31', 'the app starts again', again !== null, { seconds: again })
  if (again === null) return
  await until(() => gql('{__typename}').then(() => true, () => false), 180000, 3000)
  await sleep(10000)
  check('API-31', 'after the next start no instance folder and no instance process is left', !exists(run31.folder) && evaluationFolders(path.posix.dirname(run31.folder)).length === 0 && left(run31.tree).length === 0, { folders: evaluationFolders(path.posix.dirname(run31.folder)) })
  const appLog = WIN ? path.join(process.env.USERPROFILE, '.autobyteus', 'logs', 'app.log') : path.join(DATA, '..', 'logs', 'app.log')
  const brought = fs.existsSync(appLog) ? fs.readFileSync(appLog, 'utf8').split('\n').filter((l) => /Running runs after the restart|was not brought back/.test(l)) : []
  say("the app's log about runs after the restart:", JSON.stringify(brought.map((l) => l.replace(/^.*?(stdout|stderr)\] /, ''))))
  const reload = (await snapshots()).find((s) => s.ownerProvider.name === 'Stand-in 927')
  if (reload && !reload.llmModels.length) await gql('mutation($p:String!){ensureProviderModelCatalog(providerId:$p,runtimeKind:"autobyteus"){__typename}}', { p: reload.ownerProvider.id })
  const goesOn = await chat(builder, 'hello again 927w', 180000)
  check('API-31', 'the conversation goes on after the restart', goesOn.end === 'TURN_COMPLETED' && goesOn.text.includes(ANSWER), { end: goesOn.end, error: goesOn.error, text: goesOn.text.slice(-200) })
  await shot('after-restart')
}

try { await main() }
catch (error) { check('script', 'the check ran to its end', false, String(error.stack || error).slice(0, 1500)) }
finally {
  if (child && !child.ended) await quitApp().catch(() => child.kill())
  standIn?.kill()
  try { fs.writeFileSync(path.join(OUT, 'stand-in-requests.log'), WIN ? read('/tmp/api927w-stand-in.log') : fs.readFileSync('/tmp/api927w-stand-in.log', 'utf8')) } catch {}
  const failed = results.filter((r) => !r.ok)
  say(`RESULT ${results.length - failed.length}/${results.length} passed`, failed.map((r) => `[${r.id}] ${r.name}`).join('; '))
  process.exit(failed.length ? 1 : 0)
}
