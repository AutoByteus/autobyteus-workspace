#!/bin/sh
# test-only stand-in for "a Chrome or Edge in a non-standard place" (AUTOBYTEUS_DEVELOPMENT_BROWSER_EXECUTABLE): the machine's Chromium run headless and without its sandbox (root, no display)
exec /usr/bin/chromium --headless=new --no-sandbox --disable-gpu "$@"
