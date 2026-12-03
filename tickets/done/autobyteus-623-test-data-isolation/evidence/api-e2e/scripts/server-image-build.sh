#!/bin/bash
set -euo pipefail
# DEC-012 use 3: this branch's server image (a28445e787), named api623-*.
cd /tmp/623-api/clone
docker buildx build --target runtime --load -t api623-server:a28445e787 -f autobyteus-server-ts/docker/Dockerfile.monorepo . > /tmp/623-api/logs/server-image-build-dec012.log 2>&1
docker images --format '{{.Repository}}:{{.Tag}} {{.ID}} {{.Size}}' | grep '^api623-server:'
