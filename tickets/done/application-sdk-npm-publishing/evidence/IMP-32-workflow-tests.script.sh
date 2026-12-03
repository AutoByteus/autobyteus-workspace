#!/bin/bash
# IMP-32 (CR-008): API/E2E's durable check of the workflow (the publish step run verbatim with the real npm against a stand-in registry), unchanged, with the npm of the verify job (10.9.9) and of the publish job (11.x).
unset NODE_ENV
cd /home/autobyteus/workspace/.codex/worktrees/application-sdk-npm-publishing
echo "test file last changed in: $(git log -1 --format='%h %s' -- scripts/tests/test_application_sdk_release_workflow.py | cut -c1-110)"
echo "test file differs from API/E2E's commit 70ba0ec139: $(git diff --name-only 70ba0ec139 HEAD -- scripts/tests/test_application_sdk_release_workflow.py | wc -l) files (0 = unchanged)"
for NPMBIN in "" /tmp/ab45-npm11/node_modules/.bin; do
  [ -n "$NPMBIN" ] && export PATH="$NPMBIN:$PATH"
  echo; echo "=== npm $(npm --version) ($(command -v npm))"
  python3 -m unittest scripts/tests/test_application_sdk_release_workflow.py -v 2>&1 | sed -E 's/ \(scripts\.tests\.[^)]*\)//' | grep -E "\.\.\. |^Ran |^OK|^FAILED"
done
