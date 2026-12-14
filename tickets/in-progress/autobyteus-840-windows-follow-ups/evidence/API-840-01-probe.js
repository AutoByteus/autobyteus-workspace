// API-840-01/02 (AC-1, AC-2) on the real PC. Runs under the installed app's own runtime (ELECTRON_RUN_AS_NODE=1).
// Every restart asked for is 600 s ahead and cancelled with shutdown /a. Nothing is installed or changed.
const { execFileSync } = require('node:child_process')
const path = require('node:path')
const installed = process.argv[2]
const fixed = path.join(__dirname, 'fixed')
const log = (...a) => console.log(new Date().toISOString(), ...a)
const system = (file, args) => execFileSync(process.env.SystemRoot + '\\System32\\' + file, args, { stdio: 'pipe', encoding: 'utf8' })
const abort = () => { try { system('shutdown.exe', ['/a']); return 'shutdown /a: exit 0, a scheduled restart is now cancelled' } catch (e) { return 'shutdown /a: exit ' + e.status + ' (1116 = no restart was scheduled)' } }
const text = e => String(e.stderr || e.message).trim()
const { WslHost } = require(path.join(fixed, 'wslHost.js'))
const { WindowsSetup } = require(path.join(fixed, 'windowsSetup.js'))
const real = new WslHost({ name: 'AutoByteus' })

// The built setup asks for '/r /t 0'. Only that call is let through, and it is changed to 600 s.
function setupWithPendingRestart(lines) {
  const host = {
    target: real.target,
    run: (file, args) => {
      if (file !== 'shutdown.exe' || args.join(' ') !== '/r /t 0') throw new Error('probe refuses: ' + file + ' ' + args.join(' '))
      return real.run(file, ['/r', '/t', '600'])
    },
  }
  const setup = new WindowsSetup(host, {}, () => {}, message => lines.push(message))
  setup.state = { ...setup.state, step: 'wsl', status: 'needsUser', failure: { code: 'RESTART_PENDING', detail: '' } }
  return setup
}
async function clickRestartNow(label) {
  const lines = [], state = await setupWithPendingRestart(lines).act('restartNow')
  log(label, '| step', state.step, state.status, state.failure.code, '| detail:', JSON.stringify(state.failure.detail), '| app log:', JSON.stringify(lines))
}

;(async () => {
  log('runtime electron', process.versions.electron, '| session is', /S-1-16-12288/.test(system('whoami.exe', ['/groups'])) ? 'ELEVATED' : 'not elevated (medium integrity)')
  try {
    try {
      await new (require(installed).WslHost)({ name: 'AutoByteus' }).run('shutdown.exe', ['/r', '/t', '600'])
      log('A installed beta.2 | run() returned: Windows accepted', '|', abort())
    } catch (e) { log('A installed beta.2 | run() failed: exit', e.code, text(e)) }
    try {
      await real.run('shutdown.exe', ['/r', '/t', '600'])
      log('B fix, AC-1 | run() returned: Windows accepted the restart')
    } catch (e) { log('B fix, AC-1 | run() failed: exit', e.code, text(e)); return }
    await clickRestartNow('C fix, AC-2 | Restart now while Windows must refuse (one is already scheduled)')
    log('D |', abort())
    await clickRestartNow('E fix, AC-1 | Restart now with nothing scheduled')
    log('F |', abort())
  } finally { log('G end |', abort()) }
})()
