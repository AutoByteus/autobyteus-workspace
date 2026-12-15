set -u
# API-08a: what start PATH does every store the harness opens get? A temporary recording expression wraps the startPath line (the value is returned unchanged); the log lists, for every store, each folder and what it holds at that moment.
DIR=autobyteus-server-ts/tests/unit/runtime-management/agent-runtime-installs
FX=$DIR/node-installs-fixtures.ts
T=tests/unit/runtime-management/agent-runtime-installs
FILES="$T/agent-runtime-node-installs.test.ts $T/node-installs-files.test.ts"
git checkout -q -- autobyteus-server-ts
REC='startPath: ((p: string) => { const rows = p.split(path.delimiter).map((f) => { let names: string[] = []; try { names = fs.readdirSync(f); } catch { names = ["<unreadable>"]; } return { folder: f, count: names.length, runtimes: names.filter((n) => ["codex", "claude", "grok", "dsh", "agy"].includes(n)) }; }); fs.appendFileSync(process.env.NODE_STARTPATH_LOG!, JSON.stringify({ tmp: os.tmpdir(), rows }) + "\n"); return p; })(PATHEXPR),'
record() { # label pathexpr
  local log=$TMPDIR/startpath-$1.jsonl; rm -f $log
  local rec=${REC/PATHEXPR/$2}
  python3 /tmp/api108r13/probes/mutate.py $FX 'startPath: [imageBin, systemBin].join(path.delimiter),' "$rec" >/dev/null || return
  echo "--- $1: recording expression wraps the harness; the value it returns: $2"; git diff -U0 -- $FX | grep -a -E '^[-+][^-+]' | cut -c1-160 | sed 's/^/    /'
  NODE_STARTPATH_LOG=$log pnpm -C autobyteus-server-ts exec vitest run $FILES --no-watch --reporter=verbose > $TMPDIR/rec-$1.out 2>&1; echo "    vitest exit $?; $(grep -a -E '^\s*(Test Files|Tests)\s' $TMPDIR/rec-$1.out | sed -E 's/^\s+//' | tr '\n' ' ')"
  git checkout -q -- autobyteus-server-ts; echo "    reverted; tracked changes: $(git status --porcelain --untracked-files=no | wc -l)"
  python3 -I /tmp/api108r13/probes/classify.py $log
}
echo "=== HEAD harness (the value is [imageBin, systemBin].join)"; record head '[imageBin, systemBin].join(path.delimiter)'
echo; echo "=== control: the BASE harness value ([imageBin, '/usr/bin', '/bin'].join) with the same recording"; record base-control '[imageBin, "/usr/bin", "/bin"].join(path.delimiter)'
echo; echo "final: HEAD $(git rev-parse HEAD); tracked changes $(git status --porcelain --untracked-files=no | wc -l)"
