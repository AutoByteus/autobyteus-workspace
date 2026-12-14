set -u
BASE=0de9c32a7c04ade59cd30a387ae02a91406ffc99; HEADSHA=62483d16e6d972849215e1e9ce6f0de3f208a626
K=autobyteus-application-devkit; TF=$K/tests/autobyteus-engine.test.mjs
back() { git checkout -q -- $TF 2>/dev/null; rm -rf $K/dist $K/.tmp-tests; git checkout -q --detach $HEADSHA; echo "returned to $(git rev-parse HEAD); tracked changes: $(git status --porcelain --untracked-files=no | wc -l)"; }
trap back EXIT
rm -rf $K/dist $K/.tmp-tests
git checkout -q --detach $BASE; echo "detached at $(git rev-parse HEAD) (the base: the primitive lives in src/development/development-process-lifetime.ts)"
git show $HEADSHA:$TF > $TF
python3 - <<'PY'
import re,sys
p='autobyteus-application-devkit/tests/autobyteus-engine.test.mjs'
s=open(p).read()
old="} from '../dist/engine/close-within-timeout.js';"
new="} from '../dist/development/development-process-lifetime.js';"
assert s.count(old)==1
open(p,'w').write(s.replace(old,new))
PY
echo "--- the whole difference between HEAD's test file and the one run here:"; git diff -U0 $HEADSHA -- $TF | grep -E '^[-+][^-+]' ; git diff --stat $BASE -- $TF | tail -1
echo "--- git diff of the test file against the base (the four cases + the import block only):"; git diff -U0 $BASE -- $TF | grep -E '^@@'
pnpm -C $K build > $TMPDIR/b.out 2>&1; echo "devkit build at base exit $?"; tail -3 $TMPDIR/b.out
echo "=== the four new cases against the BASE module (import path changed only)"
( cd $K && node --import ./tests/helpers/raised-minimum.mjs --test --test-name-pattern closeWithinTimeout tests/autobyteus-engine.test.mjs 2>&1 | grep -E "^\s*(ok|not ok)|^# (tests|pass|fail|skipped)|Error|Warning" | cut -c1-200 )
