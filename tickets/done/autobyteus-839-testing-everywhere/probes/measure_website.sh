#!/bin/bash
# The website's fast layers and the browser layer's test names (design Change Sequence steps 1 and 5).
# usage: measure_website.sh <worktree> <out-dir>
# Every command runs with DATABASE_URL unset (website TESTING.md Setup). The browser layer is listed, never run
# (vitest list collects the files; no browser starts). Names come from Vitest's JSON reporter.
wt="$1"; out="$2"; mkdir -p "$out"
cd "$wt" || exit 2
step() { # <label> <log> <command...>
  local label="$1" log="$2"; shift 2
  local s; s=$(date +%s)
  env -u DATABASE_URL "$@" > "$out/$log" 2>&1; local code=$?
  echo "== $label: exit $code; $(( $(date +%s) - s ))s"
  grep -E "Test Files|Tests +[0-9]|error TS|ERROR|FAIL" "$out/$log" | head -8 | sed 's/^/  /'
}
{
  echo "# Website fast layers and browser-layer names"
  echo "worktree: $wt; commit: $(git rev-parse --short HEAD); dirty paths: $(git status --short | wc -l | tr -d ' ')"
  echo "date: $(date -u +%Y-%m-%dT%H:%M:%SZ); load: $(sysctl -n vm.loadavg); node $(node --version); yarn $(yarn --version)"
  echo "env: the user's shell environment with DATABASE_URL unset"
  echo
  step "yarn typecheck" typecheck.log yarn typecheck
  step "yarn test (unit)" unit.log yarn test --reporter=default --reporter=json --outputFile.json="$out/unit.json"
  step "yarn build" build.log yarn build
  step "yarn test:built" built.log yarn test:built --reporter=default --reporter=json --outputFile.json="$out/built.json"
  step "vitest list (browser layer, names only)" browser-list.log npx vitest list --config vitest.browser.config.ts --json="$out/browser-list.json"
  python3 -I -c 'import json,sys; d=json.load(open(sys.argv[1])); print("  browser layer: %d tests in %d files" % (len(d), len({t["file"] for t in d})))' "$out/browser-list.json"
} > "$out/summary.txt" 2>&1
cat "$out/summary.txt"
