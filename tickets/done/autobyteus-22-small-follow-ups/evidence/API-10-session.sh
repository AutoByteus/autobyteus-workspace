#!/usr/bin/env bash
# autobyteus-22 API-09/10/15/16: one isolated instance session, run as a transient user unit (`systemd-run --user`, a
# contributor's terminal context, not the AutoByteus app's AppArmor profile). It owns its Xvnc display, follows
# docs/isolated-app-instances.md "Linux: keep the sandbox without changing the host" verbatim (steps 1-2, then Confirm),
# then stays up until <state>/stop exists, then stops the instance and the display.
# Usage: session.sh <repo> <extract-dir> <state-dir> <display-number> <rfb-port>
set -u
repo="$1"; dir="$2"; state="$3"; n="$4"; rfb="$5"
exec > "$state/session.log" 2>&1
echo "label: $(cat /proc/self/attr/current) | user: $(id -un) | $(date -Is)"
echo "HOME=$HOME PATH=$PATH CODEX_HOME=${CODEX_HOME:-<unset>} TMPDIR=${TMPDIR:-<unset>}"
Xvnc ":$n" -geometry 1600x1100 -depth 24 -SecurityTypes None -interface 127.0.0.1 -rfbport "$rfb" -nolisten tcp > "$state/xvnc.log" 2>&1 &
xvnc=$!
for i in $(seq 1 50); do [[ -S "/tmp/.X11-unix/X$n" ]] && break; sleep 0.2; done
export DISPLAY=":$n"
echo "display :$n up (pid $xvnc)"
echo "## doc step 1: mv <dir>/squashfs-root/chrome-sandbox <dir>/chrome-sandbox.unused"
[[ -e "$dir/squashfs-root/chrome-sandbox" ]] && mv "$dir/squashfs-root/chrome-sandbox" "$dir/chrome-sandbox.unused"
ls -l "$dir/chrome-sandbox.unused" /opt/google/chrome/chrome-sandbox
echo "## doc step 2: CHROME_DEVEL_SANDBOX=/opt/google/chrome/chrome-sandbox pnpm --dir <repo> isolated-app start --app <dir>/squashfs-root/autobyteus"
CHROME_DEVEL_SANDBOX=/opt/google/chrome/chrome-sandbox \
  pnpm --dir "$repo" isolated-app start --app "$dir/squashfs-root/autobyteus" > "$state/start.json" 2> "$state/start.stderr"
echo "start exit $?"; cat "$state/start.json"
id="$(node -e 'try{const o=JSON.parse(require("fs").readFileSync(process.argv[1],"utf8"));console.log(o.result?.instanceId??"")}catch{console.log("")}' "$state/start.json")"
log="$(node -e 'try{const o=JSON.parse(require("fs").readFileSync(process.argv[1],"utf8"));console.log(o.result?.logPath??"")}catch{console.log("")}' "$state/start.json")"
pid="$(node -e 'try{const o=JSON.parse(require("fs").readFileSync(process.argv[1],"utf8"));console.log(o.result?.pid??"")}catch{console.log("")}' "$state/start.json")"
echo "## Confirm (doc): renderer Seccomp/NoNewPrivs, no --no-sandbox, no sandbox FATAL in the log"
sleep 5
for p in $(pgrep -f -- "$dir/squashfs-root/autobyteus"); do
  t="$(tr '\0' ' ' </proc/$p/cmdline 2>/dev/null | grep -o -- '--type=[a-z-]*' | head -1)"
  echo "pid $p ${t:-main} $(grep -E 'Seccomp:|NoNewPrivs:' /proc/$p/status 2>/dev/null | tr -s '\t ' ' ' | tr '\n' ' ')"
done
echo "pgrep -af -- '--type=renderer' (this instance):"; pgrep -af -- '--type=renderer' | grep -F -- "$dir/squashfs-root" | cut -c1-160
echo "pgrep -af -- '--no-sandbox' (this instance): $(pgrep -af -- '--no-sandbox' | grep -F -c -- "$dir/squashfs-root")"
echo "pgrep -af -- '--no-sandbox' (all, count): $(pgrep -af -- '--no-sandbox' | wc -l)"
[[ -n "$log" && -f "$log" ]] && echo "sandbox FATAL lines in $log: $(grep -c -E 'FATAL.*(sandbox|zygote)|No usable sandbox|SUID sandbox helper' "$log")"
echo "READY $id"
touch "$state/ready"
while [[ ! -e "$state/stop" ]]; do sleep 1; done
echo "## stop $(date -Is)"
[[ -n "$id" ]] && pnpm --dir "$repo" isolated-app stop "$id"
echo "stop exit $?"
kill "$xvnc"; wait "$xvnc" 2>/dev/null
echo "renderers left: $(pgrep -f -- "$dir/squashfs-root/autobyteus" | wc -l)"
echo "DONE $(date -Is)"
touch "$state/done"
