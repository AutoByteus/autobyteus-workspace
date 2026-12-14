set -u
BASE=0de9c32a7c04ade59cd30a387ae02a91406ffc99
K=autobyteus-application-devkit
echo "=== HEAD $(git rev-parse HEAD); base $BASE"
echo
echo "== 1. engine imports nothing from development (AC-001): git grep \"from '../development/\" -- $K/src/engine"
git grep -n "from '../development/" -- $K/src/engine; echo "grep exit $? (1 = nothing found)"
echo "-- any import of ../development or development/ in src/engine, any quoting:"; git grep -n -E "development/|\.\./development" -- $K/src/engine; echo "grep exit $? (1 = nothing found)"
echo
echo "== 2. the new module has no import and exports the two names"
F=$K/src/engine/close-within-timeout.ts
echo "lines: $(wc -l < $F); import/require/export-from lines: $(grep -c -E "^\s*import |require\(|^export .* from " $F)"
grep -n "^export" $F
echo
echo "== 3. verbatim: new file == base lines 1-27 of development-process-lifetime.ts"
git show $BASE:$K/src/development/development-process-lifetime.ts | sed -n 1,27p > /tmp/old-1-27.txt
if cmp /tmp/old-1-27.txt $F; then echo "cmp: identical"; fi
echo "sha256 base lines 1-27: $(sha256sum < /tmp/old-1-27.txt | cut -c1-64)"
echo "sha256 new file:        $(sha256sum < $F | cut -c1-64)"
echo "base line 28 (must be blank, the separator): [$(git show $BASE:$K/src/development/development-process-lifetime.ts | sed -n 28p)]"
echo "-- the rest of the development file: base lines 29-66 vs HEAD lines 3-end (HEAD line 2 is blank, line 1 the import):"
git show $BASE:$K/src/development/development-process-lifetime.ts | sed -n '29,$p' > /tmp/old-rest.txt
sed -n '3,$p' $K/src/development/development-process-lifetime.ts > /tmp/new-rest.txt
if cmp /tmp/old-rest.txt /tmp/new-rest.txt; then echo "cmp: identical (ignoreOutputErrors and waitForDevelopmentShutdown unchanged)"; fi
echo "HEAD line 1: $(sed -n 1p $K/src/development/development-process-lifetime.ts)"
echo "HEAD line 2 blank: [$(sed -n 2p $K/src/development/development-process-lifetime.ts)]"
echo
echo "== 4. one definition of each name; no re-export; importers"
echo "definitions (class/const) of the two names:"; git grep -n -E "class ProcessShutdownTimeoutError|const closeWithinTimeout|function closeWithinTimeout" -- . ':!tickets'
echo "re-exports of the two names anywhere (export {...} from / export * from), outside the new module:"; git grep -n -E "export .*(closeWithinTimeout|ProcessShutdownTimeoutError).* from|export \* from '.*close-within" -- . ':!tickets'; echo "grep exit $? (1 = none)"
echo "importers of the new module:"; git grep -n "close-within-timeout" -- . ':!tickets' | grep -v "^$F:" | grep -v "tests/autobyteus-engine.test.mjs" 
echo "development file still defines the names? $(grep -c -E "class ProcessShutdownTimeoutError|const closeWithinTimeout" $K/src/development/development-process-lifetime.ts) (0 = no)"
echo "src/index.ts mentions: $(grep -c -E "close-within|development-process-lifetime|ProcessShutdownTimeoutError|closeWithinTimeout" $K/src/index.ts) (0 = unchanged surface)"
echo
echo "== 5. controller diff = the specifier only"
git diff -U0 $BASE HEAD -- $K/src/engine/autobyteus-engine-controller.ts | grep -E '^[-+][^-+]'
echo
echo "== 6. scope: the product diff against the base is exactly four paths; manifests untouched"
git diff -M --name-status $BASE HEAD -- . ':!tickets'
echo "paths: $(git diff --name-only $BASE HEAD -- . ':!tickets' | wc -l)"
echo "package.json / lockfile / tsconfig / workflow / template / script paths changed: $(git diff --name-only $BASE HEAD -- . ':!tickets' | grep -c -E 'package\.json|pnpm-lock|tsconfig|\.github/|templates/|^scripts/')"
echo "devkit version at HEAD: $(grep -m1 '"version"' $K/package.json)  base: $(git show $BASE:$K/package.json | grep -m1 '"version"')"
echo "git diff $BASE HEAD -- $K/package.json lines: $(git diff $BASE HEAD -- $K/package.json | wc -l)"
echo "test file: lines removed from tests/autobyteus-engine.test.mjs: $(git diff --numstat $BASE HEAD -- $K/tests/autobyteus-engine.test.mjs | cut -f2); added: $(git diff --numstat $BASE HEAD -- $K/tests/autobyteus-engine.test.mjs | cut -f1)"
echo
echo "== 7. documents that name the module or the names (outside tickets/)"
git grep -n -E "development-process-lifetime|close-within-timeout|closeWithinTimeout|ProcessShutdownTimeoutError" -- '*.md' ':!tickets'
echo "DESIGN.md:504 context: $(sed -n 503,504p DESIGN.md | tr '\n' ' ')"
echo "development-process-lifetime.ts exists at HEAD: $(test -f $K/src/development/development-process-lifetime.ts && echo yes)"
echo
echo "== 8. every file under src/engine and src/development that mentions the two names at the base vs HEAD"
echo "base:"; git grep -n -E "closeWithinTimeout|ProcessShutdownTimeoutError" $BASE -- $K/src | cut -c1-170
echo "HEAD:"; git grep -n -E "closeWithinTimeout|ProcessShutdownTimeoutError" HEAD -- $K/src | cut -c1-170
