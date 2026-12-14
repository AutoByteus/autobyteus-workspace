set -u
cd autobyteus-server-ts
echo "\$ vitest run tests/integration/application-backend/brief-studio-imported-package.integration.test.ts --no-watch"
./node_modules/.bin/vitest run tests/integration/application-backend/brief-studio-imported-package.integration.test.ts --no-watch
