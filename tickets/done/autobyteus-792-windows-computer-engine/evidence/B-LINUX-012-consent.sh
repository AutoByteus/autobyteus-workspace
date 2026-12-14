#!/bin/bash
# consent.sh: stock restriction, no permission yet. What the user sees when opening the AppImage.
export DISPLAY=:99
Xvfb :99 -screen 0 1600x1000x24 >/tmp/t/out/xvfb.log 2>&1 & X=$!
sleep 2; openbox >/tmp/t/out/openbox.log 2>&1 & sleep 1
cd /tmp/t; ./app.AppImage >out/consent-run.log 2>&1 & A=$!
for i in $(seq 1 90); do wmctrl -l | grep -q 'Install AutoByteus' && break; sleep 1; done
sleep 3; wmctrl -l; import -window root out/L-00-ubuntu2404-dialog.png
wmctrl -c 'Install AutoByteus'; wait $A; echo "app exit $?"
grep -E 'FATAL|installation|cancelled' out/consent-run.log | cut -c1-200
kill $X
