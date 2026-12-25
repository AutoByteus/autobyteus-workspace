# Quit AutoByteus from its own menu (as a user does), then start it again. Usage: restart.sh [quit-only|start-only]
cd $HOME/.cache/e834-api
S() { ssh -F /dev/null -i ssh/id -o StrictHostKeyChecking=no -o UserKnownHostsFile=/dev/null -o LogLevel=ERROR -o BatchMode=yes -o ConnectTimeout=15 admin@$(cat ip-e834-n) "$1"; }
if [ "$1" != start-only ]; then
  node --openssl-legacy-provider tools/vnc.mjs logs/tart-n.log click 210 28 >/dev/null; sleep 1.5
  S 'python3 -c "import time;print(\"quit pressed\", int(time.time()*1000))" 2>/dev/null || /usr/bin/python3 -I -c "import time;print(\"quit pressed\", int(time.time()*1000))"'
  node --openssl-legacy-provider tools/vnc.mjs logs/tart-n.log click 252 402 >/dev/null
  for i in $(seq 1 40); do S 'pgrep -f "AutoByteus.app/Contents/MacOS/AutoByteus" >/dev/null' || { echo "processes gone within ${i} polls"; break; }; sleep 0.5; done
fi
if [ "$1" != quit-only ]; then S 'bash ~/j/app.sh >/dev/null'; sleep 12; fi
