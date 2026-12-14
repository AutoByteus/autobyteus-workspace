set -u
# the twelve test files the Gemini change touches or that name the helper/Gemini clients (my own list from the users inventory + the catalog's Gemini-named files)
FILES="tests/unit/utils/gemini-helper.test.ts tests/unit/llm/api/llm-endpoint-requests.test.ts tests/unit/llm/api/gemini-llm.test.ts tests/unit/llm/api/compaction-single-attempt-transport.test.ts tests/unit/llm/api/gemini-llm-helper-transport.test.ts tests/unit/secrets/vault-module-graph.test.ts tests/unit/multimedia/audio/api/gemini-audio-client.test.ts tests/unit/multimedia/audio/audio-client-factory.test.ts tests/unit/multimedia/image/api/gemini-image-client.test.ts tests/unit/multimedia/image/image-client-factory.test.ts tests/unit/multimedia/video/api/gemini-video-client.test.ts tests/unit/multimedia/video/video-client-factory.test.ts"
echo "files: $(echo $FILES | wc -w)"; for f in $FILES; do test -f autobyteus-ts/$f || echo "MISSING $f"; done
echo "\$ pnpm -C autobyteus-ts exec vitest run <12 files> --no-watch --reporter=verbose"
pnpm -C autobyteus-ts exec vitest run $FILES --no-watch --reporter=verbose
