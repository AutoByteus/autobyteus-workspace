#!/bin/bash
# The isolated-app CLI of the candidate, under an empty environment and a scratch HOME.
cd /private/tmp/dlv928 && exec env -i PATH="/usr/bin:/bin:/usr/sbin:/sbin:<home>/.local/bin" HOME=/private/tmp/dlv928/home USER="$USER" LOGNAME="$LOGNAME" TMPDIR=/private/tmp/dlv928/tmp LANG=en_US.UTF-8 node <release-worktree>/autobyteus-web/scripts/isolated-app/cli.mjs "$@"
