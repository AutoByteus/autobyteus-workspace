#!/bin/bash
# API-68-22: release-application-sdk.yml, "Test the publish step with the real npm", the second pass with the publish
# job's npm. Usage, cwd = a clean clone: run-publish-step-with-publish-npm.sh <empty folder for that npm>
set -euo pipefail
export HOME="$1-home"; mkdir -p "$HOME" "$1"
echo "clone at $(git rev-parse --short=10 HEAD)"
echo "host's npm: $(npm --version)"
npm install --prefix "$1" --no-audit --no-fund 'npm@^11.5.1'
export PATH="$1/node_modules/.bin:$PATH"
test "$(command -v npm)" = "$1/node_modules/.bin/npm"
echo "the publish job's npm: $(npm --version)"
python3 -m unittest scripts/tests/test_application_sdk_release_workflow.py -v
