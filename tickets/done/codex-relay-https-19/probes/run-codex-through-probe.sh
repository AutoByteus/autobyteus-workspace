#!/bin/bash
# usage: probe19-run2.sh <name> <scheme http|https> <acct real|fake> <provider builtin|custom>
NAME=$1; SCHEME=$2; ACCTMODE=$3; PROV=$4
P=/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/codex-relay-https-19/tickets/in-progress/codex-relay-https-19/probes; NODE=~/.nvm/versions/node/v22.23.2/bin/node; L=/tmp/probe19-$NAME.jsonl; rm -f $L
EXTRA=""; [ "$SCHEME" = http ] && EXTRA=--plain
$NODE $P/https-chatgpt-relay-probe.mjs 47619 /tmp/probe19-certs $L $EXTRA & PID=$!
sleep 1
if [ "$ACCTMODE" = real ]; then ACCT=$(python3 -c "import json;print(json.load(open('/home/ryan-ai/.codex/auth.json'))['tokens']['account_id'])"); else ACCT=acct-placeholder-0000; fi
CH=/tmp/probe19-codexhome-$NAME; rm -rf $CH; mkdir -p $CH; chmod 700 $CH
b64() { printf '%s' "$1" | base64 -w0 | tr '+/' '-_' | tr -d '='; }
HDR=$(b64 '{"alg":"none","typ":"JWT"}'); PAY=$(b64 "{\"exp\":4102444800,\"https://api.openai.com/auth\":{\"chatgpt_account_id\":\"$ACCT\",\"chatgpt_plan_type\":\"plus\"}}")
echo "{\"auth_mode\":\"chatgpt\",\"OPENAI_API_KEY\":null,\"tokens\":{\"id_token\":\"$HDR.$PAY.relay\",\"access_token\":\"placeholder-not-a-credential\",\"refresh_token\":\"placeholder-not-a-credential\",\"account_id\":\"$ACCT\"},\"last_refresh\":\"$(date -u +%Y-%m-%dT%H:%M:%SZ)\"}" > $CH/auth.json
U="$SCHEME://127.0.0.1:47619/relay/openai/backend-api"
if [ "$PROV" = custom ]; then
  ARGS=(-c "chatgpt_base_url=\"$U/\"" -c "model_providers.autobyteus_relay={name=\"AutoByteus relay\",base_url=\"$U/codex\",wire_api=\"responses\",requires_openai_auth=true,supports_websockets=false}" -c 'model_provider="autobyteus_relay"')
else
  ARGS=(-c "chatgpt_base_url=\"$U/\"" -c "openai_base_url=\"$U/codex\"")
fi
mkdir -p /tmp/probe19-cwd; cd /tmp/probe19-cwd; START=$(date +%s)
env -u OPENAI_API_KEY -u CODEX_API_KEY CODEX_HOME=$CH CODEX_CA_CERTIFICATE=/tmp/probe19-certs/ca.pem RUST_LOG=info timeout 90 codex exec --skip-git-repo-check "${ARGS[@]}" \
  "Reply with exactly: RELAY-HTTPS-OK" < /dev/null > /tmp/probe19-$NAME.out 2> /tmp/probe19-$NAME.err; RC=$?
kill $PID
echo "[$NAME scheme=$SCHEME acct=$ACCTMODE provider=$PROV] codex exit $RC after $(( $(date +%s)-START ))s; answer: $(tail -1 /tmp/probe19-$NAME.out)"
python3 -c "
import json,collections
c=collections.Counter()
for l in open('$L'):
  e=json.loads(l)
  if e.get('path'): c[(e.get('method'),e.get('path').split('/')[-1] if 'responses' in e.get('path') else e.get('path'),e.get('status'),e.get('upgrade'))]+=1
print('  relay:', dict((f'{k[0]} {k[1]} {k[2]}{\" ws\" if k[3] else \"\"}',v) for k,v in c.items() if 'responses' in str(k[1]) or 'accounts' in str(k[1])))"
grep -E " ERROR " /tmp/probe19-$NAME.err | sed -E 's/^.*\}: //' | cut -c1-160 | sort | uniq -c | head -4
