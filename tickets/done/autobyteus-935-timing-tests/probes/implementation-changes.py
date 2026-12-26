"""One forced delay or one broken behaviour, put into a COPY of a repository tree (never into a worktree).

usage: python3 -I implementation-changes.py <case> <tree>
Every anchor must be in the file exactly once. The cases' names say what they do; implementation-checks.sh runs them.
"""
import sys

ENGINE_T = 'tests/computer-engine.test.mjs'
ENGINE_S = 'computer-engine/server/index.mjs'
SFS_T = 'tests/shared-file-system.test.mjs'
SFS_S = 'shared-file-system/server/index.mjs'
TS_T = 'tests/private-network-tailscale.test.mjs'
TS_S = 'private-network-tailscale/server/index.mjs'
VPN_T = 'tests/private-network-own-vpn.test.mjs'
VPN_UI = 'private-network-own-vpn/ui/index.html'
VOICE_T = 'tests/voice-input.test.mjs'
VOICE_S = 'voice-input/server/index.mjs'
GO = 'internal/program/program.go'

WATCH = '\tgo network.Watch(ctx, func(kind string) { channel.Event(kind, nil) })\n'
READY = '\tchannel.Event("ready", map[string]any{"version": config.Version})\n'
PAUSE = '\ttime.Sleep(300 * time.Millisecond)\n'
TIME = ('\t"net/netip"\n', '\t"net/netip"\n\t"time"\n')

