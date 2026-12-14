set -eu
OUT=$(realpath -m "$HOME/../out/server-package")
rm -rf "$OUT"; mkdir -p "$(dirname "$OUT")"
echo "pnpm --filter autobyteus-server-ts deploy $OUT --legacy --prod"
pnpm --filter autobyteus-server-ts deploy "$OUT" --legacy --prod
cd "$OUT"
rm node_modules/.pnpm/node_modules/autobyteus-server-ts
echo "--- deployed package: layout"
ls; ls -la dist/agent-memory/store/external-runtime-memory-writer.js
echo "autobyteus-ts in the deployed package:"; ls -ld node_modules/autobyteus-ts; readlink -f node_modules/autobyteus-ts
ls "$(readlink -f node_modules/autobyteus-ts)/dist/memory/models/raw-trace-item.js"
echo "--- is it the workspace's core? (it must be a copy inside the package, not the workspace link)"
case "$(readlink -f node_modules/autobyteus-ts)" in "$OUT"/*) echo "yes: inside the deployed package";; *) echo "NO: outside the package"; exit 1;; esac
cp /tmp/api98r4/probes/built-probe.mjs /tmp/api98r4/probes/sentinel-register.mjs /tmp/api98r4/probes/sentinel-hooks.mjs .
echo "--- probe, normal mode"
node built-probe.mjs
echo "--- probe, sentinel mode"
SENTINEL=1 node --import ./sentinel-register.mjs built-probe.mjs
rm -f built-probe.mjs sentinel-register.mjs sentinel-hooks.mjs
