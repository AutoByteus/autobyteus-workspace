# delivery harness for autobyteus-737: a clean allowlisted environment, one command at a time
W=/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-737-extension-names
L=<scratch>/logs
E() { env -i PATH="$PATH:/usr/sbin:/sbin" HOME="$(cd "$(mktemp -d)" && pwd -P)" USER="$USER" LOGNAME="$USER" TMPDIR="$(cd "$TMPDIR" && pwd -P)/" LANG=en_US.UTF-8 "$@"; }
run() { local name=$1; local dir=$2; shift 2; ( cd "$dir"; "$@" ) > "$L/$name.log" 2>&1; local rc=$?; sed -i '' 's/\x1b\[[0-9;]*m//g' "$L/$name.log"; echo "$name exit $rc $(grep -a -E '^ *(Test Files|Tests) ' "$L/$name.log" | tr -s ' ' | tr '\n' ' ')"; }
