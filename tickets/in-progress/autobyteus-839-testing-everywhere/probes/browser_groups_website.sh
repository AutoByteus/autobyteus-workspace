#!/bin/bash
# Run picked browser-group folders on the website's built app (TESTING.md "What Runs").
# usage: browser_groups_website.sh <worktree> <out-dir> [--build] <folder>...
# With --build, `yarn build` runs first; without it, the existing .output is used and its build time is printed.
wt="$1"; out="$2"; shift 2
build=no; if [ "$1" = "--build" ]; then build=yes; shift; fi
mkdir -p "$out"; cd "$wt" || exit 2
{
  echo "# Website: browser folders $* on the built app"
  echo "commit: $(git rev-parse --short HEAD); dirty paths: $(git status --short | wc -l | tr -d ' '); date: $(date -u +%Y-%m-%dT%H:%M:%SZ); load: $(sysctl -n vm.loadavg)"
  echo "env: the user's shell environment with DATABASE_URL unset"
  if [ "$build" = yes ]; then
    s=$(date +%s); env -u DATABASE_URL yarn build > "$out/build.log" 2>&1; echo "yarn build: exit $?; $(( $(date +%s) - s ))s"
  else
    echo "build: the existing .output, built $(date -u -r .output/server/index.mjs +%Y-%m-%dT%H:%M:%SZ) from this commit (no source change since)"
  fi
  echo "command: env -u DATABASE_URL yarn test:browser $*"
  s=$(date +%s)
  env -u DATABASE_URL yarn test:browser "$@" --reporter=default --reporter=json --outputFile.json="$out/browser.json" > "$out/browser.log" 2>&1
  echo "yarn test:browser: exit $?; $(( $(date +%s) - s ))s"
  grep -E "Test Files|Tests +[0-9]|FAIL|×" "$out/browser.log" | head -20
} > "$out/summary.txt" 2>&1
cat "$out/summary.txt"
