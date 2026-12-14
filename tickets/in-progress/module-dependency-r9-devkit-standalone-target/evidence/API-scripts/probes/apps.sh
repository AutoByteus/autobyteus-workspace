set -u
echo "=== pnpm install --frozen-lockfile --offline   (links the autobyteus-app bin after the devkit build)"
pnpm install --frozen-lockfile --offline > $TMPDIR/inst.out 2>&1; echo "install exit $?"; tail -3 $TMPDIR/inst.out | cut -c1-160
echo "server built: $(test -f autobyteus-server-ts/dist/index.js && echo yes || ls autobyteus-server-ts/dist | head -3); devkit dist/cli.js: $(test -f autobyteus-application-devkit/dist/cli.js && echo yes)"
rc=0
for app in brief-studio socratic-math-teacher computer-desk; do
  echo; echo "################ applications/$app"
  for cmd in typecheck test build validate; do
    echo "=== pnpm -C applications/$app $cmd"
    timeout 900 pnpm -C applications/$app $cmd > $TMPDIR/app-$app-$cmd.out 2>&1; r=$?
    echo "   exit $r; last lines:"; tail -${TAILN_APP:-4} $TMPDIR/app-$app-$cmd.out | cut -c1-200 | sed 's/^/   | /'
    [ $r -ne 0 ] && rc=$r
  done
done
echo; echo "tracked changes after the runs: $(git status --porcelain --untracked-files=no | wc -l)"
exit $rc
