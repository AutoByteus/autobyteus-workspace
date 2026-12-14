set -u
K=autobyteus-application-devkit
git checkout -q -- $K/src
list() { grep -E "^\s*not ok [0-9]+ - " $1 | sed -E 's/^\s*not ok [0-9]+ - /   KILLED BY: /' | cut -c1-190; }
mut() { # id desc file old new runner(test|config)
  echo; echo "=== $1: $2"
  python3 /tmp/api103r9/probes/mutate.py $3 "$4" "$5" || { echo "   (not applied)"; return; }
  echo "   diff: $(git diff -U0 -- $K/src | grep -E '^[-+][^-+]' | tr '\n' ' ' | cut -c1-240)"
  if [ "$6" = test ]; then
    pnpm -C $K test > $TMPDIR/w.out 2>&1; echo "   devkit test script exit: $?"
  else
    pnpm -C $K build > $TMPDIR/wb.out 2>&1; echo "   devkit build exit: $?"
    ( cd $K && node --test tests/application-config-command.test.mjs > $TMPDIR/w.out 2>&1 ); echo "   application-config-command test exit: $?"
  fi
  echo "   result: $(grep -E '^# (tests|pass|fail)' $TMPDIR/w.out | tr '\n' ' ')"; list $TMPDIR/w.out
  if ! grep -q "^\s*not ok" $TMPDIR/w.out; then echo "   SURVIVED (no case failed)"; fi
  git checkout -q -- $K/src; rm -rf $K/.tmp-tests; echo "   reverted; tracked changes: $(git status --porcelain --untracked-files=no | wc -l)"
}
echo "(the server is already built by API-09b; the config-command file needs it)"
mut W1 "start.ts asks the resolver for mode 'dev' instead of 'start'" $K/src/commands/start.ts "mode: 'start'," "mode: 'dev'," test
mut W2 "the dev session asks the resolver for mode 'start' instead of 'dev'" $K/src/development/standalone-development-session.ts "{ projectRoot, state, mode: 'dev' }" "{ projectRoot, state, mode: 'start' }" test
mut W3 "config --dev asks for mode 'start' (the --dev flag is ignored by the resolver call)" $K/src/commands/config.ts "mode: dev ? 'dev' : 'start'," "mode: 'start'," config
echo; echo "=== restore: rebuild at HEAD"; git checkout -q -- $K/src; rm -rf $K/dist $K/.tmp-tests; pnpm -C $K build > $TMPDIR/wb.out 2>&1; echo "devkit build at HEAD exit $?"
echo "final: HEAD $(git rev-parse HEAD); tracked changes $(git status --porcelain --untracked-files=no | wc -l); .tmp-tests: $(test -e $K/.tmp-tests && echo PRESENT || echo absent)"
