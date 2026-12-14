set -u
BASE=2bd95c6998750fdf118f10490f58db23273f50f1
git update-ref refs/remotes/origin/personal $BASE
echo "origin/personal -> $(git rev-parse origin/personal); HEAD $(git rev-parse HEAD)"
echo "untracked devkit debris before the cycle check: $(ls -d autobyteus-application-devkit/.tmp-tests 2>/dev/null || echo none)"
echo "=== pnpm check:module-cycles --ticket   (before any devkit test: FU-001)"; pnpm check:module-cycles --ticket; echo "module-cycles --ticket exit: $?"
echo "=== pnpm check:test-catalog"; pnpm -s check:test-catalog; echo "check:test-catalog exit: $?"
echo "=== python3 scripts/check_licensing.py"; python3 scripts/check_licensing.py; echo "licensing exit: $?"
echo "=== python3 scripts/check_repository_artifact_hygiene.py"; python3 scripts/check_repository_artifact_hygiene.py; echo "hygiene exit: $?"
