// X-2 of autobyteus-928: an application's backend in the packaged macOS app, over the fd-3 message pipe.
// Adapted from autobyteus-49's API-probe-message-channel.mjs; every mark is invented and the model is scripted.
import { spawn, execFileSync } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import { connect, nodeClient } from './page.mjs'

const SCRATCH = '/private/tmp/dlv928'
const CLONE = `${SCRATCH}/clone`
const dataRoot = `${SCRATCH}/data/x2`
const CONTROL = 47564
const SERVER = 47563
const serverUrl = `http://127.0.0.1:${SERVER}`
const { buildConfigurationProbePackage, CONFIGURATION_PROBE_APPLICATION_ID } =
  await import(`${CLONE}/autobyteus-server-ts/tests/fixtures/application-configuration/build-package.mjs`)

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
const tag = randomBytes(4).toString('hex')
const UNIT = 'é€𝄞水'
const MARKS = { answer: `mk928-answer-${tag}`, notice: `mk928-notice-${tag}`, call: `mk928-call-${tag}`, frame: `mk928-frame-${tag}`,
  unterminatedAnswer: `mk928-after-unterminated-${tag}`, large: UNIT.repeat(4) }
const PRINTED = { line: `mk928-printed-${tag}`, child: `mk928-child-${tag}`, partial: `mk928-partial-${tag}`, childPartial: `mk928-childpartial-${tag}` }
const ERROR_MARK = `mk928-error-${tag}`
const MODEL_KEY = 'probe928-model'

const results = []
const check = (name, ok, detail = '') => { results.push({ ok }); console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ` | ${detail}` : ''}`) }
const waitFor = async (label, read, timeoutMs = 120_000) => {
  const deadline = Date.now() + timeoutMs
  let lastError = ''
  while (Date.now() < deadline) {
    try { const value = await read(); if (value) return value } catch (error) { lastError = String(error?.message ?? error) }
    await sleep(300)
  }
  throw new Error(`Timed out waiting for ${label}. ${lastError}`)
}

const modelRequests = []
const model = http.createServer(async (req, res) => {
  if (req.method === 'GET') {
    res.setHeader('content-type', 'application/json')
    return res.end(JSON.stringify({ models: [{ key: MODEL_KEY, max_context_length: 65536, loaded_instances: [{ config: { context_length: 65536 } }] }] }))
  }
  let raw = ''
  for await (const chunk of req) raw += chunk
  modelRequests.push(raw)
  const chunk = (delta, finish) => ({ id: `s-${modelRequests.length}`, object: 'chat.completion.chunk', created: 1, model: MODEL_KEY, choices: [{ index: 0, delta, finish_reason: finish }] })
  res.writeHead(200, { 'content-type': 'text/event-stream' })
  res.end(`data: ${JSON.stringify(chunk({ role: 'assistant', content: 'OK.' }, null))}\n\ndata: ${JSON.stringify(chunk({}, 'stop'))}\n\ndata: [DONE]\n\n`)
})
await new Promise((resolve) => model.listen(47572, '127.0.0.1', resolve))
const origin = 'http://127.0.0.1:47572'
const saw = (text) => modelRequests.some((r) => r.includes(text))

const WRAPPER = `import base from "./probe-entry-928.mjs";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const UNIT = ${JSON.stringify(UNIT)};
const fromChild = (code) => spawnSync(process.execPath, ["-e", code], { stdio: "inherit" });

