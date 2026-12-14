set -u
cd autobyteus-server-ts
echo "\$ ./node_modules/.bin/vitest run tests/agent-work-journal tests/e2e/memory/work-journal/work-journal-neutral-vocabulary.e2e.test.ts tests/unit/agent-memory tests/integration/agent-memory tests/unit/api/graphql/converters/memory tests/e2e/memory/memory/memory-view-graphql.e2e.test.ts --no-watch"
ls tests/e2e/memory/work-journal/work-journal-neutral-vocabulary.e2e.test.ts tests/e2e/memory/memory/memory-view-graphql.e2e.test.ts tests/unit/api/graphql/converters/memory >/dev/null && echo "all target paths exist"
./node_modules/.bin/vitest run tests/agent-work-journal tests/e2e/memory/work-journal/work-journal-neutral-vocabulary.e2e.test.ts tests/unit/agent-memory tests/integration/agent-memory tests/unit/api/graphql/converters/memory tests/e2e/memory/memory/memory-view-graphql.e2e.test.ts --no-watch --reporter=default 2>&1 | grep -v "^stdout\|^stderr\|^$" | tail -60
rc=${PIPESTATUS[0]}
cd ..
echo "tracked changes after: $(git status --porcelain --untracked-files=no | wc -l)"
exit $rc
