set -u
cd autobyteus-server-ts
echo "pnpm shim first on PATH: $(PATH=/tmp/api107r12/probes/pnpm-direct:$PATH command -v pnpm); version: $(PATH=/tmp/api107r12/probes/pnpm-direct:$PATH pnpm -v 2>&1 | tail -1)"
echo "\$ vitest run tests/architecture/others/web-generated-graphql-current.test.ts --no-watch"
PATH=/tmp/api107r12/probes/pnpm-direct:$PATH ./node_modules/.bin/vitest run tests/architecture/others/web-generated-graphql-current.test.ts --no-watch
