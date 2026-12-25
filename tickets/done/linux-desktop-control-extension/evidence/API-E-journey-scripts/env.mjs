// Scratch (API-REV-001): the test desktop container with the built node inside it. Nothing reaches the host's desktop.
import { execFileSync } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path'; import { randomBytes } from 'node:crypto'
import { setTimeout as sleep } from 'node:timers/promises'
export { sleep }
export const J = path.dirname(new URL(import.meta.url).pathname)
export const ROOT = '/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees'
export const CORE = `${ROOT}/autobyteus-60-linux-computer-use`
export const AGENTS = `${ROOT}/autobyteus-60-agents`
export const HELPERS = `${ROOT}/autobyteus-60-extensions/tests/desktop-control-live/desktop`
export const NAME = process.env.JOURNEY_NAME || 'ab60-journey'
export const PORT = Number(process.env.JOURNEY_PORT || 8650)
export const FRONT = 3650
export const NODE_URL = `http://127.0.0.1:${PORT}`
export const FRONT_URL = `http://127.0.0.1:${FRONT}`
export const OUT = path.join(J, 'out')
const credentialFile = path.join(J, 'owner-credential')
if (!fs.existsSync(credentialFile)) fs.writeFileSync(credentialFile, `own_${randomBytes(32).toString('base64url')}`, { mode: 0o600 })
export const credential = fs.readFileSync(credentialFile, 'utf8')
export const docker = (args, options = {}) => execFileSync('docker', args, { encoding: 'utf8', timeout: 180_000, stdio: ['ignore', 'pipe', 'pipe'], ...options })
const BUS = ['-e', 'XDG_RUNTIME_DIR=/run/user/1500', '-e', 'DBUS_SESSION_BUS_ADDRESS=unix:path=/run/user/1500/bus']
const IN_DESKTOP = ['-u', 'tester', '-e', 'HOME=/home/tester', ...BUS, '-e', 'WAYLAND_DISPLAY=wayland-0', '-e', 'XDG_SESSION_TYPE=wayland',
  '-e', 'XDG_CURRENT_DESKTOP=GNOME', '-e', 'LANG=C.UTF-8', '-e', 'GSK_RENDERER=cairo', '-e', 'LIBGL_ALWAYS_SOFTWARE=1']
