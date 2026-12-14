set -u
K=autobyteus-application-devkit; M=$K/src/engine/close-within-timeout.ts
PAT='closeWithinTimeout|never finishes closing is force-killed'
git checkout -q -- $K/src
run() { # label
  pnpm -C $K build > $TMPDIR/mb.out 2>&1; local b=$?
  if [ $b -ne 0 ]; then echo "   BUILD FAILED ($b): $(grep -m2 error $TMPDIR/mb.out | cut -c1-160)"; return; fi
  ( cd $K && node --import ./tests/helpers/raised-minimum.mjs --test --test-timeout=20000 --test-name-pattern "$PAT" tests/autobyteus-engine.test.mjs 2>&1 ) > $TMPDIR/mt.out
  echo "   result: $(grep -E '^# (tests|pass|fail)' $TMPDIR/mt.out | tr '\n' ' ')"
  grep -E "^not ok" $TMPDIR/mt.out | sed -E 's/^not ok [0-9]+ - /   KILLED BY: /' | cut -c1-170
  if ! grep -q "^not ok" $TMPDIR/mt.out && grep -q "^# fail 0" $TMPDIR/mt.out; then echo "   SURVIVED (no case failed)"; fi
}
mut() { # id desc old new
  echo; echo "=== $1: $2"
  python3 /tmp/api101r8/probes/mutate.py $M "$3" "$4" || { echo "   (not applied)"; return; }
  echo "   diff: $(git diff -U0 -- $M | grep -E '^[-+][^-+]' | tr '\n' ' ' | cut -c1-240)"
  run
  git checkout -q -- $K/src; echo "   reverted; tracked changes: $(git status --porcelain --untracked-files=no | wc -l)"
}
echo "=== control: unmutated, same command"; run
mut MUT-A "the timeout resolves instead of rejecting" "(_resolve, reject) => {
        timeout = setTimeout(
          () => reject(new ProcessShutdownTimeoutError(label, timeoutMs))," "(resolve, _reject) => {
        timeout = setTimeout(
          () => resolve(undefined as never),"
mut MUT-B "default budget 15000 -> 1500" "timeoutMs = 15_000," "timeoutMs = 1_500,"
mut MUT-C "message says 'finish' instead of 'close'" 'did not close within' 'did not finish within'
mut MUT-D "the timer never fires (no timeout at all)" "() => reject(new ProcessShutdownTimeoutError(label, timeoutMs)),
          timeoutMs," "() => undefined,
          timeoutMs,"
mut MUT-E "other close errors are swallowed" "      close()," "      close().catch(() => undefined),"
mut MUT-F "the timer is not cleared after a close" "if (timeout) clearTimeout(timeout);" "if (timeout && timeoutMs < 0) clearTimeout(timeout);"
mut MUT-G "error name left as Error" "this.name = 'ProcessShutdownTimeoutError';" "this.name = 'Error';"
mut MUT-H "message budget off by one" "new ProcessShutdownTimeoutError(label, timeoutMs)),
          timeoutMs," "new ProcessShutdownTimeoutError(label, timeoutMs + 1)),
          timeoutMs,"
echo; echo "=== restore: rebuild at HEAD and rerun the same command (control)"; git checkout -q -- $K/src; run
echo "final: HEAD $(git rev-parse HEAD); tracked changes $(git status --porcelain --untracked-files=no | wc -l)"
