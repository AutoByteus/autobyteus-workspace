#!/bin/bash
# The Tailscale program's checks of the implementation.
# usage: implementation-go-checks.sh <autobyteus-tailscale worktree> <new empty work folder>
# The forced cases run in copies (git archive); the worktree is only read.
set -u
repo=$1; work=$2
base=00d00b5
head=$(git -C "$repo" rev-parse HEAD)
probes=$(cd "$(dirname "$0")" && pwd)
test=TestSignInMachinesRelayAndHandOver

echo "change $head, base $base, $(go version), $(date '+%Y-%m-%d %H:%M'), load $(uptime | sed 's/.*averages*: //')"
for side in go-old-order-late-ready:$base go-new-order-instant-watch:$head; do
  case=${side%%:*}; commit=${side##*:}
  rm -rf "${work:?}/$case"; mkdir -p "$work/$case"
  git -C "$repo" archive "$commit" | tar -x -C "$work/$case"
  python3 -I "$probes/implementation-changes.py" "$case" "$work/$case" || exit 1
  echo "== $case: go test ./internal/program -run $test -count=3"
  (cd "$work/$case" && go test ./internal/program -run "$test" -count=3) 2>&1 < /dev/null | grep -E 'first line|^(ok|FAIL|--- FAIL)' | head -8
done

cd "$repo" || exit 1
echo "== the change: go test ./internal/program -run $test -count=30 -timeout 30m"
go test ./internal/program -run "$test" -count=30 -timeout 30m 2>&1 < /dev/null | tail -20
echo "exit ${PIPESTATUS[0]}"
echo "== the change: go test ./internal/program ./cmd/autobyteus-tailscale -count=1"
go test ./internal/program ./cmd/autobyteus-tailscale -count=1 2>&1 < /dev/null | tail -20
echo "exit ${PIPESTATUS[0]}"
echo "== gofmt -l . and go vet ./..."
gofmt -l .
go vet ./... && echo "vet ok"
git status --short
echo "end, $(date '+%H:%M'), load $(uptime | sed 's/.*averages*: //')"
