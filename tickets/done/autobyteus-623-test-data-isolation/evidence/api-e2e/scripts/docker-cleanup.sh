#!/bin/bash
set -euo pipefail
# DEC-012 use 2: remove 623's own images by exact name (no --all, no filters, no prune).
for img in api623-linux-probe:a28445e787 api623-server:a28445e787 autobyteus-623-linux-probe:85c55fe2de; do
  docker rmi "$img"
done
