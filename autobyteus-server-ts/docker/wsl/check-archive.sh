#!/bin/bash
# Runs only on the release worker, against the rejoined exported archive.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
checks="type=bind,source=$here,target=/archive-check,readonly"
archive=$1
version=$2
listing=$(mktemp)
image=
cleanup() {
  rm -f "$listing"
  if [[ -n $image ]]; then docker image rm "$image" >/dev/null; fi
}
trap cleanup EXIT
tar -tzf "$archive" >"$listing"
if grep -Ex '(\./)?\.dockerenv' "$listing"; then echo 'Docker marker in WSL archive' >&2; exit 1; fi
image=$(docker import "$archive")
# The test container gets a new .dockerenv. The archive listing above is the proof for the export.
docker run --rm --network none --mount "$checks" -i "$image" /bin/bash -seu -- "$version" <<'CHECK'
rm -f /.dockerenv
test ! -e /.dockerenv
for line in 'enabled=false' 'mountFsTab=false' 'appendWindowsPath=false' 'default=vncuser' 'systemd=false'; do
  grep -Fxq "$line" /etc/wsl.conf
done
test "$(grep -c '^enabled=false$' /etc/wsl.conf)" = 2
test ! -f /etc/sudoers.d/vncuser
! id -nG vncuser | grep -qw sudo || exit 1
id -nG vncuser | grep -qw kvm
test -x /usr/local/bin/autobyteus-wsl-start
bash -n /usr/local/bin/autobyteus-wsl-start
test -x /usr/local/bin/wait-for-x-wsl.sh
node /archive-check/layer/desktop-programs.mjs check < /etc/supervisor/wsl/desktop-wsl.conf
# A new setup carries this checkout's layer, so its first start finds it unchanged.
test "$(cat /etc/autobyteus/wsl-layer-id)" = "$(bash /archive-check/layer/install-wsl-layer.sh --id /archive-check/layer)"
grep -Fq -- '-rfbport -1 -rfbunixpath /run/autobyteus/vnc.sock -rfbunixmode 0600' /usr/local/bin/start-vnc-wsl.sh
cd /opt/autobyteus/server-package
test "$(node -p "require('./server-package.json').version")" = "$1"
setpriv --reuid=1000 --regid=1000 --init-groups node --input-type=module <<'JS'
import assert from 'node:assert/strict'
import { runsInContainer } from './dist/server-addressing/runs-in-container.js'
import { unavailableReason } from './dist/extensions/domain/extension-availability.js'
import { readExtensionCatalogEntry } from './dist/extensions/domain/extension-description.js'
import { userDesktopReader } from './dist/extensions/services/user-desktop.js'
assert.equal(runsInContainer(), false)
const platform = process.platform + '-' + process.arch
assert.equal(platform, 'linux-x64')
const userDesktop = await userDesktopReader(platform, process.env)()
assert.equal(userDesktop, null)
const host = { platform, runsInContainer: runsInContainer(), userDesktop }
assert.equal(unavailableReason({ provides: 'computer-engine', contractVersion: 4, platforms: [platform], requires: null },
  host), null)
// autobyteus-94: this node has no desktop, so an extension that needs one is listed here without Install.
const needsGnome = readExtensionCatalogEntry({ id: 'needs-gnome', name: 'Needs GNOME', description: '', version: '1.0.0',
  contractVersion: 8, offeredOn: 'every-node', platforms: [platform], requires: { desktop: [{ name: 'GNOME' }] },
  packageUrl: 'https://example.invalid/needs-gnome.tgz', sha256: '0'.repeat(64) })
assert.equal(unavailableReason(needsGnome, host), 'desktop')
JS
du -sx --block-size=1 --exclude=/archive-check / | cut -f1
CHECK

# Only the size goes to stdout. In this disposable desktop check only, the
# Docker-node profile stands in for WSL's kernel: Chromium needs user
# namespaces for its sandbox. Keep the network off and node data ephemeral.
docker run --rm --init --network none --mount "$checks" --shm-size=256m \
  --cap-add SYS_ADMIN --security-opt seccomp=unconfined \
  --tmpfs /home/autobyteus/server-packages:rw,exec,mode=0755,uid=1000,gid=1000 \
  -i "$image" /bin/bash -seu >&2 <<'DESKTOP'
rm -f /.dockerenv
export AUTOBYTEUS_DESKTOP_EMBEDDED_NODE=1 AUTOBYTEUS_SERVER_PORT=29700
export AUTOBYTEUS_SERVER_HOST=http://localhost:29700
start=/usr/local/bin/autobyteus-wsl-start
"$start" --start <<<"$(node -p "require('crypto').randomBytes(32).toString('hex')")" >/tmp/held.log 2>&1 &
held=$!
for ((i=0;i<120;i++)); do
  kill -0 "$held" || { echo 'WSL starter exited before readiness'; exit 1; }
  if test -S /run/autobyteus/vnc.sock && pgrep -u 1000 -x xfce4-session >/dev/null &&
     curl -fs --max-time 2 http://127.0.0.1:29700/rest/health >/dev/null; then
    break
  fi
  sleep 1
done
if ((i == 120)); then echo 'WSL desktop or server not ready'; exit 1; fi
test "$(cat /run/autobyteus-root/starter.pid)" = "$held"
HOME=/home/vncuser LANG=C.UTF-8 setpriv --reuid=1000 --regid=1000 --init-groups \
  node /archive-check/check-sign-in.mjs "$held" "$AUTOBYTEUS_SERVER_PORT"
# The disposable container and all its processes end here. Shutdown is tested in WSL.
DESKTOP
