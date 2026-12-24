# Inside my macOS VM: start the signed AutoByteus the way Finder would (LaunchServices), pointed at my test catalog,
# with a debugging port so I can press its buttons. Nothing else is overridden.
curl -sf -o /dev/null http://127.0.0.1:8911/SHA256SUMS || { nohup /usr/bin/python3 -I -m http.server 8911 --bind 127.0.0.1 --directory "$HOME/j/rel" > ~/j/http.log 2>&1 & sleep 1; }
open -n -a /Applications/AutoByteus.app \
  --env AUTOBYTEUS_EXTENSIONS_CATALOG_URL=http://127.0.0.1:8911/extensions-catalog.json \
  --env AUTOBYTEUS_EXTENSIONS_CATALOG_PUBLIC_KEY="$(cat ~/j/rel/catalog.pub)" \
  --env AUTOBYTEUS_FILE_SERVER_PROGRAM_URL=http://127.0.0.1:8911 \
  --env AUTOBYTEUS_ALLOWED_CLIENT_NETWORKS=192.168.64.0/24 \
  --args --remote-debugging-port=9222
for i in $(seq 1 90); do curl -sf -o /dev/null http://127.0.0.1:9222/json/version && break; sleep 1; done
curl -s http://127.0.0.1:9222/json/list | grep -E '"(url|title)"' | head
