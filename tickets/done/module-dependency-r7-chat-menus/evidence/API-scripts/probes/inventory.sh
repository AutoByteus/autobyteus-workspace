set -u
BASE=4d7ac9f562f97fced3f83d7f5911ba2452bb2c2b
echo "=== BASE $BASE: every file naming the module (git grep, whole repository outside tickets), old-path and relative forms"
git grep -n "chatComposerMenus" $BASE -- . ':!tickets' | sed "s#^$BASE:##" | cut -c1-210
echo "=== HEAD: every file naming the module (outside tickets)"
git grep -n "chatComposerMenus" -- . ':!tickets' | cut -c1-210
echo "=== HEAD: the old path in any form, anywhere outside tickets (expect none)"
git grep -nE "components/chat/chatComposerMenus|\.\./\.\./chatComposerMenus|\./chatComposerMenus" -- . ':!tickets' || echo "  (none)"
echo "=== HEAD: composables naming the module (no component path)"
git grep -n "chatComposerMenus" -- autobyteus-web/composables | cut -c1-200
echo "=== HEAD: the leaf: import statements"
f=autobyteus-web/utils/chat/chatComposerMenus.ts
echo "  lines: $(wc -l < $f); import/require/dynamic-import statements: $(grep -cE "^\s*import |\brequire\(|\bimport\(" $f || true)"
grep -nE "^export " $f | cut -c1-200
echo "=== rename: content identical?"
git show $BASE:autobyteus-web/components/chat/chatComposerMenus.ts | sha256sum | cut -c1-64
sha256sum $f | cut -c1-64
git diff -M --summary $BASE..HEAD -- . ':!tickets' | cut -c1-200
git diff -M --stat $BASE..HEAD -- . ':!tickets' | tail -12
echo "=== every changed importer: the diff must be one specifier line each (excluding the spec)"
for p in autobyteus-web/composables/agentInput/useComposerMentionMenu.ts autobyteus-web/composables/chat/useChatComposerOptions.ts autobyteus-web/components/chat/ChatTargetMenu.vue autobyteus-web/components/chat/ChatWorkspaceMenu.vue autobyteus-web/components/run-settings/RunMemberRow.vue autobyteus-web/components/run-settings/RunSubjectHeader.vue autobyteus-web/components/run-settings/RunTargetSwitcher.vue; do
  echo "--- $p"; git diff -U0 $BASE..HEAD -- $p | grep -E '^[-+][^-+]' | cut -c1-200
done
echo "=== the spec: what changed"
git diff -U0 $BASE..HEAD -- autobyteus-web/components/chat/__tests__/composer/chatComposerMenus.spec.ts | grep -E '^[-+@]' | cut -c1-200
echo "=== docs naming the module"
git grep -n "chatComposerMenus" -- '*.md' ':!tickets' | cut -c1-200
echo "=== Nuxt auto-import: utils/chat is nested so it is not auto-imported; the components dir must not register the moved .ts"
ls autobyteus-web/components/chat/ | grep -c "chatComposerMenus" || true
echo "=== scope: files differing from the base outside tickets (name-status)"
git diff -M --name-status $BASE..HEAD -- . ':!tickets'
echo "files: $(git diff -M --name-only $BASE..HEAD -- . ':!tickets' | wc -l); outside autobyteus-web: $(git diff --name-only $BASE..HEAD -- . ':!tickets' ':!autobyteus-web' | wc -l)"
