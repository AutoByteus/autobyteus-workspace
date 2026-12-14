set -u
echo "HEAD=$(git rev-parse HEAD)"; echo "branch: $(git rev-parse --abbrev-ref HEAD)"
echo "git status --porcelain --ignored lines: $(git status --porcelain --ignored | wc -l)"
for x in node_modules autobyteus-web/node_modules autobyteus-ts/dist autobyteus-server-ts/dist autobyteus-application-sdk-contracts/dist autobyteus-web/.nuxt autobyteus-web/.output autobyteus-web/electron-dist .gitmodules; do if [ -e "$x" ]; then echo "PRESENT $x"; else echo "absent  $x"; fi; done
echo "the moved module: old path $(test -e autobyteus-web/components/chat/chatComposerMenus.ts && echo PRESENT || echo absent); new path $(test -e autobyteus-web/utils/chat/chatComposerMenus.ts && echo present || echo ABSENT)"
echo "--- product diff against the base (non-ticket), with renames:"; git diff -M --name-status 4d7ac9f562f97fced3f83d7f5911ba2452bb2c2b..HEAD -- . ':!tickets'
