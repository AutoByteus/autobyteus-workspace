#!/bin/bash
# The hand edits of one move run (autobyteus-823 design step 5): the text references the move tool left for review
# (reference_sweep.py lists them) and the dynamic paths it could not rewrite. Each edit is its own logged run,
# <run>-zm<nn>, sorted after its move run, so compare_runs.py replays it in order with its own coordinates.
# Paths are the files' paths at the time of the edit (a file a later run moves is edited at its old path).
# usage: probes/manual_edits.sh <repo> <run>    (run: r01-server-unit, r03-server-e2e, r05-web-components, r06-web-tests)
set -euo pipefail
repo=$1
run=$2
here=$(cd "$(dirname "$0")" && pwd)
log="$here/../evidence/IMP-06-moves/$run-manual-log.tsv"
n=0
e() { n=$((n + 1)); python3 -I "$here/manual_edit.py" "$repo" "$log" "$(printf '%s-zm%02d' "$run" $n)" "$@"; }

case $run in
r01-server-unit)
  e TESTING.md 121 'tests/architecture/web-generated-graphql-current.test.ts' 'tests/architecture/others/web-generated-graphql-current.test.ts'
  e TESTING.md 376 'tests/architecture/tracked-imports.test.ts' 'tests/architecture/others/tracked-imports.test.ts'
  e TESTING.md 415 'tests/architecture/e2e-node-credential-paths.test.ts' 'tests/architecture/others/e2e-node-credential-paths.test.ts'
  e autobyteus-server-ts/docs/modules/run_events.md 173 'tests/unit/agent-execution/standalone-in-place-runtime-switch.test.ts' 'tests/unit/agent-execution/runtime-switch/standalone-in-place-runtime-switch.test.ts'
  e autobyteus-server-ts/docs/modules/run_events.md 178 'tests/unit/agent-team-execution/team-member-runtime-switch.test.ts' 'tests/unit/agent-team-execution/runtime-switch/team-member-runtime-switch.test.ts'
  e autobyteus-web/README.md 498 'tests/architecture/web-generated-graphql-current.test.ts' 'tests/architecture/others/web-generated-graphql-current.test.ts'
  e docs/design-cases.md 607 'tests/architecture/application-framework-boundaries.test.ts' 'tests/architecture/others/application-framework-boundaries.test.ts'
  e autobyteus-web/tests/e2e/definition-avatars-probe.mjs 342 'tests/unit/api/rest/definition-avatars.test.ts' 'tests/unit/api/rest/agent-definitions/definition-avatars.test.ts'
  # moved one level down (others/): its it.each paths are read with new URL(path, import.meta.url), a dynamic path
  e autobyteus-server-ts/tests/unit/secret-management/others/live-e2e-compaction-boundary.test.ts 27 "'../../../../test-support/live-e2e/live-e2e-harness.ts'" "'../../../../../test-support/live-e2e/live-e2e-harness.ts'"
  e autobyteus-server-ts/tests/unit/secret-management/others/live-e2e-compaction-boundary.test.ts 28 "'../../e2e/secret-management/real-e2e-provider-capabilities.e2e.test.ts'" "'../../../e2e/secret-management/real-e2e-provider-capabilities.e2e.test.ts'"
  ;;
r03-server-e2e)
  e autobyteus-server-ts/tests/e2e/projects/projects/project-mutation-node-locality.e2e.test.ts 4 'tests/e2e/projects/project-mutation-node-locality.e2e.test.ts' 'tests/e2e/projects/projects/project-mutation-node-locality.e2e.test.ts'
  e autobyteus-web/docs/projects.md 864 'tests/e2e/projects/project-change-feed.e2e.test.ts' 'tests/e2e/projects/projects/project-change-feed.e2e.test.ts'
  e autobyteus-web/tests/e2e/runtime-error-transport-probe.mjs 4 'tests/e2e/runtime/agy-failure-transport.e2e.test.ts' 'tests/e2e/runtime/antigravity-runtime/agy-failure-transport.e2e.test.ts'
  e scripts/release_smoke.py 39 'tests/e2e/runtime/workspace-skill-links-live.e2e.test.ts' 'tests/e2e/runtime/skills/workspace-skill-links-live.e2e.test.ts'
  e scripts/release_smoke.py 40 'tests/e2e/runtime/agy-linked-skills-transport.e2e.test.ts' 'tests/e2e/runtime/antigravity-runtime/agy-linked-skills-transport.e2e.test.ts'
  e scripts/release_smoke.py 41 'tests/e2e/runtime/configured-skill-on-demand-loading.e2e.test.ts' 'tests/e2e/runtime/skills/configured-skill-on-demand-loading.e2e.test.ts'
  e scripts/tests/test_release_smoke.py 46 'tests/e2e/runtime/workspace-skill-links-live.e2e.test.ts' 'tests/e2e/runtime/skills/workspace-skill-links-live.e2e.test.ts'
  e scripts/tests/test_release_smoke.py 48 'tests/e2e/runtime/workspace-skill-links-live.e2e.test.ts' 'tests/e2e/runtime/skills/workspace-skill-links-live.e2e.test.ts'
  e scripts/tests/test_release_smoke.py 50 'tests/e2e/runtime/workspace-skill-links-live.e2e.test.ts' 'tests/e2e/runtime/skills/workspace-skill-links-live.e2e.test.ts'
  e test-support/live-e2e/run-live-e2e.mjs 43 'tests/e2e/secret-management/real-e2e-provider-capabilities.e2e.test.ts' 'tests/e2e/secret-management/node-access/real-e2e-provider-capabilities.e2e.test.ts'
  e test-support/live-e2e/run-live-e2e.mjs 44 'tests/e2e/secret-management/real-e2e-compaction-quality.e2e.test.ts' 'tests/e2e/secret-management/compaction/real-e2e-compaction-quality.e2e.test.ts'
  e autobyteus-server-ts/tests/unit/secret-management/others/live-e2e-compaction-boundary.test.ts 28 "'../../../e2e/secret-management/real-e2e-provider-capabilities.e2e.test.ts'" "'../../../e2e/secret-management/node-access/real-e2e-provider-capabilities.e2e.test.ts'"
  ;;
r05-web-components)
  e autobyteus-web/docs/chat.md 664 'pages/__tests__/workspace-chat-redirect.spec.ts' 'pages/__tests__/workspaces/workspace-chat-redirect.spec.ts'
  ;;
r06-web-tests)
  e TESTING.md 74 'tests/e2e/mobile-shell-case-ids.mjs' 'tests/e2e/helpers/mobile-shell-case-ids.mjs'
  e TESTING.md 121 'scripts/__tests__/mobileBuildChecks.spec.ts' 'scripts/__tests__/build-release/mobileBuildChecks.spec.ts'
  e autobyteus-web/package.json 55 'node tests/e2e/mobile-demo-sheets-probe.mjs' 'node tests/e2e/phone/mobile-demo-sheets-probe.mjs'
  e autobyteus-web/package.json 55 'node tests/e2e/mobile-demo-upload-probe.mjs' 'node tests/e2e/phone/mobile-demo-upload-probe.mjs'
  e autobyteus-web/package.json 55 'node tests/e2e/mobile-demo-final-probe.mjs' 'node tests/e2e/phone/mobile-demo-final-probe.mjs'
  e scripts/check-declared-imports.mjs 36 'tests/e2e/token-statistics-seed.mjs' 'tests/e2e/helpers/token-statistics-seed.mjs'
  ;;
*) echo "no hand edits for $run"; exit 0 ;;
esac
