set -u
# usage: server-group.sh <group> <comma-separated layer keys> [extra server test paths relative to autobyteus-server-ts]
group=$1; keys=$2; shift 2
files=""
for k in $(echo "$keys" | tr ',' ' '); do
  files="$files $(bash /tmp/api98r6/probes/layer2.sh "$group" "$k" | sed 's#^autobyteus-server-ts/##')"
done
files="$files $*"
echo "group $group, layer keys [$keys] + extra [$*]: $(echo $files | wc -w) files"
cd autobyteus-server-ts
for f in $files; do test -e "$f" || echo "MISSING $f"; done
echo "\$ ./node_modules/.bin/vitest run <those files> --no-watch"
./node_modules/.bin/vitest run $files --no-watch --reporter=default 2>&1 | grep -v "^stdout\|^stderr\|^$" | tail -2500
rc=${PIPESTATUS[0]}
cd ..
echo "--- tracked changes after: $(git status --porcelain --untracked-files=no | wc -l)"
exit $rc
