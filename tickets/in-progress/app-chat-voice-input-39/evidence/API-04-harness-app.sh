#!/usr/bin/env bash
# evidence harness, autobyteus-39 API/E2E, 2026-12-22, commit a33b82c655; run from the scratch folder (node step.mjs <cdp port> <file>)
# isolated-app <start|restart|stop|list> for the unpacked build of this ticket's commit: own HOME, data root, display :99 and
# the private audio server (XDG_RUNTIME_DIR). Nothing of the user's session is passed on.
E=/home/ryan-ai/hdd_drive/ab39-e2e
cd $E/clone && exec env -i PATH="$E/appbin:$E/bin:/home/ryan-ai/.nvm/versions/node/v22.23.2/bin:/usr/local/bin:/usr/bin:/bin" \
  HOME=$E/apphome SHELL=/bin/bash LANG=en_US.UTF-8 TMPDIR=$E/tmp XDG_RUNTIME_DIR=$E/rt DISPLAY=:99 \
  CHROME_DEVEL_SANDBOX=/opt/google/chrome/chrome-sandbox \
  pnpm --silent isolated-app "$@"
