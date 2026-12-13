#!/bin/bash
# Called with A=workspace P=Proofline L=Lead Radar 245a813 R=private scratch E=evidence directory.
# Isolated test data only. Preparation: api-05-assets.sh, then seed. Restore that stopped root per journey.
set -eu
cd "$R"
mkdir -p code codex workspace
cp "$L"/tests/e2e/support/{studio-node,studio-web,harness,corpus,scripted-model,tavily-stub}.ts code/
cp "$L/tests/e2e/support/tavily-redirect.mjs" code/
# Keep the synthetic provider's identity stable across service restarts.
sed -i '' 's/server.listen(0, "127.0.0.1"/server.listen(Number(process.env.MODEL_PORT ?? 0), "127.0.0.1"/' code/scripted-model.ts
"$L/node_modules/.bin/esbuild" code/*.ts --format=esm --platform=node --outdir=code --log-level=error
echo '{"type":"module"}' > code/package.json
export MODEL_PORT=$(cat port 2>/dev/null || echo 0)
export A P L R E GOMAXPROCS=2 RAYON_NUM_THREADS=2 UV_THREADPOOL_SIZE=2
node "$E/scripts/api-05-journeys.mjs" "$@"
