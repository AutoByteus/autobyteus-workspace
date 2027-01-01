# API/E2E Coverage Investigation — autobyteus-1018

## Independent Group Pick

Recorded before reading the implementation plan, from SR-001, the diff against 6d2bf0d5a1 and TEST-CATALOG.md.

| Group | Reason | Cross-cutting kind |
|---|---|---|
| build-release | Nuxt workspace, compiler limit, gate diagnostics and the desktop build that invokes them | #3 replaced limit/report; typecheckGate.spec.ts owns the expectations |
| others | Repository checks and source boundaries, including demo config | Mandatory every ticket |

Search across tests including gated files: no additional group asserts the old workspace, heap or report. Config mentions in composerFontSize and novnc-package-contract address independent fields; node-vocabulary comment and source-index fixture do not drive Nuxt resolution. Other workspaceDir hits concern app data, not Nuxt. No probe fixtures, shared test bootstrap or product behavior changed.

Union: both picks contain build-release (86, gate spec and actual build) and others (59, run all applicable checks). No difference.

## Investigation Meta / Current Requirement And Design Basis

Round 1, initial direct validation on codex/autobyteus-1018-web-typecheck-memory. SR-001: requirements-doc.md (approved), investigation-notes.md, solution-revision-record.md, design-spec.md, evidence/SD-01-heap-and-inputs.txt and handoff-architecture-design-complete.md. IR-001: implementation-handoff.md and implementation-revision-record.md. No prior round, supplements, independent review reports/records or delivery revision (Small/Low). Current plan here, history in api-e2e-revision-record.md after result.
Prove equal gates by location, 75% heap headroom and no false decreases from incomplete compilers without reducing coverage or changing baseline. No release.

## Supported Scenarios And Real Usage / Changed Behavior Summary

|UC|Status|Basis and consequence|
|---|---|---|
|001|Changed|DS-001 nested cold and server-built gates, generated exclude and reduced heap|
|002|Changed|DS-001 standalone cold gate, desktop build and runner matrix|
|003|Changed|DS-002 partial output and failure, include shared server caller and missing compiler|
|004|Passing through|DS-002 completed decrease still blocks until shrink|
|005|Passing through|DS-003 compare resolved config (SD-01), run Nuxt tests and desktop/mobile builds|

No unsupported or missing use cases; server caller and release preparation included as system checks.

## Changed Surface And Boundary Classification
Build CLI, process exit/report and release integration only. Actual compiler, Nuxt generation, shared server gate and packaged output matter; a developer Mac cannot establish hosted runner behavior. No domain/API, UI, auth, desktop lifecycle, worker or persisted data change. No compatibility path per diff + IR-001.

## Project Execution Discovery
Worktree: /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-1018-web-typecheck-memory. Root TESTING.md (no closer guideline); AGENTS.md, autobyteus-{web,server-ts}/AGENTS.md and README.md, web README.md, package.json scripts in root/web/server: Node 22, pnpm 10.28.2, frozen install; targeted Vitest non-watch, max two web workers; serialize heavy runs, check load. TEST-CATALOG.md selects tests; RELEASE.md Secret Gate and Build-only release run, .github/workflows/release-desktop.yml and scripts/desktop-release.sh: secret scan before push, publish_release=false; helper uses gh workflow run, not permitted via github-integration skill's own-login restriction. No GitHub integration here; request an evidence decision. No provider, production data or identity needed locally.
Build triggers vs 6d2bf0d5a1: autobyteus-web/{nuxt.config.ts,scripts/typecheck.mjs,scripts/__tests__/build-release/typecheckGate.spec.ts}, scripts/typecheck-gate/run-typecheck-gate.mjs. Use two separate fresh clones in /tmp, no earlier build, job order for second. Unsigned arm64, no app launch. Loopback-only test node with temporary data and clean resolved HOME under env -i, check ready then stop via its control port; remove owned temp paths. No shared server, vault or user app.

## Existing Durable Coverage Inventory

|Tests|Decision|Reason / coverage action|
|---|---|---|
|autobyteus-web/scripts/__tests__/build-release/typecheckGate.spec.ts|Still Valid after IR-001 update|Signal, observed diagnostic, unchanged file, complete shrink; inspect red/green AC-006/007 and other failure modes|
|Remaining build-release|Still Valid|Different package, launch, installer, signing or build policies; none tests compiler footprint directly. Use real builds instead of asserting a constant|
|others|Still Valid|Six web files in IMP-03. Run scripts, core, server, integration and harnesses; native-video-node is a fixture, smoke its setup and mobile serving, not phone UI|
|Other search hits|Out Of Scope|Independent settings per pick; application, runtime and provider suites do not assert gate inputs or diagnostics|

