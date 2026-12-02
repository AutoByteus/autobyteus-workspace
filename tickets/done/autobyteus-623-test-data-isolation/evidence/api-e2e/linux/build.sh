#!/bin/bash
set -euo pipefail
# DEC-012 use 1: the DEC-007 Linux probe image from a28445e787's source (git archive, tickets excluded).
cd /tmp/623-api/linux
docker build --progress=plain -t api623-linux-probe:a28445e787 . > /tmp/623-api/logs/linux-image-build-a28445e787.log 2>&1
docker images --format '{{.Repository}}:{{.Tag}} {{.ID}} {{.Size}}' | grep '^api623-linux-probe:'
