#!/bin/bash
# CR-T5-005 rerun: Off (plain), then stop during start (3 s slow start, Off 1 s after On): the Off extension's message
# must be the approved Off wording, not "Starting the network program…". Usage: stop-during-start.sh <cdp> <node port>
CP=$1; SP=$2
cd /tmp/661-api/t5
L=/private/tmp/661-api/t5/d1/server-data/extensions/private-network/extension.log
echo "installed package has the Off wording: $(grep -rl 'installed but turned off on this node' /private/tmp/661-api/t5/d1/server-data/extensions/private-network/package 2>/dev/null | wc -l | tr -d ' ') file(s)"
node gql.mjs $CP $SP 'mutation{ setExtensionEnabled(id: "private-network", enabled: false){ id } }' > /dev/null
sleep 3
echo "== Off (plain):"
node gql.mjs $CP $SP 'query{ extensions{ extensions{ id enabled ready message } } }' | grep -A4 '"private-network"' | head -5
N=$(wc -l < $L)
touch /tmp/661-api/t5/slowstart
node cdp.mjs $CP "(async()=>{ const g=(q)=>fetch('http://127.0.0.1:$SP/graphql',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({query:q})}).then(r=>r.json()); g('mutation{ setExtensionEnabled(id: \"private-network\", enabled: true){ id } }'); await new Promise(r=>setTimeout(r,1000)); return (await g('mutation{ setExtensionEnabled(id: \"private-network\", enabled: false){ id enabled } }')).data; })()" > /dev/null
sleep 12
rm -f /tmp/661-api/t5/slowstart
echo "== after a stop during start: programs running: $(pgrep -f 'autobyteus-network-4d9d --state-dir' | wc -l | tr -d ' ')"
node gql.mjs $CP $SP 'query{ extensions{ extensions{ id state enabled ready message } } }' | grep -A5 '"private-network"' | head -6
echo "== log:"
tail -n +$((N+1)) $L