export default {
  ...base,
  lifecycle: {
    ...base.lifecycle,
    onStop: async (context) => {
      const steps = path.join(context.storage.rootPath, "stop-steps.log");
      process.once("exit", (code) => fs.appendFileSync(steps, "exit " + code + "\\n"));
      for (let step = 1; step <= 5; step += 1) {
        console.log("stop step " + step + " (console)");
        process.stdout.write("stop step " + step + " (stdout)\\n");
        process.stderr.write("stop step " + step + " (stderr)\\n");
        await new Promise((resolve) => setTimeout(resolve, 50));
        fs.appendFileSync(steps, "step " + step + "\\n");
      }
    },
  },
  queries: {
    ...base.queries,
    workerInfo: async () => ({ pid: process.pid, ppid: process.ppid, node: process.version, electron: process.versions.electron ?? null, fd3: (() => { try { return fs.fstatSync(3).isSocket() ? "socket" : fs.fstatSync(3).isFIFO() ? "pipe" : "other"; } catch (e) { return "none"; } })() }),
    sendMarked: async ({ bindingId, answerMark, noticeMark, callMark }, context) => {
      await context.publishNotification("probe928.notice", { text: noticeMark });
      await context.agentExecution.sendInput({ address: { bindingId, memberAddress: null }, input: { text: callMark } });
      return { text: answerMark };
    },
    printMarked: async ({ line, childLine }) => {
      console.log(line);
      fromChild("console.log(" + JSON.stringify(childLine) + ")");
      return { printed: true };
    },
    failMarked: async ({ message }) => { throw new Error(message); },
    large: async ({ repeat }) => ({ text: UNIT.repeat(repeat) }),
    printThenAnswer: async ({ partial, childPartial, answerMark }) => {
      process.stdout.write(partial);
      fromChild("process.stdout.write(" + JSON.stringify(childPartial) + ")");
      return { text: answerMark };
    },
  },
  webSocketRoutes: [...base.webSocketRoutes, {
    path: "/echo",
    open: async (_request, session) => ({
      onMessage: async (frame) => { await session.send("echo:" + frame.text); },
      onClose() {},
    }),
  }],
};
`

const filesUnder = (dir) => {
  if (!fs.existsSync(dir)) return []
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name)
    return entry.isDirectory() ? filesUnder(full) : entry.isFile() ? [full] : []
  })
}
const findByName = (name) => filesUnder(dataRoot).filter((f) => path.basename(f) === name)
const workerLog = (name) => findByName(name).find((f) => f.includes(`${path.sep}applications${path.sep}`))
const readIf = (file) => (file && fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '')
const alive = (pid) => { try { process.kill(pid, 0); return true } catch { return false } }
const countLines = (text, pattern) => text.split('\n').filter((line) => pattern.test(line)).length
const STOPPED = 'step 1\nstep 2\nstep 3\nstep 4\nstep 5\nexit 0\n'
const stopRecord = () => readIf(findByName('stop-steps.log')[0])
const clearStopRecord = () => { for (const f of findByName('stop-steps.log')) fs.rmSync(f) }
const instanceLogs = []

const searchLogs = (label) => {
  const files = [
    ...filesUnder(dataRoot).filter((f) => path.relative(dataRoot, f).split(path.sep).includes('logs') || f.endsWith('.log')),
    ...filesUnder(`${SCRATCH}/home/Library/Logs`),
    ...instanceLogs.filter((f) => fs.existsSync(f)),
  ]
  console.log(`     ${label}: searched ${files.length} log files:`)
  for (const f of files) console.log(`       ${f.replace(SCRATCH + '/', '')} (${fs.statSync(f).size} bytes)`)
  const found = []
  for (const f of files) { const text = fs.readFileSync(f, 'utf8'); for (const [name, mark] of Object.entries(MARKS)) if (text.includes(mark)) found.push(`${name} in ${f.replace(SCRATCH + '/', '')}`) }
  check(`${label}: no log holds a mark of an answer, notification, frame, call or large answer`, found.length === 0, found.join('; ') || Object.keys(MARKS).join(', '))
  check(`${label}: server.log and the app log are among the searched files`, files.some((f) => path.basename(f) === 'server.log') && files.some((f) => path.basename(f) === 'app.log'))
  check(`${label}: control, the same search finds the printed line`, files.some((f) => fs.readFileSync(f, 'utf8').includes(PRINTED.line)))
}

// Asynchronous on purpose: the scripted model lives in this process and must answer while the app starts.
const cli = async (...args) => {
  const stdout = await new Promise((resolve) => {
    const child = spawn('bash', [`${SCRATCH}/scripts/iso.sh`, ...args], { stdio: ['ignore', 'pipe', 'pipe'] })
    let text = ''
    child.stdout.on('data', (c) => { text += c })
    child.stderr.on('data', (c) => { text += c })
    const limit = setTimeout(() => child.kill('SIGKILL'), 240_000)
    child.on('close', () => { clearTimeout(limit); resolve(text) })
  })
  const parsed = JSON.parse(stdout.slice(stdout.indexOf('{')))
  if (!parsed.ok) throw new Error(`iso ${args[0]}: ${stdout.slice(0, 800)}`)
  return parsed.result
}
let instance = null
let page = null
let node = null
const startApp = async () => {
  instance = await cli('start', '--app', `${SCRATCH}/new/AutoByteus.app`, '--data-root', dataRoot, '--control-port', String(CONTROL), '--server-port', String(SERVER))
  instanceLogs.push(instance.logPath)
  console.log(`     app started: ${instance.instanceId}, pid ${instance.pid}`)
  page = await waitFor('the app window', () => connect(CONTROL), 60_000)
  node = nodeClient(page, serverUrl)
}
/** Quit as a user does: only the app's main process is signalled, and it is given time to stop its server and workers. */
const quitApp = async (workerPid) => {
  page.close()
  const started = Date.now()
  process.kill(instance.pid, 'SIGTERM')
  await waitFor('the app to exit', () => !alive(instance.pid), 90_000)
  check('quit: the app exits by itself', true, `${Date.now() - started} ms`)
  await waitFor('the worker to exit', () => !alive(workerPid), 30_000).catch(() => null)
  check('quit: the application worker is gone', !alive(workerPid))
  await cli('stop', instance.instanceId)
}

let pagePath = null
const paths = async () => {
  const reply = await node.rest('GET', `/rest/applications/${encodeURIComponent(applicationId)}/page`)
  if (reply.status !== 200) throw new Error(`page descriptor: ${reply.status} ${reply.text ?? JSON.stringify(reply.json).slice(0, 300)}`)
  pagePath = reply.json.pagePath
}
const query = async (name, input) => { await paths(); return node.rest('POST', `/rest${pagePath}/backend/queries/${name}`, { input }) }
const answered = async (name, input) => {
  const reply = await query(name, input)
  if (reply.status !== 200) throw new Error(`${name}: ${reply.status} ${JSON.stringify(reply.json ?? reply.text).slice(0, 600)}`)
  return reply.json.result
}
const openSocket = async (name, suffix) => {
  await paths()
  await page.evaluate(({ name, url }) => new Promise((resolve, reject) => {
    const socket = new WebSocket(url)
    window[name] = { socket, frames: [] }
    socket.onmessage = (event) => window[name].frames.push(String(event.data))
    socket.onopen = () => resolve(true)
    socket.onerror = () => reject(new Error('socket failed'))
    setTimeout(() => reject(new Error('socket timeout')), 60000)
  }), { name, url: `ws://127.0.0.1:${SERVER}/ws${pagePath}/${suffix}` })
}
const frameWith = (name, text) => page.evaluate(({ name, text }) => window[name].frames.find((f) => f.includes(text)) ?? null, { name, text })

