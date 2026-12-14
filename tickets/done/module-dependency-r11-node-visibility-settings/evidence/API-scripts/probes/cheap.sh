set -u
BASE=5b7bc71aea5e5fc3f53bec5aeca6b758890b8aa2
git update-ref refs/remotes/origin/personal $BASE
echo "origin/personal -> $(git rev-parse origin/personal); HEAD $(git rev-parse HEAD)"
echo "=== pnpm check:module-cycles --ticket   (first, before any build or test)"; pnpm check:module-cycles --ticket; echo "module-cycles --ticket exit: $?"
echo "=== pnpm check:test-catalog"; pnpm -s check:test-catalog; echo "check:test-catalog exit: $?"
echo "=== python3 scripts/check_licensing.py"; python3 scripts/check_licensing.py; echo "licensing exit: $?"
echo "=== python3 scripts/check_repository_artifact_hygiene.py"; python3 scripts/check_repository_artifact_hygiene.py; echo "hygiene exit: $?"
