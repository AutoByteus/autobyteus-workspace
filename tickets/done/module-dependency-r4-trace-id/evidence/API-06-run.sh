set -eu
cd autobyteus-server-ts
cp /tmp/api98r4/probes/built-probe.mjs /tmp/api98r4/probes/sentinel-register.mjs /tmp/api98r4/probes/sentinel-hooks.mjs .
trap 'rm -f built-probe.mjs sentinel-register.mjs sentinel-hooks.mjs' EXIT
echo "--- workspace layout: autobyteus-server-ts/dist with autobyteus-ts linked from the workspace"
ls -ld node_modules/autobyteus-ts; readlink -f node_modules/autobyteus-ts
echo "--- normal mode"
node built-probe.mjs
echo "--- sentinel mode (resolve hook replaces only the owner export for the writer's import)"
SENTINEL=1 node --import ./sentinel-register.mjs built-probe.mjs
