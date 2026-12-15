set -u
# usage: journey-run.sh LABEL  : the journey against the clone's built server, data in a fresh folder under $TMPDIR; logs hold only synthetic data
W=$(mktemp -d "$TMPDIR/journey.XXXXXX")
cd autobyteus-server-ts
JOURNEY_LABEL=${1:-HEAD} node /tmp/api106r11/probes/journey.mjs "$PWD" "$W"; rc=$?
echo "journey exit $rc"
left=0; for p in /proc/[0-9]*; do if [ "$(readlink $p/cwd 2>/dev/null)" = "$PWD" ] && tr '\0' ' ' < $p/cmdline 2>/dev/null | grep -q 'dist/app.js --host'; then left=$((left+1)); echo "LEFTOVER $(basename $p)"; fi; done
echo "leftover server processes (cmdline 'dist/app.js --host' with cwd this server folder; must be 0): $left"
rm -rf "$W"; exit $rc
