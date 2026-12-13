#!/bin/bash
# Runs only on the release worker, against the rejoined exported archive.
set -euo pipefail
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
docker run --rm --network none -i "$image" /bin/bash -seu -- "$version" <<'CHECK'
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
grep -Fq start-vnc-wsl.sh /etc/supervisor/wsl/desktop-wsl.conf
grep -Fq -- '-rfbport -1 -rfbunixpath /run/autobyteus/vnc.sock -rfbunixmode 0600' /usr/local/bin/start-vnc-wsl.sh
cd /opt/autobyteus/server-package
test "$(node -p "require('./server-package.json').version")" = "$1"
setpriv --reuid=1000 --regid=1000 --init-groups node --input-type=module <<'JS'
import assert from 'node:assert/strict'
import { runsInContainer } from './dist/server-addressing/runs-in-container.js'
import { unavailableReason } from './dist/extensions/domain/extension-availability.js'
assert.equal(runsInContainer(), false)
const platform = process.platform + '-' + process.arch
assert.equal(platform, 'linux-x64')
assert.equal(unavailableReason({ provides: 'computer-engine', contractVersion: 4, platforms: [platform] },
  { platform, runsInContainer: runsInContainer() }), null)
JS
du -sx --block-size=1 / | cut -f1
CHECK
