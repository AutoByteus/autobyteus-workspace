#!/bin/bash
# IMP-34 (CR-008): the verify job's dry-run step and the publish step, each extracted verbatim from the workflow, run with the real npm. What npm is handed, and what it does with it.
#  (a) the dry-run step on the four tarballs `pnpm pack` makes from this tree, in ${RUNNER_TEMP}/application-sdk-tarballs, with npm 10.9.9 and 11.21.3, against the real registry, anonymously (an empty HOME, no token): it publishes nothing.
#  (b) the publish step with the real npm against the stand-in registry (the durable check's), NPM_CONFIG_DRY_RUN=true: the arguments npm was called with.
unset NODE_ENV NODE_AUTH_TOKEN NPM_TOKEN
cd /home/autobyteus/workspace/.codex/worktrees/application-sdk-npm-publishing
W=$PWD
S=/tmp/ab45-imp34-steps; rm -rf $S; mkdir -p $S
python3 - <<'PY'
import sys
sys.path.insert(0, '.')
from scripts.tests import test_application_sdk_release_workflow as t
open('/tmp/ab45-imp34-steps/dry-run.sh', 'w').write(t.step_run('verify', 'Dry-run npm publish for each tarball'))
open('/tmp/ab45-imp34-steps/publish.sh', 'w').write(t.step_run('publish', t.PUBLISH_STEP))
PY
echo "--- the verify job's dry-run step (verbatim):"; cat $S/dry-run.sh
echo "--- the publish step, the lines that build and use the tarball path (verbatim):"; grep -nE 'directory=|tarball=|npm publish|tar -xzOf' $S/publish.sh
echo "--- the publish job's download-artifact path and the verify job's upload and pack folders:"
grep -nE "path: |--keep" .github/workflows/release-application-sdk.yml | sed 's/^/  /'

for NPMBIN in "" /tmp/ab45-npm11/node_modules/.bin; do
  (
    [ -n "$NPMBIN" ] && export PATH="$NPMBIN:$PATH"
    REAL_NPM=$(command -v npm)
    echo; echo "=== (a) the dry-run step, npm $(npm --version), real registry, no credential"
    R=$(mktemp -d /tmp/ab45-imp34-rt-XXXX); H=$(mktemp -d /tmp/ab45-imp34-home-XXXX); B=$(mktemp -d /tmp/ab45-imp34-bin-XXXX)
    mkdir -p $R/application-sdk-tarballs && cp /tmp/ab45-imp34/*.tgz $R/application-sdk-tarballs/
    printf '#!/usr/bin/env bash\necho "npm call: $*" >> %s/calls.txt\nexec "%s" "$@"\n' "$B" "$REAL_NPM" > $B/npm; chmod +x $B/npm
    env -i PATH="$B:$(dirname "$(command -v node)"):$(dirname "$REAL_NPM"):/usr/bin:/bin" HOME=$H RUNNER_TEMP=$R NPM_CONFIG_UPDATE_NOTIFIER=false NPM_CONFIG_FUND=false NPM_CONFIG_AUDIT=false bash -e $S/dry-run.sh 2>&1 | grep -E "^\+ |npm error|npm warn publish|\(dry-run\)" 
    echo "step exit ${PIPESTATUS[0]}"
    echo "calls:"; sed "s#$R#\${RUNNER_TEMP}#; s/^/  /" $B/calls.txt
    rm -rf $R $H $B
  )
done

for NPMBIN in "" /tmp/ab45-npm11/node_modules/.bin; do
  (
    [ -n "$NPMBIN" ] && export PATH="$NPMBIN:$PATH"
    echo; echo "=== (b) the publish step, npm $(npm --version), stand-in registry, NPM_CONFIG_DRY_RUN=true"
    python3 - <<'PY'
import sys, re
sys.path.insert(0, '.')
from scripts.tests import test_application_sdk_release_workflow as t
case = t.ApplicationSdkPublishStepTest('test_npm_reads_each_tarball_as_a_file_and_publishes_the_four_in_order')
step = case.run_publish_step()
print('step exit', step.result.returncode)
print('git or ssh calls (a tarball read as a repository):', len(step.git_calls))
print('reported:', re.findall(r'^\+ (\S+)$', step.output, re.M))
for call in step.npm_calls:
    if call.startswith('publish '):
        print('npm call:', re.sub(r'/[^ ]*/(runner-temp)/', r'${RUNNER_TEMP}/', call))
PY
  )
done
