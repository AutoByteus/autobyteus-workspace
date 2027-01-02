#!/bin/bash
# usage: kill-tree.sh <pid> : SIGKILL that process and every descendant, listed before the first kill.
tree() { local p=$1; echo $p; for c in $(ps -o pid= --ppid $p); do tree $c; done; }
pids=$(tree $1); echo "killing $(echo $pids | wc -w) processes: $(ps -o comm= -p $(echo $pids | tr ' ' ',') | sort | uniq -c | tr '\n' ';')"
kill -9 $pids 2>/dev/null; sleep 2; left=$(ps -o pid= -p $(echo $pids | tr ' ' ',') | wc -l); echo "still alive: $left"
