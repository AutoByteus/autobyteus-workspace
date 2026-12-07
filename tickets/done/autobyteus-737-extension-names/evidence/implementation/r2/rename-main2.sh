#!/bin/bash
cd /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-737-extension-names || exit 1
P=(. ':!tickets/done' ':!tickets/in-progress/autobyteus-737-extension-names' ':!tickets/in-progress/autobyteus-721-release-procedure-follow-ups' ':!**/generated/**')
echo "== per-area counts, case-insensitive private-network|private network"
git grep -l -I -i --untracked --exclude-standard -E 'private[- ]network' -- "${P[@]}" | awk -F/ '{print $1"/"$2"/"$3}' | sort | uniq -c | sort -rn
echo "== private-network followed by non-tailscale id-ish chars (., :, _) "
git grep -n -I --untracked --exclude-standard -E 'private-network[.:_@]' -- "${P[@]}" | cut -c1-200
echo "== tickets in-progress other"
git grep -l -I -i --untracked --exclude-standard -E 'autobyteus-network|AutoByteus Network' -- tickets/in-progress ':!tickets/in-progress/autobyteus-737-extension-names'
