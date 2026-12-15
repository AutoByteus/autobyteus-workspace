#!/bin/bash
D=$(cat /tmp/98r10-D.txt); export D; source "$D/lib"; cd $W
run IMP-05-named-tests-after iso pnpm -C autobyteus-ts exec vitest run tests/unit/utils/gemini-helper.test.ts tests/unit/llm/api/llm-endpoint-requests.test.ts tests/unit/llm/api/gemini-llm.test.ts tests/unit/llm/api/compaction-single-attempt-transport.test.ts tests/unit/llm/api/gemini-llm-helper-transport.test.ts tests/unit/secrets/vault-module-graph.test.ts tests/unit/multimedia/audio/api/gemini-audio-client.test.ts tests/unit/multimedia/audio/audio-client-factory.test.ts tests/unit/multimedia/image/api/gemini-image-client.test.ts tests/unit/multimedia/image/image-client-factory.test.ts tests/unit/multimedia/video/api/gemini-video-client.test.ts tests/unit/multimedia/video/video-client-factory.test.ts --no-watch --reporter=verbose
run IMP-08-cycles-after iso pnpm check:module-cycles --ticket
run IMP-07-inventory-after bash -c '
echo "## utils -> llm imports (AC-001: none)"; git grep -n "/llm/" -- autobyteus-ts/src/utils; echo "git grep exit $? (1 = no match)"
echo "## the old helper option anywhere in autobyteus-ts (src and tests)"; git grep -n "transport\.endpoint\|endpoint: this\.endpoint\|singleAttempt?: boolean; endpoint" -- autobyteus-ts; echo "git grep exit $? (1 = no match)"
echo "## helper option uses now"; git grep -n "transport\.baseUrl\|baseUrl?: string\|baseUrl: this\.endpoint" -- autobyteus-ts/src/utils/gemini-helper.ts autobyteus-ts/src/llm/api/gemini-llm.ts
echo "## product diff against the base"; git diff --stat 1100d70291 HEAD -- . ":!tickets"
echo "## src diff against the base"; git diff --stat 1100d70291 HEAD -- autobyteus-ts/src
'
run IMP-07-build-after iso pnpm -C autobyteus-ts build
run IMP-05-picked-groups-after iso pnpm -C autobyteus-ts exec vitest run $(tr '\n' ' ' < $D/picked.txt) --no-watch
python3 $D/imp-mutations.py > $D/imp-mutations.stdout 2>&1; echo "mutations exit $?" >> $D/imp-mutations.stdout
run IMP-11-scope-oracle bash $D/scope-oracle.sh
run IMP-12-tsc-and-unused-sweep bash $D/tsc-sweep.sh
