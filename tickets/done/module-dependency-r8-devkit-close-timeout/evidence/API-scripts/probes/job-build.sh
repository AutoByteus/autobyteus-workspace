set -eu
echo "== the verify job's step: Build the four packages (order as in .github/workflows/release-application-sdk.yml)"
pnpm -C autobyteus-application-sdk-contracts build
pnpm -C autobyteus-application-frontend-sdk build
pnpm -C autobyteus-application-backend-sdk build
pnpm -C autobyteus-application-devkit build
echo "== built output of the new module:"
ls -la autobyteus-application-devkit/dist/engine/close-within-timeout.* 
echo "== dist/engine/close-within-timeout.js:"; cat autobyteus-application-devkit/dist/engine/close-within-timeout.js
echo "== git status (tracked changes): $(git status --porcelain --untracked-files=no | wc -l)"
