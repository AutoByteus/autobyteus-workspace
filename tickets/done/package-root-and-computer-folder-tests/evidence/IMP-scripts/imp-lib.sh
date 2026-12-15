set -eu -o pipefail
export PATH=/tmp/pnpmbin:/root/.local/bin:$PATH
W=/home/autobyteus/workspace/.codex/worktrees/package-root-and-computer-folder-tests
T=tickets/in-progress/package-root-and-computer-folder-tests
E="$W/$T/evidence"
B=6e92767800
S=autobyteus-server-ts
iso(){ env -i PATH="$PATH" HOME="$D/home" TMPDIR="$D/temp" COREPACK_HOME=/root/.cache/node/corepack COREPACK_ENABLE_NETWORK=0 NO_COLOR=1 NUXT_TELEMETRY_DISABLED=1 unshare --user --map-root-user --net -- sh -ec 'ip link set lo up; echo "Private net: loopback only"; exec "$@"' sh "$@"; }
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
