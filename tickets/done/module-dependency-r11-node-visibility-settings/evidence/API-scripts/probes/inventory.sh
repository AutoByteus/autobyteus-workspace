set -u
BASE=5b7bc71aea5e5fc3f53bec5aeca6b758890b8aa2
N=autobyteus-server-ts/src/private-network/node-visibility.ts; S=autobyteus-server-ts/src/services/server-settings-service.ts; C=autobyteus-server-ts/src/compositions/private-network-composition.ts
echo "=== HEAD $(git rev-parse HEAD); base $BASE"
echo
echo "== 1. private-network imports nothing from services (AC-001, REQ-001, UC-001)"
echo "-- the task's own grep: git grep -n -E \"from ['\\\"](\\.\\./)+services/\" -- autobyteus-server-ts/src/private-network"
git grep -n -E "from ['\"](\.\./)+services/" -- autobyteus-server-ts/src/private-network; echo "grep exit $? (1 = nothing found)"
echo "-- wider: any import / export-from / require / dynamic import naming services/ (any quoting, type imports included) anywhere in src/private-network:"
git grep -n -i -E "(from|import\(|require\()\s*['\"][^'\"]*services/" -- autobyteus-server-ts/src/private-network; echo "grep exit $? (1 = nothing found)"
echo "-- at the base, the same wider grep:"; git grep -n -i -E "(from|import\(|require\()\s*['\"][^'\"]*services/" $BASE -- autobyteus-server-ts/src/private-network
echo "-- node-visibility.ts imports at HEAD:"; grep -n -E "^\s*(import|export) .* from |^\s*import '|require\(|import\(" $N; echo "(no output above = no import at all)"
echo "-- node-visibility.ts imports at the base:"; git show $BASE:$N | grep -n -E "^\s*(import|export) .* from "
echo
echo "== 2. the source diff is exactly one file, with exactly these changed lines (U0)"
git diff --name-status $BASE HEAD -- autobyteus-server-ts/src
git diff -U0 $BASE HEAD -- autobyteus-server-ts/src | grep -E '^(\+\+\+|[-+][^-+])'
echo "--- shortstat src: $(git diff --shortstat $BASE HEAD -- autobyteus-server-ts/src)"
echo
echo "== 3. the new type: local, not exported, two methods, the service's exact signatures"
grep -n -B1 -A6 "type VisibilitySettings" $N
echo "exports of VisibilitySettings in src: $(git grep -n -E 'export .*VisibilitySettings' -- autobyteus-server-ts/src | wc -l) (0 = not exported)"
echo "uses of VisibilitySettings in src: $(git grep -n 'VisibilitySettings' -- autobyteus-server-ts/src | wc -l):"; git grep -n 'VisibilitySettings' -- autobyteus-server-ts/src
echo "-- the service's two signatures:"; grep -n -E "^\s*(getBooleanSetting|setBooleanSetting)\(" $S
echo "-- calls on this.dependencies.settings in node-visibility.ts (only these two methods may appear): "; grep -n -o -E "settings\.[A-Za-z]+" $N | sort | uniq -c
echo "-- Pick<ServerSettingsService / ServerSettingsService mentions in private-network at HEAD: $(git grep -n 'ServerSettingsService' -- autobyteus-server-ts/src/private-network | wc -l) (0 = none)"
echo
echo "== 4. the reverse edge stays (services -> private-network, the two keys), and the composition is the one production construction"
grep -n "private-network/node-visibility" $S
git grep -n "new NodeVisibility(" -- autobyteus-server-ts/src autobyteus-server-ts/tests | cut -c1-190
sed -n 138,150p $C
echo
echo "== 5. users of NodeVisibility and its error (by name)"
git grep -n -E "NodeVisibility|NodeVisibilityError|NodeVisibilityState" -- autobyteus-server-ts/src ':!autobyteus-server-ts/src/private-network/node-visibility.ts' | cut -c1-200
echo
echo "== 6. scope and manifests"
git diff -M --name-status $BASE HEAD -- . ':!tickets'
echo "product paths: $(git diff --name-only $BASE HEAD -- . ':!tickets' | wc -l)"
echo "composition / settings service / docs / package.json / lockfile / tsconfig / workflow / script / md paths changed: $(git diff --name-only $BASE HEAD -- . ':!tickets' | grep -c -E 'private-network-composition|server-settings-service|docs/|package\.json|pnpm-lock|tsconfig|\.github/|^scripts/|\.md$')"
echo "server version at HEAD: $(grep -m1 '"version"' autobyteus-server-ts/package.json)  base: $(git show $BASE:autobyteus-server-ts/package.json | grep -m1 '"version"')"
echo "local tags in the clone: $(git tag | wc -l)"
echo "-- docs naming the visibility module (docs stay true, no edit):"; git grep -n -E "NodeVisibility|node-visibility|PRIVATE_NETWORK_VISIBLE|LOCAL_NETWORK_VISIBLE" -- '*.md' ':!tickets' | cut -c1-220
echo
echo "== 7. test file: deleted lines in the existing test file (U0): only the settingsStore helper may change"
git diff -U0 $BASE HEAD -- autobyteus-server-ts/tests | grep -E '^(-[^-]|\+\+\+ b/)'
git diff --numstat $BASE HEAD -- autobyteus-server-ts/tests
