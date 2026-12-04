#!/usr/bin/env bash
# Starts session.sh as the transient user unit ab22-api-session (a contributor's terminal context), with a throwaway HOME,
# a PATH that holds node/pnpm and codex only (no agy, grok or claude: Antigravity is never probed on the host), an empty
# CODEX_HOME (Codex signed out) and its own TMPDIR/XDG_RUNTIME_DIR. Usage: start-session.sh <repo> <extract-dir>
set -eu
S=/home/ryan-ai/hdd_drive/ab22-api-scratch; repo="$1"; dir="$2"
rm -rf "$S/inst/state"; mkdir -p "$S/inst/state"
systemd-run --user --unit ab22-api-session --collect --quiet \
  --setenv=HOME="$S/inst/home" \
  --setenv=PATH="$S/inst/bin:/tmp/ab22-bin:/home/ryan-ai/.nvm/versions/node/v22.23.2/bin:/usr/local/bin:/usr/bin:/bin" \
  --setenv=CODEX_HOME="$S/inst/codex-home" --setenv=TMPDIR="$S/inst/tmp" --setenv=XDG_RUNTIME_DIR="$S/inst/runtime" \
  --setenv=LANG=C.UTF-8 --setenv=SHELL=/bin/bash \
  --setenv=COREPACK_HOME=/home/ryan-ai/.cache/node/corepack --setenv=COREPACK_ENABLE_DOWNLOAD_PROMPT=0 \
  /bin/bash "$S/probe/ui/session.sh" "$repo" "$dir" "$S/inst/state" 47 5947
for i in $(seq 1 180); do [[ -e "$S/inst/state/ready" ]] && break; sleep 1; done
cat "$S/inst/state/session.log"
