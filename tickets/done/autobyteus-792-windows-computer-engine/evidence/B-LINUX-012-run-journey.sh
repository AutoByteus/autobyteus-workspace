#!/bin/bash
# run-journey.sh <out dir> [app args...]: a virtual screen with a window manager, then the journey.
export DISPLAY=:99
out=$1; shift
Xvfb :99 -screen 0 1600x1000x24 >"$out/xvfb.log" 2>&1 & X=$!
sleep 2; openbox >"$out/openbox.log" 2>&1 & sleep 1
cd /tmp/t
echo "data folder before start: $(ls -d "$HOME/.autobyteus" 2>/dev/null || echo none)"
node linux-journey.mjs /tmp/t/app.AppImage "$out" "$@"; echo "# exit $?"
kill $X
