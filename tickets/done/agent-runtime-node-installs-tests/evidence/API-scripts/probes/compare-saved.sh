set -u
# API-06b: the comparison lines of API-06 recomputed from the SAVED outputs of that run (no new test run): the first script's intersection lines used comm in the wrong direction and its list of passing cases anchored on a short file name
B=$TMPDIR/base.cases; H=$TMPDIR/head.cases
echo "saved files: $(ls -l $B $H | awk '{print $5, $NF}' | tr '\n' ' ')"
echo "failing at BASE and passing at HEAD (intersection): $(comm -12 <(grep -a '^×' $B | sed -E 's/^× //' | LC_ALL=C sort) <(grep -a '^✓' $H | sed -E 's/^✓ //' | LC_ALL=C sort) | wc -l)"
echo "failing at BASE and NOT passing at HEAD: $(comm -23 <(grep -a '^×' $B | sed -E 's/^× //' | LC_ALL=C sort) <(grep -a '^✓' $H | sed -E 's/^✓ //' | LC_ALL=C sort) | wc -l)"
echo "passing at BASE and NOT passing at HEAD: $(comm -23 <(grep -a '^✓' $B | sed -E 's/^✓ //' | LC_ALL=C sort) <(grep -a '^✓' $H | sed -E 's/^✓ //' | LC_ALL=C sort) | wc -l)"
echo "passing at BASE and failing at HEAD: $(comm -12 <(grep -a '^✓' $B | sed -E 's/^✓ //' | LC_ALL=C sort) <(grep -a '^×' $H | sed -E 's/^× //' | LC_ALL=C sort) | wc -l)"
echo "--- the 12 cases of the target file that pass at the base AND at HEAD (names):"
comm -12 <(grep -a '^✓' $B | sed -E 's/^✓ //' | LC_ALL=C sort) <(grep -a '^✓' $H | sed -E 's/^✓ //' | LC_ALL=C sort) | grep -a 'agent-runtime-node-installs.test.ts' | sed -E 's#^.*agent-runtime-node-installs.test.ts > ##' | cut -c1-200 | nl
echo "--- the 14 failing at base, as a list of describe groups: $(grep -a '^×' $B | sed -E 's#^.*agent-runtime-node-installs.test.ts > (AgentRuntimeNodeInstalls[^>]*) > .*#\1#' | LC_ALL=C sort | uniq -c | tr -s ' ' | tr '\n' ';')"
echo "--- all 26 cases of the target file at HEAD, by group: $(grep -a 'agent-runtime-node-installs.test.ts' $H | sed -E 's#^.*agent-runtime-node-installs.test.ts > (AgentRuntimeNodeInstalls[^>]*) > .*#\1#' | LC_ALL=C sort | uniq -c | tr -s ' ' | tr '\n' ';')"
