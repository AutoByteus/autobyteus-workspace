exec 2>&1
rm -f /home/vncuser/marker; echo keep-me > /home/vncuser/marker; chown 1000:1000 /home/vncuser/marker
echo "before: provides level $(cat /opt/autobyteus/system-level), grok: $(readlink -f $(command -v grok))"
export AUTOBYTEUS_DESKTOP_EMBEDDED_NODE=1 AUTOBYTEUS_SERVER_PORT=29700 AUTOBYTEUS_SERVER_HOST=http://localhost:29700
cli() { setpriv --reuid=1000 --regid=1000 --init-groups node /opt/autobyteus/starter/cli.mjs "$@"; }
up() { /usr/local/bin/autobyteus-wsl-start --start < <(node -p "require('crypto').randomBytes(32).toString('hex')"; sleep 1000) >/tmp/held.log 2>&1 & held=$!; for i in $(seq 120); do curl -fs --max-time 2 http://127.0.0.1:29700/rest/health && break; kill -0 $held || { echo EXITED; tail -30 /tmp/held.log; exit 1; }; sleep 1; done; echo " healthy after $i s"; }
up
echo "--- unchanged number"; cli update --version 1.5.22-beta.9; for i in $(seq 100); do cli status | grep -q '"update":{"state":"running"' || break; sleep 1; done; cli status
/usr/local/bin/autobyteus-wsl-start --stop; wait $held
echo 4 > /opt/autobyteus/system-level
echo "--- only the number changed to 4"; up; t=$(date +%s); cli update --version 1.5.22-beta.9
last=; for i in $(seq 450); do s=$(cli status); n=$(echo "$s" | grep -o '"update":.*' | cut -c1-200); [ "$n" = "$last" ] || echo "$(( $(date +%s)-t )) s $n"; last=$n; echo "$s" | grep -q '"update":{"state":"running"' || break; sleep 2; done
cli status; curl -fs http://127.0.0.1:29700/rest/health; echo; cat /home/vncuser/marker
sleep 45; cat /home/autobyteus/data/agent-runtimes/state.json; ls -la /home/autobyteus/data/agent-runtimes/bin; grep -i "error\|fatal" /tmp/held.log | cut -c1-300 | sort | uniq -c | sort -rn | head -20
/usr/local/bin/autobyteus-wsl-start --stop; wait $held; exit 0
