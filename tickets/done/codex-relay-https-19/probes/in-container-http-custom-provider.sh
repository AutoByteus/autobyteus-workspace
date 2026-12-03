#!/bin/bash
b64() { printf '%s' "$1" | base64 -w0 | tr '+/' '-_' | tr -d '='; }
export CODEX_HOME=/tmp/ch; mkdir -p $CODEX_HOME /tmp/cwd; cd /tmp/cwd; ACCT=acct-placeholder-0000
HDR=$(b64 '{"alg":"none","typ":"JWT"}'); PAY=$(b64 "{\"exp\":4102444800,\"https://api.openai.com/auth\":{\"chatgpt_account_id\":\"$ACCT\",\"chatgpt_plan_type\":\"plus\"}}")
echo "{\"auth_mode\":\"chatgpt\",\"OPENAI_API_KEY\":null,\"tokens\":{\"id_token\":\"$HDR.$PAY.relay\",\"access_token\":\"placeholder-not-a-credential\",\"refresh_token\":\"placeholder-not-a-credential\",\"account_id\":\"$ACCT\"},\"last_refresh\":\"$(date -u +%Y-%m-%dT%H:%M:%SZ)\"}" > $CODEX_HOME/auth.json
echo "codex $(codex --version)"; S=$(date +%s)
U=http://127.0.0.1:47619/relay/openai/backend-api
timeout 90 codex exec --skip-git-repo-check -c "chatgpt_base_url=\"$U/\"" \
  -c "model_providers.autobyteus_relay={name=\"AutoByteus relay\",base_url=\"$U/codex\",wire_api=\"responses\",requires_openai_auth=true,supports_websockets=false}" \
  -c 'model_provider="autobyteus_relay"' "Reply with exactly: RELAY-HTTP-OK" < /dev/null 2>/tmp/err.txt | tail -1; echo "exit ${PIPESTATUS[0]} after $(( $(date +%s)-S ))s"
