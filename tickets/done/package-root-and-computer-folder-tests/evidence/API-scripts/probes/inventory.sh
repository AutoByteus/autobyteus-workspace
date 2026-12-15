set -u
# API-03: the scope oracle, written by me from the repository
BASE=21ca4244b74bd80027eabc3cbb9a5f2fe1b8d019
S=autobyteus-server-ts
U=$S/tests/unit/agent-package-definitions/unreadable-package-root.test.ts
HELPER=$S/tests/helpers/agent-package-definitions-test-support.ts
echo "=== 1. the diff against the base outside tickets/ (names, numstat)"; git diff --name-only $BASE HEAD -- . ':!tickets'; git diff --numstat $BASE HEAD -- . ':!tickets'
echo "=== 2. src paths in the diff (must be 0): $(git diff --name-only $BASE HEAD -- $S/src | wc -l); any other path outside tickets/ (must be 0): $(git diff --name-only $BASE HEAD -- . ':!tickets' ':!'$U | wc -l); package.json, lockfile, config, docs, scripts paths (must be 0): $(git diff --name-only $BASE HEAD -- . ':!tickets' | grep -c -E 'package.json|pnpm-lock|tsconfig|vitest|\.md$|^scripts/|\.github/')"
echo "=== 3. the exact removed lines (-U0, no context)"; git diff -U0 $BASE HEAD -- $U | grep -E '^-' | grep -v '^---'
echo "=== 4. the exact added lines: $(git diff -U0 $BASE HEAD -- $U | grep -E '^\+' | grep -v '^+++' | wc -l)"; git diff -U0 $BASE HEAD -- $U | grep -E '^\+' | grep -v '^+++' | cut -c1-200
echo "=== 5. assertions: the sorted multiset of lines containing expect( at the base and at HEAD"
git show $BASE:$U | grep -n 'expect(' | sed -E 's/^[0-9]+://' | sed -E 's/^\s+//' | LC_ALL=C sort > $TMPDIR/expect-base.txt
grep -n 'expect(' $U | sed -E 's/^[0-9]+://' | sed -E 's/^\s+//' | LC_ALL=C sort > $TMPDIR/expect-head.txt
echo "  expect( lines: base $(wc -l < $TMPDIR/expect-base.txt), HEAD $(wc -l < $TMPDIR/expect-head.txt); identical multiset: $(cmp -s $TMPDIR/expect-base.txt $TMPDIR/expect-head.txt && echo yes || echo NO)"
echo "  no expect( line added or removed in the diff: $(git diff -U0 $BASE HEAD -- $U | grep -E '^[+-]' | grep -v -E '^(\+\+\+|---)' | grep -c 'expect(')"
echo "  case titles at base: $(git show $BASE:$U | grep -E '^\s*it\(' | sed -E 's/^\s+//' | cut -c1-120 | LC_ALL=C sort | md5sum | cut -c1-12); at HEAD: $(grep -E '^\s*it\(' $U | sed -E 's/^\s+//' | cut -c1-120 | LC_ALL=C sort | md5sum | cut -c1-12); number of it( : $(grep -c -E '^\s*it\(' $U)"
echo "=== 6. the helper the file imports is unchanged since the base: $(git diff --name-only $BASE HEAD -- $HELPER | wc -l) (0 = unchanged); who imports the changed file: $(git grep -l 'unreadable-package-root' -- $S | grep -v "^$U$" | wc -l) other file(s)"
echo "=== 7. what the code behind the two cases imports from fs (src folders the services read through): every import line of node:fs / fs"
git grep -n -E "from ['\"](node:)?fs(/promises)?['\"]" -- $S/src/agent-package-definitions $S/src/agent-definition $S/src/agent-team-definition $S/src/collaboration-definition-admission $S/src/agent-packages $HELPER | sed -E 's#autobyteus-server-ts/##' | cut -c1-190
echo "  NAMED imports from node:fs/promises (these would bypass a spy on the shared object): $(git grep -n -E "import \{[^}]*\} from ['\"]node:fs/promises['\"]" -- $S/src/agent-package-definitions $S/src/agent-definition $S/src/agent-team-definition $S/src/collaboration-definition-admission $S/src/agent-packages | wc -l)"
echo "  uses of fs sync functions (existsSync, readdirSync, statSync, readFileSync, ...) in those folders: $(git grep -n -E "\b(existsSync|readdirSync|statSync|lstatSync|readFileSync|opendirSync|accessSync|realpathSync)\b" -- $S/src/agent-package-definitions $S/src/agent-definition $S/src/agent-team-definition $S/src/collaboration-definition-admission $S/src/agent-packages | wc -l)"
git grep -n -E "\b(existsSync|readdirSync|statSync|lstatSync|readFileSync|opendirSync|accessSync|realpathSync|fs\.watch|watch\()" -- $S/src/agent-package-definitions $S/src/agent-definition $S/src/agent-team-definition $S/src/collaboration-definition-admission $S/src/agent-packages | sed -E 's#autobyteus-server-ts/##' | cut -c1-170 | head -12
echo "=== 8. the functions the stand-in wires (the test file)"; grep -n -E 'for \(const name of|type Reader' $U | cut -c1-200
echo "=== 9. other root-aware cases in the same folders (skipIf(RUNS_AS_ROOT)) and other 0o000 users in the group"; git grep -n -E "RUNS_AS_ROOT|0o000" -- $S/tests/unit/agent-package-definitions $S/tests/integration/agent-package-definitions | sed -E 's#autobyteus-server-ts/##' | cut -c1-170
echo "=== 10. isolation settings (does a spy on a shared object leak between files?)"; grep -n -E 'pool|fileParallelism|isolate|singleFork|maxWorkers' $S/vitest.config.ts | cut -c1-160; echo "  scripts using --no-isolate / isolate=false: $(git grep -n -E 'no-isolate|isolate' -- $S/package.json package.json | wc -l)"
echo "=== 11. this environment: uid $(id -u), CapEff $(grep CapEff /proc/self/status | cut -f2), HOME $HOME"
node -e '
const fs=require("node:fs"),os=require("node:os"),path=require("node:path");
const f=fs.mkdtempSync(path.join(os.tmpdir(),"inv-probe-")); fs.chmodSync(f,0);
let ignores; try{fs.readdirSync(f);ignores=true}catch(e){ignores=false; console.log("  the kernel answered:",e.code,e.errno,e.syscall)}
fs.chmodSync(f,0o755); fs.rmSync(f,{recursive:true});
console.log("  a process here reads a 0o000 folder (the file probe answers ignoresPermissions =", ignores+")");'
