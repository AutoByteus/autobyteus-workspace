set -u
# my own mutants of the stand-in (test file) and of the source it stands in for; each: one exact single-occurrence edit, the resolver file + the role test, the failing cases by name, then revert.
T=autobyteus-server-ts/tests/unit/private-network/private-network-resolver.test.ts
ROLE=autobyteus-server-ts/src/private-network/private-network-role.ts
COMP=autobyteus-server-ts/src/compositions/private-network-composition.ts
FILES="tests/unit/private-network/private-network-resolver.test.ts tests/unit/private-network/private-network-role.test.ts"
MOCK='vi.mock("../../../src/server-addressing/runs-in-container.js", () => ({ runsInContainer: () => false }));'
git checkout -q -- autobyteus-server-ts
run() {
  pnpm -C autobyteus-server-ts exec vitest run $FILES --no-watch --reporter=verbose > $TMPDIR/mt.out 2>&1; local rc=$?
  echo "   result: exit $rc; $(grep -E '^\s*(Test Files|Tests)\s' $TMPDIR/mt.out | sed -E 's/^\s+//' | tr '\n' ' ')"
  grep -E "^\s*×" $TMPDIR/mt.out | sed -E 's/^\s*× //; s/ [0-9]+ms$//; s#tests/unit/private-network/##' | sort -u > $TMPDIR/mt.fail
  echo "   failing cases: $(wc -l < $TMPDIR/mt.fail)"
  sed -E 's/^/   FAILS: /' $TMPDIR/mt.fail | cut -c1-210 | head -6
}
mut() { # id file desc old new
  echo; echo "=== $1: $3"
  python3 /tmp/api107r12/probes/mutate.py "$2" "$4" "$5" || { echo "   (not applied)"; return; }
  echo "   diff: $(git diff -U0 -- $2 | grep -E '^[-+][^-+]' | tr '\n' ' ' | cut -c1-300)"
  run
  git checkout -q -- autobyteus-server-ts; echo "   reverted; tracked changes: $(git status --porcelain --untracked-files=no | wc -l)"
}
echo "=== control: unmutated HEAD, same command"; run
mut M1 $T "the stand-in is removed (the real /.dockerenv check answers)" "$MOCK" "// removed"
mut M2 $T "the stand-in answers true (a container)" "runsInContainer: () => false" "runsInContainer: () => true"
mut M3 $T "the stand-in throws when asked (shows who asks)" "runsInContainer: () => false" 'runsInContainer: () => { throw new Error("stand-in asked"); }'
mut M4 $T "the mocked path is mistyped (runs-in-containers.js: the mock does not apply)" 'server-addressing/runs-in-container.js", () =>' 'server-addressing/runs-in-containers.js", () =>'
mut M5 $T "the stand-in answers undefined (falsy, not a boolean)" "runsInContainer: () => false" "runsInContainer: () => undefined as never"
mut M6 $T "the mocked path is written without .js (the same module)" 'server-addressing/runs-in-container.js", () =>' 'server-addressing/runs-in-container", () =>'
mut M7 $T "the factory has no runsInContainer export" "({ runsInContainer: () => false })" "({})"
mut S1 $ROLE "source: the role never answers the container state" 'if (this.dependencies.runsInContainer?.()) return overview("container");' 'if (false) return overview("container");'
mut S2 $ROLE "source: the container state is named notRouted" 'return overview("container");' 'return overview("notRouted");'
mut S3 $COMP "source: the composition does not pass runsInContainer to the role (wiring dropped)" 'hostVpns: () => readHostVpns(), runsInContainer, changed });' 'hostVpns: () => readHostVpns(), changed });'
echo; echo "=== S3b: the same dropped wiring against the BASE version of the resolver test file, in this container (what the pair pinned before)"
git show 81bc988980:$T > $T
python3 /tmp/api107r12/probes/mutate.py "$COMP" 'hostVpns: () => readHostVpns(), runsInContainer, changed });' 'hostVpns: () => readHostVpns(), changed });' || true
echo "   the test file is the base's: stand-in lines $(grep -c 'runs-in-container' $T)"
run
git checkout -q -- autobyteus-server-ts; echo "   reverted; tracked changes: $(git status --porcelain --untracked-files=no | wc -l)"
echo; echo "final: HEAD $(git rev-parse HEAD); tracked changes $(git status --porcelain --untracked-files=no | wc -l)"
