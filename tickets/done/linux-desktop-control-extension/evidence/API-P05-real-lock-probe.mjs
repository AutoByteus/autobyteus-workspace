// API-P05: GNOME's own lock screen (not the live suite's stand-in) while an agent holds the desktop.
// Run: node API-P05-real-lock-probe.mjs <extensions checkout> <scratch>. Everything runs in the test desktop's container.
import path from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'
import { loadTestDesktop } from './API-P03-P05-desktop.mjs'

const [repo, scratch] = process.argv.slice(2)
const { testDesktop } = await loadTestDesktop({ repo, scratch, gdm: true })
const desktop = await testDesktop()
const say = (label, value) => console.log(`${new Date().toISOString().slice(11, 19)} ${label}: ${typeof value === 'string' ? value : JSON.stringify(value)}`)
const call = async (run) => { try { const answer = await run(); return answer.picture ? { picture: `${answer.picture.width}x${answer.picture.height}` } : answer } catch (error) { return { threw: error.message } } }
const shell = (js) => desktop.shell(js).trim()
const lockState = () => `[locked, active, mode] ${shell('JSON.stringify([Main.screenShield.locked, Main.screenShield.active, Main.sessionMode.currentMode])')}`
let logged = 0
const newLog = () => { const lines = desktop.logs.slice(logged); logged = desktop.logs.length; return lines }
const state = async (part) => {
  const page = await desktop.page(part)
  say('   card', { state: page.state, inUse: page.inUse, notice: page.notice, message: page.message })
  say('   record.stopped / portal sessions / new extension log', `${desktop.record()?.stopped} / ${desktop.sessions()} / ${JSON.stringify(newLog())}`)
}
try {
  const part = await desktop.part()
  await desktop.allow(part)
  say('lock screen GNOME created', shell('String(Main.screenShield !== null)'))
  const drag = { type: 'drag', x: 250, y: 316, toX: 1000, toY: 316 }

  console.log('\n=== 1. Super+L (animated lock) while an action is running')
  say('view', await call(() => desktop.view(part)))
  const running = call(() => desktop.act(part, drag))
  await sleep(150)
  shell('Main.screenShield.lock(true); "locked"')
  say('the action that was running', await running)
  await sleep(2_000)
  say('GNOME', lockState())
  await state(part)
  say('next view while locked', await call(() => desktop.view(part)))
  await state(part)
  shell('Main.screenShield.deactivate(false); "unlocked"')
  await sleep(3_000)
  say('GNOME after unlock', lockState())
  say('view after unlock', await call(() => desktop.view(part)))
  await state(part)

  console.log('\n=== 2. the idle lock (not animated) while a session is held and nothing runs')
  shell('Main.screenShield.lock(false); "locked"')
  await sleep(3_000)
  say('GNOME', lockState())
  await state(part)
  say('view while locked', await call(() => desktop.view(part)))
  shell('Main.screenShield.deactivate(false); "unlocked"')
  await sleep(3_000)
  say('view after unlock', await call(() => desktop.view(part)))
  await state(part)

  console.log('\n=== 3. a lock 70 s after the last use (GNOME\'s services may have gone idle by then)')
  await sleep(70_000)
  shell('Main.screenShield.lock(true); "locked"')
  await sleep(3_000)
  say('GNOME', lockState())
  await state(part)
  say('view while locked', await call(() => desktop.view(part)))
  shell('Main.screenShield.deactivate(false); "unlocked"')
  await sleep(3_000)
  say('view after unlock', await call(() => desktop.view(part)))
  await state(part)

  console.log('\n=== 4. no session held, the screen is locked, an agent asks')
  await part.stop(desktop.ctx)
  const fresh = await desktop.part()
  shell('Main.screenShield.lock(true); "locked"')
  await sleep(3_000)
  say('view while locked', await call(() => desktop.view(fresh)))
  await state(fresh)
  shell('Main.screenShield.deactivate(false); "unlocked"')
  await sleep(3_000)
  say('view after unlock', await call(() => desktop.view(fresh)))
  await state(fresh)
} finally {
  await desktop.remove()
}
