set -u
# The picked unit set at the BASE (the base's own tests = control), then HEAD's tests (4 new cases + the helper change) against the BASE module. Returns to HEAD on exit.
BASE=5b7bc71aea5e5fc3f53bec5aeca6b758890b8aa2; HEADSHA=7e539c2497a35d77621f97bcebb1eb90098c54c0
S=autobyteus-server-ts; NT=$S/tests/unit/private-network/node-info.test.ts
SET="tests/unit/private-network tests/unit/services/settings/server-settings-service.test.ts tests/unit/api/graphql/types/settings/server-settings.test.ts"
back() { git checkout -q -- $S/tests 2>/dev/null; git clean -fdq -- $S/tests 2>/dev/null; git checkout -q --detach $HEADSHA; echo "returned to $(git rev-parse HEAD); tracked changes: $(git status --porcelain --untracked-files=no | wc -l)"; }
trap back EXIT
git checkout -q --detach $BASE; echo "detached at $(git rev-parse HEAD) (the base): module imports services: $(grep -c 'services/server-settings-service' $S/src/private-network/node-visibility.ts)"
echo "=== P1: the base's own tests against the base module (control)"
pnpm -C $S exec vitest run $SET --no-watch --reporter=verbose > $TMPDIR/p1.out 2>&1; echo "exit $?"; grep -E "^\s*(Test Files|Tests)\s" $TMPDIR/p1.out
grep -E "^\s*(✓|×|↓) " $TMPDIR/p1.out | sed -E 's/ [0-9]+ms$//; s/^\s+//' | sort > $TMPDIR/names-base.txt; echo "test lines at base: $(wc -l < $TMPDIR/names-base.txt)"
echo "failing at base:"; grep -E "^×" $TMPDIR/names-base.txt | cut -c1-220
echo "=== P2: HEAD's node-info.test.ts (4 new cases, extended store) against the BASE module"
git show $HEADSHA:$NT > $NT
pnpm -C $S exec vitest run $SET --no-watch --reporter=verbose > $TMPDIR/p2.out 2>&1; echo "exit $?"; grep -E "^\s*(Test Files|Tests)\s" $TMPDIR/p2.out
grep -E "^\s*(✓|×|↓) " $TMPDIR/p2.out | sed -E 's/ [0-9]+ms$//; s/^\s+//' | sort > $TMPDIR/names-p2.txt
echo "--- the four new cases and the two they sit beside, at the BASE module:"; grep -E "REQ-005 a switch whose stored value is null|REQ-005 a switch given as null|REQ-018 a refused local switch|REQ-018 the local network check is asked only" $TMPDIR/names-p2.txt | cut -c1-230
echo "failing against the base module:"; grep -E "^×" $TMPDIR/names-p2.txt | cut -c1-220
git checkout -q -- $S/tests
cp $TMPDIR/names-base.txt /tmp/api106r11/gate/names-base.txt 2>/dev/null || true
cp $TMPDIR/names-p2.txt /tmp/api106r11/gate/names-p2.txt 2>/dev/null || true
