h=$1; for i in $(seq 40); do curl -s localhost:9222/json/version >/dev/null && break; sleep 0.5; done; sleep 2
b() { ps -eo pid=,ppid=,pgid=,user=,stat=,args= | grep -E "/chromium/chromium" | grep -vE -- "--type=|crashpad|grep" | cut -c1-90; }
mkdir -p $h; chmod 755 $h; echo "=== HOME=$h"; echo before; b
HOME=$h setsid /bin/sh -c "/usr/local/bin/xdg-open 'http://127.0.0.1:9/login-page'; echo opener exit \$?; sleep 5" >/tmp/o 2>&1 & sleep 4
echo "during; program group $(ps -eo pgid=,args= | grep '[l]ogin-page.*opener' | awk '{print $1}' | head -1)"; b; curl -s localhost:9222/json/list | grep '"url"' | grep -c login-page; wait; sleep 1
echo after; b; tail -4 /tmp/o | cut -c1-220