CASES = {
    # ---- forced delays: the delay that made the test fail (apply to the base and to the change)
    'engine-sleep-late': [(ENGINE_T, 'then sleep "$(cat "$fake/hang-start")"; fi',
                           'then /bin/sleep 0.2; sleep "$(cat "$fake/hang-start")"; fi')],
    'engine-slow-list': [
        (ENGINE_T, 'list) fail list; ', 'list) fail list; if [[ -f "$fake/slow-list" ]]; then /bin/sleep 0.5; fi; '),
        (ENGINE_T, 'if (++checks === 2) await part.stop(ctx)\n',
         "if (++checks === 2) { await steer(ctx, 'slow-list'); await part.stop(ctx) }\n")],
    'tailscale-read-late': [(TS_T, '  const starting = part.start(ctxOf())\n',
                             '  const starting = part.start(ctxOf())\n'
                             '  const readFile = fs.readFile; let slow = true\n'
                             '  fs.readFile = async (...a) => { if (slow) { slow = false; await new Promise((r) => setTimeout(r, 60)) }'
                             ' return readFile(...a) }\n')],
    'sfs-exit-late': [(SFS_T, "process.stdin.on('end', () => { server.close(); process.exit(0) })",
                       "process.stdin.on('end', () => { server.close(); setTimeout(() => process.exit(0), 200) })")],
    'sfs-record-late': [(SFS_T,
                         "  await rowState(made.laptop, made.office, 'available')\n"
                         "  await made.laptop.act('connect', { nodeId: made.office.nodeId, name: 'projects' })\n",
                         "  await rowState(made.laptop, made.office, 'available')\n"
                         "  const { rename } = fs\n"
                         "  let late = false\n"
                         "  fs.rename = async (from, to) => {\n"
                         "    if (!late && to === path.join(made.laptop.ctx.dir, 'connections.json')) "
                         "{ late = true; fs.rename = rename; await delay(300) }\n"
                         "    return rename(from, to)\n"
                         "  }\n"
                         "  await made.laptop.act('connect', { nodeId: made.office.nodeId, name: 'projects' })\n")],
    # The same delay, longer than a part takes to stop on a quick computer (:682 is not reached at 300 ms).
    'sfs-record-very-late': [(SFS_T,
                              "  await rowState(made.laptop, made.office, 'available')\n"
                              "  await made.laptop.act('connect', { nodeId: made.office.nodeId, name: 'projects' })\n",
                              "  await rowState(made.laptop, made.office, 'available')\n"
                              "  const { rename } = fs\n"
                              "  let late = false\n"
                              "  fs.rename = async (from, to) => {\n"
                              "    if (!late && to === path.join(made.laptop.ctx.dir, 'connections.json')) "
                              "{ late = true; fs.rename = rename; await delay(2000) }\n"
                              "    return rename(from, to)\n"
                              "  }\n"
                              "  await made.laptop.act('connect', { nodeId: made.office.nodeId, name: 'projects' })\n")],
    'sfs-disk-service-late': [(SFS_T, 'if [ -f "$HOME/fake/diskutil-blocked" ]; then echo "Unmount failed for $3" >&2; exit 1; fi\n',
                               'if [ -f "$HOME/fake/diskutil-blocked" ]; then echo "Unmount failed for $3" >&2; exit 1; fi\n'
                               'if [ -f "$HOME/fake/diskutil-lingers" ]; then sleep 0.4; fi\n')],
    'vpn-answers-late': [(VPN_T, ': part.actions[message.call](ctx, { json: message.input, bytes: null })',
                          ': new Promise((resolve) => setTimeout(resolve, 40))'
                          '.then(() => part.actions[message.call](ctx, { json: message.input, bytes: null }))')],
    'voice-choice-late': [(VOICE_T,
                           'assert.ok(Date.now() - started < 4500)\n  await part.start(ctx)\n',
                           'assert.ok(Date.now() - started < 4500)\n  await part.start(ctx)\n  await delay(200)\n')],
    # ---- broken behaviour: the changed test must fail (apply to the change)
    'engine-stop-kills-nothing': [(ENGINE_S, 'const onAbort = () => { killGroup(); settle(', 'const onAbort = () => { settle(')],
    'engine-stop-at-host-check-ignored': [
        (ENGINE_S, 'const reason = await build.hostCheck?.(host, context)\n    goOn(signal)\n',
         'const reason = await build.hostCheck?.(host, context)\n'),
        (ENGINE_S, "'--tty=false', l.createYaml], LIMITS.create, signal)", "'--tty=false', l.createYaml], LIMITS.create)")],
    'tailscale-stopped-start-keeps-program': [(TS_S, 'if (token !== startToken || stopping) await stopProgram()', '')],
    'sfs-record-never-written': [(SFS_S, '    records.stored.connections.push(c.record)\n    await records.saveConnections()\n',
                                  '    records.stored.connections.push(c.record)\n')],
    'sfs-refused-share-kept': [(SFS_S, "{ code: 'failed' }\n          return await halt()",
                                "{ code: 'failed' }\n          await records.saveShare(share)\n          return await halt()")],
    'sfs-unmount-takes-any-mount': [(SFS_S, 'return (await mountPoints()).get(entry(name)) === source',
                                     'return (await mountPoints()).get(entry(name)) !== undefined')],
    'vpn-page-stops-asking': [(VPN_UI, 'setInterval(() => { if (!busy && !document.hidden) render(); }, POLL_MS);',
                               'setInterval(() => {}, POLL_MS);')],
    'voice-cut-off-start-leaves-server': [(VOICE_S, "signal.addEventListener('abort', stop, { once: true })",
                                           "signal.addEventListener('abort', () => reject(new Error('aborted')), { once: true })")],
    # ---- the Tailscale program
    'go-old-order-late-ready': [(GO, *TIME), (GO, WATCH + READY, WATCH + PAUSE + READY)],
    'go-new-order-instant-watch': [(GO, *TIME), (GO, READY + WATCH, READY + WATCH + PAUSE)],
}

# The lifecycle test: the same break, alone and with the scripted sleep starting late.
CASES['engine-lifecycle-stop-kills-nothing'] = CASES['engine-stop-kills-nothing']
CASES['engine-lifecycle-late-sleep-kills-nothing'] = CASES['engine-sleep-late'] + CASES['engine-stop-kills-nothing']
CASES['engine-lifecycle-late-sleep'] = CASES['engine-sleep-late']

case, tree = sys.argv[1], sys.argv[2]
for path, old, new in CASES[case]:
    file = f'{tree}/{path}'
    with open(file, encoding='utf-8') as source:
        text = source.read()
    if text.count(old) != 1:
        sys.exit(f'{case}: {path}: the anchor is there {text.count(old)} times: {old!r}')
    with open(file, 'w', encoding='utf-8') as target:
        target.write(text.replace(old, new))
