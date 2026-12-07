#!/bin/bash
# API/E2E temporary: run a command under env -i with a resolved fresh HOME and the pnpm 10 wrapper first in PATH.
H=$(cd "$(mktemp -d /private/tmp/api732r3/h-XXXX)" && pwd -P)
env -i PATH="/private/tmp/api732r3/pnpm10bin:$PATH:/usr/sbin:/sbin" HOME="$H" USER="$USER" TMPDIR="$TMPDIR" PLAYWRIGHT_BROWSERS_PATH=/Users/normy/Library/Caches/ms-playwright CI=true "$@"
code=$?; rm -rf "$H"; exit $code
