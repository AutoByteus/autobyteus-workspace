#!/bin/bash
# The reviewed search for pattern-based test path use (autobyteus-823, design sequence step 4; repeat at each refresh).
# usage: probes/pattern_use_search.sh <repo>
# Prints, per pattern, every live hit outside historical records: code that parses import specifiers, code that joins
# sibling file names, snapshot files and snapshot assertions, readdir over folders, and the guards' path regexes.
# The hits are reviewed by hand; the result goes into the implementation handoff.
cd "$1" || exit 2
X=(':(exclude)tickets/**' ':(exclude)**/tickets/**' ':(exclude)test-results/**' ':(exclude)frontend-execution-evidence/**')
echo "# pattern_use_search.sh at $(git rev-parse HEAD), $(date -u +%FT%TZ)"
echo "== 1. code that parses import specifiers (matchAll over 'from', caseModulesOf)"
git grep -nE 'matchAll\(.*from|caseModulesOf|/from .\\\.' -- '*.ts' '*.mjs' '*.js' "${X[@]}"
echo "== 2. code that joins sibling file names over a list (map(name => join(<this folder>, name)))"
git grep -nE '(map|forEach)\(.*(path\.)?(join|resolve)\((__dirname|here|HERE|dir|scriptDir|probeDir|testDir|path\.dirname)' -- '*.ts' '*.mjs' '*.js' "${X[@]}"
echo "== 3a. snapshot files"
git ls-files '*__snapshots__*'
echo "== 3b. snapshot assertions (files)"
git grep -lE 'toMatchSnapshot|toMatchFileSnapshot|toMatchInlineSnapshot|toThrowErrorMatchingSnapshot' -- . "${X[@]}"
echo "== 3c. mentions of __snapshots__ in code"
git grep -n '__snapshots__' -- '*.ts' '*.mjs' '*.js' '*.json' "${X[@]}"
echo "== 4. readdir over folders, in tests and test tooling"
git grep -nE 'readdir(Sync)?\(|globSync\(|fs\.glob\(|fast-glob|tinyglobby' -- '*tests/*' '*__tests__/*' '*.test.*' '*.spec.*' 'scripts/*' '*/scripts/*' 'test-support/*' "${X[@]}"
echo "== 5. regexes on test paths in guards and gates"
git grep -nE '__tests__|tests/e2e|\.spec\.|\.test\.' -- 'autobyteus-web/scripts/*.mjs' 'autobyteus-web/scripts/*.ts' 'autobyteus-web/utils/localizationLiteralAudit.mjs' 'scripts/*.mjs' 'scripts/*.py' 'scripts/typecheck-gate/*' 'autobyteus-server-ts/scripts/*' "${X[@]}" | grep -vE '\.(test|spec)\.(mjs|ts):'
