set -u
echo "=== prerequisite in a fresh clone: nuxt prepare"
pnpm -C autobyteus-web exec nuxt prepare 2>&1 | tail -3
echo "nuxt prepare exit: ${PIPESTATUS[0]}"
files=$(cat /tmp/api100r7/probes/union-specs.txt)
for f in $files; do test -e "autobyteus-web/$f" || echo "MISSING $f"; done
echo "=== pnpm -C autobyteus-web test:nuxt <$(echo "$files" | wc -l) files> --run --maxWorkers=2"
pnpm -C autobyteus-web test:nuxt $files --run --maxWorkers=2 2>&1 | grep -v "^stdout\|^stderr\|^$\|Duplicated imports" | tail -${WEBTAIL:-1500}
rc=${PIPESTATUS[0]}
echo "web-nuxt exit: $rc"
echo "tracked changes after: $(git status --porcelain --untracked-files=no | wc -l)"
exit $rc
