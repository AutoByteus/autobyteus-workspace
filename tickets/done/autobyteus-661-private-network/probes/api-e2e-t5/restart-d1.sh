#!/bin/bash
# restart-d1.sh <program folder or ""> : stops D1, sets the program override in its .env, starts it again; prints the new ports.
D=/tmp/661-api/t5; E=/private/tmp/661-api/t5/d1/server-data/.env
cd $D/clone && ID=$(python3 -c "import json;print(json.load(open('$D/d1.json'))['result']['instanceId'])") && pnpm --silent isolated-app stop $ID >/dev/null
sed -i '' '/^AUTOBYTEUS_PRIVATE_NETWORK_PROGRAM_URL=/d' $E
[ -n "$1" ] && echo "AUTOBYTEUS_PRIVATE_NETWORK_PROGRAM_URL=$1" >> $E
AUTOBYTEUS_UPDATER_REPOSITORY=AutoByteus/autobyteus-workspace pnpm --silent isolated-app start --from-worktree --data-root /private/tmp/661-api/t5/d1 > $D/d1.json 2>$D/d1.err
python3 -c "import json;r=json.load(open('$D/d1.json'));x=r.get('result',{});print(r['ok'], x.get('instanceId'), x.get('controlPort'), x.get('serverPort'))"
