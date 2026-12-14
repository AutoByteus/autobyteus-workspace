set -u
bash /tmp/api98r6/probes/caps.sh
cd autobyteus-server-ts
./node_modules/.bin/vitest run tests/unit/agent-memory/agent-semantic-memory.test.ts --no-watch 2>&1 | grep -v "^stdout\|^stderr\|^$" | tail -25
exit ${PIPESTATUS[0]}
