// CRR-004: is a changed app id alone enough to lose the permission, and what does the host portal's Register need?
import path from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'
const { testDesktop } = await import(path.join(process.argv[2], 'tests/desktop-control-live/test-desktop.mjs'))
const desktop = await testDesktop()
const start = (id) => desktop.part({}, id ? { PROBE_APP_ID: id } : {})
const view = async (part) => { try { const a = await desktop.view(part); return a.picture ? 'picture' : `${a.outcome}: ${a.reason}` } catch (e) { return `threw: ${e.message}` } }
const store = () => /\{[^}]*\}/.exec(desktop.store().includes('[]') ? '' : desktop.sh(`gdbus call --session --dest org.freedesktop.impl.portal.PermissionStore --object-path /org/freedesktop/impl/portal/PermissionStore --method org.freedesktop.impl.portal.PermissionStore.Lookup remote-desktop ${desktop.record()?.restoreToken} 2>&1 || true`))?.[0] ?? 'none'
const registered = () => desktop.sh('cat /tmp/register.log 2>/dev/null; rm -f /tmp/register.log; true').trim().split('\n').pop()
const run = async (title, allowAs, useAs) => {
  desktop.sh('rm -f /tmp/register.log')
  let part = await start(allowAs)
  if ((await desktop.page(part)).state !== 'allowed') await desktop.allow(part)
  const granted = store(); const first = registered()
  await part.stop(desktop.ctx); await sleep(1500)
  part = await start(useAs)
  const logged = desktop.logs.length
  const answer = await view(part); const page = await desktop.page(part)
  console.log(`\n== ${title}\n   allowed as ${allowAs || '(no id)'} [${first}] -> grant ${granted}\n   used as ${useAs || '(no id)'} [${registered()}] -> ${answer}; card ${page.state} ${JSON.stringify(page.notice)}; log ${JSON.stringify(desktop.logs.slice(logged).filter((l) => l.startsWith('session')))}; grant now ${store()}`)
  if (page.state === 'allowed') await part.actions.forget(desktop.ctx)
  await part.stop(desktop.ctx); await sleep(1000)
}
try {
  const id = 'com.example.Probe'
  await run('same (empty) id', '', '')
  await run('Register without a .desktop file', id, id)
  desktop.sh(`mkdir -p ~/.local/share/applications; printf '[Desktop Entry]\\nType=Application\\nName=Probe App\\nExec=/bin/true\\n' > ~/.local/share/applications/${id}.desktop`)
  await sleep(3000)
  await run('empty id, then a registered one', '', id)
  await run('registered, then registered again', id, id)
  await run('registered, then empty', id, '')
} finally { await desktop.remove() }
process.exit(0)
