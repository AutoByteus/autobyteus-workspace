#!/bin/sh
# Server type gate on a clean clone; the frontend SDK dist and core's new module are checked around it.
sdk=autobyteus-application-frontend-sdk/dist
state() { if [ -e "$sdk" ]; then echo "SDK dist $1: present"; else echo "SDK dist $1: absent"; fi; }
state before
echo "core dist has the new module before the gate: $([ -e autobyteus-ts/dist/memory/llm-request-recovery-trace.js ] && echo yes || echo no)"
rc=0
pnpm -C autobyteus-server-ts typecheck || rc=$?
echo "core dist has the new module after prepare: $([ -e autobyteus-ts/dist/memory/llm-request-recovery-trace.js ] && echo yes || echo no)"
state after
exit $rc
