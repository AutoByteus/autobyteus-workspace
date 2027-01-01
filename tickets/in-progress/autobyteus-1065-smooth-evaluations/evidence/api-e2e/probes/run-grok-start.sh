#!/bin/bash
# run-grok-start.sh <steps>   (from the ticket folder)
# Runs grok-start.mjs in a clean environment. Grok gets a throwaway HOME with only the path of the user's sign-in file.
set -u
here=$(cd "$(dirname "$0")" && pwd -P)
worktree=$(cd "$here/../../../../../.." && pwd -P)
scripts="$(dirname "$(dirname "$worktree")")/autobyteus-agents-worktrees/autobyteus-1065-smooth-evaluations/agents/agent-package-creator/skills/agent-package-evaluation/scripts"
node_dir=$(dirname "$(command -v node)")
real_grok=$(command -v grok || echo "$HOME/.grok/bin/grok")
version=$("$real_grok" --version 2>/dev/null | head -1)
scratch=$(cd "$(mktemp -d)" && pwd -P)
mkdir -p "$scratch/shim" "$scratch/home/.grok" "$scratch/tmp"
printf '#!/bin/sh\nexit 44\n' > "$scratch/shim/security"
printf '#!/bin/sh\nexit 1\n' > "$scratch/shim/open"
chmod 700 "$scratch/shim/security" "$scratch/shim/open"
env -i PATH="$scratch/shim:$HOME/.local/bin:$HOME/.grok/bin:$node_dir:/usr/bin:/bin:/usr/sbin:/sbin" HOME="$scratch/home" \
  GROK_AUTH_PATH="$HOME/.grok/auth.json" REAL_GROK="$real_grok" GROK_VERSION="$version" TMPDIR="$scratch/tmp" \
  node "$here/grok-start.mjs" "$worktree" "$scripts" "$1"
status=$?
rm -rf -- "$scratch"
exit $status
