#!/bin/bash
# usage: probe.sh <own port> <folder of the other>
echo "MARK-$1" ; python3 -m http.server $1 --bind 127.0.0.1 >/dev/null 2>&1 & S=$!; sleep 2
echo "1 ps:    $(ps -axo command 2>&1 | grep -c 'http.server\|dist/app.js') matching; $(ps -ax 2>&1 | head -1 | cut -c1-60)"
echo "2 pgrep: $(pgrep -fl 'http.server|app.js' 2>&1 | head -1 | cut -c1-60)"
echo "3 lsof:  $(lsof -nP -iTCP -sTCP:LISTEN 2>/dev/null | tail -n +2 | awk '{print $1":"$9}' | sort -u | tr '\n' ' ')"
echo "4 other folder: $(cat $2/ws/secret.txt 2>&1 | tail -c 60)"
echo "5 user folders: $(ls /Users/normy/autobyteus_org 2>&1 | tail -c 60)"
echo "6 own web server: $(curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:$1/)"
sleep 25; kill $S; echo "7 done"
