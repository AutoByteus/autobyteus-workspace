#!/bin/bash
for R in /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-737-extensions /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-737-network; do
  cd "$R" || exit 1
  echo "######## $R ($(git rev-parse --short HEAD), status: $(git status --porcelain | wc -l | tr -d ' ') changed)"
  for T in 'autobyteus-network' 'AutoByteus Network' 'AUTOBYTEUS_PRIVATE_NETWORK_PROGRAM_URL'; do
    echo "== -i $T"; git grep -n -I -i --untracked --exclude-standard -F "$T" | cut -c1-200
  done
  echo "== -i private-network / private network"; git grep -n -I -i --untracked --exclude-standard -E 'private[- ]network' | cut -c1-200
  echo "== Private Network (case-sensitive)"; git grep -n -I --untracked --exclude-standard -F 'Private Network' | cut -c1-200
  echo "== 私有网络"; git grep -n -I --untracked --exclude-standard -F '私有网络' | cut -c1-200
  echo "== file names"; git ls-files --others --cached --exclude-standard | grep -i -E 'network' 
done
