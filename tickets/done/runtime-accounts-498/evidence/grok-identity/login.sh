G=/h/.grok/bin/grok; export HOME=/w GROK_OIDC_ISSUER=http://127.0.0.1:8099 GROK_OIDC_CLIENT_ID=test-client GROK_DISABLE_AUTOUPDATER=1; mkdir -p /w/.grok /acc
printf '#!/bin/sh\necho "open" >> /tmp/opened\nexec curl -sL "$1" -o /dev/null\n' > /tmp/br; chmod +x /tmp/br; export BROWSER=/tmp/br DISPLAY=:9; mkdir /tmp/bin; cp /tmp/br /tmp/bin/xdg-open; export PATH=/tmp/bin:$PATH
node /idp.mjs & sleep 0.5; $G --version
login() { echo $1 > /tmp/who; timeout 12 $G login </dev/null 2>&1 | grep -vE "https?://" | tail -3 | cut -c1-200; }
echo "--- log in as own, then as added with its own path"; login own; export GROK_AUTH_PATH=/acc/auth.json; login added; unset GROK_AUTH_PATH; ls -la /w/.grok/auth.json /acc/auth.json 2>&1 | awk '{print $1,$NF}'
for p in "" /acc/auth.json; do [ -n "$p" ] && export GROK_AUTH_PATH=$p; echo "--- account path: ${p:-none}"; node /acp.mjs; node /acp.mjs authenticate; timeout 8 $G models 2>&1 | head -1; [ "$V" = two ] && timeout 8 $G whoami; done
echo "--- log out of the added one"; timeout 8 $G logout 2>&1 | head -2; node /acp.mjs; unset GROK_AUTH_PATH; echo "--- own afterwards"; node /acp.mjs; tail -3 /tmp/idp.log; kill %1
