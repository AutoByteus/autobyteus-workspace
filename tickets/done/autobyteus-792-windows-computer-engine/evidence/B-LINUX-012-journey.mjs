// B-LINUX-012 | build 7def4fb3e0 | Ubuntu 24.04 arm64 VM | node linux-journey.mjs <AppImage> <out dir> [app args...]
// Starts the packaged Linux app the way a user does (default profile, port 29695), attached over the DevTools port
// only to read and click the real window.
import { spawn, spawnSync, execFileSync } from 'node:child_process'
import { openSync, readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { setTimeout as delay } from 'node:timers/promises'
import { chromium } from './node_modules/playwright-core/index.mjs'

const [appImage, out, ...extra] = process.argv.slice(2)
const PORT = 29695
const log = (...a) => console.log(new Date().toISOString(), ...a)
const listeners = () => {
  const r = spawnSync('ss', ['-ltnpH', `sport = :${PORT}`], { encoding: 'utf8' })
  return { rows: r.stdout.trim().split('\n').filter(Boolean).length, pids: [...new Set([...r.stdout.matchAll(/pid=(\d+)/g)].map((m) => Number(m[1])))] }
}
const alive = (pid) => { try { return !/\) Z /.test(readFileSync(`/proc/${pid}/stat`, 'utf8')) } catch { return false } }
const ancestors = (pid) => {
  const list = []
  for (let p = pid; p > 1;) {
    const s = readFileSync(`/proc/${p}/stat`, 'utf8')
    p = Number(s.slice(s.lastIndexOf(')') + 2).split(' ')[1])
    list.push(p)
  }
  return list
}
const screen = (name) => execFileSync('import', ['-window', 'root', `${out}/${name}.png`])
const health = async () => {
  const r = await fetch(`http://127.0.0.1:${PORT}/rest/health`, { signal: AbortSignal.timeout(8000) })
  return [r.status, (await r.json()).status]
}