export const run = (...command) => docker(['exec', ...IN_DESKTOP, NAME, ...command])
export const sh = (script) => run('sh', '-c', script)
export const background = (script) => docker(['exec', '-d', ...IN_DESKTOP, NAME, 'sh', '-c', script])
export const until = async (what, condition, ms = 60_000) => {
  const end = Date.now() + ms; let last
  while (Date.now() < end) { try { if (await condition()) return } catch (error) { last = error } await sleep(300) }
  throw new Error(`timed out waiting for ${what}${last ? `: ${last.message}` : ''}`)
}
export const startContainer = async (extraMounts = []) => {
  const uid = process.getuid()
  const mounts = [`${CORE}:${CORE}:ro`, `${process.env.HOME}/.nvm/versions/node/v22.23.2:/opt/node:ro`, `${AGENTS}:/agents:ro`,
    `${J}/in:/journey/in:ro`, `${J}/catalog:/journey/catalog:ro`, `${OUT}:/journey/out`, `${HELPERS}:/test:ro`, ...extraMounts]
  docker(['run', '-d', '--name', NAME, '--init', '--shm-size', '512m', '--cap-add', 'SYS_NICE', '-e', 'MONITOR=1280x800',
    '-p', `127.0.0.1:${PORT}:${PORT}`, ...mounts.flatMap((m) => ['-v', m]), 'ab60-e2e:run', 'bash', '-c',
    `userdel -r ubuntu >/dev/null 2>&1; usermod -o -u ${uid} tester >/dev/null; chown -R ${uid} /home/tester; `
    + 'mkdir -p /run/dbus /run/user/1500 && chown tester /run/user/1500 && chmod 700 /run/user/1500 && dbus-daemon --system --fork; '
    + '(python3 -m dbusmock --system --template logind >/tmp/logind.log 2>&1 &); sleep 2; '
    + `exec setpriv --reuid ${uid} --regid 1500 --init-groups bash /test/start.sh`])
  await until('desktop', () => sh('test -f /tmp/desktop-ready && echo yes || true').trim() === 'yes', 120_000)
  background('exec /opt/node/bin/node /journey/in/static.mjs >/journey/out/catalog.log 2>&1')
  background(`exec /opt/node/bin/node /journey/in/forward.mjs ${PORT} >/journey/out/forward.log 2>&1`)
}
export const startNode = async (extra = {}) => {
  const env = {
    PATH: '/opt/node/bin:/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin', XDG_CURRENT_DESKTOP: 'ubuntu:GNOME',
    APP_ENV: 'development', AUTOBYTEUS_SERVER_HOST: NODE_URL, AUTOBYTEUS_DESKTOP_EMBEDDED_NODE: '1', AUTOBYTEUS_LAUNCH_OWNER_CREDENTIAL: credential,
    AUTOBYTEUS_ALLOWED_ORIGINS: FRONT_URL, AUTOBYTEUS_EXTENSIONS_CATALOG_URL: 'http://127.0.0.1:8781/extensions-catalog.json',
    AUTOBYTEUS_EXTENSIONS_CATALOG_PUBLIC_KEY: fs.readFileSync(path.join(J, 'in', 'catalog.pub.pem'), 'utf8'),
    AUTOBYTEUS_AGENT_PACKAGE_ROOTS: '/agents', AUTOBYTEUS_APPLICATION_PACKAGE_ROOTS: '', AUTOBYTEUS_SKILLS_PATHS: '',
    AUTOBYTEUS_TEMP_WORKSPACE_DIR: '/home/tester/node-data/temp_workspace', LMSTUDIO_HOSTS: 'http://127.0.0.1:8782', ...extra,
  }
  sh(`mkdir -p /home/tester/node-data/logs /home/tester/node-data/memory /home/tester/node-data/temp_workspace && printf 'APP_ENV=development\\nAUTOBYTEUS_SERVER_HOST=${NODE_URL}\\n' > /home/tester/node-data/.env`)
  docker(['exec', '-d', ...IN_DESKTOP, ...Object.entries(env).flatMap(([k, v]) => ['-e', `${k}=${v}`]), NAME, 'sh', '-c',
    `cd ${CORE}/autobyteus-server-ts && exec /opt/node/bin/node dist/app.js --host 127.0.0.1 --port ${PORT} --data-dir /home/tester/node-data >>/journey/out/node.log 2>&1`])
  await until('node health', () => fetch(`${NODE_URL}/rest/health`, { headers: auth() }).then((r) => r.ok), 240_000)
}
export const stopNode = async () => {
  sh('pkill -TERM -f "[d]ist/app.js" || true')
  await until('node exit', () => sh('pgrep -f "[d]ist/app.js" || true').trim() === '', 60_000)
}
export const auth = () => ({ authorization: `Bearer ${credential}` })
export const rest = async (p, body) => {
  const r = await fetch(`${NODE_URL}${p}`, { method: body === undefined ? 'GET' : 'POST', headers: { 'content-type': 'application/json', ...auth() }, body: body === undefined ? undefined : JSON.stringify(body) })
  const t = await r.text(); try { return { status: r.status, body: JSON.parse(t) } } catch { return { status: r.status, body: t } }
}
export const gql = async (query, variables) => {
  const r = await rest('/graphql', { query, variables })
  if (r.body.errors) throw new Error(JSON.stringify(r.body.errors))
  return r.body.data
}
// The test desktop, as its user sees and touches it.
export const deskShot = (name) => {
  run('gdbus', 'call', '--session', '--dest', 'org.gnome.Shell.Screenshot', '--object-path', '/org/gnome/Shell/Screenshot',
    '--method', 'org.gnome.Shell.Screenshot.Screenshot', 'false', 'false', '/tmp/desk.png')
  docker(['cp', `${NAME}:/tmp/desk.png`, path.join(OUT, `${name}.png`)])
  return path.join(OUT, `${name}.png`)
}
export const deskClick = (...points) => {
  try { run('python3', '/test/answer.py', ...points.map(([x, y]) => `${x},${y}`)) } catch (error) {
    if (!/Object does not exist/.test(error.stderr ?? '')) throw error
  }
}
export const gshell = (js) => run('gdbus', 'call', '--session', '--dest', 'org.gnome.Shell', '--object-path', '/org/gnome/Shell', '--method', 'org.gnome.Shell.Eval', js)
export const events = () => sh('cat /tmp/window.log 2>/dev/null || true').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l))
export const testWindow = async () => {
  sh('pkill -f "[w]indow.py"; rm -f /tmp/window.log; true')
  background('python3 /test/window.py >/tmp/window.out 2>&1')
  await until('test window', () => events().some((e) => e.event === 'window'), 90_000)
  await sleep(1_500)
}
export const sessions = () => Number(sh('gdbus introspect --session --dest org.freedesktop.portal.Desktop --object-path /org/freedesktop/portal/desktop/session'
  + " --recurse 2>/dev/null | grep -cE 'node /org/freedesktop/portal/desktop/session/[^ ]+/ab' || true").trim())

/** Round 3: the extension's app file (the test user's applications folder) and the app ids the desktop's store names. */
const STORE = ['--dest', 'org.freedesktop.impl.portal.PermissionStore', '--object-path', '/org/freedesktop/impl/portal/PermissionStore']
export const appIdentity = () => {
  const file = sh('f=/home/tester/.local/share/applications/com.autobyteus.DesktopControl.desktop; if [ -f $f ]; then stat -c %a $f; cat $f; else echo absent; fi').trim().replace(/\n/g, ' | ')
  const call = (method, ...args) => run('gdbus', 'call', '--session', ...STORE, '--method', `org.freedesktop.impl.portal.PermissionStore.${method}`, 'remote-desktop', ...args)
  let ids = []
  try { ids = [...call('List').matchAll(/'([0-9a-f]{8}-[0-9a-f-]{27,})'/g)].map((m) => m[1]) } catch {}
  const grants = ids.map((id) => [...call('Lookup', id).split('}')[0].matchAll(/'([^']*)': \[/g)].map((m) => m[1]))
  return `app file: ${file} | store grants (app ids): ${JSON.stringify(grants)}`
}
