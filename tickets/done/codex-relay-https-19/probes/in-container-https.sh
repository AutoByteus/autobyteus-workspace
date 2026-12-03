#!/bin/bash
b64() { printf '%s' "$1" | base64 -w0 | tr '+/' '-_' | tr -d '='; }
export CODEX_HOME=/tmp/ch; mkdir -p $CODEX_HOME /tmp/cwd; cd /tmp/cwd
HDR=$(b64 '{"alg":"none","typ":"JWT"}'); PAY=$(b64 "{\"exp\":4102444800,\"https://api.openai.com/auth\":{\"chatgpt_account_id\":\"$ACCT\",\"chatgpt_plan_type\":\"plus\"}}")
echo "{\"auth_mode\":\"chatgpt\",\"OPENAI_API_KEY\":null,\"tokens\":{\"id_token\":\"$HDR.$PAY.relay\",\"access_token\":\"placeholder-not-a-credential\",\"refresh_token\":\"placeholder-not-a-credential\",\"account_id\":\"$ACCT\"},\"last_refresh\":\"$(date -u +%Y-%m-%dT%H:%M:%SZ)\"}" > $CODEX_HOME/auth.json
ls /root/.codex /home/*/.codex 2>/dev/null | head -3; echo "codex $(codex --version)"
CODEX_CA_CERTIFICATE=/ca/ca.pem timeout 120 codex exec --skip-git-repo-check \
  -c 'chatgpt_base_url="https://127.0.0.1:47619/relay/openai/backend-api/"' \
  -c 'model_providers.autobyteus_relay={name="AutoByteus relay",base_url="https://127.0.0.1:47619/relay/openai/backend-api/codex",wire_api="responses",requires_openai_auth=true,supports_websockets=false}' \
  -c 'model_provider="autobyteus_relay"' "Reply with exactly: RELAY-HTTPS-OK" < /dev/null 2>/tmp/err.txt; echo "exit $?"
grep -E " ERROR " /tmp/err.txt | sed -E 's/^.*\}: //' | cut -c1-200 | head -5
echo "--- without the CA (control)"
timeout 60 codex exec --skip-git-repo-check -c 'chatgpt_base_url="https://127.0.0.1:47619/relay/openai/backend-api/"' \
  -c 'model_providers.autobyteus_relay={name="AutoByteus relay",base_url="https://127.0.0.1:47619/relay/openai/backend-api/codex",wire_api="responses",requires_openai_auth=true,supports_websockets=false}' \
  -c 'model_provider="autobyteus_relay"' "Reply with exactly: RELAY-HTTPS-OK" < /dev/null 2>/tmp/err2.txt | tail -2; echo "exit $?"; grep -iE "certificate|UnknownIssuer|tls" /tmp/err2.txt | cut -c1-200 | head -3
