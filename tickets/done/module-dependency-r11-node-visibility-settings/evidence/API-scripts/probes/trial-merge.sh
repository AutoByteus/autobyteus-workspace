set -u
WT=/home/autobyteus/workspace/.codex/worktrees/module-dependency-r11-node-visibility-settings
git fetch -q "$WT" +refs/remotes/origin/personal:refs/remotes/origin/personal; echo "origin/personal in the clone -> $(git rev-parse origin/personal)"
echo "HEAD before: $(git rev-parse HEAD); merge-base: $(git merge-base HEAD origin/personal | cut -c1-10)"
git -c user.name="API E2E trial" -c user.email=trial@invalid merge --no-ff --no-edit -q origin/personal; echo "trial merge exit $?; HEAD now $(git rev-parse --short HEAD) (a scratch merge in the disposable clone, never pushed); tracked changes: $(git status --porcelain --untracked-files=no | wc -l)"
echo "origin/personal contained in HEAD: $(git merge-base --is-ancestor origin/personal HEAD && echo yes || echo NO)"
echo "files of the merge result that differ from origin/personal: $(git diff --name-only origin/personal HEAD -- . ':!tickets' | tr '\n' ' ')"
echo "=== pnpm check:module-cycles   (strict default: origin/personal vs HEAD, HEAD must contain origin/personal)"
pnpm check:module-cycles; echo "strict exit: $?"
