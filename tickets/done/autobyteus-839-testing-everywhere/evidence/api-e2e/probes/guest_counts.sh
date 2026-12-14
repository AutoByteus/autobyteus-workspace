#!/bin/bash
# Reads the counts, the skips and the GNU tar tests from the logs the first script left (Node 22 writes TAP off a terminal).
cd "$HOME" || exit 2
for f in npm-test.log npm-test-latest-v24.x.log npm-test-v22.0.0.log; do
  echo "== $f"
  grep -E '^(#|ℹ) (tests|suites|pass|fail|cancelled|skipped|todo) ' "$f" | tr '\n' ' '; echo
  echo "skips: $(grep -cE '# SKIP|﹣ ' "$f"); not ok / ✖: $(grep -cE '^ *not ok |✖' "$f")"
done
echo "== the GNU tar (release step) tests, Node 22"
grep -nE '^ *(ok|not ok) [0-9]+ - .*(tar|step|release)' npm-test.log | cut -c1-200
echo "== the same tests' file alone, Node 22"
export PATH="$HOME/node/latest-v22.x/bin:$PATH"
cd "$HOME/pl" && node --version && node --test --test-reporter=spec test/package/release-workflow.test.js 2>&1 | cut -c1-200
echo "== files node --test selects with the two globs, Node 22.0.0"
export PATH="$HOME/node/v22.0.0/bin:$PATH"
node --version
node -e 'const s = require("./package.json").scripts; console.log(s.test)'
grep -E '^# Subtest: ' "$HOME/npm-test-v22.0.0.log" | wc -l
grep -oE '/home/[^ ]*\.test\.js' "$HOME/npm-test-v22.0.0.log" | sort -u | wc -l
head -5 "$HOME/npm-test-v22.0.0.log" | cut -c1-200
