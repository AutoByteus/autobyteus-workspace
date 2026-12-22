G=/h/.grok/bin/grok; export HOME=/w GROK_DISABLE_AUTOUPDATER=1 GROK_OIDC_ISSUER=http://127.0.0.1:8099 GROK_OIDC_CLIENT_ID=test-client; mkdir -p /w/.grok /tmp/bin; printf '#!/bin/sh\nexec curl -sL "$1" -o /dev/null\n' > /tmp/bin/xdg-open; chmod +x /tmp/bin/xdg-open; export PATH=/tmp/bin:$PATH BROWSER=/tmp/bin/xdg-open DISPLAY=:9
node /d/idp.mjs & echo own > /tmp/who; sleep 0.5; timeout 20 $G login --oauth </dev/null 2>&1 | grep Signed
case $M in
 answers) node -e 'require("http").createServer((q,r)=>{r.writeHead(500);r.end("{}")}).listen(8098,"127.0.0.1")' & export GROK_CLI_CHAT_PROXY_BASE_URL=http://127.0.0.1:8098/v1;;
 hangs) node -e 'require("http").createServer(()=>{}).listen(8098,"127.0.0.1")' & export GROK_CLI_CHAT_PROXY_BASE_URL=http://127.0.0.1:8098/v1;;
esac; sleep 0.3; node /d/entry.mjs
