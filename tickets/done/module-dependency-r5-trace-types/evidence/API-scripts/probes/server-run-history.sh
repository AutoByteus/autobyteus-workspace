set -u
cd autobyteus-server-ts
ls tests/e2e/run-history/recent-run-projection-graphql.e2e.test.ts tests/unit/run-history >/dev/null && echo "target paths exist"
echo "\$ ./node_modules/.bin/vitest run tests/unit/run-history tests/e2e/run-history/recent-run-projection-graphql.e2e.test.ts --no-watch"
./node_modules/.bin/vitest run tests/unit/run-history tests/e2e/run-history/recent-run-projection-graphql.e2e.test.ts --no-watch --reporter=default 2>&1 | grep -v "^stdout\|^stderr\|^$" | tail -30
rc=${PIPESTATUS[0]}
cd ..
echo "tracked changes after: $(git status --porcelain --untracked-files=no | wc -l)"
exit $rc
