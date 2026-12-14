set -u
echo "\$ pnpm -C autobyteus-server-ts build"
pnpm -C autobyteus-server-ts build 2>&1 | tail -25
rc=${PIPESTATUS[0]}
echo "build exit code: $rc"
[ $rc -eq 0 ] || exit $rc
echo "--- the built journal module imports (dist):"
grep -n "autobyteus-ts/memory" autobyteus-server-ts/dist/agent-work-journal/rendering/non-tool-record-lines.js
echo "--- built probe (cwd autobyteus-server-ts):"
cd autobyteus-server-ts && node /tmp/api98r5/probes/built-probe.mjs