let applicationId = null
try {
  await startApp()
  await node.gql(`mutation{ updateServerSetting(key:"LMSTUDIO_HOSTS", value:"${origin}") }`)
  const identifier = await waitFor('the scripted model to be listed', async () => {
    const data = await node.gql('mutation{reloadProviderModelCatalog(providerId:"LMSTUDIO",runtimeKind:"autobyteus"){llmModels{modelIdentifier}}}')
    return data.reloadProviderModelCatalog.llmModels.map((m) => m.modelIdentifier).find((id) => id.startsWith(MODEL_KEY))
  }, 60_000)
  console.log(`     model: ${identifier}`)

  const built = buildConfigurationProbePackage({ destination: `${SCRATCH}/data/x2-app-package`, agent: true, runtimeKind: 'autobyteus', model: identifier })
  const dist = path.join(built.applicationRoot, 'backend', 'dist')
  fs.renameSync(path.join(dist, 'entry.mjs'), path.join(dist, 'probe-entry-928.mjs'))
  fs.writeFileSync(path.join(dist, 'entry.mjs'), WRAPPER)
  const imported = await node.gql('mutation($input: ImportApplicationPackageInput!){ importApplicationPackage(input:$input){ packageId applicationCount } }',
    { input: { sourceKind: 'LOCAL_PATH', source: built.packageRoot } })
  const packageId = imported.importApplicationPackage.filter((p) => p.applicationCount > 0).at(-1).packageId
  const applications = await node.gql('{ listApplications { id localApplicationId } }')
  applicationId = applications.listApplications.find((a) => a.localApplicationId === CONFIGURATION_PROBE_APPLICATION_ID).id
  const ready = await node.rest('POST', `/rest/applications/${encodeURIComponent(applicationId)}/backend/ensure-ready`)
  check('start: the application backend becomes ready', ready.status === 200, `status ${ready.status}`)

  const worker = await answered('workerInfo', {})
  check('the worker runs on the packaged app\'s Electron Node, with the message pipe on fd 3', Boolean(worker.electron) && worker.fd3 !== 'none', `pid ${worker.pid}, node ${worker.node}, electron ${worker.electron}, fd3 ${worker.fd3}`)
  console.log(`     server process: ${execFileSync('ps', ['-o', 'command=', '-p', String(worker.ppid)], { encoding: 'utf8' }).trim().slice(0, 240)}`)

  await openSocket('x2notifications', 'backend/notifications')
  await openSocket('x2echo', 'backend/routes/echo')
  const first = `first input ${tag}`
  const run = await answered('launchProbeAgentRun', { launchRequestId: `probe928-${tag}`, text: first })
  await waitFor('the first input to reach the model', () => saw(first))
  await sleep(1500)

  const sent = await answered('sendMarked', { bindingId: run.bindingId, answerMark: MARKS.answer, noticeMark: MARKS.notice, callMark: MARKS.call })
  check('the query answer arrives', sent.text === MARKS.answer)
  check('the notification arrives on the page\'s socket', Boolean(await waitFor('notice', () => frameWith('x2notifications', MARKS.notice), 30_000).catch(() => null)))
  await page.evaluate((text) => window.x2echo.socket.send(text), MARKS.frame)
  check('the WebSocket frame comes back from the backend', Boolean(await waitFor('echo', () => frameWith('x2echo', `echo:${MARKS.frame}`), 30_000).catch(() => null)))
  check('the backend\'s call into AutoByteus reaches the model', Boolean(await waitFor('call', () => saw(MARKS.call), 60_000).catch(() => false)))

  const printed = await answered('printMarked', { line: PRINTED.line, childLine: PRINTED.child })
  const failed = await query('failMarked', { message: ERROR_MARK })
  check('an error in the backend is reported to the caller', failed.status >= 400 && JSON.stringify(failed.json ?? failed.text).includes(ERROR_MARK), `status ${failed.status}`)
  let started = Date.now()
  const big = await answered('large', { repeat: 300_000 })
  check(`a ${Buffer.byteLength(big.text, 'utf8')}-byte multi-byte answer arrives identical`, big.text === UNIT.repeat(300_000), `${Date.now() - started} ms`)
  started = Date.now()
  const after = await answered('printThenAnswer', { partial: PRINTED.partial, childPartial: PRINTED.childPartial, answerMark: MARKS.unterminatedAnswer })
  check('an answer right after output without a line break arrives identical', after.text === MARKS.unterminatedAnswer, `${Date.now() - started} ms`)
  await sleep(1500)

  const stdoutLog = workerLog('worker.stdout.log')
  const stderrLog = workerLog('worker.stderr.log')
  const out = readIf(stdoutLog)
  const err = readIf(stderrLog)
  check('the printed lines (own and child process) are in worker.stdout.log', printed.printed && out.split('\n').includes(PRINTED.line) && out.split('\n').includes(PRINTED.child))
  check('the output without a line break is in worker.stdout.log', out.includes(PRINTED.partial) && out.includes(PRINTED.childPartial))
  check('the error\'s stack is in worker.stderr.log', err.includes(`Error: ${ERROR_MARK}`) && /\n\s+at .+entry/.test(err.slice(err.indexOf(`Error: ${ERROR_MARK}`))))
  check('worker.stdout.log holds no JSON-RPC message', !out.includes('"jsonrpc"'))
  searchLogs('while running')

  // Stop and start again (a): the package is reloaded.
  clearStopRecord()
  const outBefore = readIf(stdoutLog).length
  const errBefore = readIf(stderrLog).length
  await node.gql('mutation($packageId:String!){ reloadApplicationPackage(packageId:$packageId){ packageId } }', { packageId })
  await waitFor('the old worker to exit', () => !alive(worker.pid), 30_000)
  check('reload: onStop finished every step and the worker exited 0', stopRecord() === STOPPED, JSON.stringify(stopRecord()))
  check('reload: what onStop printed is in the logs', countLines(readIf(stdoutLog).slice(outBefore), /^stop step \d \((console|stdout)\)$/) === 10 && countLines(readIf(stderrLog).slice(errBefore), /^stop step \d \(stderr\)$/) === 5)
  const again = await waitFor('an answer after the reload', async () => { const r = await query('workerInfo', {}); return r.status === 200 ? r.json.result : null }, 90_000)
  check('reload: a new worker answers', again.pid !== worker.pid, `pid ${worker.pid} -> ${again.pid}`)

  // Stop and start again (b): the user quits the app and opens it again.
  clearStopRecord()
  const outQuit = readIf(stdoutLog).length
  const errQuit = readIf(stderrLog).length
  await quitApp(again.pid)
  check('quit: onStop finished every step and the worker exited 0', stopRecord() === STOPPED, JSON.stringify(stopRecord()))
  check('quit: what onStop printed is in the logs', countLines(readIf(stdoutLog).slice(outQuit), /^stop step \d \((console|stdout)\)$/) === 10 && countLines(readIf(stderrLog).slice(errQuit), /^stop step \d \(stderr\)$/) === 5)
  await startApp()
  const third = await waitFor('an answer after the restart', async () => { const r = await query('workerInfo', {}); return r.status === 200 ? r.json.result : null }, 120_000)
  check('after the app restarts, the application answers again', third.pid !== again.pid, `pid ${again.pid} -> ${third.pid}`)
  const sentAgain = await answered('sendMarked', { bindingId: run.bindingId, answerMark: MARKS.answer, noticeMark: MARKS.notice, callMark: MARKS.call })
  check('after the restart, a query with a call into AutoByteus answers', sentAgain.text === MARKS.answer)
  await sleep(1500)
  clearStopRecord()
  await quitApp(third.pid)
  check('second quit: onStop finished every step', stopRecord() === STOPPED, JSON.stringify(stopRecord()))
  searchLogs('after every stop')
  console.log('     ----- worker.stderr.log, first 14 lines of the reported error -----')
  console.log(readIf(stderrLog).slice(readIf(stderrLog).indexOf(`Error: ${ERROR_MARK}`)).split('\n').slice(0, 8).join('\n'))
} catch (error) {
  check('the run reached its end', false, String(error?.stack ?? error).slice(0, 2000))
}
const failedCount = results.filter((r) => !r.ok).length
console.log(`SUMMARY X-2: ${results.length - failedCount} passed, ${failedCount} failed`)
model.closeAllConnections(); model.close()
process.exit(failedCount ? 1 : 0)
