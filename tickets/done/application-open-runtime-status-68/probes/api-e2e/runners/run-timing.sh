#!/bin/bash
# API-68-20: branch then base, one after the other, with the load before and after each.
for side in branch:/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-68-application-open-runtime-status base:/home/ryan-ai/hdd_drive/autobyteus_org/scratch-68-api-e2e/base; do name=${side%%:*}; checkout=${side#*:}
  uptime
  node /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-68-application-open-runtime-status/tickets/in-progress/application-open-runtime-status-68/probes/api-e2e/open-timing-before-after.mjs "$checkout" /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-68-application-open-runtime-status /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-68-application-open-runtime-status/tickets/in-progress/application-open-runtime-status-68/evidence/api-e2e/API-68-20-timing-$name.json now,slow,never || echo "$name failed"
  uptime
done
