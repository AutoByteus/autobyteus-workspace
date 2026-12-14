#!/bin/bash
D=$(cat /tmp/98r10-D.txt); export D; source "$D/lib"; cd $W
rm -rf $D/base-wt; git worktree add --detach $D/base-wt 1100d70291 >/dev/null 2>&1
ln -s $W/node_modules $D/base-wt/node_modules; ln -s $W/autobyteus-ts/node_modules $D/base-wt/autobyteus-ts/node_modules
echo "base tsc (tsconfig.json, src+tests) error count:"
(cd $D/base-wt/autobyteus-ts && iso npx tsc -p tsconfig.json --noEmit > $D/tsc-base.txt 2>&1; grep -c "error TS" $D/tsc-base.txt)
echo "head tsc (tsconfig.json, src+tests) error count:"
(cd $W/autobyteus-ts && iso npx tsc -p tsconfig.json --noEmit > $D/tsc-head.txt 2>&1; grep -c "error TS" $D/tsc-head.txt)
echo "errors in the touched files at head:"
grep -E "src/utils/gemini-helper.ts|src/llm/api/gemini-llm.ts|tests/unit/utils/gemini-helper.test.ts|tests/unit/llm/api/gemini-llm-helper-transport.test.ts|tests/unit/llm/api/llm-endpoint-requests.test.ts" $D/tsc-head.txt || echo "none"
echo "errors in the touched files at base:"
grep -E "src/utils/gemini-helper.ts|src/llm/api/gemini-llm.ts|tests/unit/utils/gemini-helper.test.ts|tests/unit/llm/api/llm-endpoint-requests.test.ts" $D/tsc-base.txt || echo "none"
echo "diff of the sorted tsc error lines (base vs head), absolute roots masked as <ROOT>, line numbers masked:"
mask() { grep 'error TS' "$1" | sed -E "s#$D/base-wt#<ROOT>#g; s#$W#<ROOT>#g; s/\([0-9]+,[0-9]+\)//" | sort; }
diff <(mask $D/tsc-base.txt) <(mask $D/tsc-head.txt) && echo "identical (202 lines each)"
echo "unused locals/parameters sweep over the two touched src files at the BASE (before the change):"
(cd $D/base-wt/autobyteus-ts && iso npx tsc --noEmit -p tsconfig.build.json --noUnusedLocals --noUnusedParameters 2>&1 | grep 'error TS6' | grep -F -e src/utils/gemini-helper.ts -e src/llm/api/gemini-llm.ts || echo "none")
echo "unused locals/parameters sweep over the two touched src files at head:"
(cd $W/autobyteus-ts && iso npx tsc --noEmit -p tsconfig.build.json --noUnusedLocals --noUnusedParameters 2>&1 | grep 'error TS6' | grep -F -e src/utils/gemini-helper.ts -e src/llm/api/gemini-llm.ts || echo "none")
cd $W; git worktree remove --force $D/base-wt; git worktree prune
