#!/bin/bash
# Guarded runner (autobyteus-725 Round C, implementation engineer): refuses above load 40; runs under env -i with an allowlist.
# usage: run.sh <log> [VAR=value ...] -- <command...>
log="$1"; shift
extra=()
while [ "$1" != "--" ]; do extra+=("$1"); shift; done; shift
load=$(sysctl -n vm.loadavg | awk '{print $2}')
if awk -v l="$load" 'BEGIN{exit !(l>40)}'; then echo "REFUSED: load $load > 40"; exit 99; fi
cd /Users/normy/autobyteus_org/autobyteus-worktrees/small-reds-725-round-c || exit 98
{ echo "# $(date '+%Y-%m-%d %H:%M:%S %Z') load $load tree $(git rev-parse --short HEAD)+worktree: ${extra[*]} $*"; env -i PATH="$PATH" HOME="$HOME" USER="$USER" LOGNAME="$LOGNAME" TMPDIR="$TMPDIR" "${extra[@]}" "$@" 2>&1; echo "# exit $? at $(date '+%H:%M:%S')"; } > "$log"
tail -3 "$log"
