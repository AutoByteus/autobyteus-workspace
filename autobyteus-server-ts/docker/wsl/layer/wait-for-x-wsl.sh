#!/bin/bash
# Usage: wait-for-x-wsl.sh PROGRAM [ARG...]
# Start an X program only once its X server listens. Supervisor starts the desktop's
# programs together with Xvnc, and an X program that finds no X socket falls back to
# TCP 127.0.0.1, which WSL's mirrored mode never refuses: the connect hangs for about
# two minutes and the desktop stays black (microsoft/WSL#10855).
socket=/tmp/.X11-unix/X${DISPLAY#:}
for ((i = 0; i < ${WAIT_FOR_X_SECONDS:-30} * 10; i++)); do
  [[ -S $socket ]] && break
  sleep 0.1
done
# Start it either way: without a server the program behaves as it would have.
exec "$@"
