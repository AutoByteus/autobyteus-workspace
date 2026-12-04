#!/bin/bash
# Runs inside a disposable container: agy with the server's argv (agy-stream-process.ts L58-66), stdin held open,
# stdout and stderr recorded separately with elapsed seconds.
set -u
cap=/tmp/agy-project; ws=/tmp/ws; mkdir -p "$cap/.agents/agents/probe" "$ws"
printf -- '---\nname: probe\ndescription: probe\nmainAgent: true\n---\n\nSay hi.\n' > "$cap/.agents/agents/probe/agent.md"
cd "$cap"
start=$(date +%s)
stamp() { while IFS= read -r line; do echo "[$1 +$(( $(date +%s) - start ))s] $line"; done; }
( sleep 80 ) | timeout 75 agy --new-project --agent probe --add-dir "$ws" --model gemini-3-flash \
  --input-format stream-json --output-format stream-json --dangerously-skip-permissions \
  > >(stamp stdout) 2> >(stamp stderr)
echo "exit $? after $(( $(date +%s) - start ))s"
sleep 1
