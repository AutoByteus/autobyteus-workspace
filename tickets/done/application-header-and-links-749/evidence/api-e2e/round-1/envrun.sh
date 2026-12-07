#!/bin/bash
# Runs a command under a clean environment: PATH (pnpm 10 wrapper first), a resolved scratch HOME, TMPDIR, USER.
exec env -i PATH="/private/tmp/api749/pnpm10bin:$(dirname "$(which node)"):/Users/normy/.hermes/node/bin:/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin:/opt/homebrew/bin" HOME=/private/tmp/api749/home TMPDIR="$TMPDIR" USER="$USER" LANG=en_US.UTF-8 CI=true PLAYWRIGHT_BROWSERS_PATH=/Users/normy/Library/Caches/ms-playwright "$@"
