#!/bin/bash
cd /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-737-extension-names || exit 1
g() { git grep -n -I --untracked --exclude-standard "$@" -- . ':!tickets/done' ':!tickets/in-progress/autobyteus-737-extension-names' ':!tickets/in-progress/autobyteus-721-release-procedure-follow-ups' ':!**/generated/**' | cut -c1-220; }
echo "== quoted id"; g -E "[\"'\`]private-network[\"'\`]"
echo "== extension naming"; g -i -E "private[- ]network (extension|program|package)|extensions/private-network([^-]|$)|private-network/package|private-network\.test|ui/private-network"
echo "== workflow refs"; g -e 'Private Network hand-over' -e "Private Network's"
