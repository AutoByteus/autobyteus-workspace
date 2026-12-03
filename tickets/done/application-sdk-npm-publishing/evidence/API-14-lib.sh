# shared helpers for the API-14..16 scripts (sourced)
W=/root/.autobyteus-e2e/ab45-api
BETA7=$W/ex-beta7/squashfs-root
export PATH=/root/.autobyteus-e2e/bin:$PATH
unset NODE_ENV AUTOBYTEUS_INSTALLATION
now() { date -u +%H:%M:%S; }
# engine processes of the extracted installations (the runner runs in the installation's own executable); the [x] trick keeps the grep from matching itself
engines() { ps -eo pid,ppid,pgid,args | grep -E "[s]quashfs-root/autobyteus .*autobyteus-engine-runner" | awk '{print $1}'; }
engine_count() { engines | wc -l | tr -d ' '; }
devkit_procs() { ps -eo pid,pgid,args | grep -E "[a]utobyteus-app (dev|start)" | awk '{print $1}'; }
wait_for() { # file, regex, seconds
  local f="$1" re="$2" n="$3"; for _ in $(seq 1 $((n*2))); do grep -qE "$re" "$f" 2>/dev/null && return 0; sleep 0.5; done; return 1; }
wait_count() { # command-that-prints-a-count, wanted, seconds
  local cmd="$1" want="$2" n="$3"; for _ in $(seq 1 $((n*10))); do [ "$($cmd)" = "$want" ] && return 0; sleep 0.1; done; return 1; }
http() { curl -s -o /dev/null -m 5 -w "%{http_code}" "$1" 2>/dev/null; }
