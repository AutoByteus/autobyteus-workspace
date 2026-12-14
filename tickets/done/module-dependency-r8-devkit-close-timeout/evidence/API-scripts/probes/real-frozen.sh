set -u
BASE=0de9c32a7c04ade59cd30a387ae02a91406ffc99; HEADSHA=62483d16e6d972849215e1e9ce6f0de3f208a626
K=autobyteus-application-devkit; R=$PWD; D=/tmp/api101r8/probes
back() { rm -rf $K/dist; git checkout -q --detach $HEADSHA; pnpm -C $K build > /dev/null 2>&1; echo "returned to $(git rev-parse HEAD), dist rebuilt at HEAD; tracked changes: $(git status --porcelain --untracked-files=no | wc -l)"; }
trap back EXIT
sweep() { # label
  local label=$1 i=0
  for combo in "SIGINT group" "SIGTERM single"; do
    set -- $combo; i=$((i+1))
    rm -rf $TMPDIR/data-$label-$i
    node $D/real-engine-driver.mjs $R $TMPDIR/starter-real/sample-app $1 $2 $((47340+i)) $TMPDIR/data-$label-$i freeze | tee -a $TMPDIR/real-$label.jsonl
  done
}
rm -f $TMPDIR/real-head.jsonl $TMPDIR/real-base.jsonl
echo "=== at HEAD $(git rev-parse HEAD): the starter application on the repository server, the engine process frozen with SIGSTOP, then a real signal to the devkit"
sweep head
rm -rf $K/dist; git checkout -q --detach $BASE; pnpm -C $K build > /dev/null 2>&1
echo; echo "=== at the base $(git rev-parse HEAD) (devkit rebuilt from the base; the server build is shared, no server file differs)"
sweep base
echo; echo "=== comparison of the stable fields (ready, enginePids, httpStatus, exitCode, exitSignal, stoppedInMs, forceStopLine, applicationProcessTimeoutLine, enginePidsStillAlive, sandboxProcessesLeft)"
f() { node -e "for (const l of require('fs').readFileSync('$1','utf8').split('\n').filter(Boolean)) { const r=JSON.parse(l); const {ready,enginePids,httpStatus,exitCode,exitSignal,stoppedInMs,forceStopLine,applicationProcessTimeoutLine,enginePidsStillAlive,sandboxProcessesLeft,signal,mode,frozenEnginePid}=r; console.log(JSON.stringify({signal,mode,ready,enginePids,httpStatus,exitCode,exitSignal,stoppedInMs,forceStopLine,applicationProcessTimeoutLine,enginePidsStillAlive,sandboxProcessesLeft,frozenEnginePid})); }"; }
diff <(f $TMPDIR/real-head.jsonl) <(f $TMPDIR/real-base.jsonl) && echo "IDENTICAL stable fields at HEAD and base"
