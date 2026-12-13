#!/bin/bash
# Proves the phone probe's case-ID guard reads a case module in another folder:
# gives the org composer module (tests/e2e/orgs/) the probe's own ID MSP-01,
# runs the probe, expects the refusal before any stack starts, then restores the file.
# Usage: phone_guard_proof.sh <worktree> <evidence-file>
set -u
root=$(cd "$1" && pwd); out=$2
module=autobyteus-web/tests/e2e/orgs/desktop-org-composer-cases.mjs
cd "$root" || exit 2
git diff --quiet -- "$module" || { echo "module has local changes; refusing" >&2; exit 2; }
restore() { git checkout -q -- "$module"; }
trap restore EXIT
work=$(mktemp -d)
{
  echo "# phone_guard_proof.sh at $(git rev-parse --short HEAD), $(date -u +%FT%TZ), load: $(uptime | sed 's/.*averages: //')"
  echo "## temporary edit: $module line 23 runCase('MSP-684-1' -> runCase('MSP-01'"
  sed -i '' "23s/runCase('MSP-684-1'/runCase('MSP-01'/" "$module"
  git diff -U0 -- "$module" | sed -n '5,7p'
  echo "## run: node tests/e2e/phone/mobile-shell-probe.mjs --cases=MSP-01 --output-dir=<temp>"
  start=$(date +%s)
  (cd autobyteus-web && env -i PATH="$PATH" HOME="$work" TMPDIR="${TMPDIR:-/tmp}" LANG=en_US.UTF-8 \
    node tests/e2e/phone/mobile-shell-probe.mjs --cases=MSP-01 --output-dir="$work/out") 2>&1
  echo "exit $? after $(( $(date +%s) - start )) s"
  echo "output dir created: $([ -e "$work/out" ] && echo yes || echo no)"
  restore; trap - EXIT
  echo "## restored: $(git diff --quiet -- "$module" && echo 'module unchanged' || echo 'MODULE STILL CHANGED')"
  echo "## control: the unchanged files have no duplicate"
  (cd autobyteus-web && node --input-type=module -e "
import { readFileSync } from 'node:fs'; import path from 'node:path';
import { caseModulesOf, duplicateCaseIds } from './tests/e2e/helpers/mobile-shell-case-ids.mjs';
const probe = 'tests/e2e/phone/mobile-shell-probe.mjs'; const src = readFileSync(probe, 'utf8');
const files = [probe, ...caseModulesOf(src).map(s => path.resolve(path.dirname(probe), s))];
console.log(files.length + ' files read; duplicates: ' + JSON.stringify(duplicateCaseIds(files.map(f => ({ name: path.basename(f), text: readFileSync(f, 'utf8') })))));")
} > "$out" 2>&1
rm -rf "$work"
cat "$out"
