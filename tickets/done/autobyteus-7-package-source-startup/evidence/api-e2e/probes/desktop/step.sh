#!/bin/bash
# usage: step.sh <case> <<'JS' ... JS   sends one step to the driver; step and output go into that case's steps log.
. "$(cat /tmp/ab7e2e-current)/env.sh"; code=$(cat); log=$AB7_TICKET/evidence/api-e2e/$1-steps.log
clean() { sed -e "s|$AB7_WT|<worktree>|g" -e "s|$AB7_SCRATCH|<scratch>|g" -e "s|$HOME|<home>|g" -e "s|\b$USER\b|<user>|g"; }
{ echo "== $(date '+%F %T')"; printf '%s\n-- output\n' "$code"; } | clean >> $log
printf '%s' "$code" | curl -s --max-time 900 --unix-socket <scratch>/desk/run/driver.sock http://x --data-binary @- | clean | tee -a $log
