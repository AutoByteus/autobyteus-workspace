set -u
K=autobyteus-application-devkit; F=$K/src/development/standalone-development-session.ts
back() { git checkout -q -- $K/src; rm -rf $K/dist; pnpm -C $K build > /dev/null 2>&1; echo "reverted and rebuilt at HEAD $(git rev-parse HEAD); tracked changes: $(git status --porcelain --untracked-files=no | wc -l)"; }
trap back EXIT
python3 /tmp/api103r9/probes/mutate.py $F "{ projectRoot, state, mode: 'dev' }" "{ projectRoot, state, mode: 'start' }" || exit 3
echo "mutant W2 diff: $(git diff -U0 -- $K/src | grep -E '^[-+][^-+]' | tr '\n' ' ')"
rm -rf $K/dist; pnpm -C $K build > $TMPDIR/w2b.out 2>&1; echo "devkit build with W2 exit $?"
S=$TMPDIR/starter-real/sample-app
echo "--- the dev journey with the W2 mutant:"
node /tmp/api103r9/probes/real-journeys.mjs $PWD $S dev 47461 $TMPDIR/journey-w2-dev | tee $TMPDIR/journeys-w2.jsonl
