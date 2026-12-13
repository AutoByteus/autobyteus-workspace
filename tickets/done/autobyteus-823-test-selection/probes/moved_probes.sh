#!/bin/bash
# Runs moved browser probes from their new folders (design step 8), one at a time, each under env -i with a
# temporary HOME, each writing its own evidence folder.
# Usage: moved_probes.sh <worktree> <evidence-dir> <name>...   names: notice-row-presentation agent-team-detail
#        diagram-zoom-viewer mobile-shell (mobile-shell builds the phone web app first; set CASES=<ids>)
set -u
root=$(cd "$1" && pwd); ev=$2; shift 2
mkdir -p "$ev"; ev=$(cd "$ev" && pwd)
cd "$root/autobyteus-web" || exit 2
clean_env() {
  env -i PATH="$PATH" HOME="$home" TMPDIR="${TMPDIR:-/tmp}" LANG=en_US.UTF-8 \
    COREPACK_HOME="$HOME/.cache/node/corepack" "$@"
}
for name in "$@"; do
  home=$(mktemp -d)
  out="$ev/$name"; log="$ev/$name.log"
  {
    echo "# $name at $(git rev-parse --short HEAD), $(date -u +%FT%TZ), load: $(uptime | sed 's/.*averages: //')"
    start=$(date +%s)
    case $name in
      mobile-shell)
        echo "## pnpm build:mobile-web"
        clean_env pnpm build:mobile-web 2>&1 | tail -n 15
        echo "## pnpm test:e2e:mobile-shell --cases=$CASES --output-dir=<evidence>/$name"
        clean_env pnpm test:e2e:mobile-shell --cases="$CASES" --output-dir="$out" 2>&1 ;;
      notice-row-presentation)
        clean_env pnpm "test:e2e:$name" --output-dir="$out" 2>&1 ;;
      *)
        clean_env pnpm "test:e2e:$name" --output-dir "$out" 2>&1 ;;
    esac
    code=$?
    echo "exit $code after $(( $(date +%s) - start )) s"
  } > "$log" 2>&1
  printf '%s\t%s\n' "$name" "$(tail -n 1 "$log")"
  rm -rf "$home"
done
