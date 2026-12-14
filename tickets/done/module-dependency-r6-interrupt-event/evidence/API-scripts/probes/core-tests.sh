set -u
# usage: core-tests.sh <group file list /tmp... is NOT visible to the sandbox; the list is read from the catalog inside the clone>
group=$1
files=$(pnpm -s test-catalog:files "$group" 2>/dev/null | awk '/^[^ ]/ {next} /^  autobyteus-ts\// {print $1}' | sed 's#^autobyteus-ts/##')
echo "group $group: $(echo "$files" | wc -l) core files"
cd autobyteus-ts
echo "\$ ./node_modules/.bin/vitest run <$group core files> --no-watch"
./node_modules/.bin/vitest run $files --no-watch --reporter=default 2>&1 | grep -v "^stdout\|^stderr\|^$" | tail -1500
rc=${PIPESTATUS[0]}
cd ..
echo "--- tracked changes after: $(git status --porcelain --untracked-files=no | wc -l); snapshot/test files changed: $(git status --porcelain autobyteus-ts/tests | wc -l)"
exit $rc
