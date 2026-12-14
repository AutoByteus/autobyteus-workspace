#!/bin/bash
D=$(cat /tmp/98r10-D.txt); export D; source "$D/lib"; cd $W
run IMP-01-inventory-before bash -c '
echo "## utils -> llm imports (AC-001 target: none after)"; git grep -n "/llm/" -- autobyteus-ts/src/utils; echo "exit $?"
echo "## helper option uses (transport.endpoint / endpoint:)"; git grep -n "transport\.endpoint\|endpoint: this\.endpoint\|endpoint?: LLMEndpoint" -- autobyteus-ts/src
echo "## callers of the helper outside tickets (src)"; git grep -n "initializeGeminiClientWithRuntime" -- autobyteus-ts/src autobyteus-server-ts autobyteus-web autobyteus-application-devkit ":!tickets" ":!*/tests/*"
echo "## providerAddressThrough in src"; git grep -n -c "providerAddressThrough" -- autobyteus-ts/src
'
run IMP-02-cycles-before iso pnpm check:module-cycles --ticket
run IMP-03-named-tests-before iso pnpm -C autobyteus-ts exec vitest run tests/unit/utils/gemini-helper.test.ts tests/unit/llm/api/llm-endpoint-requests.test.ts tests/unit/llm/api/gemini-llm.test.ts tests/unit/llm/api/compaction-single-attempt-transport.test.ts tests/unit/secrets/vault-module-graph.test.ts tests/unit/multimedia/audio/api/gemini-audio-client.test.ts tests/unit/multimedia/audio/audio-client-factory.test.ts tests/unit/multimedia/image/api/gemini-image-client.test.ts tests/unit/multimedia/image/image-client-factory.test.ts tests/unit/multimedia/video/api/gemini-video-client.test.ts tests/unit/multimedia/video/video-client-factory.test.ts --no-watch
run IMP-03-build-before iso pnpm -C autobyteus-ts build
touch $D/before.done
