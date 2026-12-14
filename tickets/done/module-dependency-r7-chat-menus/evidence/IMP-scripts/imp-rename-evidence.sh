#!/usr/bin/env bash
# AC-001 evidence for Round 7: the move is a pure rename (100% similarity) and the specifier edits are one line each.
# usage (repository root): bash imp-rename-evidence.sh [base]   (default: merge-base with origin/personal)
set -u
BASE=${1:-$(git merge-base HEAD origin/personal)}
echo "base $BASE, HEAD $(git rev-parse --short=10 HEAD)"
echo "## git diff -M --stat base..HEAD (product paths)"
git diff -M --stat "$BASE"..HEAD -- autobyteus-web | cat
echo "## git diff -M --summary base..HEAD (product paths)"
git diff -M --summary "$BASE"..HEAD -- autobyteus-web | cat
echo "## git diff -M --name-status base..HEAD (product paths)"
git diff -M --name-status "$BASE"..HEAD -- autobyteus-web | cat
echo "## content of the moved file identical to the base's (git show base:old vs HEAD:new)"
if cmp -s <(git show "$BASE":autobyteus-web/components/chat/chatComposerMenus.ts) <(git show HEAD:autobyteus-web/utils/chat/chatComposerMenus.ts); then
  echo "IDENTICAL: $(git show HEAD:autobyteus-web/utils/chat/chatComposerMenus.ts | sha256sum | cut -c1-64)"
else echo "DIFFERENT"; fi
echo "## the old path is absent at HEAD"
git cat-file -e HEAD:autobyteus-web/components/chat/chatComposerMenus.ts 2>/dev/null && echo "STILL PRESENT" || echo "absent"
echo "## specifier lines changed (git diff -U0, non-rename files)"
git diff -U0 "$BASE"..HEAD -- autobyteus-web ':!autobyteus-web/utils/chat/chatComposerMenus.ts' ':!autobyteus-web/components/chat/chatComposerMenus.ts' | grep -E '^[-+][^-+]' | cat
