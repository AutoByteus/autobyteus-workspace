set -u
HEAD0=$(git rev-parse HEAD)
BASE=4d7ac9f562f97fced3f83d7f5911ba2452bb2c2b
T=16c2a022ad
SPEC=autobyteus-web/components/chat/__tests__/composer/chatComposerMenus.spec.ts
restore() { git checkout -q --detach $HEAD0; echo "restored: HEAD $(git rev-parse HEAD); tracked changes: $(git status --porcelain --untracked-files=no | wc -l)"; }
trap restore EXIT
echo "=== $T: the product tree here vs the base (only the spec may differ)"
git diff --name-status $BASE $T -- . ':!tickets'
echo "=== $T: the module is still at the old path, the new path does not exist"
git cat-file -e $T:autobyteus-web/components/chat/chatComposerMenus.ts && echo "old path present at $T"
git cat-file -e $T:autobyteus-web/utils/chat/chatComposerMenus.ts 2>/dev/null && echo "NEW PATH PRESENT (unexpected)" || echo "new path absent at $T"
echo "=== the spec at $T vs the spec at HEAD (expect only the two specifier lines)"
git diff -U0 $T $HEAD0 -- $SPEC | grep -E '^[-+@]' | cut -c1-200
git checkout -q --detach $T
echo "=== detached at $(git rev-parse HEAD); running the spec against the module at components/chat"
pnpm -C autobyteus-web test:nuxt components/chat/__tests__/composer/chatComposerMenus.spec.ts --run --maxWorkers=2 --reporter=verbose 2>&1 | grep -E "✓|✗|×|FAIL|Test Files|     Tests|Error" | cut -c1-200
echo "vitest exit: ${PIPESTATUS[0]}"
