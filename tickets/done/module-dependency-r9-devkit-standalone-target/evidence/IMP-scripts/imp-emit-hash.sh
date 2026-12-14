#!/bin/bash
# sha256 of every emitted .js and .d.ts of the built devkit (sorted by path), for before/after comparison.
# Usage: imp-emit-hash.sh   (run inside the worktree after `pnpm -C autobyteus-application-devkit build`)
set -u
cd autobyteus-application-devkit/dist || exit 2
echo "files: js $(find . -name '*.js' | wc -l), d.ts $(find . -name '*.d.ts' | wc -l)"
find . \( -name '*.js' -o -name '*.d.ts' \) -type f | LC_ALL=C sort | xargs sha256sum
