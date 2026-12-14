#!/usr/bin/env bash
# Round 7 (autobyteus-100): the new `initialsFor` parity block can fail. Four one-line mutations of the moved function,
# one at a time: apply, run the spec, record the failing cases, revert with `git checkout -- <file>`, assert the tracked
# tree is clean again. Not part of the product diff.
# Needs (exported): D = scratch dir with `lib` (defines `iso` and `run NAME cmd...`), W = the worktree.
# usage: D=/tmp/98r7-imp-XXXX W=<worktree> bash imp-mutations.sh
set -u
source "$D/lib"
cd "$W"
FILE=autobyteus-web/utils/chat/chatComposerMenus.ts
SPEC=components/chat/__tests__/composer/chatComposerMenus.spec.ts

mutate() { # mutate ID OLD NEW EXPECT_REGEX
  local id=$1 old=$2 new=$3 expect=$4
  git diff --quiet -- . ':!tickets' || { echo "tracked tree not clean before $id"; return 1; }
  OLD="$old" NEW="$new" FILE="$FILE" python3 - <<'PY'
import os
p, old, new = os.environ['FILE'], os.environ['OLD'], os.environ['NEW']
s = open(p).read()
assert s.count(old) == 1, (p, old, s.count(old))
open(p, 'w').write(s.replace(old, new))
PY
  git diff -U0 -- "$FILE" > "$D/IMP-09-$id.diff"
  run "IMP-09-$id" iso pnpm -C autobyteus-web test:nuxt "$SPEC" --run --maxWorkers=2 --reporter=verbose
  local rc; rc=$(tail -1 "$D/IMP-09-$id.log" | sed 's/# exit //')
  git checkout -- "$FILE"
  if git diff --quiet -- . ':!tickets'; then echo "$id reverted: tracked tree clean"; else echo "$id NOT reverted"; return 1; fi
  { echo "# mutation diff:"; sed 's/^/#   /' "$D/IMP-09-$id.diff"; echo "# reverted: tracked tree clean (git diff --quiet)"; } >> "$D/IMP-09-$id.log"
  if [ "$rc" != 0 ] && grep -Eq "Tests +[0-9]+ failed" "$D/IMP-09-$id.log" && grep -Eq "$expect" "$D/IMP-09-$id.log"; then
    echo "$id KILLED (exit $rc; expected failing case matched: $expect)"
  else
    echo "$id SURVIVED or wrong failure (exit $rc)"; return 1
  fi
}

mutate m1-three-initials ".slice(0, 2)" ".slice(0, 3)" "initialsFor > more than two words give the first two"
mutate m2-fallback-text "|| 'AI'" "|| 'XX'" "initialsFor > an empty name gives AI"
mutate m3-no-upper-case "part[0]?.toUpperCase()" "part[0]" "initialsFor > a lower-case name is upper-cased"
mutate m4-no-blank-filter ".filter(Boolean)" "" "initialsFor > extra whitespace is ignored"
