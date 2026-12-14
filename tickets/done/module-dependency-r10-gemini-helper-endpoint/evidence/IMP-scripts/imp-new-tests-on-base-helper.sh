#!/bin/bash
D=$(cat /tmp/98r10-D.txt); export D; source "$D/lib"; cd $W
run IMP-04-new-tests-on-base-helper iso pnpm -C autobyteus-ts exec vitest run tests/unit/utils/gemini-helper.test.ts tests/unit/llm/api/llm-endpoint-requests.test.ts tests/unit/llm/api/gemini-llm.test.ts tests/unit/llm/api/compaction-single-attempt-transport.test.ts tests/unit/secrets/vault-module-graph.test.ts tests/unit/multimedia/audio/api/gemini-audio-client.test.ts tests/unit/multimedia/audio/audio-client-factory.test.ts tests/unit/multimedia/image/api/gemini-image-client.test.ts tests/unit/multimedia/image/image-client-factory.test.ts tests/unit/multimedia/video/api/gemini-video-client.test.ts tests/unit/multimedia/video/video-client-factory.test.ts --no-watch --reporter=verbose
touch $D/c1.done
