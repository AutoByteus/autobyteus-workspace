set -eu -o pipefail
export PATH=/tmp/pnpmbin:/root/.local/bin:$PATH
W=/home/autobyteus/workspace/.codex/worktrees/module-dependency-r5-trace-types
T=tickets/in-progress/module-dependency-r5-trace-types
E="$W/$T/evidence"
B=a3492e07f06088b07ef7995d60f57806c3dcda52
loadcheck(){ uptime; ps -eo comm,%cpu --sort=-%cpu | head -6; }
iso(){ env -i PATH="$PATH" HOME="$D/home" TMPDIR="$D/temp" COREPACK_HOME=/root/.cache/node/corepack COREPACK_ENABLE_NETWORK=0 NO_COLOR=1 NUXT_TELEMETRY_DISABLED=1 unshare --user --map-root-user --net -- sh -ec 'ip link set lo up; echo "Private net: $(ip -br link show up)"; exec "$@"' sh "$@"; }
run(){ local name=$1 rc=0; shift; echo "$name: $*"; {
echo "# $name | $(git -C "${CW:-$W}" rev-parse --short=10 HEAD) | $(date -u +%FT%TZ) | Linux $(uname -m), Node $(node -v), pnpm 10.28.2"
echo "# $*"
"$@" || rc=$?
echo "# exit $rc"
} > "$D/$name.log" 2>&1
tail -8 "$D/$name.log" | cut -c1-250
return $rc
}
commit(){ git -c user.name="AutoByteus Implementation Engineer" -c user.email=implementation-engineer@autobyteus.local commit "$@"; }
