#!/bin/bash
# Proofline's fast layer and its live suite's test names (design Change Sequence steps 1 and 5).
# usage: measure_proofline.sh <worktree> <out-dir>
# The design's rule for this Mac (R7): npm test runs with the normal HOME (never a scratch HOME while a browser is
# reachable: the keychain dialog hangs it), Chrome through CHROME_BIN and a short TMPDIR. Everything else is cleared
# (env -i). The live suite runs without PROOFLINE_LIVE, so it only skips with its reason: its names are listed, nothing
# is called. Names come from probes/node_test_names.mjs beside the spec reporter.
wt="$1"; out="$2"; mkdir -p "$out"
here="$(cd "$(dirname "$0")" && pwd)"
tmp=$(mktemp -d /tmp/ab839-pl.XXXXXX)
chrome="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
run() { # <names file> <command...>
  local names="$1"; shift
  env -i HOME="$HOME" PATH="$PATH" TMPDIR="$tmp" CHROME_BIN="$chrome" \
    NODE_OPTIONS="--test-reporter=$here/node_test_names.mjs --test-reporter-destination=$names --test-reporter=spec --test-reporter-destination=stdout" "$@"
}
cd "$wt" || exit 2
{
  echo "# Proofline fast layer and live-suite names"
  echo "worktree: $wt; commit: $(git rev-parse --short HEAD); dirty paths: $(git status --short | wc -l | tr -d ' ')"
  echo "date: $(date -u +%Y-%m-%dT%H:%M:%SZ); load: $(sysctl -n vm.loadavg); node $(node --version)"
  echo "env: env -i HOME=<the user's HOME> PATH TMPDIR=<short temp> CHROME_BIN=<Google Chrome> NODE_OPTIONS=<names reporter + spec>"
  echo "scripts: test = $(node -p "require('./package.json').scripts.test"); test:live = $(node -p "require('./package.json').scripts['test:live']")"
  echo
  echo "== npm test"
  s=$(date +%s); run "$out/unit-names.tsv" npm test > "$out/unit.log" 2>&1; echo "exit $?; $(( $(date +%s) - s ))s"
  grep -E "^ℹ (tests|suites|pass|fail|cancelled|skipped|todo)" "$out/unit.log"
  echo "skip reasons:"; grep -E "# SKIP|SKIP" "$out/unit.log" | sed 's/^/  /' | head -8
  echo "== npm run test:live (no PROOFLINE_LIVE: names only)"
  s=$(date +%s); run "$out/live-names.tsv" npm run test:live > "$out/live.log" 2>&1; echo "exit $?; $(( $(date +%s) - s ))s"
  grep -E "^ℹ (tests|pass|fail|skipped)" "$out/live.log"
  echo "files: $(cut -f1 "$out/unit-names.tsv" | sort -u | wc -l | tr -d ' ') in npm test, $(cut -f1 "$out/live-names.tsv" | sort -u | wc -l | tr -d ' ') in test:live"
} > "$out/summary.txt" 2>&1
rm -rf "$tmp"
cat "$out/summary.txt"
