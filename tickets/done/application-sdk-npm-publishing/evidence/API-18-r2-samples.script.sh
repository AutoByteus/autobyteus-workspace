#!/usr/bin/env bash
# API-18 (AC-008, REQ-011, BEH-008): the in-repo samples keep working with the devkit built from HEAD.
set -uo pipefail
source /root/.autobyteus-e2e/ab45-api/scripts/lib.sh
R=/home/autobyteus/workspace/.codex/worktrees/application-sdk-npm-publishing
cd $R
echo "commit: $(git rev-parse --short HEAD); code commit 469f029b11; devkit src vs HEAD: rebuilding dist from HEAD"
echo "node $(node -v), pnpm $(pnpm -v)"
echo "== contract constants unchanged vs the base: $(git diff --name-only origin/personal...HEAD -- autobyteus-application-sdk-contracts/src | wc -l) changed files under sdk-contracts/src (0 = unchanged)"
git diff --stat origin/personal...HEAD -- autobyteus-application-sdk-contracts/src | tail -2
echo "== rebuild the devkit dist from HEAD"; pnpm -C autobyteus-application-devkit build 2>&1 | tail -3; echo "exit ${PIPESTATUS[0]}"
for app in brief-studio socratic-math-teacher; do
  echo; echo "=== applications/$app: build ($(now))"
  pnpm -C applications/$app build 2>&1 | tail -6; echo "build exit ${PIPESTATUS[0]}"
  echo "=== applications/$app: validate against the in-repo built server folder ($(now))"
  pnpm -C applications/$app validate 2>&1 | tail -8; echo "validate exit ${PIPESTATUS[0]}"
done
echo; echo "leftover processes: engines=$(engine_count) devkit=$(devkit_procs | wc -l)"
