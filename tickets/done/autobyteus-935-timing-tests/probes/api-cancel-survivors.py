"""API-09 and API-10: does a cancelled or timed-out command of the Computer Engine leave a program behind?

The package's real server part is driven through its own `start` and `stop`; only `limactl` is a script, as in the
package's tests. usage: python3 -I api-cancel-survivors.py <tree>
<tree> is a copy of the extensions repository (the base's or the change's server part). This writes
<tree>/tests/zz-probe.mjs from the top part of the tree's tests/computer-engine.test.mjs (the harness, up to the
first test) plus the two probes below. Run it with: ROUNDS=<n> node --test tests/zz-probe.mjs
"""
import re
import sys

tree = sys.argv[1]
with open(f'{tree}/tests/computer-engine.test.mjs', encoding='utf-8') as source:
    text = source.read()
harness = text[:re.search(r'^test\(', text, re.M).start()]


def swap(old, new):
    global harness
    if harness.count(old) != 1:
        sys.exit(f'the anchor is there {harness.count(old)} times: {old!r}')
    harness = harness.replace(old, new)


# The scripted limactl: a start makes programs one after another (a real one makes helpers while it starts), after a
# mark the probe waits for; a list can be held beyond its time limit, with a program of its own.
swap('if [[ -f "$fake/hang-start" ]]; then sleep "$(cat "$fake/hang-start")"; fi',
     'if [[ -f "$fake/hang-start" ]]; then S="$(cat "$fake/hang-start")"; : > "$fake/forking"; '
     'for ((i = 0; i < 40; i++)); do sleep "$S" & done; wait; fi')
swap('  list) fail list; ', '  list) fail list; if [[ -f "$fake/hang-list" ]]; then sleep "$(cat "$fake/hang-list")"; fi; ')
# Its own temporary folder name, so that a test run going on at the same time does not count it.
swap("'ce-'))", "'cpx-'))")
# The guard of the harness expects the test file's own folder; nothing else is changed.

probe = r'''
import { existsSync } from 'node:fs'
const mark = `71.${process.pid}`
const left = () => spawnSync('/usr/bin/pgrep', ['-f', `sleep ${mark}$`], { encoding: 'utf8' }).stdout.trim().split('\n').filter(Boolean).map(Number)
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
const end = (pids) => { for (const pid of pids) { try { process.kill(pid, 'SIGKILL') } catch {} } }

test('API-09: a stop while the start is making programs leaves none behind', { timeout: 900_000 }, async () => {
  const ctx = await installed()
  const rounds = Number(process.env.ROUNDS ?? 100)
  let roundsWithSurvivors = 0, survivors = 0, slowest = 0
  for (let i = 0; i < rounds; i += 1) {
    const part = engine()
    await unsteer(ctx, 'forking')
    await steer(ctx, 'hang-start', mark)
    const starting = part.actions.start(ctx, { json: { hostFolders: FOLDERS } })
    const answered = assert.rejects(starting, { message: TEXT.cancelled })
    const deadline = Date.now() + 10_000
    while (!existsSync(fake(ctx, 'forking'))) { assert.ok(Date.now() < deadline, 'the start never made programs'); await pause(1) }
    const until = performance.now() + ((i * 7.3) % 40) // a different moment each round, within the making
    while (performance.now() < until) { /* an exact moment */ }
    const from = Date.now()
    await part.stop(ctx)
    await answered
    slowest = Math.max(slowest, Date.now() - from)
    await pause(100)
    if (left().length) await pause(1_200) // longer than the repeated kill can take (100 rounds of 10 ms)
    const still = left()
    if (still.length) { roundsWithSurvivors += 1; survivors += still.length; end(still) }
  }
  console.log(`RESULT API-09 ${process.platform} rounds=${rounds} rounds_with_a_program_left=${roundsWithSurvivors} programs_left=${survivors} slowest_stop_ms=${slowest}`)
})

test('API-10: a command over its time limit leaves none behind, also when one kill misses a program', async (t) => {
  const ctx = await installed()
  const part = engine()
  await part.actions.start(ctx, { json: { hostFolders: FOLDERS } })
  await fs.rm(fake(ctx, 'calls.log'))
  await steer(ctx, 'hang-list', mark) // `limactl list` at the lifecycle stop has 400 ms
  const { kill } = process
  let missed = false
  t.mock.method(process, 'kill', (pid, signal) => {
    if (pid < 0 && !missed) { missed = true; return kill.call(process, -pid, signal) } // the group kill reaches the leader only
    return kill.call(process, pid, signal)
  })
  const from = Date.now()
  await part.stop(ctx)
  const stopped = Date.now() - from
  await pause(1_300)
  const still = left()
  end(still)
  const calls = (await fs.readFile(fake(ctx, 'calls.log'), 'utf8')).trim().split('\n')
  console.log(`RESULT API-10 ${process.platform} first_kill_missed=${missed} programs_left=${still.length} stop_ms=${stopped} calls=${JSON.stringify(calls)}`)
  assert.ok(missed)
})
'''

with open(f'{tree}/tests/zz-probe.mjs', 'w', encoding='utf-8') as target:
    target.write(harness + probe)
print(f'written: {tree}/tests/zz-probe.mjs')
