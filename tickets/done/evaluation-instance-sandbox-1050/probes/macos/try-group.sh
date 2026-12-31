#!/bin/bash
# Two instances and the app in one process group, as a server starts them. usage: bash try-group.sh <profile>
HERE=$(cd "$(dirname "$0")" && pwd); P=${1:-$HERE/profile.sb}
sleep 301 & APP=$!
sandbox-exec -f "$P" sleep 302 & OTHER=$!
sandbox-exec -f "$P" bash -c "sleep 303 & OWN=\$!; sleep 0.3
echo \"sleeps shown by ps: \$('$HERE/commands/ps' -axo command= | grep '^sleep' | tr '\n' ' ')\"
echo \"by pgrep: \$('$HERE/commands/pgrep' -fl '^sleep' | tr '\n' ' ')\"
for p in $APP $OTHER \$\$ \$OWN; do kill -0 \$p 2>/dev/null && echo reached || echo refused; done
(nohup sleep 304 >/dev/null 2>&1 &); sleep 0.3; echo \"detached with nohup: \$('$HERE/commands/pgrep' -fl 'sleep 304')\"; '$HERE/commands/pkill' -f 'sleep 304'
kill \$OWN && echo 'own one ended'; node -e 'process.kill(process.pid,0);console.log(\"node\",process.title,process.uptime()>0,process.memoryUsage().rss>0)'; echo \"lsof lines, own shell: \$(lsof -p \$\$ 2>&1 | wc -l), outside: \$(lsof -p $APP,$OTHER 2>&1 | wc -l), listeners: \$(lsof -nP -iTCP -sTCP:LISTEN 2>&1 | wc -l)\""
kill -0 $APP && kill -0 $OTHER && echo "both others still run"; kill $APP $OTHER
