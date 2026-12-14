set -u
echo "HEAD=$(git rev-parse HEAD)"; echo "branch: $(git rev-parse --abbrev-ref HEAD)"
echo "git status --porcelain --ignored lines: $(git status --porcelain --ignored | wc -l)"
for x in node_modules autobyteus-ts/dist autobyteus-ts/dist/memory/llm-request-recovery-trace.js autobyteus-server-ts/dist autobyteus-server-ts/node_modules autobyteus-ts/node_modules autobyteus-web/.nuxt autobyteus-web/electron-dist .gitmodules; do if [ -e "$x" ]; then echo "PRESENT $x"; else echo "absent  $x"; fi; done
echo "--- product diff against the base (non-ticket):"; git diff --name-status a3492e07f0..HEAD -- ':!tickets'
echo "--- the new core module:"; cat autobyteus-ts/src/memory/llm-request-recovery-trace.ts
