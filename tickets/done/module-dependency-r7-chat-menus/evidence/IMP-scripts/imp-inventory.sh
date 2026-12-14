#!/usr/bin/env bash
# Inventory of the chat composer menu helpers' module over the repository (Round 7, autobyteus-100).
# usage (repository root): bash imp-inventory.sh
set -u
echo "## every file that names the module (git grep -l chatComposerMenus, ticket folder excluded)"
git grep -l "chatComposerMenus" -- . ':!tickets' | LC_ALL=C sort
echo "## old path: components/chat/chatComposerMenus (git grep -n)"
git grep -n "components/chat/chatComposerMenus" -- . ':!tickets' || echo "(none)"
echo "## relative old-path specifiers in the spec (../../chatComposerMenus)"
git grep -n "\.\./\.\./chatComposerMenus" -- autobyteus-web || echo "(none)"
echo "## new path: utils/chat/chatComposerMenus (git grep -n)"
git grep -n "utils/chat/chatComposerMenus" -- . ':!tickets' || echo "(none)"
echo "## composables naming the module (AC-001)"
git grep -n "chatComposerMenus" -- autobyteus-web/composables || echo "(none)"
echo "## where the module file is, and its import statements"
for f in autobyteus-web/components/chat/chatComposerMenus.ts autobyteus-web/utils/chat/chatComposerMenus.ts; do
  if [ -f "$f" ]; then echo "$f: $(wc -l < "$f") lines, $(grep -c '^import' "$f") import statements"; else echo "$f: absent"; fi
done
