#!/bin/bash
# Run every Vitest and node-test suite of the workspace once, serially, for the before/after comparison
# of autobyteus-823 (design step 3 and step 7, AC-006).
#
# usage: probes/suite_runs.sh <repo> <out-dir> [suite ...]
#   AFTER=1 adds CI=true (Vitest then writes no snapshot) for the after-run.
#   With suite names, only those run (rerun of one suite).
# Each suite gets <out-dir>/<suite>.log, a machine-readable result (<suite>.json for Vitest,
# <suite>.junit.xml for node --test, <suite>.go.json, <suite>.py.log) and a line in <out-dir>/runs.tsv
# (suite, exit code, seconds, load at start, command).
# Every suite runs under env -i with a temporary HOME; only PATH, TMPDIR and the real tool caches
# (corepack, electron, go) are passed, so the user's AutoByteus environment does not leak in.
set -u
repo=$(cd "$1" && pwd); out=$(mkdir -p "$2" && cd "$2" && pwd); shift 2
want=" $* "
home=$(mktemp -d /tmp/ab823-suite-home.XXXXXX)
ci=(); [ "${AFTER:-}" = 1 ] && ci=(CI=true)
E=(env -i PATH="$PATH" HOME="$home" TMPDIR="${TMPDIR:-/tmp}" LANG=en_US.UTF-8
   COREPACK_HOME="$HOME/.cache/node/corepack" electron_config_cache="$HOME/Library/Caches/electron"
   GOMODCACHE="$HOME/go/pkg/mod" GOCACHE="$HOME/Library/Caches/go-build" GOPATH="$HOME/go" GOFLAGS=-mod=mod
   ${ci[@]+"${ci[@]}"})
[ -f "$out/runs.tsv" ] || printf 'suite\texit\tseconds\tload1\tcommand\n' > "$out/runs.tsv"
run() { # run <suite> <dir> <command...>
  local s=$1 d=$2; shift 2
  case "$want" in "  ") ;; *" $s "*) ;; *) return ;; esac
  local load; load=$(sysctl -n vm.loadavg | awk '{print $2}')
  local t0; t0=$(date +%s)
  { echo "# suite $s; commit $(git -C "$repo" rev-parse HEAD); dirty-outside-tickets $(git -C "$repo" status --porcelain -- . ':!tickets' | grep -v '^?? .*dist/$' | wc -l | tr -d ' ')";
    echo "# $(date -u +%FT%TZ); load1 $load; AFTER=${AFTER:-0}; cwd $d"; echo "# command: $*"; } > "$out/$s.log"
  (cd "$repo/$d" && "${E[@]}" "$@") >> "$out/$s.log" 2>&1
  local rc=$?
  printf '%s\t%s\t%s\t%s\t%s\n' "$s" "$rc" "$(( $(date +%s) - t0 ))" "$load" "$*" >> "$out/runs.tsv"
}
vj() { echo --reporter=default --reporter=json "--outputFile.json=$out/$1.json"; }
nj() { echo --test-reporter=spec --test-reporter-destination=stdout --test-reporter=junit "--test-reporter-destination=$out/$1.junit.xml"; }

run web-typecheck autobyteus-web pnpm typecheck
run server-typecheck autobyteus-server-ts pnpm typecheck
run server-unit autobyteus-server-ts pnpm test:unit $(vj server-unit)
run server-integration-prepare autobyteus-server-ts pnpm test:integration:prepare
run server-integration autobyteus-server-ts pnpm test:integration $(vj server-integration)
run server-e2e . pnpm test:e2e $(vj server-e2e)
run server-starter autobyteus-server-ts node --test $(nj server-starter) "docker/starter/tests/*.test.mjs"
run web-nuxt autobyteus-web pnpm test:nuxt --run --maxWorkers=2 $(vj web-nuxt)
run web-electron autobyteus-web pnpm test:electron --run $(vj web-electron)
run conversation-order . pnpm test:conversation-order $(vj conversation-order)
run native-input-history . pnpm test:native-input-history $(vj native-input-history)
run autobyteus-ts autobyteus-ts pnpm test $(vj autobyteus-ts)
run message-gateway autobyteus-message-gateway pnpm test $(vj message-gateway)
for p in autobyteus-agent-presentation-contracts autobyteus-collaboration-stream-contracts autobyteus-team-stream-contracts; do
  run "$p" "$p" bash -c "pnpm build && node --test $(nj "$p") tests/*.test.mjs"
done
run autobyteus-application-sdk-contracts autobyteus-application-sdk-contracts bash -c "pnpm build && node --test $(nj autobyteus-application-sdk-contracts) tests/application-iframe-contract.test.mjs tests/application-configuration.test.mjs tests/application-computers.test.mjs"
run scripts-node . node --test $(nj scripts-node) "scripts/*/*.test.mjs"
run scripts-python . python3 -m unittest discover -s scripts/tests -p 'test_*.py' -v
run web-linux-install autobyteus-web/linux-install bash -c "go test -json ./... > '$out/web-linux-install.go.json'"
rm -rf "$home"
