# autobyteus-834 N-4 probe helpers, sourced inside a test VM (Linux or macOS). The program under test is
# ~/t/autobyteus-file-server; its door is mounted by the system's own file client with the design's options.
export PATH=$HOME/n/bin:/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin
PROG=$HOME/t/autobyteus-file-server
T=$HOME/n4
M=/Volumes/autobyteus-files/projects
N=/Volumes/autobyteus-files/second
OS=$(uname)
mkdir -p $T
now() { perl -MTime::HiRes=time -e 'printf "%.2f", time'; }
took() { local a=$(now); "$@"; local r=$?; echo "   [$(perl -e "printf '%.2f', $(now)-$a") s, exit $r]"; return $r; }
json() { perl -ne "/\"$1\":\"?([^,\"}]+)/ and print \$1" "$2" | head -c 200; }
alive() { [ -f "$1" ] && kill -0 "$(cat "$1")" 2>/dev/null; }
stop() { [ -f "$1" ] && kill "${2:--TERM}" "$(cat "$1")" 2>/dev/null; rm -f "$1"; }

# start_share <folder> [--make]: the storage side. Its input stays open while the program runs.
start_share() {
  stop_share
  local folder=$1
  $PROG check "$folder" > $T/check.json || return 1
  # The share keeps its secret across restarts, as share.json does, so that handles stay good.
  [ -f $T/secret ] || head -c 24 /dev/urandom | od -An -tx1 | tr -d ' \n' > $T/secret
  local SECRET=$(cat $T/secret)
  local volume=$(json volume $T/check.json)
  [ -n "$volume" ] || { echo "check refused: $(cat $T/check.json)"; return 1; }
  local settings="{\"name\":\"projects\",\"folder\":\"$folder\",\"volume\":\"$volume\",\"secret\":\"$SECRET\"}"
  rm -f $T/share.in; mkfifo $T/share.in
  nohup $PROG share --socket $T/share.sock ${2:-} < $T/share.in > $T/share.log 2>&1 &
  echo $! > $T/share.pid
  ( exec 9>$T/share.in; printf '%s\n' "$settings" >&9; exec sleep 100000 ) > /dev/null 2>&1 < /dev/null &
  echo $! > $T/share.holder
  for i in $(seq 1 50); do grep -q '"state"' $T/share.log && break; sleep 0.1; done
}
stop_share() { stop $T/share.holder; stop $T/share.pid; }

# start_door <name>: the connected side; a token for one mount.
start_door() {
  local d=$T/$1
  stop_door $1
  mkdir -p $d
  head -c 16 /dev/urandom | od -An -tx1 | tr -d ' \n' > $d/token
  rm -f $d/door.in; mkfifo $d/door.in
  nohup $PROG door --socket $d/door.sock < $d/door.in > $d/door.log 2>&1 &
  echo $! > $d/door.pid
  ( exec 9>$d/door.in; printf '{"token":"%s"}\n' "$(cat $d/token)" >&9; exec sleep 100000 ) > /dev/null 2>&1 < /dev/null &
  echo $! > $d/door.holder
  for i in $(seq 1 50); do grep -q '"port"' $d/door.log && break; sleep 0.1; done
  json port $d/door.log > $d/port
}
stop_door() { stop $T/$1/door.holder; stop $T/$1/door.pid; }

# link <name>: the loop of the extension: open the stream; when it ends, wait 1 s and open again.
link() {
  local d=$T/$1
  unlink_ $1
  rm -f $d/frozen
  cat > $d/loop.sh <<LOOP
while true; do
  [ -e $d/frozen ] || { $HOME/n/bin/node $T/carrier-stand-in.mjs $d/door.sock ${SHARE:-$T/share.sock} $(id -u) $(id -g) $(cat $d/token) & echo \$! > $d/carrier.pid; wait \$!; }
  sleep 1
done
LOOP
  nohup sh $d/loop.sh > $d/link.log 2>&1 < /dev/null &
  echo $! > $d/loop.pid
  sleep 0.5
}
unlink_() { local d=$T/$1; stop $d/loop.pid; stop $d/carrier.pid; }
away() { touch $T/$1/frozen; stop $T/$1/carrier.pid; }          # the stream is lost at once
freeze() { touch $T/$1/frozen; kill -USR1 "$(cat $T/$1/carrier.pid)"; }  # silent, ended after 6 s
back() { rm -f $T/$1/frozen; }

MACOPTS=vers=3,tcp,noresvport,locallocks,soft,intr,timeo=100,retrans=2,actimeo=3,dumbtimer
LINUXOPTS=vers=3,proto=tcp,mountproto=tcp,addr=127.0.0.1,mountaddr=127.0.0.1,nolock,soft,timeo=600,retrans=0,actimeo=3,lookupcache=positive,noresvport,nosuid,nodev
# mount_door <name> <folder> [token]
mount_door() {
  local d=$T/$1 port=$(cat $T/$1/port) token=${3:-$(cat $T/$1/token)}
  if [ "$OS" = Darwin ]; then
    sudo -n mkdir -p $2; sudo -n chown $(id -u) /Volumes/autobyteus-files $2; chmod 555 $2 2>/dev/null
    /sbin/mount_nfs -o $MACOPTS,port=$port,mountport=$port "127.0.0.1:/$token" $2
  else
    sudo -n mkdir -p $2; sudo -n chmod 555 $2
    sudo -n mount -i -t nfs -o $LINUXOPTS,port=$port,mountport=$port "127.0.0.1:/$token" $2
  fi
}
mounted() { if [ "$OS" = Darwin ]; then mount | grep -c " on $1 "; else grep -c " $1 " /proc/self/mountinfo; fi; }
unmount_door() { if [ "$OS" = Darwin ]; then /sbin/umount -f $1 2>/dev/null; else sudo -n umount -c -f -l $1 2>/dev/null; fi; }
clean_all() { unmount_door $M; unmount_door $N; unlink_ a; unlink_ b; stop_door a; stop_door b; stop_share; }
# up <folder>: storage and two connected "computers" a ($M) and b ($N) in one VM.
up() {
  clean_all
  start_share "$1" --make || return 1
  start_door a; link a; mount_door a $M
  start_door b; link b; mount_door b $N
}
