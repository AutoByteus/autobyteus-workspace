#!/bin/bash
# E-02: the files each layer command selects, against the test files in git. Lists only; runs no test.
S=/private/tmp/api839.6Qy2FV
C="$S/scripts/clean-env.sh"
OUT="$S/logs/e02"; mkdir -p "$OUT"
files() { git -C "$1" ls-files | grep -E '\.(test|spec)\.(js|jsx|ts|tsx|mjs|mts)$' | grep -vE '(^|/)(tickets|node_modules|dist|release)/' | sort; }
rel() { sed "s|^.*/work/[a-z]*/||" | sed '/^$/d' | sort; }

echo "== Lead Radar"
files "$S/work/lr" > "$OUT/lr.git"
(cd "$S/work/lr" && "$C" npx vitest list --filesOnly) | rel > "$OUT/lr.npmtest"
echo "git test files: $(wc -l < "$OUT/lr.git"); selected by npm test: $(wc -l < "$OUT/lr.npmtest"); difference:"; diff "$OUT/lr.git" "$OUT/lr.npmtest" && echo "  none"
for g in deletion database page real-node; do
  echo "  npx vitest list tests/e2e/$g/:"; (cd "$S/work/lr" && RUN=1 "$C" npx vitest list --filesOnly "tests/e2e/$g/") | rel | sed 's/^/    /'
done

echo "== Website"
files "$S/work/web" > "$OUT/web.git"
(cd "$S/work/web" && "$C" npx vitest list --filesOnly) | rel > "$OUT/web.unit"
(cd "$S/work/web" && "$C" npx vitest list --filesOnly --config vitest.built.config.ts) | rel > "$OUT/web.built"
(cd "$S/work/web" && "$C" npx vitest list --filesOnly --config vitest.browser.config.ts) | rel > "$OUT/web.browser"
echo "git: $(wc -l < "$OUT/web.git"); unit: $(wc -l < "$OUT/web.unit"); built: $(wc -l < "$OUT/web.built"); browser: $(wc -l < "$OUT/web.browser")"
echo "selected twice:"; sort "$OUT/web.unit" "$OUT/web.built" "$OUT/web.browser" | uniq -d | sed 's/^/  /'
echo "difference between git and the three layers together:"; sort -u "$OUT/web.unit" "$OUT/web.built" "$OUT/web.browser" | diff "$OUT/web.git" - && echo "  none"
for d in "$S"/work/web/tests/browser/*/; do
  g=$(basename "$d")
  (cd "$S/work/web" && "$C" npx vitest list --filesOnly --config vitest.browser.config.ts "tests/browser/$g/") | rel > "$OUT/web.browser.$g"
  want=$(git -C "$S/work/web" ls-files "tests/browser/$g" | grep -c '\.test\.ts$')
  echo "  tests/browser/$g/: selects $(wc -l < "$OUT/web.browser.$g" | tr -d ' ') of $want: $(tr '\n' ' ' < "$OUT/web.browser.$g")"
done

echo "== Proofline"
files "$S/work/pl" > "$OUT/pl.git"
(cd "$S/work/pl" && "$C" node -e '
  const fs = require("node:fs"); const s = require("./package.json").scripts;
  for (const name of ["test", "test:live"]) {
    const pattern = s[name].match(/node --test "([^"]+)"/)[1];
    for (const f of fs.globSync(pattern)) console.log(name + "\t" + f);
  }' 2>/dev/null) > "$OUT/pl.selected"
echo "git: $(wc -l < "$OUT/pl.git"); test: $(grep -c '^test	' "$OUT/pl.selected"); test:live: $(grep -c '^test:live	' "$OUT/pl.selected")"
echo "selected twice:"; cut -f2 "$OUT/pl.selected" | sort | uniq -d | sed 's/^/  /'
echo "difference between git and the two globs together:"; cut -f2 "$OUT/pl.selected" | sort | diff "$OUT/pl.git" - && echo "  none"
