#!/bin/bash
# Probe: Codex (custom provider on the ChatGPT login, plain HTTP relay) with a placeholder login whose last_refresh is
# given (ISO time). Shows whether Codex tries to renew a stale placeholder login and what happens then.
# usage: run-codex-last-refresh.sh <name> <last_refresh ISO>
NAME=$1; LR=$2
P=$(cd "$(dirname "$0")" && pwd); NODE=~/.nvm/versions/node/v22.23.2/bin/node; L=/tmp/p19lr-$NAME.jsonl; rm -f $L
$NODE $P/https-chatgpt-relay-probe.mjs 47619 /nonexistent $L --plain & PID=$!; sleep 1
CH=/tmp/p19lr-home-$NAME; rm -rf $CH; mkdir -p $CH; chmod 700 $CH
b64() { printf '%s' "$1" | base64 -w0 | tr '+/' '-_' | tr -d '='; }
HDR=$(b64 '{"alg":"none","typ":"JWT"}'); PAY=$(b64 '{"exp":4102444800,"https://api.openai.com/auth":{"chatgpt_account_id":"autobyteus-relay","chatgpt_plan_type":"plus"}}')
echo "{\"auth_mode\":\"chatgpt\",\"OPENAI_API_KEY\":null,\"tokens\":{\"id_token\":\"$HDR.$PAY.relay\",\"access_token\":\"abp_placeholder_node_pass\",\"refresh_token\":\"autobyteus-relay\",\"account_id\":\"autobyteus-relay\"},\"last_refresh\":\"$LR\"}" > $CH/auth.json
U=http://127.0.0.1:47619/relay/openai/backend-api; mkdir -p /tmp/p19lr-cwd; cd /tmp/p19lr-cwd; S=$(date +%s)
env -u OPENAI_API_KEY -u CODEX_API_KEY CODEX_HOME=$CH RUST_LOG=info timeout 90 codex exec --skip-git-repo-check -c "chatgpt_base_url=\"$U/\"" \
  -c "model_providers.autobyteus_relay={name=\"AutoByteus relay\",base_url=\"$U/codex\",wire_api=\"responses\",requires_openai_auth=true,supports_websockets=false}" \
  -c 'model_provider="autobyteus_relay"' "Reply with exactly: RELAY-OK" < /dev/null > /tmp/p19lr-$NAME.out 2> /tmp/p19lr-$NAME.err; RC=$?
kill $PID
echo "[$NAME last_refresh=$LR] exit $RC after $(( $(date +%s)-S ))s; answer: $(tail -1 /tmp/p19lr-$NAME.out)"
echo "  auth.openai.com mentions: $(grep -c 'auth.openai.com\|oauth/token\|refresh' /tmp/p19lr-$NAME.err)"
grep -iE "refresh" /tmp/p19lr-$NAME.err | sed -E 's/^.*\}: //' | cut -c1-200 | sort | uniq -c | head -5
echo "  auth.json last_refresh after: $(python3 -c "import json;print(json.load(open('$CH/auth.json')).get('last_refresh'))")"
rm -rf $CH /tmp/p19lr-cwd
