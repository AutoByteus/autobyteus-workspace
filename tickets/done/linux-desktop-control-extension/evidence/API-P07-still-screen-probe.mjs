// API-P07: an agent acts and looks on a screen on which nothing moves (a terminal waiting for input, a still window,
// an empty desktop). Through the real server part and session program, in the test desktop's container only.
// Run: node API-P07-still-screen-probe.mjs <extensions checkout> <scratch> <rounds> <terminal|window|desktop|keypair:SECONDS|many-terminal|many-window|refused-paste> ...
import path from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'
import { loadTestDesktop } from './API-P03-P05-desktop.mjs'

const [repo, scratch, rounds, ...scenes] = process.argv.slice(2)
const { testDesktop, until } = await loadTestDesktop({ repo, scratch })
const stamp = () => new Date().toISOString().slice(11, 19)
const say = (text) => console.log(`${stamp()} ${text}`)

for (const scene of scenes) {
  console.log(`\n=== still screen: ${scene}`)
  const desktop = await testDesktop()
  try {
    const part = await desktop.part()
    await desktop.allow(part)
    const call = async (label, run) => {
      const from = Date.now()
      let text
      try {
        const answer = await run()
        text = JSON.stringify(answer.picture ? { picture: `${answer.picture.width}x${answer.picture.height}` } : answer)
      } catch (error) { text = `threw ${JSON.stringify(error.message)}` }
      say(`${label}: ${text} (${Date.now() - from} ms)`)
      return text
    }
    const act = (action) => desktop.act(part, action)

    // keypair:<seconds>: two real key presses, the second one that long after the first, as an agent sends them.
    if (scene.startsWith('keypair:')) {
      const gap = Number(scene.split(':')[1]) * 1000
      desktop.sh('(setsid nohup ptyxis --standalone -- sh -c "cat >/tmp/received" >/tmp/ptyxis.out 2>&1 &)')
      await until(() => desktop.shell("JSON.stringify(global.get_window_actors().map(a => a.meta_window.get_title()))").includes("sh"), 60_000)
      await sleep(3_000)
      await call('view', () => desktop.view(part))
      await call('type "echo one" into the terminal', () => act({ type: 'type', text: 'echo one', terminal: true }))
      let refused = 0
      for (let round = 1; round <= Number(rounds); round += 1) {
        await sleep(6_000)
        const first = await call(`round ${round}: keys Return`, () => act({ type: 'keys', keys: 'Return' }))
        if (gap) await sleep(gap)
        const second = first.startsWith('threw') ? '' : await call(`round ${round}: keys ctrl+u`, () => act({ type: 'keys', keys: 'ctrl+u' }))
        refused += [first, second].filter((text) => text.startsWith('threw')).length
      }
      say(`SUMMARY ${scene}: refused ${refused} of ${2 * Number(rounds)} key calls`)
      say(`extension log: ${JSON.stringify(desktop.logs.filter((line) => line.startsWith('session:')))}`)
      await part.stop(desktop.ctx)
      continue
    }
    // many-terminal / many-window: many real key presses or clicks, at the pauses an agent leaves between calls.
    if (scene.startsWith('many-')) {
      if (scene === 'many-terminal') {
        desktop.sh('(setsid nohup ptyxis --standalone -- sh -c "cat >/tmp/received" >/tmp/ptyxis.out 2>&1 &)')
        await until(() => desktop.shell("JSON.stringify(global.get_window_actors().map(a => a.meta_window.get_title()))").includes("sh"), 60_000)
      } else {
        await desktop.window()
      }
      await sleep(3_000)
      await call('view', () => desktop.view(part))
      // LOAD=<n>: n busy loops inside the test desktop, as a build running on the same computer would be.
      const load = Number(process.env.LOAD ?? 0)
      if (load) {
        desktop.sh(`for i in $(seq ${load}); do (setsid timeout 900 sh -c 'while :; do :; done' >/dev/null 2>&1 &); done`)
        await sleep(5_000)
        say(`load: ${load} busy loops started; load average ${desktop.sh('cut -d" " -f1 /proc/loadavg').trim()}`)
      }
      const actions = scene === 'many-terminal'
        ? [{ type: 'keys', keys: 'Return' }, { type: 'keys', keys: 'ctrl+u' }]
        : [{ type: 'keys', keys: 'shift' }, { type: 'click', x: 100, y: 600, button: 'left', count: 1 }]
      const pauses = [0, 300, 1_500, 3_000]
      let refused = 0
      let slow = 0
      for (let index = 0; index < Number(rounds); index += 1) {
        const pause = pauses[index % pauses.length]
        await sleep(pause)
        const from = Date.now()
        try {
          await act(actions[index % actions.length])
          if (Date.now() - from > 900) { slow += 1; say(`call ${index + 1} after ${pause} ms: done but took ${Date.now() - from} ms`) }
        } catch (error) {
          refused += 1
          say(`call ${index + 1} after ${pause} ms: threw ${JSON.stringify(error.message)} (${Date.now() - from} ms)`)
          await call('  the next view', () => desktop.view(part))
        }
      }
      say(`SUMMARY ${scene}: refused ${refused} of ${rounds} actions, ${slow} more took over 900 ms; the screen never changed size`)
      const diag = desktop.sh('cat /tmp/frame-diag.log 2>/dev/null || true').trim().split('\n').filter(Boolean)
      if (diag.length) {
        say(`picture reads: ${diag.length}; needed the nudge: ${diag.filter((line) => line.includes('nudged=True')).length}; without a picture: ${diag.filter((line) => line.includes('sample=False')).length}`)
        for (const line of diag.filter((entry) => entry.includes('nudged=True') || entry.includes('sample=False'))) say(`  read: ${line}`)
      }
      await part.stop(desktop.ctx)
      continue
    }
    // refused-paste: the steps that preceded the refusal in API-P04, again and again in one session.
    if (scene === 'refused-paste') {
      desktop.sh('(setsid nohup ptyxis --standalone -- sh -c "cat >/tmp/received" >/tmp/ptyxis.out 2>&1 &)')
      await until(() => desktop.shell("JSON.stringify(global.get_window_actors().map(a => a.meta_window.get_title()))").includes("sh"), 60_000)
      await sleep(3_000)
      await call('view', () => desktop.view(part))
      let refused = 0
      for (let round = 1; round <= Number(rounds); round += 1) {
        const texts = []
        texts.push(await call(`round ${round}: type, terminal true`, () => act({ type: 'type', text: 'echo one\n', terminal: true })))
        await sleep(1_500)
        texts.push(await call(`round ${round}: type, terminal false`, () => act({ type: 'type', text: 'x', terminal: false })))
        await sleep(1_500)
        for (const keys of ['Return', 'ctrl+u']) texts.push(await call(`round ${round}: keys ${keys}`, () => act({ type: 'keys', keys })))
        const threw = texts.filter((text) => text.startsWith('threw')).length
        refused += threw
        if (threw) await call('  the next view', () => desktop.view(part))
      }
      say(`SUMMARY refused-paste: ${refused} calls threw in ${rounds} rounds`)
      const diag = desktop.sh('cat /tmp/frame-diag.log 2>/dev/null || true').trim().split('\n').filter(Boolean)
      say(`picture reads: ${diag.length}; needed the nudge: ${diag.filter((line) => line.includes('nudged=True')).length}; without a picture: ${diag.filter((line) => line.includes('sample=False')).length}`)
      for (const line of diag.filter((entry) => entry.includes('nudged=True') || entry.includes('sample=False'))) say(`  read: ${line}`)
      await part.stop(desktop.ctx)
      continue
    }
    if (scene === 'terminal') {
      desktop.sh('(setsid nohup ptyxis -- sh -c "cat >/tmp/received" >/tmp/ptyxis.out 2>&1 &)')
      await until(() => desktop.shell("JSON.stringify(global.get_window_actors().map(a => a.meta_window.get_title()))").includes("sh"), 60_000)
      await sleep(3_000)
      await call('view', () => desktop.view(part))
      await call('type "echo one" into the terminal', () => act({ type: 'type', text: 'echo one', terminal: true }))
      await call('keys enter', () => act({ type: 'keys', keys: 'enter' }))
    } else if (scene === 'window') {
      await desktop.window()
      await sleep(2_000)
      await call('view', () => desktop.view(part))
      await call('click beside every control', () => act({ type: 'click', x: 100, y: 600, button: 'left', count: 1 }))
    } else {
      await call('view', () => desktop.view(part))
      await call('click on the empty desktop', () => act({ type: 'click', x: 640, y: 400, button: 'left', count: 1 }))
    }

    const failed = { keys: 0, view: 0, click: 0 }
    for (let round = 1; round <= Number(rounds); round += 1) {
      // An agent reads the last picture and thinks before it acts.
      await sleep(6_000)
      const keys = await call(`round ${round}: keys shift`, () => act({ type: 'keys', keys: 'shift' }))
      if (keys.startsWith('threw')) failed.keys += 1
      await sleep(6_000)
      const view = await call(`round ${round}: view`, () => desktop.view(part))
      if (view.startsWith('threw')) failed.view += 1
    }
    say(`SUMMARY ${scene}: refused or failed: keys ${failed.keys}/${rounds}, view ${failed.view}/${rounds}`)
    say(`extension log: ${JSON.stringify(desktop.logs.filter((line) => line.startsWith('session:')))}`)
    await part.stop(desktop.ctx)
  } finally {
    await desktop.remove()
  }
}
