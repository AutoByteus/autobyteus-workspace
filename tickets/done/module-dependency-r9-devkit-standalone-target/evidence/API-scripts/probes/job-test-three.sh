set -u
rc=0
for p in autobyteus-application-sdk-contracts autobyteus-application-frontend-sdk autobyteus-application-backend-sdk; do
  echo "=================== pnpm -C $p test"; pnpm -C $p test; r=$?; echo "== $p test exit $r"; [ $r -ne 0 ] && rc=$r
done
echo "== git status (tracked changes): $(git status --porcelain --untracked-files=no | wc -l)"
exit $rc
