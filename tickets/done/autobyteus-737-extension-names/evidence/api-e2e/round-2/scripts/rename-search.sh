#!/bin/bash
# AC-018: the old names across the three repositories (API/E2E's own run; the design's allowed residue applies).
X=(-- . ':!tickets/done' ':!tickets/in-progress/autobyteus-737-extension-names' ':!tickets/in-progress/autobyteus-721-release-procedure-follow-ups' ':!**/generated/**')
cd /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-737-extension-names
echo "######## app $(git rev-parse --short HEAD)"
for T in 'autobyteus-network' 'AutoByteus Network' 'AUTOBYTEUS_PRIVATE_NETWORK_PROGRAM_URL'; do echo "== -i $T"; git grep -n -I -i --untracked --exclude-standard -F "$T" "${X[@]}" | cut -c1-180; done
echo "== Private Network (case-sensitive)"; git grep -n -I --untracked --exclude-standard -F 'Private Network' "${X[@]}" | cut -c1-180
echo "== quoted 'private-network' (role, migration source, history only)"; git grep -n -I --untracked --exclude-standard -E "[\"'\`]private-network[\"'\`]" "${X[@]}" | grep -v -E "provides|ExtensionRole|PRIVATE_NETWORK_ROLE|enabledProvider|RELEASED_TAILSCALE_EXTENSION_ID|FOLDER_ITEM_ID" | cut -c1-180
for R in /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-737-extensions /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-737-network; do
  cd "$R"; echo "######## $R $(git rev-parse --short HEAD) changed:$(git status --porcelain | wc -l | tr -d ' ')"
  for T in 'autobyteus-network' 'AutoByteus Network' 'AUTOBYTEUS_PRIVATE_NETWORK_PROGRAM_URL' 'Private Network'; do echo "== -i $T"; git grep -n -I -i --untracked --exclude-standard -F "$T" | cut -c1-180; done
  echo "== file names with network"; git ls-files --others --cached --exclude-standard | grep -i 'network' | head
done
