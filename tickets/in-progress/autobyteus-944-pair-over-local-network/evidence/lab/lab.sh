#!/bin/bash
# autobyteus-944 lab control (root). lab.sh net|netlab <c>|headless <c>|xvfb|app <c>|stop-app <c>|fresh <c>
set -euo pipefail
W=/home/labuser/w/repo
LAB=/home/labuser/lab
VITE_NODE=$(ls -d $W/node_modules/.pnpm/vite-node@3*/node_modules/vite-node/vite-node.mjs | head -1)
APP=$(ls $W/autobyteus-web/electron-dist/linux*-unpacked/autobyteus 2>/dev/null | head -1 || true)
as_lab() { # computer home command...
  local c=$1; shift
  ip netns exec $c unshare --uts bash -c 'hostname computer-'"$c"' && exec setpriv --reuid=lab --regid=lab --init-groups env -i PATH=/usr/local/bin:/usr/bin:/bin HOME=/home/lab/'"$c"' USER=lab LOGNAME=lab SHELL=/bin/bash LANG=C.UTF-8 TMPDIR=/tmp XDG_RUNTIME_DIR=/home/lab/'"$c"'/run "$@"' _ "$@"
}
case $1 in
  netlab) c=$2; install -d -o lab -g lab /home/lab/$c/run; chmod 700 /home/lab/$c/run
    nohup bash -c "$(declare -f as_lab); cd $W/autobyteus-server-ts; as_lab $c node $VITE_NODE $LAB/netlab.ts $c" </dev/null >/var/log/av944-netlab-$c.log 2>&1 & ;;
  headless) c=$2; install -d -o lab -g lab /home/lab/$c/run
    nohup bash -c "$(declare -f as_lab); cd $W/autobyteus-server-ts; as_lab $c node $VITE_NODE $LAB/headless.ts $c" </dev/null >/var/log/av944-headless-$c.log 2>&1 & ;;
  xvfb) nohup setpriv --reuid=lab --regid=lab --init-groups Xvfb :99 -screen 0 1600x1100x24 -ac -nolisten tcp </dev/null >/var/log/av944-xvfb.log 2>&1 & ;;
  app) c=$2; port=$((9300 + $(printf '%d' "'$c") - 96))
    install -d -o lab -g lab /home/lab/$c/run; chmod 700 /home/lab/$c/run
    ENVS=$(node -e 'const e=JSON.parse(require("fs").readFileSync(process.argv[1]));process.stdout.write(Object.entries(e).map(([k,v])=>k+"="+Buffer.from(v).toString("base64")).join(" "))' /home/lab/$c/lab-env.json)
    cat > /home/lab/$c/start-app.sh <<APPEOF
#!/bin/bash
for kv in $ENVS; do export "\${kv%%=*}=\$(printf %s "\${kv#*=}" | base64 -d)"; done
export DISPLAY=:99
exec $APP --remote-debugging-port=9222
APPEOF
    chmod 755 /home/lab/$c/start-app.sh
    nohup setsid bash -c "$(declare -f as_lab); as_lab $c /home/lab/$c/start-app.sh" </dev/null >>/var/log/av944-app-$c.log 2>&1 &
    echo $! > /run/av944-app-$c.pid
    rm -f /tmp/cdp-$c.sock
    nohup ip netns exec $c socat UNIX-LISTEN:/tmp/cdp-$c.sock,fork,mode=666 TCP:127.0.0.1:9222 </dev/null >/dev/null 2>&1 &
    if ! pgrep -f "TCP-LISTEN:$port," >/dev/null; then nohup socat TCP-LISTEN:$port,bind=127.0.0.1,fork,reuseaddr UNIX-CONNECT:/tmp/cdp-$c.sock </dev/null >/dev/null 2>&1 & fi ;;
  stop-app) c=$2
    pid=$(cat /run/av944-app-$c.pid 2>/dev/null || true)
    [ -n "$pid" ] && kill -TERM -- -$pid 2>/dev/null || true
    for i in $(seq 1 30); do ip netns pids $c | xargs -r ps -o cmd= -p 2>/dev/null | grep -q "autobyteus" || break; sleep 1; done
    pkill -f "UNIX-LISTEN:/tmp/cdp-$c.sock" 2>/dev/null || true ;;
  fresh) c=$2  # a computer that has never run AutoByteus: its app data is removed, the lab's own files stay
    rm -rf /home/lab/$c/.autobyteus /home/lab/$c/.config /home/lab/$c/.cache /home/lab/$c/.local ;;
esac
