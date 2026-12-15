export D
W=/home/autobyteus/workspace/.codex/worktrees/module-dependency-r11-node-visibility-settings
T=$W/tickets/in-progress/module-dependency-r11-node-visibility-settings
export W T
export PATH=/tmp/pnpmbin:/root/.local/bin:$PATH
iso() {
  env -i PATH="$PATH" HOME=$D/home TMPDIR=$D/temp COREPACK_HOME=/root/.cache/node/corepack COREPACK_ENABLE_NETWORK=0 NO_COLOR=1 \
    unshare --user --map-root-user --net -- sh -ec 'ip link set lo up; echo "Private net: loopback only"; exec "$@"' sh "$@"
}
run() {
  name=$1; shift
  log=$D/$name.log
  {
    echo "# $name | $(git -C ${CW:-$W} rev-parse --short=10 HEAD) | $(date -u +%Y-%m-%dT%H:%M:%SZ) | env -i, private network namespace (loopback only), synthetic keys, no real provider"
    echo "# cmd: $*"
  } > $log
  "$@" >> $log 2>&1
  rc=$?
  echo "# exit $rc" >> $log
  return $rc
}
commit() {
  git -c user.name="AutoByteus Implementation Engineer" -c user.email=implementation-engineer@autobyteus.local commit "$@"
}
