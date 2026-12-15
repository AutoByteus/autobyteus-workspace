set -u
export GIT_CONFIG_COUNT=1 GIT_CONFIG_KEY_0=safe.directory GIT_CONFIG_VALUE_0='*'
echo "=== environment: uid $(id -u), $(grep CapEff /proc/self/status), HEAD $(git rev-parse HEAD)"
cd autobyteus-server-ts
echo; echo "##### A: web-generated-graphql-current with the offline pnpm shim (corepack would download pnpm-10.28.1)"
PATH=/tmp/api109r14/probes/pnpm-direct:$PATH ./node_modules/.bin/vitest run tests/architecture/others/web-generated-graphql-current.test.ts --no-watch 2>&1 | grep -a -E "Test Files|Tests |Corepack|✓|×" | cut -c1-200
echo; echo "##### B: update-notifications-schema with the image marker hidden inside a private mount namespace (tmpfs over /opt/autobyteus; the machine's directory is not touched)"
echo "marker on the machine before: $(ls /opt/autobyteus/system-level 2>&1)"
unshare --mount -- sh -c 'mount -t tmpfs tmpfs /opt/autobyteus && echo "inside: $(ls -A /opt/autobyteus | wc -l) entries under /opt/autobyteus; marker: $(ls /opt/autobyteus/system-level 2>&1 | head -1)" && ./node_modules/.bin/vitest run tests/unit/api/graphql/updates/update-notifications-schema.test.ts --no-watch --reporter=verbose 2>&1 | grep -a -E "Test Files|Tests |✓|×" | sed -E "s/ [0-9]+ms$//" | cut -c1-200'
echo "marker on the machine after: $(ls /opt/autobyteus/system-level 2>&1)"
echo; echo "##### C: app-config 'keeps the retired key inert' as this uid: $(id -u)"
./node_modules/.bin/vitest run tests/unit/config/app-config.test.ts --no-watch --reporter=verbose 2>&1 | grep -a -E "Test Files|Tests |× " | sed -E "s/ [0-9]+ms$//" | cut -c1-200
