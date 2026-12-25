import { gql, act, must, say, until, pair, nodeId } from './vm.mjs'
const installed = () => gql('laptop', 'query{ extensions { extensions { id state } } }').extensions.extensions.find((e) => e.id === 'shared-file-system')
if (installed()?.state !== 'installed') gql('laptop', 'mutation { installExtension(id: "shared-file-system") { state } }')
await until('installed', () => installed()?.state === 'installed', 180_000, 2000)
say('pair', pair('office', 'laptop', 'office'))
const row = () => act('laptop', 'state').others.find((o) => o.name === 'projects')
await until('listed', () => row(), 60_000, 2000)
const officeId = nodeId('office')
act('laptop', 'connect', { nodeId: officeId, name: 'projects' })
const state = act('laptop', 'state')
if (state.step?.command) { say('one setup step shown; running it'); must('laptop', state.step.command) }
await until('mounted', () => /autobyteus-files\/projects/.test(must('laptop', 'cat /proc/mounts')), 90_000, 1000)
say('connected', JSON.stringify(row()).slice(0, 300))
say(must('laptop', 'ls -l /Volumes/autobyteus-files/projects; sha256sum /Volumes/autobyteus-files/projects/blob.bin | cut -c1-16'))
say('storage', must('office', 'sha256sum ~/j/real-projects/blob.bin | cut -c1-16; ls -l --time-style=+%T ~/j/real-projects'))
// Disconnect, timed inside the VM.
const out = must('laptop', `python3 -I - <<'PY'
import json, subprocess, time, threading, os
gone = []
def watch():
    while not gone:
        if 'autobyteus-files/projects' not in open('/proc/mounts').read(): gone.append(time.time())
        time.sleep(0.01)
t = threading.Thread(target=watch, daemon=True); t.start()
t0 = time.time()
r = subprocess.run(['curl', '-s', '-m', '60', '-H', '@' + os.path.expanduser('~/j/auth'), '-H', 'content-type: application/json', '-d', json.dumps({'nodeId': '${officeId}', 'name': 'projects'}), 'http://127.0.0.1:8000/rest/extensions/shared-file-system/actions/disconnect'], capture_output=True, text=True)
t1 = time.time(); t.join(10)
print('disconnect answered +%d ms, mount gone +%d ms' % ((t1 - t0) * 1000, (gone[0] - t0) * 1000 if gone else -1), r.stdout[:200])
PY
ls -a /Volumes/autobyteus-files; cat /proc/mounts | grep -c autobyteus-files || true`)
say(out)
