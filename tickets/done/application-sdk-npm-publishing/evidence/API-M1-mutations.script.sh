#!/usr/bin/env bash
# API-M1: can the durable check fail? Mutations on hard-link copies of the API-01 clone (the originals are never edited: files are removed or renamed, not rewritten).
set -uo pipefail
W=/root/.autobyteus-e2e/ab45-api
export PATH=/root/.autobyteus-e2e/bin:$PATH COREPACK_HOME=/root/.cache/node/corepack COREPACK_ENABLE_DOWNLOAD_PROMPT=0
unset NODE_ENV
run_mutation() { # name, description, commands...
  local name=$1 desc=$2; shift 2
  local copy=$W/clone-$name; rm -rf $copy; cp -al $W/clone-api01 $copy
  echo; echo "=== $name: $desc"
  ( cd $copy && "$@" ) ; echo "mutation applied; files that differ from the original clone: $(diff -rq $W/clone-api01/autobyteus-application-devkit/templates $copy/autobyteus-application-devkit/templates 2>&1 | head -3 | tr '\n' ';')"
  cd $copy && node scripts/application-sdk/verify-packed-packages.mjs > $W/$name.out 2>&1; code=$?
  echo "verify-packed-packages.mjs exit code: $code"
  grep -E "Error|problem|has no|does not|missing|not installed|ERR_PNPM|No gitignore|\[verify-packed\] (pnpm|npm)" $W/$name.out | tail -12 | cut -c1-260
  rm -rf $copy
}
run_mutation M1 "delete templates/basic/pnpm-workspace.yaml (the CR-005 remedy removed)" rm autobyteus-application-devkit/templates/basic/pnpm-workspace.yaml
run_mutation M2 "templates/basic/gitignore renamed back to .gitignore (the CR-006 defect restored)" mv autobyteus-application-devkit/templates/basic/gitignore autobyteus-application-devkit/templates/basic/.gitignore
# M3: the dynamic leg alone. The static checks (the tarball entry, the starter's file check) are switched off in the copy, and the workspace file is removed:
# only the install on each pnpm line can catch it, which is what was missing before IR-003 (the check ran pnpm 10 only).
copy=$W/clone-M3; rm -rf $copy; cp -al $W/clone-api01 $copy
echo; echo "=== M3: no pnpm-workspace.yaml in the starter AND the static checks switched off in the copy (only the pnpm 11 / latest install legs remain)"
( cd $copy && rm autobyteus-application-devkit/templates/basic/pnpm-workspace.yaml \
  && sed -i "/'package\/templates\/basic\/pnpm-workspace.yaml',/d; s/const problems = checkStarterFiles(project, label);/const problems = [];/" scripts/application-sdk/verify-packed-packages.mjs )
echo "script lines changed in the copy: $(diff <(cat $W/clone-api01/scripts/application-sdk/verify-packed-packages.mjs) $copy/scripts/application-sdk/verify-packed-packages.mjs | grep -c '^[<>]')"
cd $copy && node scripts/application-sdk/verify-packed-packages.mjs > $W/M3.out 2>&1; code=$?
echo "verify-packed-packages.mjs exit code: $code"
grep -E "\[verify-packed\] (npm|pnpm)|ERR_PNPM|Ignored build|Error" $W/M3.out | tail -14 | cut -c1-260
cd $W && rm -rf $copy
