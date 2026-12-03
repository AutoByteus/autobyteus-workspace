#!/usr/bin/env bash
# API-36: the OLD workflow test (a fake npm) and the NEW one (the real npm, a stand-in registry) on the same defective workflow, in the fresh clone.
# args: <fresh clone> <old test file> <new test file>
set -uo pipefail
CLONE=$1 OLD=$2 NEW=$3
cd "$CLONE"
echo "HEAD $(git rev-parse HEAD); workflow sha256 $(sha256sum .github/workflows/release-application-sdk.yml | cut -c1-16); node $(node -v); real npm on PATH $(npm -v); python $(python3 --version)"
echo "workflow diff against the tag commit c7810e742c: $(git diff --stat c7810e742c HEAD -- .github/workflows/release-application-sdk.yml | wc -l) lines of stat (0 = identical)"
cp "$OLD" scripts/tests/test_old_blind.py
echo; echo "=== OLD file (fake npm that records the argument), defective workflow"
python3 -m unittest scripts/tests/test_old_blind.py -v 2>&1 | grep -E "^test_|^Ran|^OK|^FAILED" | sed 's/ (scripts[^)]*)//'
rm -f scripts/tests/test_old_blind.py
cp "$NEW" scripts/tests/test_application_sdk_release_workflow.py
echo; echo "=== NEW file (real npm), defective workflow"
python3 -m unittest scripts/tests/test_application_sdk_release_workflow.py -v 2>&1 | cut -c1-330
