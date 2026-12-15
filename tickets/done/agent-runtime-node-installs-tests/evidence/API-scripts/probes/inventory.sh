set -u
# API-03: the scope oracle, written by me from the repository, not from the implementer's script
BASE=e6a31694c938ad2eb11b6416fc85313342c0f71c
D=autobyteus-server-ts
FX=$D/tests/unit/runtime-management/agent-runtime-installs/node-installs-fixtures.ts
DIR=$D/tests/unit/runtime-management/agent-runtime-installs
echo "=== 1. the diff against the base outside tickets/ (names, numstat)"; git diff --name-only $BASE HEAD -- . ':!tickets'; git diff --numstat $BASE HEAD -- . ':!tickets'
echo "=== 2. src paths in the diff (must be 0): $(git diff --name-only $BASE HEAD -- $D/src | wc -l); any other test file changed (must be 0): $(git diff --name-only $BASE HEAD -- . ':!tickets' ':!'$FX | wc -l)"
echo "=== 3. the exact added and removed lines (no context)"; git diff -U0 $BASE HEAD -- $FX | grep -E '^[+-]' | grep -v -E '^(\+\+\+|---)'
echo "=== 4. every assertion line in the three files of the folder is untouched: diff of the two other files and the target test against the base"
for f in agent-runtime-node-installs.test.ts node-installs-files.test.ts agent-runtime-node-policy.test.ts; do echo "  $f changed since the base: $(git diff --name-only $BASE HEAD -- $DIR/$f | wc -l)"; done
echo "=== 5. who imports the changed fixtures file"; git grep -l 'node-installs-fixtures' -- $D | sed 's/^/  /'
echo "  what each importer takes from it:"; git grep -n -h -A1 -E "^import .*node-installs-fixtures|^} from .*node-installs-fixtures" -- $D | cut -c1-200 | sed 's/^/    /'
echo "=== 6. every construction of the real store class (new AgentRuntimeNodeInstalls) in src and tests"; git grep -n 'new AgentRuntimeNodeInstalls' -- $D | cut -c1-200
echo "=== 7. every use of startPath in src and tests"; git grep -n 'startPath' -- $D | cut -c1-200
echo "=== 8. the real lookup: the five commands and the function that searches PATH"; grep -n 'NODE_INSTALL_COMMANDS =' $D/src/runtime-management/agent-runtime-installs/agent-runtime-install-catalog.ts; sed -n '/export const findCommandOnPath/,/^};/p' $D/src/runtime-management/agent-runtime-installs/runtime-shim.ts
echo "=== 9. the changed fixtures file reads no process or machine PATH: lines with process.env, /usr, /bin (only the stand-in comment, the harmless /bin/sh shebang and the fake node's exec /bin/sh)"; grep -n -E 'process\.env|/usr/|/bin' $FX | cut -c1-200
echo "=== 10. the folders the harness's startPath lists at HEAD"; grep -n 'startPath' $FX | cut -c1-200; grep -n -E 'const (imageBin|systemBin|root) ' $FX | cut -c1-200
echo "=== 11. the other places in the tests tree that name /usr/bin or /bin as a PATH entry"; git grep -n -E '"/usr/bin"|"/bin"' -- $D/tests | cut -c1-200
echo "=== 12. no test or fixture here writes outside its temp root: calls with an absolute path other than the temp root in the changed fixtures file"; grep -n -E 'mkdirSync\(|writeFileSync\(|rmSync\(' $FX | cut -c1-200
echo "=== 13. the machine's own copies of the five commands (read only), per folder of a typical PATH"
for c in codex claude grok dsh agy; do found=""; for d in /usr/local/sbin /usr/local/bin /usr/sbin /usr/bin /sbin /bin; do if [ -e "$d/$c" ]; then found="$found $d/$c($(test -x $d/$c && echo exec || echo noexec))"; fi; done; echo "  $c:${found:- none}"; done
echo "  /bin is a link to: $(readlink -f /bin); /sbin to: $(readlink -f /sbin)"
echo "  the old harness PATH = image-bin:/usr/bin:/bin finds: $(for c in codex claude grok dsh agy; do for d in /usr/bin /bin; do [ -f $d/$c ] && [ -x $d/$c ] && { echo -n "$c@$d "; break; }; done; done)"
echo "=== 14. PATH of the process that will run the tests (the sandbox): $PATH"
