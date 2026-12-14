#!/bin/sh
# Server type gate with the frontend SDK build output checked before and after.
dist=autobyteus-application-frontend-sdk/dist
state() { if [ -e "$dist" ]; then echo "SDK dist $1: present ($dist)"; else echo "SDK dist $1: absent ($dist)"; fi; }
state before
rc=0
pnpm -C autobyteus-server-ts typecheck || rc=$?
state after
exit $rc
