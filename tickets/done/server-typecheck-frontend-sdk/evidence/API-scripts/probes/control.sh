set -u
f=autobyteus-server-ts/tsconfig.tests.json
trap 'git checkout -- "$f"; echo "restored: tracked changes now: $(git status --porcelain --untracked-files=no | wc -l)"' EXIT
echo "SDK dist before: $( [ -e autobyteus-application-frontend-sdk/dist ] && echo PRESENT || echo absent )"
git show b8485fcf1b:$f > $f
echo "--- tsconfig.tests.json replaced by the base version (b8485fcf1b); diff to the candidate:"; git diff --stat -- "$f"; git diff -U0 -- "$f" | head -20
echo "\$ pnpm -C autobyteus-server-ts typecheck"
pnpm -C autobyteus-server-ts typecheck
rc=$?
echo "gate exit code with the base tests config: $rc"
echo "SDK dist after: $( [ -e autobyteus-application-frontend-sdk/dist ] && echo PRESENT || echo absent )"
exit $rc
