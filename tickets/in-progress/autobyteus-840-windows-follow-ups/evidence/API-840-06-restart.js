// API-840-06 (AC-1): the fixed code's own "Restart now", unaltered: a real shutdown.exe /r /t 0.
const fs = require('node:fs'), path = require('node:path')
const fixed = path.join(__dirname, 'fixed')
const { WslHost } = require(path.join(fixed, 'wslHost.js'))
const { WindowsSetup } = require(path.join(fixed, 'windowsSetup.js'))
const log = (...a) => fs.appendFileSync(path.join(__dirname, 'restart.log'), new Date().toISOString() + ' ' + a.join(' ') + '\n')
const lines = []
const setup = new WindowsSetup(new WslHost({ name: 'AutoByteus' }), {}, () => {}, message => lines.push(message))
setup.state = { ...setup.state, step: 'wsl', status: 'needsUser', failure: { code: 'RESTART_PENDING', detail: '' } }
log("calling act('restartNow')")
setup.act('restartNow').then(state => log('returned | detail', JSON.stringify(state.failure.detail), '| app log', JSON.stringify(lines)))
