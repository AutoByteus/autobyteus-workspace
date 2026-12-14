#!/bin/bash
# IMP-08: each mutation of the moved primitive must be killed by its named new case. Mutations are applied to
# autobyteus-application-devkit/src/engine/close-within-timeout.ts, the devkit is rebuilt (tsc), the four
# closeWithinTimeout cases run, then the file is restored with git and rebuilt. Needs $D (the scratch folder),
# whose `lib` defines W (the worktree) and iso (the loopback-only network namespace with a scratch HOME):
# `D=<scratch>; export D; bash imp-mutations.sh`.
set -u
source "$D/lib"
cd "$W"
K=autobyteus-application-devkit
F=$K/src/engine/close-within-timeout.ts
OUT=$D/IMP-08-mutations.log
: > "$OUT"
say() { echo "$@" | tee -a "$OUT"; }
build() { iso pnpm -C "$K" exec tsc -p tsconfig.build.json >> "$OUT" 2>&1; }
cases() { iso pnpm -C "$K" exec node --import ./tests/helpers/raised-minimum.mjs --test --test-name-pattern closeWithinTimeout tests/autobyteus-engine.test.mjs 2>&1; }
mutate() { # id description old new expected-failing-case-regex
  local id=$1 desc=$2 old=$3 new=$4 expect=$5
  say "=== $id: $desc"
  python3 - "$F" "$old" "$new" <<'PY' || { say "FAIL: pattern not found exactly once"; exit 1; }
import sys
p, old, new = sys.argv[1], sys.argv[2], sys.argv[3]
s = open(p).read()
assert s.count(old) == 1, f"{old!r} found {s.count(old)} times"
open(p, 'w').write(s.replace(old, new))
PY
  git diff -U0 -- "$F" | grep -E '^[-+][^-+]' | tee -a "$OUT"
  build
  local res; res=$(cases)
  echo "$res" | grep -E '^(ok|not ok) |^# (tests|pass|fail)|expected|actual|AssertionError|Expected|!==' | cut -c1-200 >> "$OUT"
  local failed; failed=$(echo "$res" | grep -c '^not ok ')
  if [ "$failed" -ge 1 ] && echo "$res" | grep -E "^not ok [0-9]+ - closeWithinTimeout: .*($expect)" >/dev/null; then say "RESULT: killed ($failed case(s) failed; expected /$expect/ among them)"; else say "RESULT: SURVIVED or wrong case ($failed failed)"; status=1; fi
  git checkout -- "$F"
  build
  if git diff --quiet -- . ':!tickets'; then say "reverted: tracked tree clean (git diff --quiet)"; else say "NOT CLEAN after revert"; status=1; fi
  say
}
status=0
say "# IMP-08 mutations of the moved primitive | HEAD $(git rev-parse --short=10 HEAD) | $(date -u +%FT%TZ)"
say "baseline (no mutation):"; build; base=$(cases); echo "$base" | grep -E '^(ok|not ok) |^# (tests|pass|fail)' | tee -a "$OUT"; say
mutate M1 "the timer is never cleared" '    if (timeout) clearTimeout(timeout);
' '' 'finishes in time|fails with another error'
mutate M2 "another close error is wrapped" '      close(),' '      close().catch((error) => { throw new Error(`wrapped: ${String(error)}`); }),' 'fails with another error'
mutate M3 "the default budget is 10000 ms" 'timeoutMs = 15_000' 'timeoutMs = 10_000' 'without a budget'
mutate M4 "the error name is not set" "    this.name = 'ProcessShutdownTimeoutError';
" '' 'never finishes|without a budget'
mutate M5 "the message wording changes" 'did not close within' 'did not stop within' 'never finishes|without a budget'
mutate M6 "the timeout rejects with a plain Error" 'reject(new ProcessShutdownTimeoutError(label, timeoutMs))' 'reject(new Error(`${label} did not close within ${timeoutMs}ms.`))' 'never finishes'
[ "$status" = 0 ] && say "mutations: all killed, tree clean" || say "mutations: PROBLEM"
exit $status
