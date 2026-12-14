#!/bin/bash
# IR-003 mutation check: the IR-003 tests against the IR-002 sources (ec3b3cf68b), and against two single-fix
# reversions of the IR-003 sources. Each must fail the new cases. usage: mutation_ir003.sh <repo>
repo="$1"; base=ec3b3cf68b
work=$(mktemp -d /tmp/ab823-mutation.XXXXXX)
run() { # <label>
  echo "== $1"
  node --test "$work"/scripts/test-catalog/*.test.mjs 2>&1 | grep -E '^not ok|^# (tests|pass|fail)' | sed 's/^/  /'
}
mkdir -p "$work/scripts/test-catalog"
for f in catalog.test.mjs commands.test.mjs; do cp "$repo/scripts/test-catalog/$f" "$work/scripts/test-catalog/$f"; done

for f in catalog.mjs check.mjs files.mjs; do git -C "$repo" show "$base:scripts/test-catalog/$f" > "$work/scripts/test-catalog/$f"; done
run "A: IR-003 tests on the IR-002 sources ($base)"

for f in catalog.mjs check.mjs files.mjs; do cp "$repo/scripts/test-catalog/$f" "$work/scripts/test-catalog/$f"; done
run "B: IR-003 tests on the IR-003 sources (control)"

# C: CR-006 reverted: listTestFiles keeps index entries whose file is gone
sed -i '' 's/ && existsSync(join(root, p))//' "$work/scripts/test-catalog/catalog.mjs"
grep -c 'existsSync(join(root, p))' "$work/scripts/test-catalog/catalog.mjs" | sed 's/^/  existsSync filters left: /'
run "C: CR-006 reverted"

# D: the run-line refusal removed from check.mjs
cp "$repo/scripts/test-catalog/catalog.mjs" "$work/scripts/test-catalog/catalog.mjs"
sed -i '' 's/\.\.\.caseModuleProblems(files, runners)/\/* removed *\//' "$work/scripts/test-catalog/check.mjs"
grep -c 'removed' "$work/scripts/test-catalog/check.mjs" | sed 's/^/  refusal removed: /'
run "D: case-module refusals removed"

rm -rf "$work"
