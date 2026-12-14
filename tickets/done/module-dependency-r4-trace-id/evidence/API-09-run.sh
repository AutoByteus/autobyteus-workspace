set -eu
cd autobyteus-server-ts
cp /tmp/api98r4/probes/external-runtime-memory-writer.base.ts src/agent-memory/store/external-runtime-memory-writer.base.ts
cp /tmp/api98r4/probes/api09-differential.test.ts tests/e2e/memory/api98r4-differential.e2e.test.ts
trap 'rm -f src/agent-memory/store/external-runtime-memory-writer.base.ts tests/e2e/memory/api98r4-differential.e2e.test.ts' EXIT
echo "base writer differs from the candidate only in the id expression and the import:"
diff <(git show fba99dbaf6e470abb655c6aec567ff6674514f23:autobyteus-server-ts/src/agent-memory/store/external-runtime-memory-writer.ts) src/agent-memory/store/external-runtime-memory-writer.ts || true
echo "pnpm exec vitest run tests/e2e/memory/api98r4-differential.e2e.test.ts --no-watch --reporter=verbose"
pnpm exec vitest run tests/e2e/memory/api98r4-differential.e2e.test.ts --no-watch --reporter=verbose
