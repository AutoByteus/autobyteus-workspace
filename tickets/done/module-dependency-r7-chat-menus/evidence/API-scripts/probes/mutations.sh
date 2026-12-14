set -u
M=autobyteus-web/utils/chat/chatComposerMenus.ts
OWN=components/chat/__tests__/composer/chatComposerMenus.spec.ts
CONS="components/common/__tests__/DefinitionAvatar.spec.ts components/run-settings/__tests__/RunMemberRow.runtime.spec.ts components/run-settings/__tests__/OrgLaunchPage.spec.ts components/run-settings/__tests__/ExistingRunSettings.runtime.spec.ts components/chat/__tests__/workspaces/ChatWorkspaceMenu.spec.ts components/chat/__tests__/workspaces/ChatWorkspaceMenu.projects.spec.ts"
restore() { git checkout HEAD -- autobyteus-web 2>/dev/null; echo "   restored; tracked changes: $(git status --porcelain --untracked-files=no | wc -l)"; }
run() { # $1 label; $2.. spec files
  local label=$1; shift
  local out; out=$(pnpm -C autobyteus-web test:nuxt "$@" --run --maxWorkers=2 2>&1)
  echo "$out" | grep -E "FAIL|AssertionError|Failed to resolve|Test Files|     Tests" | sed 's/\x1b\[[0-9;]*m//g' | sort -u | head -12 | cut -c1-190
}
mutate() { # $1 id, $2 description, $3 sed expression, $4 spec set
  echo; echo "=== $1: $2"
  sed -i "$3" $M
  echo "   diff: $(git diff -U0 -- $M | grep -E '^[-+][^-+]' | tr '\n' ' ' | cut -c1-260)"
  if [ -z "$(git diff --name-only -- $M)" ]; then echo "   !! the mutation changed nothing"; fi
  run "$1" $4
  restore
}
echo "=== control: unmutated owner spec"
run control $OWN
mutate MUT-01 "initialsFor takes three words, not two" 's/\.slice(0, 2)/.slice(0, 3)/' "$OWN"
mutate MUT-02 "initialsFor no longer upper-cases" 's/part\[0\]?\.toUpperCase()/part[0]/' "$OWN"
mutate MUT-03 "initialsFor empty fallback AI -> XX" "s/|| 'AI'/|| 'XX'/" "$OWN"
mutate MUT-04 "initialsFor stops dropping empty parts" 's/\.filter(Boolean)//' "$OWN"
mutate MUT-05 "filterTargets stops matching by id" 's/ || target\.id\.toLowerCase()\.includes(q)//' "$OWN"
mutate MUT-06 "filterTargets stops trimming the query (first trim only)" '0,/query\.trim()\.toLowerCase()/s//query.toLowerCase()/' "$OWN"
mutate MUT-07 "filterWorkspaceOptions stops matching by path" 's/ || item\.path\.toLowerCase()\.includes(q)//' "$OWN"
mutate MUT-08 "filterWorkspaceOptions blank query returns nothing" 's/if (!q) return \[\.\.\.items\]/if (!q) return []/' "$OWN"
echo; echo "=== consumer-level reach of the initialsFor mutations (MUT-01, MUT-03) and filterWorkspaceOptions (MUT-07): do consumer specs catch them too?"
for pair in "MUT-01|s/\.slice(0, 2)/.slice(0, 3)/" "MUT-03|s/|| 'AI'/|| 'XX'/" "MUT-07|s/ || item\.path\.toLowerCase()\.includes(q)//"; do
  id=${pair%%|*}; expr=${pair#*|}
  echo "--- $id against the consumer specs"
  sed -i "$expr" $M
  run "$id-consumers" $CONS
  restore
done
echo; echo "=== MUT-09 wiring: RunMemberRow.vue imports the old components/chat path again"
F=autobyteus-web/components/run-settings/RunMemberRow.vue
sed -i "s#~/utils/chat/chatComposerMenus#~/components/chat/chatComposerMenus#" $F
echo "   diff: $(git diff -U0 -- $F | grep -E '^[-+][^-+]' | tr '\n' ' ' | cut -c1-260)"
run MUT-09 components/run-settings/__tests__/RunMemberRow.runtime.spec.ts
restore
echo; echo "final: HEAD $(git rev-parse HEAD); tracked changes $(git status --porcelain --untracked-files=no | wc -l)"
