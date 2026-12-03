#!/usr/bin/env bash
# API-41: the durable workflow check (scripts/tests/test_application_sdk_release_workflow.py) on the FIXED workflow, in the fresh clone of API-40,
# once with npm 10.9.9 (the verify job's npm) and once with npm 11.21.3 (the publish job's), the way the verify job's first step runs it.
# args: <fresh clone> <npm 11 bin folder>
set -uo pipefail
CLONE=$1 NPM11BIN=$2
cd "$CLONE"
echo "HEAD $(git rev-parse HEAD)"
echo "workflow changed against the tag commit c7810e742c: $(git diff --numstat c7810e742c HEAD -- .github/workflows/release-application-sdk.yml | awk '{print "+"$1" -"$2}')"
echo "test file identical to my round-5 commit 70ba0ec139: $(git diff --quiet 70ba0ec139 HEAD -- scripts/tests/test_application_sdk_release_workflow.py && echo yes || echo NO)"
echo "wiring step identical to 70ba0ec139 (the lines of the verify job's first step): $(diff <(git show 70ba0ec139:.github/workflows/release-application-sdk.yml | grep -A3 'Test the publish step with the real npm') <(grep -A3 'Test the publish step with the real npm' .github/workflows/release-application-sdk.yml) >/dev/null && echo yes || echo NO)"
echo "python $(python3 --version)"
for label in "npm 10.9.9 (the verify job's)" "npm 11.21.3 (the publish job's)"; do
  if [[ $label == *11.21.3* ]]; then export PATH="$NPM11BIN:$PATH"; fi
  echo; echo "=== $label: $(npm --version)"
  python3 -m unittest scripts/tests/test_application_sdk_release_workflow.py -v 2>&1 | sed -E 's/ \(scripts[^)]*\)//' | cut -c1-200
  echo "exit ${PIPESTATUS[0]}"
done
