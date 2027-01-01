#!/bin/bash
# run-runtime.sh <label> <runtime> <model pattern> <steps>   (from the ticket folder)
# Runs runtime-join.mjs in a clean environment. Codex, Antigravity and Grok get a throwaway HOME with only their own
# sign-in (a link, a copy, or the path of the sign-in file); Claude needs the real HOME, USER and LOGNAME.
set -u
label=$1; runtime=$2; pattern=$3; steps=$4
here=$(cd "$(dirname "$0")" && pwd -P)
worktree=$(cd "$here/../../../../../.." && pwd -P)
scripts="$(dirname "$(dirname "$worktree")")/autobyteus-agents-worktrees/autobyteus-1065-smooth-evaluations/agents/agent-package-creator/skills/agent-package-evaluation/scripts"
node_dir=$(dirname "$(command -v node)")
base_path="$HOME/.local/bin:$HOME/.grok/bin:$node_dir:/usr/bin:/bin:/usr/sbin:/sbin"
scratch=$(cd "$(mktemp -d)" && pwd -P)
mkdir -p "$scratch/shim" "$scratch/home" "$scratch/tmp"
# No keychain question and no browser from a CLI that runs under a throwaway home.
printf '#!/bin/sh\nexit 44\n' > "$scratch/shim/security"
printf '#!/bin/sh\nexit 1\n' > "$scratch/shim/open"
chmod 700 "$scratch/shim/security" "$scratch/shim/open"
isolated_home="$scratch/home"
case "$runtime" in
  claude_agent_sdk)
    env -i PATH="$base_path" HOME="$HOME" USER="$USER" LOGNAME="$LOGNAME" TMPDIR="$TMPDIR" \
      node "$here/runtime-join.mjs" "$worktree" "$scripts" "$runtime" "$pattern" "$steps"; status=$? ;;
  codex_app_server)
    mkdir -p "$isolated_home/.codex"
    ln -s "$HOME/.codex/auth.json" "$isolated_home/.codex/auth.json"
    printf 'model_reasoning_effort = "medium"\n' > "$isolated_home/.codex/config.toml"
    env -i PATH="$scratch/shim:$base_path" HOME="$isolated_home" CODEX_HOME="$isolated_home/.codex" TMPDIR="$scratch/tmp" \
      node "$here/runtime-join.mjs" "$worktree" "$scripts" "$runtime" "$pattern" "$steps"; status=$? ;;
  antigravity_cli)
    mkdir -p "$isolated_home/.gemini/antigravity-cli"
    chmod 700 "$isolated_home/.gemini" "$isolated_home/.gemini/antigravity-cli"
    cp "$HOME/.gemini/antigravity-cli/antigravity-oauth-token" "$isolated_home/.gemini/antigravity-cli/" || exit 2
    chmod 600 "$isolated_home/.gemini/antigravity-cli/antigravity-oauth-token"
    env -i PATH="$scratch/shim:$base_path" HOME="$isolated_home" TMPDIR="$scratch/tmp" \
      node "$here/runtime-join.mjs" "$worktree" "$scripts" "$runtime" "$pattern" "$steps"; status=$? ;;
  grok_build)
    mkdir -p "$isolated_home/.grok"
    env -i PATH="$scratch/shim:$base_path" HOME="$isolated_home" GROK_AUTH_PATH="$HOME/.grok/auth.json" TMPDIR="$scratch/tmp" \
      node "$here/runtime-join.mjs" "$worktree" "$scripts" "$runtime" "$pattern" "$steps"; status=$? ;;
  *) echo "unknown runtime"; status=2 ;;
esac
rm -rf -- "$scratch"
echo "$label exit $status"
exit $status