assert.equal(listeners().rows, 0, 'port must be free before the first start')
const output = openSync(`${out}/app-output.log`, 'a')
const app = spawn(appImage, ['--remote-debugging-port=9223', '--lang=en-US', ...extra], { stdio: ['ignore', output, output] })
let exit = null
app.on('exit', (code, signal) => { exit = { code, signal } })
log('started', appImage.split('/').pop(), 'pid', app.pid, extra.join(' '))
let holder
try {
  let browser
  for (let i = 0; i < 240 && !browser; i++) {
    assert.equal(exit, null, `the app exited early: ${JSON.stringify(exit)}`)
    browser = await chromium.connectOverCDP('http://127.0.0.1:9223').catch(() => null)
    if (!browser) await delay(500)
  }
  assert(browser, 'no DevTools connection')
  let w
  for (let i = 0; i < 240 && !w; i++) {
    for (const page of browser.contexts()[0].pages()) {
      if (await page.evaluate(() => !!window.electronAPI).catch(() => false)) w = page
    }
    if (!w) await delay(500)
  }
  assert(w, 'no app window')
  w.setDefaultTimeout(60000)
  const state = () => w.evaluate(async () => { const a = await window.electronAPI.getServerStatus(); return [a.status, a.healthCheckStatus] })
  const running = async () => {
    let last
    for (let i = 0; i < 600; i++) {
      const s = await w.evaluate(async () => (await window.electronAPI.getServerStatus()).status).catch(() => 'unreadable')
      if (s !== last) { log('server status', s); last = s }
      if (s === 'running') return
      await delay(500)
    }
    throw new Error('the server never reached running')
  }
  const servers = []
  const check = async (label) => {
    await running()
    const set = listeners()
    log(label, 'status', await state(), 'GET', await health(), 'listen pids', set.pids)
    assert.equal(set.pids.length, 1)
    assert(ancestors(set.pids[0]).includes(app.pid), 'the listener is the app’s child')
    servers.push(set.pids[0])
  }
  await check('first start')
  // Upgrade check: SEED=<name> creates an agent in this version; EXPECT=<name> requires it to be there.
  const gql = (query, variables) => w.evaluate(async ([port, query, variables]) => (await (await fetch(`http://127.0.0.1:${port}/graphql`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query, variables }) })).json()), [PORT, query, variables])
  if (process.env.SEED) {
    const made = await gql('mutation($input: CreateAgentDefinitionInput!) { createAgentDefinition(input: $input) { id name } }', { input: { name: process.env.SEED, description: 'upgrade check', instructions: 'upgrade check' } })
    log('created', JSON.stringify(made))
    assert.equal(made.data.createAgentDefinition.name, process.env.SEED)
  }
  if (process.env.EXPECT) {
    const found = (await gql('query { agentDefinitions { id name } }')).data.agentDefinitions.filter((a) => a.name === process.env.EXPECT)
    log('kept from the previous version', JSON.stringify(found))
    assert.equal(found.length, 1)
  }
  await delay(4000)
  screen('L-01-first-start')
  log('window title', await w.title(), '| url', (await w.evaluate(() => location.protocol + location.hash)))

  const text = (t) => w.getByText(t, { exact: true }).filter({ visible: true }).first()
  const click = async (t) => { await text(t).click(); log('click', t) }
  const tid = async (t) => { await w.getByTestId(t).click(); log('click', t) }
  await click('Nodes')
  await tid('node-manager-tab-phoneSetup')
  await w.getByTestId('phone-access-state').waitFor({ state: 'visible' })
  const phone = await w.getByTestId('phone-access-state').innerText()
  const network = await w.evaluate(async (port) => {
    const r = await fetch(`http://127.0.0.1:${port}/rest/remote-access/network`)
    const body = await r.json()
    return { code: r.status, network: body.network, body: body.network ? undefined : body }
  }, PORT)
  log('Phone Setup', phone, 'network', JSON.stringify(network))
  assert.equal(network.code, 200)
  // The field is new in this ticket: the previous release (BASELINE=1) does not have it.
  assert.equal(network.network.wslNetworking, process.env.BASELINE ? undefined : null)
  assert.equal(network.network.runsInContainer, false)
  assert.equal(await w.getByTestId('wsl-setup-card').count(), 0)
  screen('L-02-phone-setup')

  const openMonitor = async () => {
    await click('Settings')
    await tid('settings-nav-server-settings')
    await tid('settings-nav-server-settings-advanced')
    await click('Server Status & Logs')
    await w.getByTestId('server-monitor-restart-button').waitFor({ state: 'visible' })
  }
  await openMonitor()
  screen('L-03-server-monitor')
  const start = Date.now()
  await tid('server-monitor-restart-button')
  let last = ''
  for (let i = 0; i < 1000; i++) {
    await delay(240)
    const [s] = await state().catch(() => ['reconnecting'])
    if (last !== s) { log('transition', s, Date.now() - start); last = s }
    if (s === 'running' && !alive(servers[0])) break
  }
  await check('after Settings restart')
  assert(servers[0] !== servers[1] && !alive(servers[0]), 'a new server process, the old one gone')

  // Another program takes the port the moment a restart frees it.
  await delay(3000)
  if (!await w.getByTestId('server-monitor-restart-button').isVisible()) {
    await tid('settings-nav-server-settings')
    await tid('settings-nav-server-settings-advanced')
    if (!await w.getByTestId('server-monitor-restart-button').isVisible()) await click('Server Status & Logs')
  }
  await w.getByTestId('server-monitor-restart-button').waitFor({ state: 'visible' })
  holder = spawn(process.execPath, ['-e', `const net=require('node:net');const take=()=>{const s=net.createServer(c=>c.destroy());s.once('error',()=>setTimeout(take,5));s.listen(${PORT},'127.0.0.1',()=>console.log('HELD'))};take()`], { stdio: ['ignore', 'pipe', 'inherit'] })
  const held = new Promise((r) => holder.stdout.once('data', r))
  await tid('server-monitor-restart-button')
  await Promise.race([held, delay(60000).then(() => { throw new Error('the holder never got the port') })])
  log('another program (node, pid', holder.pid, ') holds the port')
  const alert = w.locator('.error-state [role=alert]')
  await alert.waitFor({ state: 'visible', timeout: 120000 })
  const shown = (await w.locator('.error-state').innerText()).replace(/\n+/g, ' | ')
  log('error screen:', shown)
  assert(shown.includes('Restart Server controls only this app’s managed backend.') && !shown.includes('then click'), 'Linux keeps the original guidance')
  assert(shown.includes(String(holder.pid)), 'holder not named')
  screen('L-04-port-conflict')
  holder.kill('SIGKILL')
  await delay(1000)
  await click('Restart Server')
  await check('after the port was released')
  await delay(3000)
  screen('L-05-recovered')

  // Quit as a user does: close the window.
  const windows = execFileSync('wmctrl', ['-lp'], { encoding: 'utf8' }).trim().split('\n')
  log('windows', JSON.stringify(windows))
  const main = windows.find((l) => /AutoByteus/i.test(l))
  assert(main, 'no AutoByteus window listed')
  execFileSync('wmctrl', ['-i', '-c', main.split(/\s+/)[0]])
  for (let i = 0; i < 240 && !exit; i++) await delay(500)
  assert(exit, 'the app did not exit after its window closed')
  await delay(3000)
  log('app exit', JSON.stringify(exit), '| listeners', listeners().rows, '| server processes alive', servers.filter(alive))
  assert.equal(exit.code, 0)
  assert.equal(listeners().rows, 0)
  assert.deepEqual(servers.filter(alive), [])
  log('PASS')
} catch (error) {
  log('journey failed:', error.name, error.message.split('\n').slice(0, 3).join(' / ').slice(0, 400))
  try { screen('L-99-failure') } catch {}
  process.exitCode = 1
} finally {
  holder?.kill('SIGKILL')
  if (!exit) app.kill('SIGTERM')
  await delay(2000)
  process.exit()
}
