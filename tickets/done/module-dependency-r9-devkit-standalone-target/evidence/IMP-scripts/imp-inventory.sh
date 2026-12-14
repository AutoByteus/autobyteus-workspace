#!/bin/bash
# Inventory of the standalone target resolver and its input type in the devkit (tracked files, outside tickets/).
# Usage: imp-inventory.sh   (run inside the worktree)
set -u
K=autobyteus-application-devkit
F=$K/src/standalone/standalone-application-target.ts
echo "HEAD: $(git rev-parse --short=10 HEAD)"
echo
echo "## development/ mentions in $K/src/standalone (AC-001 first clause)"
git grep -n "development/" -- $K/src/standalone || echo "(none)"
echo
echo "## the type ApplicationDevelopmentProjectState: every use outside tickets/"
git grep -n "ApplicationDevelopmentProjectState" -- . ':!tickets' | cut -c1-200
echo
echo "## users of the resolver (import and call sites)"
git grep -n "resolveStandaloneApplicationTarget\|standalone-application-target" -- . ':!tickets' | cut -c1-200
echo
echo "## the resolver file: imports and the input type"
nl -ba $F | sed -n '1,30p'
echo
echo "lines: $(wc -l < $F); import statements: $(grep -c -E "^import\b" $F)"
