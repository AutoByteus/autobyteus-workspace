// API-P08: what a node on Ubuntu 24.04 (portal 1.18) gets, against the same probe on 26.04.
const { testDesktop } = await import(process.argv[2])
const desktop = await testDesktop()
try {
  console.log(desktop.sh('grep PRETTY /etc/os-release; dpkg-query -W xdg-desktop-portal xdg-desktop-portal-gnome gnome-shell'))
  console.log('host.portal.Registry interfaces on the portal:', desktop.sh('gdbus introspect --session --dest org.freedesktop.portal.Desktop --object-path /org/freedesktop/portal/desktop | grep -c "org.freedesktop.host.portal.Registry" || true').trim())
  console.log('RemoteDesktop version:', desktop.sh('gdbus call --session --dest org.freedesktop.portal.Desktop --object-path /org/freedesktop/portal/desktop --method org.freedesktop.DBus.Properties.Get org.freedesktop.portal.RemoteDesktop version 2>&1 || true').trim())
  const part = await desktop.part()
  console.log('page:', JSON.stringify(await desktop.page(part)))
  if ((await desktop.page(part)).state === 'notSupported') {
    console.log('Allow answers:', JSON.stringify(await part.actions.allow(desktop.ctx)))
    try { console.log('look answers:', JSON.stringify(await desktop.view(part))) } catch (error) { console.log('look refused:', error.reason ?? '', error.message) }
    console.log('portal windows/sessions:', desktop.sessions(), '| app file written:', (await import('node:fs')).default.existsSync(desktop.appFile))
  }
  console.log(desktop.logs.join('\n'))
} finally { await desktop.remove() }
