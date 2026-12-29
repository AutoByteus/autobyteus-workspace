#!/bin/bash
# check.sh <log name> <dir relative to the worktree> <command...>: runs one check in a clean environment and keeps its log.
# Extra variables for the check: EXTRA_ENV="A=1 B=2". The temporary HOME is removed afterwards.
W="$(cd "$(dirname "$0")/../../../.." && pwd -P)"; E="$W/tickets/in-progress/autobyteus-827-test-follow-ups/evidence"
name="$1"; dir="$2"; shift 2
H="$(cd "$(mktemp -d)" && pwd -P)"; log="$E/$name.log"
{ echo "Check: $name"; echo "Command: (cd $dir) ${EXTRA_ENV:-} $*"; echo "Commit: $(git -C "$W" rev-parse --short=10 HEAD)"; echo "Node: $(node -v)  Load: $(uptime | sed 's/.*averages*: //')"; date; } > "$log"
cd "$W/$dir" && env -i PATH="$PATH" HOME="$H" TMPDIR="${TMPDIR:-/tmp}" LANG=en_US.UTF-8 $EXTRA_ENV "$@" >> "$log" 2>&1
code=$?; echo "exit $code" >> "$log"; date >> "$log"; rm -rf -- "$H"; echo "$name exit $code"; exit $code
