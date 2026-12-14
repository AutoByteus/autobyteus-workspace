#!/bin/bash
# Lead Radar's fast layers and its slow suites' test names (design Change Sequence steps 1 and 5).
# usage: measure_lead_radar.sh <worktree> <out-dir>
# Runs under env -i with a temporary HOME: typecheck; npm test with a JSON reporter beside the default one; the gated
# real-node suites listed with the gate set (vitest list starts no node, R15).
wt="$1"; out="$2"; mkdir -p "$out"
home=$(mktemp -d /tmp/ab839-lr-home.XXXXXX)
run() { env -i HOME="$home" PATH="$PATH" TMPDIR=/tmp "$@"; }
cd "$wt" || exit 2
{
  echo "# Lead Radar fast layers and slow-suite names"
  echo "worktree: $wt; commit: $(git rev-parse --short HEAD); dirty paths: $(git status --short | wc -l | tr -d ' ')"
  echo "date: $(date -u +%Y-%m-%dT%H:%M:%SZ); load: $(sysctl -n vm.loadavg); node $(node --version)"
  echo "env: env -i HOME=<temp> PATH TMPDIR=/tmp"
  echo
  echo "== npm run typecheck"
  s=$(date +%s); run npm run -s typecheck > "$out/typecheck.log" 2>&1; echo "exit $?; $(( $(date +%s) - s ))s"
  echo "== npm test -- --reporter=default --reporter=json --outputFile.json=$out/unit.json"
  s=$(date +%s); run npm test -- --reporter=default --reporter=json --outputFile.json="$out/unit.json" > "$out/unit.log" 2>&1; echo "exit $?; $(( $(date +%s) - s ))s"
  grep -E '^ +(Test Files|Tests) ' "$out/unit.log"
  # The browser, phone and upgrade files have gates of their own beyond RUN_LEAD_RADAR_E2E (a web folder with a phone
  # bundle, two server folders, the 1.1.0 release file). vitest list only collects (no hook runs, no node starts), so
  # throwaway paths satisfy those gates and every gated file's names are listed.
  gates=$(mktemp -d /tmp/ab839-lr-gates.XXXXXX); mkdir -p "$gates/web/dist/public"; : > "$gates/web/dist/public/index.html"
  echo "== RUN_LEAD_RADAR_E2E=1 AUTOBYTEUS_WEB_DIR=<temp, with dist/public/index.html> AUTOBYTEUS_SERVER_DIR=<temp> AUTOBYTEUS_BASE_SERVER_DIR=<temp> LEAD_RADAR_110_RELEASE_FILE=<temp> npx vitest list tests/e2e/ --json=$out/e2e-list.json"
  s=$(date +%s); run env RUN_LEAD_RADAR_E2E=1 AUTOBYTEUS_WEB_DIR="$gates/web" AUTOBYTEUS_SERVER_DIR="$gates/server" AUTOBYTEUS_BASE_SERVER_DIR="$gates/base" LEAD_RADAR_110_RELEASE_FILE="$gates/r110.tar.gz" npx vitest list tests/e2e/ --json="$out/e2e-list.json" > "$out/e2e-list.log" 2>&1; echo "exit $?; $(( $(date +%s) - s ))s"
  rm -rf "$gates"
  node -e "const l=require('$out/e2e-list.json'); const f=new Set(l.map(x=>x.file)); const c={}; for (const x of l) c[x.file.replace('$wt/','')]=(c[x.file.replace('$wt/','')]||0)+1; console.log('listed tests', l.length, 'in files', f.size); console.log(c)"
} > "$out/summary.txt" 2>&1
rm -rf "$home"
cat "$out/summary.txt"
