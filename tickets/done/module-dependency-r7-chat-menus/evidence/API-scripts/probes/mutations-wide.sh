set -u
M=autobyteus-web/utils/chat/chatComposerMenus.ts
SPECS=$(cat /tmp/api100r7/probes/composer-specs.txt | tr '\n' ' ')
restore() { git checkout HEAD -- autobyteus-web 2>/dev/null; echo "   restored; tracked changes: $(git status --porcelain --untracked-files=no | wc -l)"; }
for pair in "MUT-05 filterTargets stops matching by id|s/ || target\.id\.toLowerCase()\.includes(q)//" "MUT-06 filterTargets stops trimming the query|0,/query\.trim()\.toLowerCase()/s//query.toLowerCase()/"; do
  label=${pair%%|*}; expr=${pair#*|}
  echo "=== $label  (wide: the 26 composer web-nuxt specs)"
  sed -i "$expr" $M
  echo "   diff: $(git diff -U0 -- $M | grep -E '^[-+][^-+]' | tr '\n' ' ' | cut -c1-230)"
  pnpm -C autobyteus-web test:nuxt $SPECS --run --maxWorkers=2 2>&1 | sed 's/\x1b\[[0-9;]*m//g' | grep -E "FAIL|AssertionError|Test Files|     Tests" | sort -u | head -12 | cut -c1-200
  restore
done
echo "final: HEAD $(git rev-parse HEAD); tracked changes $(git status --porcelain --untracked-files=no | wc -l)"
