#!/bin/bash
set -eu
R=/private/tmp/a801
W=/private/tmp/a801w
S=$W/autobyteus-server-ts
E=/Users/normy/autobyteus_org/api-e2e-reports/autobyteus-801-computer-engine-live
H=$R/helper
cd "$W"
progress(){ echo "- $(date -u +%T) $*; $(uptime)" | tee -a "$E/api-e2e-test-progress.md"; }
run(){
 name=$1;file=$2;shift 2
 out=$R/ev/$name
 mkdir -p "$out" "$R/home-$name"
 progress "$name Started"
 rc=0
 env -i PATH="$PATH" USER="$USER" LOGNAME="$LOGNAME" HOME="$R/home-$name" TMPDIR="$R/testtmp" NO_COLOR=1 "$@" pnpm -C autobyteus-server-ts exec vitest run tests/e2e/computers/$file.e2e.test.ts --no-watch --maxWorkers=1 --reporter=verbose > "$out/run.log" 2>&1 || rc=$?
 progress "$name Completed exit=$rc $(grep -E 'Tests +[0-9]' "$out/run.log"|tail -1)"
 test "$rc" = 0 || tail -16 "$out/run.log"
}
stop(){
 if [ -n "${pid:-}" ]; then
 kill -TERM "$pid" || true
 wait "$pid" || true
 pid=
 fi
}
mkdir -p $R/testtmp $S/tests/.tmp
if test "${1:-}" != standalone; then
if pgrep -x limactl >/dev/null; then echo 'unattributed lima';exit 1;fi
progress "Start disposable helper with test-only roots"
trap stop EXIT
env -i HOME=$R/home USER="$USER" LOGNAME="$LOGNAME" PATH="$PATH" TMPDIR=$R/tmp AUTOBYTEUS_COMPUTER_ENGINE_DOWNLOADS=$R/pins node "$S/tests/e2e/computers/helpers/test-engine-host.mjs" --package $R/pkg --dir $H/d --short-dir $H/v --share-rw $S/tests/.tmp --share-rw $R/testtmp --remove >$R/logs/helper.log 2>&1 &
pid=$!
echo "$pid" > $R/helper.pid
for ((i=0;i<240;i++)); do
 if grep -q 'running; SIGINT' $R/logs/helper.log; then break; fi
 kill -0 "$pid" || { tail -5 $R/logs/helper.log; exit 1; }
 sleep 1
done
D=$H/d/docker/docker
socket=unix://$H/v/c/sock/docker.sock
grep -qx "COMPUTER_LIVE_E2E_DOCKER_HOST=$socket" $R/logs/helper.log
grep -qx "COMPUTER_LIVE_E2E_DOCKER_COMMAND=$D" $R/logs/helper.log
test -S $H/v/c/sock/docker.sock
IMG=autobyteus/chrome-vnc@sha256:665ba198007c7d93d33e2ba61918413f7abf10a611bfcb78aef0a96b7ee66247
docker801(){ env -i PATH="$PATH" HOME=$R/home DOCKER_HOST="$socket" DOCKER_CONFIG=$H/d/docker-config "$D" "$@"; }
progress "Start image setup"
docker801 pull -q "$IMG"
shared(){
 out=$R/ev/$1
 run "$1" "$2" RUN_COMPUTER_LIVE_E2E=1 COMPUTER_LIVE_E2E_DOCKER_HOST="$socket" COMPUTER_LIVE_E2E_DOCKER_COMMAND="$D" COMPUTER_LIVE_E2E_DOCKER_CONFIG=$H/d/docker-config PLAIN_COMPUTER_LIVE_E2E_IMAGE="$IMG" PLAIN_COMPUTER_LIVE_E2E_EVIDENCE_DIR="$out" SANDBOXES_MIGRATION_LIVE_E2E_IMAGE="$IMG" SANDBOXES_MIGRATION_LIVE_E2E_EVIDENCE_DIR="$out" REMOVE_DOCKER_DESKTOP_COMPUTERS_LIVE_E2E_IMAGE="$IMG" REMOVE_DOCKER_DESKTOP_COMPUTERS_LIVE_E2E_EVIDENCE_DIR="$out" COMPUTER_DESKTOP_LIVE_E2E_IMAGE="$IMG" COMPUTER_DESKTOP_LIVE_E2E_EVIDENCE_DIR="$out" ANTIGRAVITY_CLI_COMMAND=$S/tests/fixtures/agy-failure-cli.mjs
 docker801 ps -a --filter label=autobyteus.computer --format '{{.Names}}' >"$out/remaining.txt"
 test ! -s "$out/remaining.txt"
}
shared PLC plain-computer-live
shared MIG sandboxes-migration-live
shared RDC remove-docker-desktop-computers-live
progress "Build two test tags from v1.5.17 in test engine"
env -i HOME=$R/home USER="$USER" LOGNAME="$LOGNAME" PATH="$PATH" TMPDIR=$R/tmp bash $R/scripts/images.sh >$R/logs/images.log 2>&1 || tail -10 $R/logs/images.log
shared DSK computer-desktop-live
docker801 ps -a --format '{{.Names}}' |tee $R/ev/remaining.txt
stop
progress "Helper stopped"
fi
test -s $R/node-images.tar
if pgrep -x limactl >/dev/null; then echo 'unexpected lima';exit 1;fi
own(){
 run "$1" "$2" RUN_COMPUTER_ENGINE_LIVE_E2E=1 RUN_COMPUTER_ENGINE_RELAY_LIVE_E2E=1 COMPUTER_ENGINE_LIVE_E2E_PACKAGE=$R/pkg COMPUTER_ENGINE_LIVE_E2E_DOWNLOADS=$R/pins COMPUTER_ENGINE_LIVE_E2E_NODE_IMAGES=$R/node-images.tar COMPUTER_ENGINE_LIVE_E2E_NODE_IMAGE_1=ab801/autobyteus-server:1.5.17-skl1 COMPUTER_ENGINE_LIVE_E2E_NODE_IMAGE_2=ab801/autobyteus-server:1.5.17-skl2 COMPUTER_ENGINE_LIVE_E2E_EVIDENCE_DIR=$R/ev/$1
 if pgrep -x limactl >/dev/null; then echo 'unexpected lima';exit 1;fi
}
own RLY computer-engine-relay-keyless-live
progress "Fetch older pins"
bash $R/scripts/old.sh $R/older >$R/logs/older.log
test "$(grep -c ^GOT $R/logs/older.log)" = 4
cp $R/older/* $R/pins/
own SKL computer-engine-shared-kept-live
progress 'Done'
