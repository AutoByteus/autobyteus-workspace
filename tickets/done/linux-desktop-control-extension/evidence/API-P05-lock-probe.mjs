// API-P05: GNOME's own lock screen, taking the same path as on a physical desktop.
// gnome-shell ends remote sessions on lock only when its backend is not headless (ui/main.js, _sessionUpdated), so the
// test shell's is_headless() is made to answer false; everything after that is GNOME's own code, in GNOME's own order.
// Run: node API-P05-lock-probe.mjs <extensions checkout> <scratch>. Everything runs in the test desktop's container.
import { execFileSync } from 'node:child_process'
import path from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'
import { loadTestDesktop } from './API-P03-P05-desktop.mjs'

const [repo, scratch] = process.argv.slice(2)
const { testDesktop } = await loadTestDesktop({ repo, scratch, gdm: true })
const desktop = await testDesktop()
const container = `desktop-control-live-${process.pid}-1280`
const say = (label, value) => console.log(`${new Date().toISOString().slice(11, 19)} ${label}: ${typeof value === 'string' ? value : JSON.stringify(value)}`)
const call = async (run) => { try { const answer = await run(); return answer.picture ? { picture: `${answer.picture.width}x${answer.picture.height}` } : answer } catch (error) { return { threw: error.message } } }
const shell = (js) => desktop.shell(js).trim().replace(/^\(true, '"?|"?'\)$/g, '')
const lock = (animate) => shell(`global._ab60 = { t0: GLib.get_monotonic_time() }; Main.screenShield.lock(${animate}); "locked"`)
const unlock = async () => { shell('Main.screenShield.deactivate(false); "unlocked"'); await sleep(2_500) }
let logged = 0
const newLog = () => { const lines = desktop.logs.slice(logged); logged = desktop.logs.length; return lines.filter((line) => line.startsWith('session:')).join('; ') || '(none)' }
const tally = {}

try {
  say('is_headless() now', shell('global.backend.is_headless = () => false; String(global.backend.is_headless())'))
  // A physical desktop slides and fades the lock screen in; a software-rendered one may have animations switched off.
  const animations = 'String(imports.gi.St.Settings.get().enable_animations)'
  say('animations before', shell(animations))
  desktop.sh('gsettings set org.gnome.desktop.interface enable-animations true')
  say('animations now', shell(`imports.gi.St.Settings.get().uninhibit_animations(); ${animations}`))
  const part = await desktop.part()
  await desktop.allow(part)
  shell("Main.screenShield.connect('active-changed', () => { if (Main.screenShield.active && global._ab60) global._ab60.t1 = GLib.get_monotonic_time(); }); 'watching'")

  const once = async (label, { animate = true, during } = {}) => {
    const view = await call(() => desktop.view(part))
    if (!view.picture) return say(`${label}: no view before the lock`, view)
    newLog()
    const running = during ? call(() => desktop.act(part, during)) : null
    if (during) await sleep(150)
    lock(animate)
    const answered = running ? await running : null
    await sleep(3_500)
    const took = shell('global._ab60.t1 ? String(Math.round((global._ab60.t1 - global._ab60.t0) / 1000)) : "not active"')
    const page = await desktop.page(part)
    const ended = newLog()
    say(`${label}: ms until GNOME reports locked / session ended as / card / record.stopped / sessions`, `${took} / ${ended} / ${page.state} / ${desktop.record()?.stopped} / ${desktop.sessions()}`)
    if (running) say(`${label}: the action that was running answered`, answered)
    const key = ended.replace(/session: (\w+).*/, '$1')
    tally[key] = (tally[key] ?? 0) + 1
    const locked = await call(() => desktop.view(part))
    say(`${label}: view while locked`, locked.picture ? locked : { reason: locked.reason, threw: locked.threw })
    await unlock()
    if ((await desktop.page(part)).state === 'stopped') {
      say(`${label}: after unlock a view is`, (await call(() => desktop.view(part))).reason)
      await part.actions.resume(desktop.ctx)
      say(`${label}`, 'Resume pressed on the card to go on')
    }
  }
  const summary = (name) => { say(`SUMMARY ${name}: sessions ended as`, { ...tally }); for (const key of Object.keys(tally)) delete tally[key] }

  console.log('\n=== A. Super+L, nothing running, unloaded test desktop')
  for (let run = 1; run <= 6; run += 1) await once(`A${run}`)
  summary('A')
  console.log('\n=== B. Super+L while a drag is running')
  for (let run = 1; run <= 2; run += 1) await once(`B${run}`, { during: { type: 'drag', x: 250, y: 316, toX: 1000, toY: 316 } })
  summary('B')
  console.log('\n=== C. the lock after idleness (no animation)')
  for (let run = 1; run <= 3; run += 1) await once(`C${run}`, { animate: false })
  summary('C')
  for (const cpus of ['2', '1']) {
    console.log(`\n=== D. Super+L with the test desktop limited to ${cpus} CPU (a busy or slow computer)`)
    execFileSync('docker', ['update', '--cpus', cpus, container], { stdio: 'ignore' })
    for (let run = 1; run <= 6; run += 1) await once(`D${cpus}-${run}`)
    summary(`D ${cpus} CPU`)
  }
} finally {
  await desktop.remove()
}
