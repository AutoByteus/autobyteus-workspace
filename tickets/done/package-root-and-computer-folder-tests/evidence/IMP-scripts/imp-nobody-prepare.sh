#!/usr/bin/env bash
# Makes the scratch folders usable by an ordinary user (uid 65534) for the non-root run (AC-002): the scratch root is traversable,
# the user's own HOME (nhome) and TMPDIR (ntemp) are owned by it, and the package's own git-ignored test data folder (tests/.tmp,
# a vitest scratch) and vite cache are made group/other-writable (owner stays root, so the root runs keep working).
# Nothing tracked changes; imp-nobody-restore.sh takes the extra mode bits away again.
set -eu
source "$D/lib"; cd "$W/autobyteus-server-ts"
chmod 755 "$D"
mkdir -p "$D/probes"; chmod 777 "$D/probes"
chown -R 65534:65534 "$D/nhome" "$D/ntemp"
for p in tests/.tmp node_modules/.vite; do [ -e "$p" ] && chmod -R a+rwX "$p" && echo "writable for others during the run: $p"; done
git -C "$W" check-ignore -q autobyteus-server-ts/tests/.tmp && echo "tests/.tmp is git-ignored"
