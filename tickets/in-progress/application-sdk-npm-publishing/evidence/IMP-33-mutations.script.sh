#!/bin/bash
# IMP-33 (CR-008): mutation checks of the workflow fix. Each mutation is made in the working tree, the durable check runs with the npm of the verify job and of the publish job, then the file is restored from the commit.
unset NODE_ENV
cd /home/autobyteus/workspace/.codex/worktrees/application-sdk-npm-publishing
F=.github/workflows/release-application-sdk.yml
CODE=c88d328edc
restore() { git checkout -q $CODE -- $F; }
run() { # label
  for NPMBIN in "" /tmp/ab45-npm11/node_modules/.bin; do
    (
      [ -n "$NPMBIN" ] && export PATH="$NPMBIN:$PATH"
      out=$(python3 -m unittest scripts/tests/test_application_sdk_release_workflow.py 2>&1)
      echo "  npm $(npm --version): $(echo "$out" | grep -E '^(Ran|OK|FAILED)' | tr '\n' ' ')"
      echo "$out" | grep -E "^(FAIL|ERROR):" | sed -E 's/ \(scripts\.tests\.[^)]*\)//; s/^/      /'
    )
  done
}
restore
echo "=== fixed workflow ($CODE)"; run
echo; echo "=== M1: the defect restored (the workflow before $CODE: artifact in ./tarballs, npm publish tarballs/<file>.tgz)"
git show $CODE^:$F > $F; run; restore
echo; echo "=== M2: the artifact downloaded back to ./tarballs while the step reads \${RUNNER_TEMP}/application-sdk-tarballs (the two disagree)"
python3 - <<'PY'
p='.github/workflows/release-application-sdk.yml'
s=open(p).read()
old="          path: ${{ runner.temp }}/application-sdk-tarballs\n"
assert s.count(old)==1
open(p,'w').write(s.replace(old,"          path: tarballs\n"))
PY
run; restore
echo; echo "=== M3: the step passes npm a path with a slash and no leading ./ (the artifact folder is relative, as before, in both places)"
python3 - <<'PY'
p='.github/workflows/release-application-sdk.yml'
s=open(p).read()
for old,new in (("          path: ${{ runner.temp }}/application-sdk-tarballs\n","          path: tarballs\n"),
                ('directory="${RUNNER_TEMP}/application-sdk-tarballs"','directory="tarballs"')):
    assert s.count(old)==1,old
    s=s.replace(old,new)
open(p,'w').write(s)
PY
run; restore
echo; echo "=== restored: files differing from $CODE under .github: $(git diff --name-only $CODE -- .github | wc -l)"
