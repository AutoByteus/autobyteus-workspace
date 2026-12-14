set -u
f=applications/brief-studio/frontend-src/generated/graphql-client.ts
trap 'git checkout -- "$f"; echo "reverted: git status --porcelain (tracked changes only):"; git status --porcelain --untracked-files=no | wc -l' EXIT
echo "SDK dist before: $( [ -e autobyteus-application-frontend-sdk/dist ] && echo PRESENT || echo absent )"
echo "tracked changes before the probe: $(git status --porcelain --untracked-files=no | wc -l)"
sed -i 's/applicationClient\.backend\.graphql(/applicationClient.backend.graphqlTypo(/' "$f"
echo "--- temporary misuse (never committed):"; git diff -U0 -- "$f"
echo "\$ pnpm -C autobyteus-server-ts typecheck"
pnpm -C autobyteus-server-ts typecheck
rc=$?
echo "gate exit code with the misuse: $rc"
echo "SDK dist after: $( [ -e autobyteus-application-frontend-sdk/dist ] && echo PRESENT || echo absent )"
exit $rc
