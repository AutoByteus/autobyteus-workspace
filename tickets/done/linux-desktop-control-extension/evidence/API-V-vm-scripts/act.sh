#!/usr/bin/env bash
# Types one follow-up into the open conversation, sends it, watches for GNOME's permission window while the agent
# works, and prints what reached TEST WINDOW and the extension's log lines since.
R=/var/tmp/ab60-vm-round2; cd "$(dirname "$0")" || exit 1
name=$1; message=$2; seconds=${3:-60}
before=$($R/ssh.sh 'grep -c "\"press\"" /tmp/window.log 2>/dev/null || true')
lines=$($R/ssh.sh 'wc -l < ~/.autobyteus/server-data/extensions/desktop-control/extension.log')
python3 -I vm.py click ${BOX_X:-640} ${BOX_Y:-730}; sleep 1; python3 -I vm.py type "$message"; sleep 1
rm -f $R/shots/.watch.stop $R/shots/.sent
start=$($R/ssh.sh 'date +%s')
( sleep 1; python3 -I vm.py click ${SEND_X:-832} ${SEND_Y:-757}
  # stop watching a few seconds after the press arrives in TEST WINDOW, or after a refusal shows up in the log
  sleep 6; if ./runlog.sh "$start" | grep -q " user "; then echo yes > $R/shots/.sent; else touch $R/shots/.watch.stop; exit 0; fi
  for i in $(seq $((seconds / 3))); do sleep 3; now=$($R/ssh.sh 'grep -c "\"press\"" /tmp/window.log 2>/dev/null || true'); [ "${now:-0}" -gt "${before:-0}" ] && break; done
  sleep 4; touch $R/shots/.watch.stop ) &
python3 watch.py live "$seconds" "$name-prompt"
wait
echo "message received by the node: $(cat $R/shots/.sent 2>/dev/null || echo NO - nothing was sent, the app was not in front)"
echo "presses in TEST WINDOW before: ${before:-0}, after: $($R/ssh.sh 'grep -c "\"press\"" /tmp/window.log 2>/dev/null || true')"
echo "extension log since:"; $R/ssh.sh "tail -n +$((lines + 1)) ~/.autobyteus/server-data/extensions/desktop-control/extension.log | cut -c1-200"
python3 -I vm.py shot "$name"
