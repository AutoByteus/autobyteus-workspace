// API-840-AC2: real Electron, real compiled preload.js / windowsIpc.js / windowsSetup.js of ced93e8ea9.
// Only the Windows commands are replaced: run() starts a real child process that fails as shutdown.exe did in P-1.
const path = require('node:path')
const fs = require('node:fs')
const { execFile } = require('node:child_process')
const { promisify } = require('node:util')
const { app, BrowserWindow } = require('electron')
const built = process.argv[2], work = process.argv[3], mode = process.argv[4]
app.setPath('userData', path.join(work, 'userData'))
const { WindowsSetup } = require(path.join(built, 'electron/windows/windowsSetup.js'))
const { WindowsIpc } = require(path.join(built, 'electron/windows/windowsIpc.js'))
const { EMBEDDED_ENTRY_ID } = require(path.join(built, 'electron/nodeRegistryTypes.js'))
const out = (...a) => process.stdout.write(a.join(' ') + '\n')
const calls = [], logged = []
const refusal = 'The system could not find the environment option that was entered.(203)'
const host = {
  target: { name: 'AutoByteus' },
  run: async (file, args) => {
    calls.push([file, ...args].join(' '))
    return (await promisify(execFile)('/bin/sh', ['-c', `echo '${refusal}' >&2; exit 203`])).stdout
  },
}
app.whenReady().then(async () => {
  const win = new BrowserWindow({ show: false, webPreferences: { preload: path.join(built, 'electron/preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: false } })
  const registry = { isOwnedMainFrame: () => true, getEntryIdForShell: () => EMBEDDED_ENTRY_ID, broadcast: (channel, state) => win.webContents.send(channel, state) }
  const setup = new WindowsSetup(host, {}, state => registry.broadcast('windows-setup:state', state), message => logged.push(message))
  new WindowsIpc(registry, setup, {}).install({})
  // The state a PC with WSL just turned on is in (step 1, restart pending).
  setup.state = { ...setup.state, step: 'wsl', status: 'needsUser', failure: { code: 'RESTART_PENDING', detail: '' }, steps: { ...setup.state.steps, wsl: 'running' } }
  fs.writeFileSync(path.join(work, 'page.html'), '<!doctype html><title>p</title>')
  await win.loadFile(path.join(work, 'page.html'))
  const result = await win.webContents.executeJavaScript(`(async () => {
    const seen = []
    window.electronAPI.onWindowsSetupState(s => seen.push(s))
    const clicks = []
    for (const n of [1, 2]) {
      try { const s = await window.electronAPI.actWindowsSetup('restartNow'); clicks.push({ n, rejected: null, step: s.step, status: s.status, failure: s.failure }) }
      catch (e) { clicks.push({ n, rejected: String(e.message || e) }) }
    }
    await new Promise(r => setTimeout(r, 200))
    const after = await window.electronAPI.getWindowsSetupState()
    return { clicks, published: seen.map(s => ({ status: s.status, failure: s.failure })), after: { step: after.step, status: after.status, failure: after.failure } }
  })()`)
  out('main code:', mode)
  out(JSON.stringify(result, null, 1))
  out('commands run:', JSON.stringify(calls))
  out('main log:', JSON.stringify(logged))
  out('app still running, window alive:', String(!win.isDestroyed() && !win.webContents.isCrashed()))
  app.exit(0)
}).catch(e => { out('PROBE ERROR', e.stack); app.exit(1) })
