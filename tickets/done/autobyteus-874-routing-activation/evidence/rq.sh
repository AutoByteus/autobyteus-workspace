#!/bin/bash
# usage: rq.sh <controlPort> <serverPort> '<graphql>' ['<variables json>']
V="$4"; [ -z "$V" ] && V='{}'
Q=$(jq -nc --arg q "$3" --argjson v "$V" '{query:$q,variables:$v}')
node /tmp/ab874/tools/cdp.mjs "$1" "const r = await fetch('http://127.0.0.1:$2/graphql',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify($Q)}); return await r.text()" | jq -r '.'
