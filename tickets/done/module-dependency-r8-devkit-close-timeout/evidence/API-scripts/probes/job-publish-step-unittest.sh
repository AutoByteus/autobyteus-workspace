set -u
echo "runner-side npm: $(npm --version 2>&1 | head -1)"
echo "=== python3 -m unittest scripts/tests/test_application_sdk_release_workflow.py -v   (the job's first unittest run, with the machine's npm)"
python3 -m unittest scripts/tests/test_application_sdk_release_workflow.py -v 2>&1 | tail -40
echo "unittest exit ${PIPESTATUS[0]}"
echo "=== the job's second run uses 'npm install --prefix \$RUNNER_TEMP/publish-job-npm npm@^11.5.1' (needs the registry): tried here"
mkdir -p "$TMPDIR/publish-job-npm"
npm install --prefix "$TMPDIR/publish-job-npm" --no-audit --no-fund --offline npm@^11.5.1 2>&1 | tail -6
echo "npm install exit ${PIPESTATUS[0]}"
