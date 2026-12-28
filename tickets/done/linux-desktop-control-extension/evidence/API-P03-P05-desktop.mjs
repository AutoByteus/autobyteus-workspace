// The extensions repository's test desktop, changed in three ways for API-P03 to P05 (the original is not touched):
// the derived image ab60-e2e:run (XWayland, Ptyxis), and with `gdm: true` a stand-in display manager on the
// container's system bus and /run/systemd/seats, which is what makes gnome-shell create its own lock screen.
import fs from 'node:fs'
import path from 'node:path'

const GDM = `from gi.repository import Gio, GLib
bus = Gio.bus_get_sync(Gio.BusType.SYSTEM, None)
xml = '<node><interface name="org.gnome.DisplayManager.Manager"><property name="Version" type="s" access="read"/></interface></node>'
bus.register_object('/org/gnome/DisplayManager/Manager', Gio.DBusNodeInfo.new_for_xml(xml).interfaces[0], None,
                    lambda *a: GLib.Variant('s', '50.0'), None)
Gio.bus_own_name_on_connection(bus, 'org.gnome.DisplayManager', 0, None, None)
GLib.MainLoop().run()
`
const POLICY = `<!DOCTYPE busconfig PUBLIC "-//freedesktop//DTD D-BUS Bus Configuration 1.0//EN" "http://www.freedesktop.org/standards/dbus/1.0/busconfig.dtd">
<busconfig>
  <policy user="root"><allow own="org.gnome.DisplayManager"/></policy>
  <policy context="default"><allow send_destination="org.gnome.DisplayManager"/></policy>
</busconfig>
`

export const loadTestDesktop = async ({ repo, scratch, gdm = false }) => {
  const original = path.join(repo, 'tests/desktop-control-live/test-desktop.mjs')
  let text = fs.readFileSync(original, 'utf8')
  const change = (from, to) => {
    if (!text.includes(from)) throw new Error(`the harness changed: ${from}`)
    text = text.replace(from, to)
  }
  change("const IMAGE = 'desktop-control-live'", "const IMAGE = 'ab60-e2e:run'")
  change('const here = path.dirname(fileURLToPath(import.meta.url))', `const here = ${JSON.stringify(path.dirname(original))}`)
  change("from '../../desktop-control/server/index.mjs'", `from ${JSON.stringify(path.join(repo, 'desktop-control/server/index.mjs'))}`)
  if (gdm) {
    fs.writeFileSync(path.join(scratch, 'gdm.py'), GDM)
    fs.writeFileSync(path.join(scratch, 'gdm.conf'), POLICY)
    change("'mkdir -p /run/dbus /run/user/1500", "'mkdir -p /run/systemd/seats && cp /gdm.conf /usr/share/dbus-1/system.d/; mkdir -p /run/dbus /run/user/1500")
    change("sleep 2; '", "sleep 2; (python3 /gdm.py >/tmp/gdm.log 2>&1 &); sleep 1; '")
    change("'-v', `${data}:${data}`, IMAGE", "'-v', `${data}:${data}`, '-v', `" + path.join(scratch, 'gdm.py') + ":/gdm.py:ro`, '-v', `" + path.join(scratch, 'gdm.conf') + ":/gdm.conf:ro`, IMAGE")
  }
  const copy = path.join(scratch, `test-desktop-${gdm ? 'lock' : 'apps'}.mjs`)
  fs.writeFileSync(copy, text)
  return import(copy)
}
