set -u
echo "=== web-nuxt: pnpm -C autobyteus-web test:nuxt <6 files> --run --maxWorkers=2"
files=$(bash /tmp/api98r5/probes/layer.sh web-nuxt | sed 's#^autobyteus-web/##')
echo "$files"
pnpm -C autobyteus-web test:nuxt $files --run --maxWorkers=2
echo "web-nuxt exit: $?"
echo
echo "=== harness:native-input-history: pnpm test:native-input-history"
pnpm test:native-input-history
echo "harness exit: $?"
