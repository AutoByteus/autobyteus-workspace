set -u
BASE=2bd95c6998750fdf118f10490f58db23273f50f1; HEADSHA=655c6c05bd81de64a19e734174951feda9fd465d
K=autobyteus-application-devkit; TF=$K/tests/application-devkit.test.mjs
back() { git checkout -q -- $TF 2>/dev/null; rm -rf $K/dist $K/.tmp-tests; git checkout -q --detach $HEADSHA; echo "returned to $(git rev-parse HEAD); tracked changes: $(git status --porcelain --untracked-files=no | wc -l)"; }
trap back EXIT
rm -rf $K/dist $K/.tmp-tests
git checkout -q --detach $BASE; echo "detached at $(git rev-parse HEAD) (the base: the resolver imports development's project-state type)"
git show $HEADSHA:$TF > $TF
echo "--- HEAD's test file overlaid on the base unchanged (no import patch needed: the module path is the same at the base):"
git diff --stat $BASE -- $TF | tail -1
echo "base source of the resolver is unchanged? $(git diff --name-only $BASE -- $K/src | wc -l) src files differ from the base (0 = base module)"
pnpm -C $K build > $TMPDIR/b.out 2>&1; echo "devkit build at base exit $?"; tail -3 $TMPDIR/b.out
echo "=== the five new cases against the BASE module"
( cd $K && node --import ./tests/helpers/raised-minimum.mjs --test --test-name-pattern "standalone target" tests/application-devkit.test.mjs 2>&1 | grep -E "^\s*(ok|not ok)|^# (tests|pass|fail|skipped)|Error|Warning" | cut -c1-200 )
