set -u
BASE=64ff07346de643917c4cc99997f19f278c03044e
PATHS="autobyteus-ts/src autobyteus-server-ts/src :!autobyteus-server-ts/src/app-data-migrations/frozen"
for ref in $BASE HEAD; do
  label=$( [ "$ref" = HEAD ] && echo "HEAD $(git rev-parse --short=10 HEAD)" || echo "BASE $(echo $ref | cut -c1-10)")
  echo "=== $label: quoted code value 'AgentTurnInterruptedEvent' (single or double quotes) in core and server src"
  git grep -nE "[\"']AgentTurnInterruptedEvent[\"']" $ref -- $PATHS | sed "s#^$ref:##" | sed 's/^/  /'
  echo "  count: $(git grep -cE "[\"']AgentTurnInterruptedEvent[\"']" $ref -- $PATHS | awk -F: '{s+=$NF} END{print s+0}')"
  echo "=== $label: every other hit of the identifier"
  git grep -nE "AgentTurnInterruptedEvent" $ref -- $PATHS | sed "s#^$ref:##" | grep -vE "[\"']AgentTurnInterruptedEvent[\"']" | sed 's/^/  /'
done
echo "=== HEAD: uses of the owner constant"
git grep -n "AGENT_TURN_INTERRUPTED_SOURCE_EVENT" HEAD -- autobyteus-ts/src autobyteus-server-ts/src | sed 's#^HEAD:##; s/^/  /'
echo "=== HEAD: web source and web tests naming the value (expected none in source)"
git grep -n "AgentTurnInterruptedEvent" HEAD -- autobyteus-web ':!autobyteus-web/node_modules' | sed 's#^HEAD:##; s/^/  /' | head -5; echo "  (end)"
echo "=== frozen migration copy of the value (excluded from the rule):"
git grep -n "AgentTurnInterruptedEvent" HEAD -- autobyteus-server-ts/src/app-data-migrations/frozen | sed 's#^HEAD:##; s/^/  /' | head -3; echo "  (end)"
