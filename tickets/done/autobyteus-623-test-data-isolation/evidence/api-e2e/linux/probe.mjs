// autobyteus-623 DEC-007 (b): run THIS branch's Electron main (unpackaged, `electron .` in autobyteus-web) in a Linux
// container under xvfb-run (X authorization), dbus and an unlocked gnome-keyring, and report: the main's environment
// names, whether the X display opened and a window appeared, safeStorage's backend, and (outside, by run-variant.sh) the
// keyring's items before and after. Variants:
//   isolated           env from the branch's buildIsolatedLaunchEnvironment (polluted caller incl. XDG_CURRENT_DESKTOP=GNOME)
//   isolated-no-xauth  the same without XAUTHORITY (the baseline list before CR-001)
//   direct-e2e         e2e profile, the caller's desktop variables kept (the switch alone decides the backend)
//   direct-production  production profile, desktop variables kept (no switch: what the switch prevents)
// `--no-sandbox`: Chromium's SUID sandbox helper is not set up in this test container (a container artifact).
import { spawn, execFileSync } from 'node:child_process'
import fs from 'node:fs'
import net from 'node:net'
import os from 'node:os'
import path from 'node:path'
import { createRequire } from 'node:module'
const WEB = '/home/tester/src/autobyteus-web'
const require = createRequire(path.join(WEB, 'package.json'))
const electronBin = require('electron')
const WebSocket = createRequire('/home/tester/src/autobyteus-server-ts/package.json')('ws')
const { buildIsolatedLaunchEnvironment } = await import(path.join(WEB, 'scripts/electron-launch/launchEnvironment.mjs'))
const variant = process.argv[2]
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const freePort = () => new Promise((resolve) => { const s = net.createServer(); s.listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => resolve(port)) }) })
const desktop = { XDG_CURRENT_DESKTOP: 'GNOME', DESKTOP_SESSION: 'gnome' }
const pollution = { DATABASE_URL: 'file:/home/tester/made-up-live/db/production.db', AUTOBYTEUS_DATA_DIR: '/home/tester/made-up-live', OPENAI_API_KEY: 'made-up-not-a-key', ENABLE_X: '1', AUTOBYTEUS_AGENT_PACKAGE_ROOTS: '/home/tester/made-up-agents' }
const caller = { ...process.env, ...desktop }
const port = await freePort()
const dataRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'e2e-root-'))
let env
if (variant === 'isolated' || variant === 'isolated-no-xauth') {
  env = { ...buildIsolatedLaunchEnvironment({ sourceEnv: { ...caller, ...pollution }, launch: { port, dataRoot } }) }
  if (variant === 'isolated-no-xauth') delete env.XAUTHORITY
} else if (variant === 'direct-e2e') {
  env = { ...caller, AUTOBYTEUS_ELECTRON_LAUNCH_PROFILE: 'e2e', AUTOBYTEUS_ELECTRON_SERVER_PORT: String(port), AUTOBYTEUS_ELECTRON_DATA_ROOT: dataRoot }
} else if (variant === 'direct-production') {
  env = { ...caller }
} else throw new Error(`unknown variant ${variant}`)
const out = { variant, callerHad: { DISPLAY: !!caller.DISPLAY, XAUTHORITY: !!caller.XAUTHORITY, DBUS: !!caller.DBUS_SESSION_BUS_ADDRESS, XDG_CURRENT_DESKTOP: caller.XDG_CURRENT_DESKTOP } }
const inspectPort = await freePort()
const child = spawn(electronBin, [`--inspect=127.0.0.1:${inspectPort}`, '--no-sandbox', '.'], { cwd: WEB, env, stdio: ['ignore', 'pipe', 'pipe'] })
const logs = []; child.stdout.on('data', (d) => logs.push(String(d))); child.stderr.on('data', (d) => logs.push(String(d)))
let exited = null; child.on('exit', (code, signal) => { exited = { code, signal } })
out.mainEnvNames = await (async () => { await sleep(1500); try { return fs.readFileSync(`/proc/${child.pid}/environ`, 'utf8').split('\0').filter(Boolean).map((l) => l.split('=')[0]).sort() } catch { return null } })()
const evaluate = async (expression) => {
  const list = await (await fetch(`http://127.0.0.1:${inspectPort}/json/list`)).json()
  const ws = new WebSocket(list[0].webSocketDebuggerUrl)
  await new Promise((r, j) => { ws.once('open', r); ws.once('error', j) })
  const result = await new Promise((resolve) => { ws.on('message', (raw) => { const m = JSON.parse(String(raw)); if (m.id === 1) resolve(m.result) }); ws.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression: `(async () => { const { app, safeStorage, BrowserWindow } = process.mainModule.require('electron'); ${expression} })()`, awaitPromise: true, returnByValue: true } })) })
  ws.close(); return result?.result?.value ?? { error: JSON.stringify(result?.exceptionDetails ?? result).slice(0, 400) }
}
let ready = null
for (let i = 0; i < 60 && !exited; i++) { await sleep(1000); try { ready = await evaluate('return app.isReady()'); if (ready === true) break } catch {} }
out.appReady = ready === true
if (ready === true) {
  out.secretStore = await evaluate(`const available = safeStorage.isEncryptionAvailable(); let encrypted = null; if (available) encrypted = safeStorage.encryptString('autobyteus-623 probe').length; return { available, backend: safeStorage.getSelectedStorageBackend(), encryptedBytes: encrypted, switches: { passwordStore: app.commandLine.getSwitchValue('password-store') || null } }`)
  let windows = []
  for (let i = 0; i < 150 && !exited; i++) { windows = await evaluate('return BrowserWindow.getAllWindows().map((w) => ({ visible: w.isVisible(), bounds: w.getBounds(), url: w.webContents.getURL().slice(0, 80) }))').catch(() => []); if (Array.isArray(windows) && windows.some((w) => w.visible)) break; await sleep(1000) }
  out.windows = windows
  try { execFileSync('import', ['-window', 'root', `/tmp/${variant}.png`], { env: process.env }); out.screenshot = `/tmp/${variant}.png` } catch (e) { out.screenshot = `failed: ${String(e.message).slice(0, 120)}` }
}
out.exitedEarly = exited
out.logTail = logs.join('').split('\n').filter((l) => /X11|display|Authorization|XAUTH|Missing X|password|keyring|libsecret|Startup failed|Error/i.test(l)).slice(-12)
child.kill('SIGTERM'); for (let i = 0; i < 20 && !exited; i++) await sleep(500); if (!exited) child.kill('SIGKILL')
out.pollutionInMainEnv = (out.mainEnvNames ?? []).filter((n) => n in pollution)
console.log('PROBE_RESULT ' + JSON.stringify(out))