## Planned Cases

|Case|UC / AC|Reality check|Kind + boundary|Steps and rationale|
|---|---|---|---|---|
|API-01|001–005 / 001,002,004,006,007|No user sequence|Reused, local|IMP-01/02 before, IMP-03–09 after. Only ticket docs/evidence since ad1c48d7bb (diff checked); no base merge|
|API-02|002,005 / 005|No user sequence|Build-only workflow|After access check and scan, push branch and pnpm release:test --ref codex/autobyteus-1018-web-typecheck-memory; verify SHA and all jobs, no publish|
|API-03|002 / 003|No user sequence|CLI build|Standalone no-local clone, frozen install only then web gate; compare 0/84 and excludes|
|API-04|002,005 / 005 partial|No user sequence|Fresh-start build|Independent clone, hygiene/license, frozen install, TESTING.md unsigned Mac arm64 command, verify Prisma + terminal as workflow|
|API-05|005 / project|No user sequence|Existing tests|others scripts, core, server tests including integration after preparation|
|API-06|005 / project|No user sequence|Existing harnesses|Native input and conversation order under clean env, server built|
|API-07|005 / project|No user sequence|Existing fixture smoke|Build mobile web then native-video-node on loopback; verify readiness + bundle, stop|
|API-08|001–005 / project|No user sequence|Project checks|Ticket cycles, catalog; scan committed evidence|

Reality Checks: no extra user sequences. Progress log required.
Durable Coverage To Add / Update / Remove: none beyond IR-001. Checkout topology and memory are machine/build properties; real CLI/CI runs more meaningful than static expectations.
Not Tested / Infeasible: hosted targets need integration. Ambiguities or reroute triggers: none on behavior; escalate runner memory or standalone change per design.
Investigation decision: proceed with local checks, request AC-005 evidence decision in parallel.

SR-002 / DEC-004 (handoff-evidence-decision-DEC-004.md, bc280b7c92): no change to criteria or design and no accepted risk. The requested local login is explicitly prohibited by the integration skill after denied access; need authorized external execution or integration. No fallback.

SR-003 / DEC-005 (handoff-evidence-decision-DEC-005.md, 3c3430d2f5): API-02 remains Not Tested here. Delivery owns the mandatory pre-merge gate after integrating personal on the actual candidate, outside the local API/E2E verdict. No accepted risk, no remote action here and no merge on this verdict alone. Changes since 89a6119c3a are ticket-only.

Setup refinement: autobyteus-web/scripts/prepare-server.sh:161–166 runs the server and mobile web builds in the desktop job. Reuse those outputs in API-07 if present instead of separately building again. Run integration preparation and harnesses in the standalone checkout after its cold gate. autobyteus-web/vitest.config.mts and test-support/{native-input-history,conversation-order}/vitest.config.mts use the Nuxt test environment; limit to two workers (actual --maxWorkers=1 for load). autobyteus-server-ts/vitest.config.ts serializes files. No shared harness edits.

API-07 detail: fixture header specifies the Android emulator origin 10.0.2.2 (pairing-url-policy.ts rejects loopback in links). Keep actual proxy/node listeners and the GET on 127.0.0.1, never use or log the link. Verify /mobile/ HTTP 200 and /mobile/_nuxt/ asset base. No claim for phone UI.

API-07 setup correction: the API-04 mobile build is copied into resources/server/mobile-web before generate:electron replaces dist/public with dist/renderer. The fixture starts the source checkout's server, whose src/api/static/mobile-web.ts selects sibling dist/public, not the packaged copy. Do not reuse the intermediate build; rerun build:mobile-web immediately before the fixture as its header directs, in the same disposable clone. Keep the 404 and setup diagnosis; no production change.

## Group Evaluation

|Group|Files|Independent conclusion|Plan comparison|
|---|---|---|---|
|build-release|86 per pnpm test-catalog:files build-release, only typecheckGate.spec.ts edited|Still one feature. These guard creation and validation of distributable artifacts, including build tools, native installation and test launch infrastructure. API-04 actually invoked the gate before server preparation and packaging; separating this spec from build verification would obscure that dependency. No second feature introduced, no move.|Agrees with IR-001. Catalog API-08 green.|

Others unchanged: 59/59 files accounted for (6 via IMP-03, 48 via API-05, 4 via API-06, 1 setup fixture via API-07).
