#!/bin/bash
# API/E2E temporary: env -i with the desktop session's own HOME (kept until the instance stops).
env -i PATH="/private/tmp/api732r3/pnpm10bin:$PATH:/usr/sbin:/sbin" HOME="/private/tmp/api732r3/home-desk" USER="$USER" TMPDIR="$TMPDIR" PLAYWRIGHT_BROWSERS_PATH=/Users/normy/Library/Caches/ms-playwright "$@"
