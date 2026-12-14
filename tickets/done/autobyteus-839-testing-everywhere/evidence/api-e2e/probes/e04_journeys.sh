#!/bin/bash
# E-04: what an engineer sees from the repository's normal test command after each kind of mistake, and after doing it
# right. usage: e04_journeys.sh <lr|pl|web>
S=/private/tmp/api839.6Qy2FV
C="$S/scripts/clean-env.sh"
r="$1"; R="$S/work/$r"; cd "$R" || exit 2
LOGS="$S/logs/e04-$r"; rm -rf "$LOGS"; mkdir -p "$LOGS"
PLTMP=/private/tmp/a839pl; mkdir -p "$PLTMP"
case "$r" in
  lr) ROOTDIR=tests; SRC=tests/chat/search-chat-service.test.ts; FROM='tests/chat/'; TO='tests/chats/'; NEST='tests/e2e/'; NEW=tests/newfeature; SUB=tests/start/deeper ;;
  pl) ROOTDIR=test; SRC=test/sources/lru.test.js; FROM='test/sources/'; TO='test/source/'; NEST='test/live/'; NEW=test/newfeature; SUB=test/sources/deeper ;;
  web) ROOTDIR=tests; SRC=tests/server/migrations/migrations.test.ts; FROM='tests/server/migrations/'; TO='tests/server/migration/'; NEST='tests/built/'; NEW=tests/server/newfeature; SUB=tests/server/migrations/deeper ;;
esac
[ -f "$SRC" ] || SRC=$(git ls-files "$FROM" | grep '\.test\.' | head -1)

normal() {
  case "$r" in
    lr) "$C" npm test -- --maxWorkers=2 ;;
    web) "$C" env -u DATABASE_URL yarn test --maxWorkers=2 ;;
    pl) env -i HOME="$HOME" PATH="/Users/normy/.local/bin:/usr/bin:/bin:/usr/sbin:/sbin" LANG=en_US.UTF-8 TMPDIR="$PLTMP" CHROME_BIN="$S/scripts/chrome-mock-keychain.sh" npm test ;;
  esac
}
write_test() { # <path>
  mkdir -p "$(dirname "$1")"
  if [ "$r" = pl ]; then printf "import test from 'node:test';\ntest('probe', () => {});\n" > "$1"
  else printf "import { it } from 'vitest'\nit('probe', () => {})\n" > "$1"; fi
}
ext=ts; [ "$r" = pl ] && ext=js
case_run() { # <number> <pass|fail> <label>
  normal > "$LOGS/$1.log" 2>&1; code=$?
  if [ "$2" = pass ]; then [ $code = 0 ] && v=ok || v=NOT; else [ $code != 0 ] && v=ok || v=NOT; fi
  echo "$v $1 [$3] expected to $2: exit $code"
  grep -E '^ +Tests +[0-9]|^ +Test Files +[0-9]|^ℹ (tests|pass|fail|skipped) ' "$LOGS/$1.log" | sed $'s/\x1b\\[[0-9;]*m//g' | tr -s ' ' | tr '\n' ';' | sed 's/^/      /'; echo
  grep -E 'TEST-CATALOG\.md: [0-9]+ problem|TEST-CATALOG\.md:[0-9]+: |: test file `' "$LOGS/$1.log" | sed $'s/\x1b\\[[0-9;]*m//g; s/^ *//' | sort -u | head -6 | sed 's/^/      /'
}
restore() { git reset -q --hard && git clean -fdq; }

restore
case_run 1 pass 'unchanged tree'
write_test "$ROOTDIR/stray.test.$ext"; case_run 2 fail "a new test at the layer root: $ROOTDIR/stray.test.$ext"; restore
/usr/bin/sed -i '' "s|^  - \`$FROM\`\$|  - \`$TO\`|" TEST-CATALOG.md; case_run 3 fail "catalog line $FROM changed to $TO"; restore
/usr/bin/awk -v add="  - \`$NEST\`" '{print} /^### `others`/{o=1} o && /^- Folders:/{print add; o=0}' TEST-CATALOG.md > TEST-CATALOG.tmp && mv TEST-CATALOG.tmp TEST-CATALOG.md
case_run 4 fail "nested line $NEST added under others"; restore
write_test "$NEW/new-feature.test.$ext"; case_run 5 fail "a new feature's test in $NEW/ with no group"
printf '\n### `newfeature`: A new feature\n- Proves: the probe\n- Needed when: the probe changes\n- Code: `TEST-CATALOG.md`\n- Folders:\n  - `%s/`\n' "$NEW" >> TEST-CATALOG.md
case_run 6 pass 'the same test after adding its group'; restore
git mv "$SRC" "$ROOTDIR/$(basename "$SRC")"; case_run 7 fail "git mv $SRC to the layer root"; restore
write_test "$SUB/deeper.test.$ext"; case_run 8 pass "a test in a sub-folder of a lined folder: $SUB/"; restore
case_run 9 pass 'restored tree'
echo "status after restore: $(git status --short | wc -l | tr -d ' ') changed path(s)"
