#!/bin/bash
set -euo pipefail
# DEC-736-04: the before/after listing (names, images, status; volumes; networks).
out=$1
{ echo "## $(date '+%Y-%m-%d %H:%M:%S %Z')"; echo "### docker ps -a"; docker ps -a --format '{{.Names}}\t{{.Image}}\t{{.Status}}'
  echo "### docker volume ls"; docker volume ls --format '{{.Name}}'; echo "### docker network ls"; docker network ls --format '{{.Name}}'; } > "$out"
