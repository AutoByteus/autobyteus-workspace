#!/usr/bin/env bash
# Scope oracle for Round 7 (autobyteus-100): the product diff is the rename, seven one-line importer edits and the spec.
# usage (repository root): bash imp-scope-oracle.sh [base]   (default: merge-base with origin/personal)
set -u
BASE=${1:-$(git merge-base HEAD origin/personal)}
fail=0; ok() { echo "PASS $1"; }; bad() { echo "FAIL $1"; fail=1; }
W=autobyteus-web
expected=$(printf '%s\n' \
  $W/components/chat/ChatTargetMenu.vue \
  $W/components/chat/ChatWorkspaceMenu.vue \
  $W/components/chat/__tests__/composer/chatComposerMenus.spec.ts \
  $W/components/run-settings/RunMemberRow.vue \
  $W/components/run-settings/RunSubjectHeader.vue \
  $W/components/run-settings/RunTargetSwitcher.vue \
  $W/composables/agentInput/useComposerMentionMenu.ts \
  $W/composables/chat/useChatComposerOptions.ts \
  $W/utils/chat/chatComposerMenus.ts | LC_ALL=C sort)
actual=$(git diff -M --name-only "$BASE"..HEAD -- . ':!tickets' | LC_ALL=C sort)
echo "base $BASE, HEAD $(git rev-parse --short=10 HEAD)"; echo "non-ticket files changed (renames shown by new name):"; echo "$actual" | sed 's/^/  /'
[ "$expected" = "$actual" ] && ok "the non-ticket diff is the rename, seven importers and the spec (nine paths), all under autobyteus-web" || bad "the non-ticket diff differs from the nine designed paths"
git diff -M --name-status "$BASE"..HEAD -- . ':!tickets' | grep -q "^R100	$W/components/chat/chatComposerMenus.ts	$W/utils/chat/chatComposerMenus.ts$" \
  && ok "the move is R100 (identical content)" || bad "the move is not a 100% rename"
[ "$(git diff -M --name-status "$BASE"..HEAD -- . ':!tickets' | grep -c '^[ADCTU]')" = 0 ] && ok "nothing added, deleted or copied apart from the rename" || bad "an add or delete besides the rename"
for f in $W/components/chat/ChatTargetMenu.vue $W/components/chat/ChatWorkspaceMenu.vue $W/components/run-settings/RunMemberRow.vue $W/components/run-settings/RunSubjectHeader.vue $W/components/run-settings/RunTargetSwitcher.vue $W/composables/agentInput/useComposerMentionMenu.ts $W/composables/chat/useChatComposerOptions.ts; do
  minus=$(git diff -U0 "$BASE"..HEAD -- "$f" | grep -E '^-[^-]' | sed 's#~/components/chat/chatComposerMenus#PATH#')
  plus=$(git diff -U0 "$BASE"..HEAD -- "$f" | grep -E '^\+[^+]' | sed 's#~/utils/chat/chatComposerMenus#PATH#')
  [ "$(echo "$minus" | sed 's/^-//')" = "$(echo "$plus" | sed 's/^+//')" ] && [ -n "$minus" ] && [ "$(echo "$minus" | wc -l)" = 1 ] \
    && ok "$f: one line, only the module path changed" || bad "$f: more than the specifier changed"
done
spec=$W/components/chat/__tests__/composer/chatComposerMenus.spec.ts
removed=$(git diff -U0 "$BASE"..HEAD -- $spec | grep -cE '^-[^-]')
[ "$removed" = 2 ] && ok "$spec: exactly the two old specifiers removed (static :2 and dynamic :37); the rest is added lines" || bad "$spec: $removed removed lines"
[ "$(git grep -c "components/chat/chatComposerMenus" -- . ':!tickets' | wc -l)" = 0 ] && ok "no file names the old path" || bad "the old path is still named"
[ "$(grep -c '^import' $W/utils/chat/chatComposerMenus.ts)" = 0 ] && ok "the leaf has no import statements" || bad "the leaf imports something"
echo "size: $(wc -l < $W/utils/chat/chatComposerMenus.ts) lines in the moved file; $(git diff --shortstat "$BASE"..HEAD -- . ':!tickets')"
exit $fail
