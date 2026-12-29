#!/bin/bash
# AC-005: runs every moved or relisted test once and keeps each test's name and status.
# usage: run-affected.sh <worktree> <out-dir> <file-list> [--dry]
# <file-list>: repository-relative test files, one per line (the 86 of `runtime-management` on the base, and the one test
# elsewhere whose import changes). No gate variable is set, so gated suites skip on both sides alike.
# Server unit and integration run together, each server E2E file in its own vitest run (one test database per run), the
# web specs together, then the browser probe. Every step runs under `env -i`; E2E gets a temporary HOME (TESTING.md).
wt="$1"; out="$2"; list="$3"
mkdir -p "$out"; out="$(cd "$out" && pwd)"; list="$(cd "$(dirname "$list")" && pwd)/$(basename "$list")"
cd "$wt" || exit 2
sum="$out/summary.txt"
note() { echo "$*" | tee -a "$sum"; }
step() { # <name> <HOME> <command...>
  local name="$1" home="$2" s code; shift 2; s=$(date +%s)
  env -i PATH="$PATH" HOME="$home" USER="$USER" LOGNAME="$LOGNAME" TMPDIR="$TMPDIR" "$@" > "$out/$name.log" 2>&1; code=$?
  note "$name: exit $code; $(( $(date +%s) - s ))s; load $(sysctl -n vm.loadavg)"
}
: > "$sum"
note "# AC-005 run of the moved and relisted tests"
note "# commit: $(git rev-parse --short=10 HEAD); changed test paths against it: $(git status --short -- autobyteus-server-ts/tests autobyteus-web | wc -l | tr -d ' ')"
note "# environment: $(uname -s) $(uname -r) $(uname -m), Node $(node -v), env -i with PATH HOME USER LOGNAME TMPDIR; no gate variable"
note "# date: $(date -u +%Y-%m-%dT%H:%M:%SZ); files: $(wc -l < "$list" | tr -d ' ')"
note "# command: run-affected.sh <worktree> $(basename "$out") $(basename "$list")"
units=$(grep -E '^autobyteus-server-ts/tests/(unit|integration)/' "$list" | sed 's#^autobyteus-server-ts/##')
e2e=$(grep -E '^autobyteus-server-ts/tests/e2e/' "$list" | sed 's#^autobyteus-server-ts/##')
web=$(grep -E '^autobyteus-web/.*\.spec\.ts$' "$list" | sed 's#^autobyteus-web/##')
probe=$(grep -E 'agent-runtimes-settings-probe\.mjs$' "$list")
step server-unit-integration "$HOME" pnpm -C autobyteus-server-ts exec vitest run $units --no-watch --reporter=default --reporter=json --outputFile.json="$out/server-unit-integration.json"
for f in $e2e; do
  n=e2e-$(basename "$f" .e2e.test.ts); h="$(cd "$(mktemp -d)" && pwd -P)"
  step "$n" "$h" pnpm -C autobyteus-server-ts exec vitest run "$f" --no-watch --reporter=default --reporter=json --outputFile.json="$out/$n.json"
  rm -rf -- "$h"
done
step web-nuxt "$HOME" pnpm -C autobyteus-web test:nuxt $web --run --maxWorkers=2 --reporter=default --reporter=json --outputFile.json="$out/web-nuxt.json"
step web-probe "$HOME" node "$probe" --skip-server-build --output-dir="$out/web-probe"
note "done"
