// E21 (AC-021 on macOS): the Mac node's own main thread. (both) blocking file calls and program starts, the Mac node in
// office's folder while office's node is in the Mac's, at once; (frozen) the same while office is frozen. Timed inside
// the node. Usage: node e21.mjs <setup|both|frozen> ...
import { spawn } from 'node:child_process'
import { say, must, sh, act, shares, until, nodeId } from './vm.mjs'
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const node = (name, expression) => { const out = JSON.parse(must(name, '~/n/bin/node ~/j/insp.mjs', expression)); if (out?.error) throw new Error(out.error); return out }
const calls = (folder, rounds, tag) => `(() => {
  const fs = require('fs'), cp = require('child_process'), F = ${JSON.stringify(folder)}
  const t = {}, errors = []
  const time = (name, fn) => { const s = process.hrtime.bigint(); try { fn() } catch (e) { errors.push(name + ':' + (e.code || e.message)) } const ms = Number(process.hrtime.bigint() - s) / 1e6; t[name] = Math.max(t[name] || 0, ms) }
  fs.mkdirSync(F + '/e21', { recursive: true })
  const start = Date.now()
  for (let i = 0; i < ${rounds}; i++) {
    time('stat', () => fs.statSync(F))
    time('write', () => fs.writeFileSync(F + '/e21/${tag}-' + i + '.txt', 'x'.repeat(2000)))
    time('read', () => fs.readFileSync(F + '/e21/${tag}-' + i + '.txt'))
    time('list', () => fs.readdirSync(F + '/e21'))
    time('look', () => { fs.existsSync(F + '/e21/never-' + i) })
    if (i % 10 === 0) time('start a program there', () => { const r = cp.spawnSync('ls', ['-a'], { cwd: F }); if (r.error || r.status !== 0) throw new Error('ls ' + (r.error?.code || r.status)) })
  }
  return { rounds: ${rounds}, seconds: (Date.now() - start) / 1000, longestMs: Object.fromEntries(Object.entries(t).map(([k, v]) => [k, Math.round(v * 10) / 10])), errors: errors.length, first: errors.slice(0, 3) }
})()`
const CASES = {
  async setup() {
    const office = nodeId('office'), mac = nodeId('mac')
    await until('office shares', () => act('office', 'state').share?.state === 'ok', 90_000, 1000)
    if (!shares('mac').some((s) => s.name === 'projects' && s.state === 'connected')) act('mac', 'connect', { nodeId: office, name: 'projects' })
    must('mac', 'mkdir -p ~/j/share-mac')
    if (act('mac', 'state').share?.name !== 'macwork') say('share from the Mac:', act('mac', 'share', { name: 'macwork', folder: '/Users/admin/j/share-mac' }))
    await until('mac shares', () => act('mac', 'state').share?.state === 'ok', 90_000, 1000)
    if (!shares('office').some((s) => s.name === 'macwork' && s.state === 'connected')) act('office', 'connect', { nodeId: mac, name: 'macwork' })
    await until('office connected', () => shares('office').some((s) => s.name === 'macwork' && s.state === 'connected'), 60_000, 1000)
    await until('mac connected', () => shares('mac').some((s) => s.name === 'projects' && s.state === 'connected'), 60_000, 1000)
    say('mac fileShares', shares('mac'), '| office fileShares', shares('office'))
  },
  both() {
    say('--- both nodes make blocking calls in each other’s folder at the same time')
    const other = spawn(process.execPath, ['-e', `import('${process.env.HOME}/.cache/e834-api/tools/vm.mjs').then(({ must }) => console.log(must('office', '~/n/bin/node ~/j/insp.mjs', ${JSON.stringify(calls('/Volumes/autobyteus-files/macwork', 400, 'office'))})))`], { stdio: ['ignore', 'pipe', 'inherit'] })
    let out = ''
    other.stdout.on('data', (d) => { out += d })
    say('mac node in office’s folder:', node('mac', calls('/Volumes/autobyteus-files/projects', 400, 'mac')))
    return new Promise((resolve) => other.on('exit', () => { say('office node in the Mac’s folder:', out.trim()); resolve() }))
  },
  async frozen() {
    say('--- the storage computer (office) is frozen while the Mac node calls')
    const pid = must('office', "pgrep -f 'bin/node dist/app.js --host' | head -1")
    const all = [pid, ...must('office', `pgrep -P ${pid}`).split('\n')].join(' ')
    const probe = `(async () => {
      const fs = require('fs'), F = '/Volumes/autobyteus-files/projects', out = []
      let lag = 0, last = Date.now(); const tick = setInterval(() => { const now = Date.now(); lag = Math.max(lag, now - last - 100); last = now }, 100)
      for (let i = 0; i < 90; i++) {
        const s = Date.now(); let r = 'ok'
        try { fs.statSync(F + '/e21/frozen-' + i + '-' + s) } catch (e) { r = e.code }
        out.push([r === 'ENOENT' ? 'ok' : r, (Date.now() - s) / 1000, s / 1000])
        await new Promise((x) => setTimeout(x, 500))
      }
      clearInterval(tick)
      return { out, lag }
    })()`
    must('mac', 'cat > ~/j/e21-probe.js', probe)
    must('mac', 'rm -f ~/j/e21-probe.out; (nohup sh -c "$HOME/n/bin/node $HOME/j/insp.mjs < $HOME/j/e21-probe.js > $HOME/j/e21-probe.out" </dev/null >/dev/null 2>&1 &); true')
    await sleep(6000)
    const clock = (n) => Number(must(n, "/usr/bin/python3 -I -c 'import time; print(time.time())'"))
    const from = clock('mac'); must('office', `sudo kill -STOP ${all}`); say('frozen')
    await sleep(30_000)
    must('office', `sudo kill -CONT ${all}`); const to = clock('mac'); say('unfrozen after', (to - from).toFixed(1), 's')
    await until('probe done', () => sh('mac', 'test -s ~/j/e21-probe.out').code === 0, 180_000, 3000)
    const { out, lag } = JSON.parse(must('mac', 'cat ~/j/e21-probe.out'))
    const during = out.filter(([, d, at]) => at + d > from && at < to)
    say('node calls while frozen:', during.length, '| longest', Math.max(...during.map((c) => c[1])).toFixed(1), 's | calls over 1 s:', during.filter((c) => c[1] > 1).map((c) => `${c[1].toFixed(1)}s ${c[0]}`), '| errors', during.filter((c) => c[0] !== 'ok').length, during.filter((c) => c[0] !== 'ok').slice(0, 1).map((c) => c[0]))
    const after = out.filter(([, , at]) => at > to)
    say('after unfreeze:', after.length, 'calls, errors', after.filter(([r]) => r !== 'ok').length, '| first good call', (after.find(([r]) => r === 'ok')?.[2] - to).toFixed(1), 's after | longest the node’s timer was late:', (lag / 1000).toFixed(1), 's')
    await until('connected again', () => shares('mac').some((s) => s.name === 'projects' && s.state === 'connected'), 90_000, 1000)
    say('mac fileShares after:', shares('mac'))
  },
}
for (const name of process.argv.slice(2)) await CASES[name]()
