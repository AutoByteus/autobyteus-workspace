#!/bin/bash
# IR-002 checks (SR-009 delta, CR-002, CR-003): the catalog tests, against the new catalog.mjs and against the
# previous one (the new cases must fail there), the catalog check and listing, the node-test files under their key's
# command, and the CR-002 test with the server typecheck. Usage: sr009_checks.sh <worktree> <evidence-file>
set -u
root=$(cd "$1" && pwd); out=$2
cd "$root" || exit 2
home=$(mktemp -d /tmp/ab823-ir2-home.XXXXXX); old=$(mktemp -d /tmp/ab823-ir2-old.XXXXXX)
E=(env -i PATH="$PATH" HOME="$home" TMPDIR="${TMPDIR:-/tmp}" LANG=en_US.UTF-8 COREPACK_HOME="$HOME/.cache/node/corepack")
{
  echo "# sr009_checks.sh at $(git rev-parse --short HEAD) + working tree, $(date -u +%FT%TZ), load: $(uptime | sed 's/.*averages: //')"
  echo "## 1. node --test scripts/test-catalog/*.test.mjs"
  "${E[@]}" node --test scripts/test-catalog/catalog.test.mjs scripts/test-catalog/commands.test.mjs 2>&1 | grep -E '^# (tests|pass|fail)|^not ok'
  echo "## 2. the same catalog.test.mjs against the previous catalog.mjs (c699a1095a): the new cases must fail"
  git show c699a1095a:scripts/test-catalog/catalog.mjs > "$old/catalog.mjs"
  cp scripts/test-catalog/catalog.test.mjs "$old/"
  (cd "$old" && "${E[@]}" node --test catalog.test.mjs 2>&1 | grep -E '^# (tests|pass|fail)|^not ok|AssertionError|^\s+(message|actual|expected):' | head -20)
  echo "## 3. time pnpm check:test-catalog"
  /usr/bin/time -p "${E[@]}" pnpm -s check:test-catalog 2>&1; echo "exit $?"
  echo "## 4. pnpm test-catalog:files ios-app android-app build-release (keys only, with counts)"
  "${E[@]}" pnpm -s test-catalog:files ios-app android-app build-release > "$old/files.txt" 2>&1; echo "exit $?"
  grep -vE '^\s' "$old/files.txt"
  echo "-- node-test files listed:"; grep -A20 '^node-test' "$old/files.txt" | grep -cE '\.node-test\.mjs'
  echo "-- type tests: pnpm test-catalog:files app-sdks, the package key of each type test"
  "${E[@]}" pnpm -s test-catalog:files app-sdks | awk '/^[^ ]/ {k=$0} /type-test/ {print k " <- " $0}'
  echo "## 5. the node-test key's command on the 13 files: node --test <files>"
  "${E[@]}" node --test $(git ls-files '*.node-test.mjs') 2>&1 | grep -E '^# (tests|pass|fail)|^not ok'
  echo "## 6. CR-002: the Studio services container's unit test, then the server typecheck"
  (cd autobyteus-server-ts && "${E[@]}" pnpm -s exec vitest run tests/unit/api/graphql/app-pages/studio-application-api-services.test.ts 2>&1 | grep -E 'Test Files|Tests |FAIL')
  (cd autobyteus-server-ts && "${E[@]}" pnpm -s typecheck 2>&1 | grep -E '^\[typecheck\]')
  echo "-- runViewChildren left in the server: $(git grep -c runViewChildren -- autobyteus-server-ts | wc -l | tr -d ' ') file(s)"
} > "$out" 2>&1
rm -rf "$home" "$old"
cat "$out"
