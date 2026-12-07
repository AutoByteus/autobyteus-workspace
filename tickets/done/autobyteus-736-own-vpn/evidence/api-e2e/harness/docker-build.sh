#!/bin/bash
set -euo pipefail
# DEC-736-04: this branch's Linux server package, built in the throwaway container wg736-a (removed by name after).
L=/tmp/736-api/logs/docker-build-package.log
docker run -d --name wg736-a -v /tmp/736-api/src:/src:ro -v /tmp/736-api/tools:/tools:ro -v /tmp/736-api/pkg:/out node:22-bookworm sleep infinity > /dev/null
docker exec -e ELECTRON_SKIP_BINARY_DOWNLOAD=1 -e PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 -e PUPPETEER_SKIP_DOWNLOAD=1 -e COREPACK_ENABLE_DOWNLOAD_PROMPT=0 \
  wg736-a python3 /tools/build_linux_package.py > "$L" 2>&1 || { echo "build failed: see $L"; docker rm -f wg736-a >/dev/null; exit 1; }
docker rm -f wg736-a > /dev/null
tail -2 "$L"; ls /tmp/736-api/pkg/server-package | head
