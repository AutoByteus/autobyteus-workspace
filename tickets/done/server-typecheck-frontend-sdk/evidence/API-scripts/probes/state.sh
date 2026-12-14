set -u
echo "HEAD=$(git rev-parse HEAD)"; echo "branch: $(git rev-parse --abbrev-ref HEAD)"
git status --porcelain --ignored | head; echo "git status --porcelain --ignored lines: $(git status --porcelain --ignored | wc -l)"
for x in node_modules autobyteus-ts/dist autobyteus-server-ts/dist autobyteus-application-frontend-sdk/dist autobyteus-application-frontend-sdk/node_modules autobyteus-server-ts/node_modules autobyteus-web/.nuxt autobyteus-web/electron-dist .gitmodules; do if [ -e "$x" ]; then echo "PRESENT $x"; else echo "absent  $x"; fi; done
echo "tracked dist files in git (contract packages only):"; git ls-files | grep -E '/dist/' | cut -d/ -f1 | sort | uniq -c
echo "tsconfig.tests.json in clone:"; sed -n 1,40p autobyteus-server-ts/tsconfig.tests.json
echo "TESTING.md line 41 (sentence check):"; sed -n 41p TESTING.md | grep -o 'The tests project reads[^.]*\.'
