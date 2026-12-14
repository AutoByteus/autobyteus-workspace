#!/bin/bash
# Runs a command with a clean environment and a temporary HOME; package caches and browsers are the machine's own.
S=/private/tmp/api839.6Qy2FV
exec env -i HOME="$S/tmp/home" PATH="/Users/normy/.local/bin:/Users/normy/.nvm/versions/node/v22.21.1/bin:/usr/bin:/bin:/usr/sbin:/sbin" \
  LANG=en_US.UTF-8 TMPDIR="$S/tmp" npm_config_cache=/Users/normy/.npm YARN_CACHE_FOLDER=/Users/normy/Library/Caches/Yarn \
  PLAYWRIGHT_BROWSERS_PATH=/Users/normy/Library/Caches/ms-playwright NUXT_TELEMETRY_DISABLED=1 "$@"
