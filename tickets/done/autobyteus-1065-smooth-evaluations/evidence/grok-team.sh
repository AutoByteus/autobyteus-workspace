#!/bin/bash
# usage: grok-team.sh <superrepo worktree> <skill scripts folder>
# Runs grok-team.mjs under a throwaway HOME that has only the sign-in file's path; no keychain, no browser.
set -u
worktree=$1; scripts=$2
here=$(cd "$(dirname "$0")" && pwd -P)
scratch=$(cd "$(mktemp -d)" && pwd -P)
trap 'rm -rf -- "$scratch"' EXIT
mkdir -p "$scratch/shim" "$scratch/home/.grok"
printf '#!/bin/sh\nexit 44\n' > "$scratch/shim/security"
printf '#!/bin/sh\nexit 1\n' > "$scratch/shim/open"
chmod 700 "$scratch/shim/security" "$scratch/shim/open"
env PATH="$scratch/shim:$PATH" HOME="$scratch/home" GROK_AUTH_PATH="$HOME/.grok/auth.json" \
  node "$here/grok-team.mjs" "$worktree" "$scripts"
