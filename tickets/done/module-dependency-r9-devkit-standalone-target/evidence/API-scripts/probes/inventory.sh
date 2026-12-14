set -u
BASE=2bd95c6998750fdf118f10490f58db23273f50f1
K=autobyteus-application-devkit
F=$K/src/standalone/standalone-application-target.ts
echo "=== HEAD $(git rev-parse HEAD); base $BASE"
echo
echo "== 1. standalone imports nothing from development, type imports included (AC-001, REQ-001)"
echo "-- the task's own grep: git grep -n \"development/\" -- $K/src/standalone"
git grep -n "development/" -- $K/src/standalone; echo "grep exit $? (1 = nothing found)"
echo "-- wider: any 'development' mention, any quoting, in src/standalone:"; git grep -n -i "development" -- $K/src/standalone; echo "grep exit $? (1 = nothing found)"
echo "-- every import/export-from/require/dynamic import in src/standalone (the only allowed one: node:path):"
git grep -n -E "^\s*(import|export) .* from |require\(|import\(" -- $K/src/standalone
echo "files in src/standalone: $(git ls-files $K/src/standalone | wc -l)"
echo "-- at the base the same grep:"; git grep -n -E "^\s*(import|export) .* from |require\(|import\(" $BASE -- $K/src/standalone
echo
echo "== 2. the new input type: exactly the two fields the resolver reads; not exported"
sed -n 1,25p $F
echo "-- fields the resolver body reads from input.state (unique):"; grep -o "input\.state\.[A-Za-z.]*" $F | sort | uniq -c
echo "-- export lines in the file:"; grep -n "^export" $F
echo "-- other names of the type or of the old type in the whole source tree:"; git grep -n -E "StandaloneTargetProjectState|ApplicationDevelopmentProjectState" -- $K/src
echo
echo "== 3. the resolver source diff against the base (U0): removed and added lines"
git diff -U0 $BASE HEAD -- $F | grep -E '^[-+][^-+]'
echo "numstat (added removed): $(git diff --numstat $BASE HEAD -- $F)"
echo "-- the file below the type block is the same code: base lines 4-end (after the import and blank) vs HEAD lines with the body"
git show $BASE:$F | sed -n '/^export const resolveStandaloneApplicationTarget/,$p' | sed 's/state: ApplicationDevelopmentProjectState;/state: X;/' > /tmp/api-old-body.txt
sed -n '/^export const resolveStandaloneApplicationTarget/,$p' $F | sed 's/state: StandaloneTargetProjectState;/state: X;/' > /tmp/api-new-body.txt
if cmp /tmp/api-old-body.txt /tmp/api-new-body.txt; then echo "cmp: the function (from 'export const resolveStandaloneApplicationTarget' to the end) is identical apart from the type name on the state line"; fi
echo "function lines: base $(wc -l < /tmp/api-old-body.txt) HEAD $(wc -l < /tmp/api-new-body.txt)"
rm -f /tmp/api-old-body.txt /tmp/api-new-body.txt
echo
echo "== 4. the users: three callers, unchanged"
echo "-- every mention outside tickets/ of the resolver, its module path or the output type:"
git grep -n -E "standalone-application-target|resolveStandaloneApplicationTarget|StandaloneApplicationTarget" -- . ':!tickets' | cut -c1-200
echo "-- diff of the three callers and of every other src file against the base (only the resolver may appear):"
git diff --name-status $BASE HEAD -- $K/src
echo "-- callers' diff lines: $(git diff $BASE HEAD -- $K/src/commands/start.ts $K/src/commands/config.ts $K/src/development/standalone-development-session.ts $K/src/development/application-development-project-state.ts | wc -l) (0 = untouched)"
echo "-- the three call sites at HEAD:"
grep -n -B1 -A6 "resolveStandaloneApplicationTarget(" $K/src/commands/start.ts $K/src/commands/config.ts $K/src/development/standalone-development-session.ts | cut -c1-200
echo "-- the full state type the callers pass (unchanged):"; grep -n -A6 "export type ApplicationDevelopmentProjectState" $K/src/development/application-development-project-state.ts
echo
echo "== 5. published surface and manifests"
echo "src/index.ts mentions of the resolver, the target types or development's project state: $(grep -c -E 'standalone|ProjectState' $K/src/index.ts) (0 = not exported)"
echo "package.json exports: $(node -e "console.log(JSON.stringify(require('./$K/package.json').exports))")"
echo "devkit version at HEAD: $(grep -m1 '"version"' $K/package.json)  base: $(git show $BASE:$K/package.json | grep -m1 '"version"')"
echo "git diff $BASE HEAD -- $K/package.json lines: $(git diff $BASE HEAD -- $K/package.json | wc -l)"
echo
echo "== 6. scope: the product diff against the base is exactly two paths"
git diff -M --name-status $BASE HEAD -- . ':!tickets'
echo "paths: $(git diff --name-only $BASE HEAD -- . ':!tickets' | wc -l)"
echo "package.json / lockfile / tsconfig / workflow / template / script / doc paths changed: $(git diff --name-only $BASE HEAD -- . ':!tickets' | grep -c -E 'package\.json|pnpm-lock|tsconfig|\.github/|templates/|^scripts/|\.md$')"
echo "shortstat: $(git diff --shortstat $BASE HEAD -- . ':!tickets')"
echo "product tree vs 094187f893 (files differing outside tickets/): $(git diff --name-only 094187f893 HEAD -- . ':!tickets' | wc -l)"
echo "test file: removed lines: $(git diff --numstat $BASE HEAD -- $K/tests/application-devkit.test.mjs | cut -f2); added: $(git diff --numstat $BASE HEAD -- $K/tests/application-devkit.test.mjs | cut -f1)"
echo "test file: the only deleted lines (U0):"; git diff -U0 $BASE HEAD -- $K/tests/application-devkit.test.mjs | grep -E '^-[^-]' ; echo "(none above = the existing cases are untouched)"
echo
echo "== 7. documents that describe the paths the resolver decides (must still be true; no edit expected)"
git grep -n -E "standalone-data|\.autobyteus/dev/(data|package)" -- '*.md' ':!tickets' | cut -c1-220
echo "-- docs that name the module path or the type: $(git grep -n -E 'standalone-application-target|StandaloneTargetProjectState|ApplicationDevelopmentProjectState' -- '*.md' ':!tickets' | wc -l) (0 = none)"
