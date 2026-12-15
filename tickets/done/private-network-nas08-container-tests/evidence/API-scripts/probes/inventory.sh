set -u
BASE=81bc988980ce46447d3f459b7851a5b041da470b
T=autobyteus-server-ts/tests/unit/private-network/private-network-resolver.test.ts
M=autobyteus-server-ts/src/server-addressing/runs-in-container.ts
echo "=== the diff against the base outside tickets/ (names, then numstat)"
git diff --name-status $BASE HEAD -- . ':!tickets'; git diff --numstat $BASE HEAD -- . ':!tickets'
echo "paths under autobyteus-server-ts/src changed: $(git diff --name-only $BASE HEAD -- autobyteus-server-ts/src | wc -l)"
echo "package.json / lockfile / tsconfig / workflow / scripts / docs / md paths changed (non-ticket): $(git diff --name-only $BASE HEAD -- . ':!tickets' | grep -E 'package\.json|pnpm-lock|tsconfig|\.github/|^scripts/|\.md$|/docs/' | wc -l)"
echo "other test files changed: $(git diff --name-only $BASE HEAD -- . ':!tickets' | grep -v -F "$T" | wc -l)"
echo "=== the exact diff of the test file"
git diff -U2 $BASE HEAD -- $T
echo "=== lines removed from the file (must be 0): $(git diff --numstat $BASE HEAD -- $T | cut -f2)"
echo "=== the module under mock: $M"
cat $M
echo "exports of the module (a mock factory must provide every named export the importers use):"; grep -n "^export" $M
echo "=== importers of the module in src (their import specifier and the name used)"
git grep -n -E "runs-in-container" -- autobyteus-server-ts/src | cut -c1-200
echo "=== resolution: the specifier of the mock and the composition's specifier name the same file"
node -e '
const path=require("node:path");
const mockFrom=path.resolve("autobyteus-server-ts/tests/unit/private-network");
const a=path.resolve(mockFrom,"../../../src/server-addressing/runs-in-container.js");
const compFrom=path.resolve("autobyteus-server-ts/src/compositions");
const b=path.resolve(compFrom,"../server-addressing/runs-in-container.js");
console.log("mock    ->",a); console.log("compose ->",b); console.log("same path:",a===b);
console.log("the .js specifier maps to the .ts source that exists:", require("node:fs").existsSync(a.replace(/\.js$/,".ts")));'
echo "=== who mocks this module in any test (must be only the changed file)"
git grep -n -E "vi\.mock\([^)]*runs-in-container" -- autobyteus-server-ts/tests | cut -c1-200
echo "=== vitest isolation settings (the module registry is per file only when files are isolated)"
grep -n -E "pool|isolate|fileParallelism|singleThread|poolOptions|sequence|setupFiles|restoreMocks|mockReset|clearMocks" autobyteus-server-ts/vitest.config.ts
echo "an 'isolate:' option in the server vitest config (0 = default, files isolated): $(grep -c -E '\bisolate\s*:' autobyteus-server-ts/vitest.config.ts)"
echo "an '--isolate' / '--no-isolate' flag in any package.json script of the server or the root (0 = none): $(grep -c -E -e '--(no-)?isolate' autobyteus-server-ts/package.json package.json | tr '\n' ' ')"
echo "test:unit script: $(grep -n '"test:unit"' autobyteus-server-ts/package.json | cut -c1-260)"
echo "=== the stand-in is a plain function, so vi.restoreAllMocks() in afterEach does not reset it"
grep -n "restoreAllMocks" $T
echo "=== the container state's own test is untouched and asserts the state"
echo "role test changed vs base: $(git diff --name-only $BASE HEAD -- autobyteus-server-ts/tests/unit/private-network/private-network-role.test.ts | wc -l)"
grep -n -E "container" autobyteus-server-ts/tests/unit/private-network/private-network-role.test.ts | cut -c1-220
echo "=== the role asks first (src, unchanged)"
grep -n -E "runsInContainer" autobyteus-server-ts/src/private-network/private-network-role.ts autobyteus-server-ts/src/compositions/private-network-composition.ts | cut -c1-220
echo "=== cases of the file (names, in order)"
grep -n -E "^\s*it\(" $T | cut -c1-170
