#!/bin/bash
# usage: grok-probe.sh <superrepo worktree> <acp record file>
# Runs the ticket's Grok probe under a throwaway HOME that has only the sign-in file's path; no keychain, no browser.
set -u
worktree=$1; record=$2
scratch=$(cd "$(mktemp -d)" && pwd -P)
trap 'rm -rf -- "$scratch"' EXIT
mkdir -p "$scratch/shim" "$scratch/home/.grok"
printf '#!/bin/sh\nexit 44\n' > "$scratch/shim/security"
printf '#!/bin/sh\nexit 1\n' > "$scratch/shim/open"
chmod 700 "$scratch/shim/security" "$scratch/shim/open"
rm -f "$record"
env PATH="$scratch/shim:$PATH" HOME="$scratch/home" GROK_AUTH_PATH="$HOME/.grok/auth.json" \
  REAL_GROK="$HOME/.grok/bin/grok" ACP_RECORD="$record" \
  node "$worktree/tickets/in-progress/autobyteus-1065-smooth-evaluations/evidence/api-e2e/probes/grok-tool-updates.mjs" "$worktree"
