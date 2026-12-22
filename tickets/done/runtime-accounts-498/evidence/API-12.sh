# API-12 | bash API-12.sh from repository root after test:integration:prepare | 624778c60f Darwin arm64 + Docker | 2026-12-21
set -eu
d=$(cd "$(dirname "$0")" && pwd -P)
echo "API-12 $(date) $(git rev-parse --short HEAD) on $(docker image inspect autobyteus/autobyteus-server:beta --format '{{.Id}}')"
docker run --network none --init --rm -v "$PWD/autobyteus-server-ts/dist:/s:ro" -v "$PWD/autobyteus-ts/dist:/e:ro" -v "$d/API-12-linux.mjs:/probe.mjs:ro" --entrypoint sh autobyteus/autobyteus-server:beta -ec '
cd /opt/autobyteus/server-package
cp -R /e/. node_modules/autobyteus-ts/dist/
cp -R /s/. dist/
cp /probe.mjs .
timeout 60 node probe.mjs'
