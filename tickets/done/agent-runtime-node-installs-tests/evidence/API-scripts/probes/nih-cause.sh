set -u
BASE=e6a31694c938ad2eb11b6416fc85313342c0f71c
M=autobyteus-web/services/agentCollaboration/agentRunCollaborationChildHydration
echo "--- the harness file imports the module (HEAD): $(git grep -c 'agentRunCollaborationChildHydration' HEAD -- test-support/native-input-history | tr '\n' ' ')"
echo "--- the same at the base: $(git grep -c 'agentRunCollaborationChildHydration' $BASE -- test-support/native-input-history | tr '\n' ' ')"
echo "--- the module exists at HEAD: $(git ls-tree HEAD --name-only $M.ts $M.js 2>/dev/null | wc -l) (0 = absent); at the base: $(git ls-tree $BASE --name-only $M.ts 2>/dev/null | wc -l)"
echo "--- the commit that deleted it:"; git log --diff-filter=D --format='%h %an %ad %s' --date=short -1 $BASE -- $M.ts | cut -c1-200
echo "--- changed by this ticket: $(git diff --name-only $BASE HEAD -- test-support autobyteus-web | wc -l) files under test-support or autobyteus-web (0 = none)"
