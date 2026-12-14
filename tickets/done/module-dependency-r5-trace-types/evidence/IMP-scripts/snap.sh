#!/bin/sh
# AC-002: the loop event-sequence snapshot is untouched by the run.
f=autobyteus-ts/tests/integration/agent/__snapshots__/agent-loop-event-sequence.test.ts.snap
echo "snapshot lines naming llm_request_recovery: $(grep -c 'llm_request_recovery' $f)"
if git diff --quiet HEAD -- "$f" && [ -z "$(git status --porcelain -- "$f")" ]; then echo "snapshot unchanged: yes"; else echo "snapshot unchanged: NO"; git status --porcelain -- "$f"; exit 1; fi
