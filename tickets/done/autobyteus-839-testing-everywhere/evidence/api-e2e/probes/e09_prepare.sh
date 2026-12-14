#!/bin/bash
# E-09 preparation: Lead Radar's own build and release file, the normal test command once with the build outputs
# present, then the first real-node group.
S=/private/tmp/api839.6Qy2FV
T=/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-839-testing-everywhere/tickets/in-progress/autobyteus-839-testing-everywhere
E="$T/evidence/api-e2e"
C="$S/scripts/clean-env.sh"
cd "$S/work/lr" || exit 2
{
  echo "# E-09 Lead Radar real-node suites by group folder — LR $(git rev-parse --short HEAD); AutoByteus $(git -C $S/work/ab rev-parse --short HEAD) (origin/personal), built in a scratch clone"
  echo "# env -i, temp HOME; made-up Codex key file; scripted model and Tavily stand-in are the suites' own — Node $(node --version) — $(date -u '+%Y-%m-%d %H:%M:%S') UTC"
  "$C" npm run build > "$S/logs/e09-build.log" 2>&1; echo "npm run build exit $?"
  "$C" npm run package:release > "$S/logs/e09-release.log" 2>&1; echo "npm run package:release exit $?"
  ls release | tr '\n' ' '; echo
  echo "npm test with dist/ and release/ present:"
  "$C" npm test -- --maxWorkers=2 2>&1 | sed $'s/\x1b\\[[0-9;]*m//g' | grep -E '^ +(Tests|Test Files) ' | tr -s ' ' | tr '\n' ';'; echo
} > "$E/E-09-real-node.txt"
cat "$E/E-09-real-node.txt"
bash "$S/scripts/e09_leadradar.sh" deletion
