#!/bin/bash
# Fresh-start typecheck gate (TESTING.md "Fresh-start build", design step 9): a fresh clone of the commit,
# `pnpm install --frozen-lockfile` alone, then the web and server typechecks, under env -i with a temporary HOME.
# Usage: fresh_clone_typecheck.sh <worktree> <commit> <clone-dir> <evidence-file>
set -u
src=$(cd "$1" && pwd); commit=$2; dir=$3; out=$4
[ -e "$dir" ] && { echo "$dir exists; refusing" >&2; exit 2; }
home=$(mktemp -d /tmp/ab823-fresh-home.XXXXXX)
E=(env -i PATH="$PATH" HOME="$home" TMPDIR="${TMPDIR:-/tmp}" LANG=en_US.UTF-8 COREPACK_HOME="$HOME/.cache/node/corepack")
step() { # step <title> <dir> <command...>
  local title=$1 d=$2; shift 2
  echo "## $title: (cd $d && $*)"; local t0; t0=$(date +%s)
  (cd "$dir/$d" && "${E[@]}" "$@") > "$out.$title.log" 2>&1
  local rc=$?
  tail -n 8 "$out.$title.log"; echo "exit $rc after $(( $(date +%s) - t0 )) s"
}
{
  echo "# fresh_clone_typecheck.sh $commit, $(date -u +%FT%TZ), load: $(uptime | sed 's/.*averages: //')"
  git clone -q --no-local "$src" "$dir" && git -C "$dir" checkout -q --detach "$commit"
  echo "clone at $(git -C "$dir" rev-parse --short HEAD); untracked dist folders: $(cd "$dir" && ls -d */dist 2>/dev/null | wc -l | tr -d ' ')"
  step install . pnpm install --frozen-lockfile
  step web-typecheck autobyteus-web pnpm typecheck
  step server-typecheck autobyteus-server-ts pnpm typecheck
} > "$out" 2>&1
rm -rf "$home"
cat "$out"
