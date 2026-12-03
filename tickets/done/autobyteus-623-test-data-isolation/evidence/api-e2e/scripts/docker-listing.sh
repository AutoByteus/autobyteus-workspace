#!/bin/bash
set -euo pipefail
# DEC-012: the required before/after listing (names and status only).
out=$1
{ echo "## $(date '+%Y-%m-%d %H:%M:%S %Z')"; echo "### docker ps -a"; docker ps -a --format '{{.Names}}\t{{.Image}}\t{{.Status}}'; echo "### docker volume ls"; docker volume ls --format '{{.Name}}'; echo "### docker images (api623 / 623 only)"; docker images --format '{{.Repository}}:{{.Tag}}\t{{.ID}}' | grep -E 'api623|623-linux' || echo "(none)"; } > "$out"
