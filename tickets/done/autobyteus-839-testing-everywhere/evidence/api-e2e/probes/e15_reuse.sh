#!/bin/bash
# E-15: that the implementation's results still apply to the heads. E-16: the check.yml steps left to run at LR's head.
S=/private/tmp/api839.6Qy2FV
W=/Users/normy/autobyteus_org/autobyteus-worktrees
echo "## E-15: files that differ between each recorded commit and today's head"
for spec in "Lead-Radar-code $W/autobyteus-839-lead-radar ce91ba0 bba0c63" "Proofline $W/autobyteus-839-proofline 3212643 8197053" \
  "Website /Users/normy/autobyteus_org/autobyteus-com-workspace-worktrees/autobyteus-839-testing 62b72bf 5705a4f"; do
  set -- $spec
  n=$(git -C "$2" diff --name-only "$3" "$4" | wc -l | tr -d ' ')
  outside=$(git -C "$2" diff --name-only "$3" "$4" | grep -vc '^tickets/')
  echo "$1 $3..$4: $n file(s) differ, $outside outside tickets/"
done
echo "## E-16: Lead Radar at $(git -C "$S/work/lr" rev-parse --short HEAD), fresh clone, npm ci --include=dev (check.yml order)"
cd "$S/work/lr" || exit 2
C="$S/scripts/clean-env.sh"
for step in "npm run typecheck" "npm run build" "npm run validate -- --target package" "npm run package:release" "bash scripts/check_secrets.sh"; do
  # shellcheck disable=SC2086
  "$C" env COPYFILE_DISABLE=1 $step > "$S/logs/e16.log" 2>&1
  code=$?
  echo "STEP $step: exit $code; $(grep -E 'Package is valid|No secret-like|error' "$S/logs/e16.log" | head -2 | tr '\n' ' ')"
done
git status --short | wc -l | tr -d ' '
