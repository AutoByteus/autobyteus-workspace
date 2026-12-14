#!/bin/bash
# Lead Radar's Fresh-Start Build (its TESTING.md): clone the commit into a new folder and run CI's steps in order
# (.github/workflows/check.yml), under env -i with a temporary HOME. usage: fresh_start_lead_radar.sh <repo> <out-file>
repo="$1"; out="$2"
home=$(mktemp -d /tmp/ab839-lr-fresh-home.XXXXXX); clone=$(mktemp -d /tmp/ab839-lr-fresh.XXXXXX)
commit=$(git -C "$repo" rev-parse HEAD)
run() { env -i HOME="$home" PATH="$PATH" TMPDIR=/tmp "$@"; }
{
  echo "# Lead Radar fresh-start build of $(git -C "$repo" rev-parse --short HEAD) (clone --no-local, then check.yml's steps)"
  echo "date: $(date -u +%Y-%m-%dT%H:%M:%SZ); load: $(sysctl -n vm.loadavg); node $(node --version); env -i HOME=<temp>"
  git clone -q --no-local "$repo" "$clone/lr" && git -C "$clone/lr" checkout -q "$commit" && echo "cloned at $(git -C "$clone/lr" rev-parse --short HEAD)"
  cd "$clone/lr" || exit 2
  for step in "npm ci --include=dev" "npm run typecheck" "npm test" "npm run build" "npm run validate -- --target package" "npm run package:release" "scripts/check_secrets.sh"; do
    s=$(date +%s); run bash -c "$step" > "$clone/step.log" 2>&1; code=$?
    echo "STEP $step: exit $code; $(( $(date +%s) - s ))s"
    grep -E "Test Files|Tests +[0-9]|valid|sha256|\.tar\.gz|secret|FAIL|Error" "$clone/step.log" | head -6 | sed 's/^/  /'
    [ $code -eq 0 ] || break
  done
} > "$out" 2>&1
cd / && rm -rf "$clone" "$home"
cat "$out"
