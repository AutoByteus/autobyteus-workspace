#!/bin/bash
# IMP-28: mutation checks for the IR-003 fixes (CR-005, CR-006). Each mutation is made in the working tree, the check runs, then the file is restored from the commit.
export PATH=/tmp/sm-bin:/root/.local/bin:$PATH
unset NODE_ENV
cd /home/autobyteus/workspace/.codex/worktrees/application-sdk-npm-publishing
T=autobyteus-application-devkit/templates/basic
M=autobyteus-application-devkit/src/template/template-materializer.ts
V=scripts/application-sdk/verify-packed-packages.mjs
CODE=469f029b11
key() { grep -E "verify-packed:|ERR_PNPM_IGNORED_BUILDS|^not ok|^# (pass|fail)|the packed packages at|exit=" ; }
restore() { git checkout -q $CODE -- $T/pnpm-workspace.yaml $T/gitignore $M $V; rm -f $T/.gitignore scripts/application-sdk/verify-packed-ir002.tmp.mjs; }
rebuild() { pnpm -C autobyteus-application-devkit build >/dev/null 2>&1; }
restore; rebuild

echo "=== M1 (CR-005): the starter's pnpm-workspace.yaml has no allowBuilds"
printf 'packages:\n  - "."\n' > $T/pnpm-workspace.yaml
echo "--- M1a: the current script, all pnpm lines: must fail on pnpm 11"
node $V --keep /tmp/ab45-m1a 2>&1 | key; echo "verify-packed exit=${PIPESTATUS[0]}"
echo "--- M1b: the current script, only the installed pnpm 10.28.2: must fail on the file check (the assertion alone)"
node $V --installed-pnpm-only 2>&1 | key; echo "verify-packed exit=${PIPESTATUS[0]}"
echo "--- M1c: the IR-002 script (installed pnpm 10.28.2 only, no file check) against the same starter: passes, which is the gap API-10 found"
git show f14b24d1da:$V > scripts/application-sdk/verify-packed-ir002.tmp.mjs
node scripts/application-sdk/verify-packed-ir002.tmp.mjs 2>&1 | key; echo "verify-packed(IR-002 script) exit=${PIPESTATUS[0]}"
restore

echo; echo "=== M2 (CR-006): the materializer does not rename gitignore to .gitignore"
python3 - <<'PY'
p='autobyteus-application-devkit/src/template/template-materializer.ts'
s=open(p).read()
old="new Map([['gitignore', '.gitignore']])"
assert old in s
open(p,'w').write(s.replace(old,"new Map<string, string>()"))
PY
rebuild
echo "--- M2a: devkit create tests"
node --test autobyteus-application-devkit/tests/application-devkit.test.mjs 2>&1 | key
echo "--- M2b: verify-packed (installed pnpm only)"
node $V --installed-pnpm-only 2>&1 | key; echo "verify-packed exit=${PIPESTATUS[0]}"
restore; rebuild

echo; echo "=== M3 (CR-006): the template keeps its file named .gitignore (what npm and pnpm drop from a tarball)"
mv $T/gitignore $T/.gitignore
node $V --installed-pnpm-only 2>&1 | key; echo "verify-packed exit=${PIPESTATUS[0]}"
restore; rebuild

echo; echo "=== restored: tracked files that differ from $CODE under the touched paths:"
git diff --name-only $CODE -- $T $M $V scripts/application-sdk | wc -l
echo "untracked tmp files: $(git status --short scripts/application-sdk $T | wc -l)"
rm -rf autobyteus-application-devkit/.tmp-tests /tmp/ab45-m1a
