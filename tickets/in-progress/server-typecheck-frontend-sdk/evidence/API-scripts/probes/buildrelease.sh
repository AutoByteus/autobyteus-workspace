set -u
echo "=== server-unit (build-release): vitest run 3 files"
srv=$(bash /tmp/api98fu1/probes/layer2.sh build-release server-unit | sed 's#^autobyteus-server-ts/##')
( cd autobyteus-server-ts && ./node_modules/.bin/vitest run $srv --no-watch 2>&1 | tail -25; echo "server-unit exit: ${PIPESTATUS[0]}" )
echo
echo "=== scripts-python (scripts/tests): python3 -m unittest, one file at a time"
fail=0; n=0
for f in $(bash /tmp/api98fu1/probes/layer2.sh build-release scripts-python); do
  n=$((n+1)); out=$(python3 -m unittest "$f" 2>&1); rc=$?
  echo "[$rc] $f :: $(echo "$out" | tail -3 | tr '\n' ' ' | cut -c1-160)"
  [ $rc -ne 0 ] && fail=$((fail+1))
done
echo "scripts-python files: $n, failed files: $fail"
echo
echo "=== web-nuxt (autobyteus-web/scripts/__tests__/build-release/): pnpm -C autobyteus-web test:nuxt <files> --run --maxWorkers=2"
web=$(bash /tmp/api98fu1/probes/layer2.sh build-release web-nuxt | grep '^autobyteus-web/scripts/__tests__/build-release/' | sed 's#^autobyteus-web/##')
echo "$web"
pnpm -C autobyteus-web test:nuxt $web --run --maxWorkers=2
echo "web-nuxt exit: $?"
