// The published 1.5.21-beta.7 app, unpacked from its AppImage, in the test desktop: a home of its own, the throwaway
// catalog through the release's own developer variables, a debugging port on the container's loopback.
import fs from 'node:fs'; import path from 'node:path'
import { docker, NAME, J } from './env.mjs'
const pem = fs.readFileSync(path.join(J, 'in', 'catalog.pub.pem'), 'utf8')
const env = { HOME: '/home/tester/beta7home', XDG_RUNTIME_DIR: '/run/user/1500', DBUS_SESSION_BUS_ADDRESS: 'unix:path=/run/user/1500/bus',
  WAYLAND_DISPLAY: 'wayland-0', XDG_SESSION_TYPE: 'wayland', XDG_CURRENT_DESKTOP: 'ubuntu:GNOME', LANG: 'C.UTF-8', LIBGL_ALWAYS_SOFTWARE: '1',
  AUTOBYTEUS_EXTENSIONS_CATALOG_URL: 'http://127.0.0.1:8781/extensions-catalog.json', AUTOBYTEUS_EXTENSIONS_CATALOG_PUBLIC_KEY: pem }
docker(['exec', '-d', '-u', 'tester', ...Object.entries(env).flatMap(([k, v]) => ['-e', `${k}=${v}`]), '-w', '/home/tester/beta7', NAME, 'sh', '-c',
  './squashfs-root/autobyteus --no-sandbox --disable-gpu --ozone-platform=wayland --remote-debugging-port=9222 >/journey/out/beta7-app.log 2>&1'])
