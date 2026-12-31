# usage: sandbox-exec -f profile.sb /bin/bash try-commands.sh <commands folder>; every line is one form agents use
export PATH=$1:$PATH
sleep 301 & (nohup sleep 302 >/dev/null 2>&1 &); sleep 1
for c in 'ps' 'ps aux' 'ps -ef' 'ps -A -o pid=,ppid=,pgid=' 'ps -axo pid,command' 'ps -eo pid,etime,args' "ps -p $$ -o pid=,command=" "ps -o ppid= -p $$" 'ps ax -o pid,command' 'ps -Ao pid,pcpu,comm -r' 'ps auxww' "ps $$" 'ps -p 1' 'ps -p 1 -o pid=' "ps -U $(id -u) -o pid,comm" 'ps -axj' 'ps -Aco comm' 'ps -axwwo pid= -o command=' 'ps -M' 'ps -o nonsense' \
  'pgrep sleep' 'pgrep -f "sleep 30"' 'pgrep -fl "sleep 30"' 'pgrep -d, -f sleep' 'pgrep -n sleep' 'pgrep -o sleep' "pgrep -P $$" 'pgrep -x sleep' 'pgrep AutoByteus' 'pgrep -q sleep; echo $?' 'pkill -f "sleep 301"; echo $?; pgrep -fl sleep' 'pkill -9 -x sleep; echo $?; sleep 0.2; pgrep sleep; echo $?' 'pkill -f AutoByteus; echo $?' \
  'top -l 1 | head -12' '/bin/ps' 'lsof -nP -iTCP -sTCP:LISTEN | wc -l' 'env ps -A | wc -l' 'zsh -lc "ps -A | wc -l"'; do
  echo "\$ $c"; eval "$c" 2>&1 | cut -c1-110 | head -9
done
