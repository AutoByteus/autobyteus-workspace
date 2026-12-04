#!/usr/bin/env bash
# Probe (autobyteus-22 Item E): start a disposable isolated instance of an extracted AppImage, report each process's
# sandbox state, then stop it. Run it through `systemd-run --user --wait --pipe` so it runs outside the AutoByteus app's
# AppArmor profile (a contributor's own terminal context). Args: <repo> <app executable> [CHROME_DEVEL_SANDBOX value]
set -u
repo="$1"; app="$2"; helper="${3:-}"
echo "label: $(cat /proc/self/attr/current)"
if [[ -n "$helper" ]]; then export CHROME_DEVEL_SANDBOX="$helper"; fi
echo "CHROME_DEVEL_SANDBOX=${CHROME_DEVEL_SANDBOX:-<unset>}"
out="$(pnpm -s --dir "$repo" isolated-app start --app "$app" 2>&1)"; status=$?
echo "start exit $status"; echo "$out" | grep -E '"ok"|"code"|"message"|"instanceId"|"logPath"' | head -6
id="$(echo "$out" | grep -o '"instanceId": *"[^"]*"' | head -1 | sed 's/.*"\(iso-[^"]*\)"/\1/')"
log="$(echo "$out" | grep -o '"logPath": *"[^"]*"' | head -1 | sed 's/.*"\([^"]*\)"$/\1/')"
[[ -n "$log" && -f "$log" ]] && { echo "## log lines (sandbox/namespace/FATAL)"; grep -i -E "sandbox_host|setuid|namespace|FATAL|zygote" "$log" | grep -v "tool definition" | head -8; }
for p in $(pgrep -f -- "$app"); do
  t="$(tr '\0' ' ' </proc/$p/cmdline 2>/dev/null | grep -o -- '--type=[a-z-]*' | head -1)"
  echo "pid $p ${t:-main} Seccomp=$(awk '/^Seccomp:/{print $2}' /proc/$p/status 2>/dev/null) NoNewPrivs=$(awk '/^NoNewPrivs:/{print $2}' /proc/$p/status 2>/dev/null) --no-sandbox=$(tr '\0' ' ' </proc/$p/cmdline 2>/dev/null | grep -c -- '--no-sandbox ')"
done
[[ -n "$id" ]] && pnpm -s --dir "$repo" isolated-app stop "$id" | grep -E '"ok"|wasRunning|dataRootRemoved' | tr -d '\n'; echo
