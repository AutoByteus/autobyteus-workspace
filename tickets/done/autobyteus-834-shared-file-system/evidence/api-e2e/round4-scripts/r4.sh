# Helpers for round 4: run from ~/.cache/e834-api
S() { ssh -F /dev/null -i ssh/id -o StrictHostKeyChecking=no -o UserKnownHostsFile=/dev/null -o LogLevel=ERROR -o BatchMode=yes -o ConnectTimeout=15 admin@$(cat ip-$1) "$2"; }
T=/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-834-shared-file-system/tickets/in-progress/autobyteus-834-shared-file-system
E=$T/evidence/api-e2e
P=/Users/normy/.autobyteus/server-data/memory/semantic/team-local-agent%3Asoftware-engineering-team%3Aapi-e2e-engineer/progress-row.sh
row() { bash "$P" $T/api-e2e-test-progress.md "$@"; }
hdr() { # hdr <file> <case> <steps>
  printf '# check: %s\n# command: %s\n# commit: extensions fc0bbf5, file server 3842a84, released AutoByteus 1.5.21-beta.5 (signed)\n# environment: macOS 26.6.2 VM (protection on), storage computer: Linux arm64 VM\n# date: %s\n\n' "$2" "$3" "$(date '+%Y-%m-%d %H:%M %Z')" > $E/$1; }
vmnow() { S e834-n '/usr/bin/python3 -I -c "import time;print(int(time.time()*1000))"'; }
mark() { S e834-n "/usr/bin/python3 -I -c \"import time;print(int(time.time()*1000), '$1')\" >> ~/j/watch.log"; }
since() { S e834-n "awk -v t=$1 '\$1>=t' ~/j/watch.log"; }           # watch lines from a VM time
extlog() { S e834-n "tail -n +$(( $1 + 1 )) ~/.autobyteus/server-data/extensions/shared-file-system/extension.log"; }
extlines() { S e834-n 'wc -l < ~/.autobyteus/server-data/extensions/shared-file-system/extension.log | tr -d " "'; }
denials() { S e834-n "bash ~/j/maclog.sh '$1' '$(vmclock)'"; }
vmclock() { S e834-n "date '+%Y-%m-%d %H:%M:%S'"; }
page() { node tools/d07.mjs $1 | sed -n '/Shared from other computers/,/Shared from this computer/p'; cp shots/$1.png $E/$1.png; }
vnc() { node --openssl-legacy-provider tools/vnc.mjs logs/tart-n.log "$@" >/dev/null; }
