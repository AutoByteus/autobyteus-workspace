#!/bin/sh
# The isolated-app command on my own display. Real HOME: the Claude CLI sign-in (as the live suites use it); XDG folders are scratch.
exec env -i PATH=<home>/.nvm/versions/node/v22.23.2/bin:<home>/.local/bin:/usr/bin:/bin HOME=<home> USER=<user> LOGNAME=<user> SHELL=/bin/bash LANG=C.UTF-8 \
  XDG_RUNTIME_DIR=<scratch>/desk/run XDG_CONFIG_HOME=<scratch>/desk/xdg/config XDG_CACHE_HOME=<scratch>/desk/xdg/cache XDG_DATA_HOME=<scratch>/desk/xdg/data \
  ${AB7_CODEX_HOME:+CODEX_HOME=$AB7_CODEX_HOME} DISPLAY=:87 DBUS_SESSION_BUS_ADDRESS=disabled: CHROME_DEVEL_SANDBOX=/opt/google/chrome/chrome-sandbox \
  <home>/.nvm/versions/node/v22.23.2/bin/node <worktree>/autobyteus-web/scripts/isolated-app/cli.mjs "$@"
