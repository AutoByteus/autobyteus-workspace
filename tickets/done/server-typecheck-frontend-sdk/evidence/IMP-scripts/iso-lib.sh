set -eu -o pipefail
export PATH=/tmp/pnpmbin:/root/.local/bin:$PATH
T=tickets/in-progress/server-typecheck-frontend-sdk
W=${W:-$PWD}; E="$W/$T/evidence"; H=$(git -C "$W" rev-parse --short=10 HEAD); B=b8485fcf1bd67ed3160addd48419ec5e629d9bc2
SDK=autobyteus-application-frontend-sdk
TSC=autobyteus-server-ts/tsconfig.tests.json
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
