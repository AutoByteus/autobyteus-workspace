#!/usr/bin/env bash
# IMP-08 (AC-002, strong method): run the resolver test file where /.dockerenv does not exist for the process, without
# touching the machine's own file: a private mount namespace with a tmpfs root (hide-marker.sh) plus the private
# loopback-only network namespace. A: with the stand-in (HEAD). B: without it (the base's file: the mock line removed).
set -u
source "$D/lib"
cd "$W"
REL=autobyteus-server-ts/tests/unit/private-network/private-network-resolver.test.ts
restore() { git checkout -- "$REL"; }
trap restore EXIT
echo "## machine marker before: $(ls -la /.dockerenv)"
echo "## inside the private mount namespace:"
isohide sh -c 'if [ -e /.dockerenv ]; then echo "/.dockerenv EXISTS"; else echo "/.dockerenv does not exist"; fi; echo "node: $(node -v)"'
echo
echo "## A: the file with the stand-in (as committed), marker absent"
isohide pnpm -C autobyteus-server-ts exec vitest run tests/unit/private-network/private-network-resolver.test.ts --no-watch --reporter=verbose 2>&1 | grep -E "✓|×|Test Files|Tests |Private net" | cut -c1-200
echo
echo "## B: the file without the stand-in (the mock line removed = the base's file), marker absent"
sed -i '/^vi\.mock("\.\.\/\.\.\/\.\.\/src\/server-addressing\/runs-in-container\.js"/d' "$REL"
git diff --stat -- "$REL" | tail -1
isohide pnpm -C autobyteus-server-ts exec vitest run tests/unit/private-network/private-network-resolver.test.ts --no-watch --reporter=verbose 2>&1 | grep -E "✓|×|Test Files|Tests |Private net" | cut -c1-200
restore
git diff --quiet -- . ':!tickets' && echo "## restored: tree clean"
echo
echo "## machine marker after (unchanged): $(ls -la /.dockerenv)"
