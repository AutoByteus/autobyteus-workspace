set -u
echo "=== prerequisite in a fresh clone: nuxt prepare (generates .nuxt types/config the web tests import)"
pnpm -C autobyteus-web exec nuxt prepare 2>&1 | tail -5
echo "nuxt prepare exit: ${PIPESTATUS[0]}"
echo
echo "=== web-nuxt: pnpm -C autobyteus-web test:nuxt <6 files> --run --maxWorkers=2"
files=$(bash /tmp/api105r10/probes/layer.sh web-nuxt | sed 's#^autobyteus-web/##')
echo "$files"
pnpm -C autobyteus-web test:nuxt $files --run --maxWorkers=2 2>&1 | grep -v "^stdout\|^stderr\|^$" | tail -40
echo "web-nuxt exit: ${PIPESTATUS[0]}"
