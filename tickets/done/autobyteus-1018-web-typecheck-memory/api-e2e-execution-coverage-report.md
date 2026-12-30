# API/E2E Execution Coverage Report

## Round
Initial IR-001, SR-001 → SR-003 (DEC-004 then DEC-005, evidence ownership only), no prior round or base merge. See api-e2e-coverage-investigation.md, api-e2e-test-progress.md, api-e2e-revision-record.md. Evidence: /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-1018-web-typecheck-memory/tickets/in-progress/autobyteus-1018-web-typecheck-memory/evidence/

## Routing Classification
Small / Low, Direct Low-Risk → Delivery on pass. Test review: Not Required — direct low-risk route.

## Tested Builds And Environments
Local: 89a6119c3a (source ad1c48d7bb) macOS arm64, Node 22.23.1, pnpm 10.28.2. Commands relative to repo root unless noted. Reused evidence per implementation-handoff.md Checks Run.

## Cases
|ID|UC/AC|Boundary|Command or steps|Env|Result|Evidence|Look for|Notes|
|---|---|---|---|---|---|---|---|---|
|API-01|001–005 / 001,002,004,006,007|Nested CLI, runner, shared server gate, guards|Reuse IMP-01–09|IR-001|Pass|IMP-01-before.txt, IMP-02-03-spec.txt, IMP-04-fresh.txt, IMP-05-headroom.txt, IMP-06-after-build.txt, IMP-07-server.txt, IMP-08-gates.txt, IMP-09-failure.txt|Original SIGABRT and expected red, 48 green, ../../node_modules, 0/84 twice, 58 at 4608, 0/712, zero exits on guards, baseline unchanged|Only ticket docs and logs since source. See Checks Run for individual commands and commits.|
|API-02|002,005 / 005|Desktop Release|github-integration/scripts/check-access.sh before dispatch|Local|Not Tested|API-02-access.txt|No GitHub access|No push/dispatch. Missing authorized integration; local builds cannot prove runner memory. DEC-005 assigns this to Delivery on integrated SHA, mandatory before merge.|
|API-08|001–005|Project|pnpm check:test-catalog; pnpm check:module-cycles --ticket|bc280b7c92|Pass|API-08-gates.txt|3783 tests; 0 new pairs, no finding|Target 952947ea34, base 6d2bf0d5a1; ticket only. Strict after integration.|
|API-03|002 / 003|Standalone cold gate|git -c pack.threads=1 clone -q --no-local --depth 1 <worktree> /private/tmp/<scratch>/solo; cd there; pnpm install --frozen-lockfile; nice -n 15 pnpm -C autobyteus-web typecheck|Local|Pass|API-03-standalone.txt|No parent workspace; 58/26/0/0, 0 production, 84 in 34, PASS|No prior build; same exclude; unchanged baseline.|
|API-05|005|others|Under env -i PATH, resolved temporary HOME, TMPDIR: node --test --test-concurrency=1 scripts/module-cycles/*.test.mjs scripts/test-catalog/*.test.mjs; pnpm -C autobyteus-ts exec vitest run tests/unit/others --maxWorkers=1; server exec vitest run on five directories in excerpt; test:integration:prepare then tests/integration/others --no-watch|Ticket and solo; see file|Pass|API-05-others.txt|116 + 4 + 185 + 1|See evidence for exact invocations. Sequential; no live provider.|
|API-06|005|Workspace harnesses|env -i PATH, resolved temporary HOME, TMPDIR: nice -n 15 pnpm test:native-input-history --maxWorkers=1 then same for test:conversation-order|Local solo after API-05|Pass|API-06-harnesses.txt|2 and 85 passed|Harness-defined expected failures count per Vitest; not proof of unrelated app behavior. One worker for load.|
|API-04|002,005|Fresh desktop build|git -c pack.threads=1 clone -q --no-local <solo> <mac>; in clone run hygiene and licensing, frozen install; in web build:electron:mac -- --arm64 per TESTING.md, then workflow lines 194–202 and 205–226 in root. Exact commands/settings in evidence.|Local mac clone|Pass|API-04-mac.txt|0/84, PASS, no demo code, signing skipped, DMG + ZIP, Prisma, ok: node-pty spawn probe, exit=0|Unsigned; no notarization, publication or hosted proof. Clean env and nice -n 15.|
|API-07|005|Mobile bundle and fixture|From mac clone: nice -n 15 pnpm -C autobyteus-web build:mobile-web, then clean env node autobyteus-web/tests/e2e/others/native-video-node.mjs --output-dir=<scratch>/stack --origin-host=10.0.2.2. GET /info then /mobile/ on loopback; POST /stop.|Local temporary data, fake AGY, ffmpeg encoder threads 2|Pass|API-07-mobile.txt|200 text/html, 3838 characters, correct /mobile/_nuxt/ base and stop 200|Initial setup 404: Electron generation replaced dist/public. Source server reads that path, not packaged mobile-web. Rebuilt per fixture instructions; no code change.|

## Acceptance-Criteria Proof
|Criterion|Critical here?|Cases|Result and direct observation|
|---|---|---|---|
|AC-001|Yes|API-01 / IMP-04|Proven — frozen nested install only, repository node_modules excluded, all four projects and 0/84. IMP-01 shows the original failure.|
|AC-002|Yes|API-01 / IMP-06|Proven — server dist present, totals identical.|
|AC-003|Yes|API-03|Proven — separate standalone frozen checkout, identical totals, baseline untouched.|
|AC-004|Yes|API-01 / IMP-05|Proven — 4608 = 75% of 6144 MB. Normal compiler exit 2 with exactly 58 expected errors in 27 files, no signal; max RSS 4,536,811,520 bytes.|
|AC-005|Delivery gate|API-02|**Not Proven / Not Tested here**, no GitHub integration. DEC-005 assigns the entire hosted check to Delivery on the integrated branch. Required before merge. No waiver or accepted risk. API-04 cannot prove it.|
|AC-006|Yes|API-01 / IMP-02,03,09|Proven — signal case red before fix, green after. Positive diagnostic and cause retained; incomplete totals, no false decrease; exit 1 and bytes unchanged even in update mode.|
|AC-007|Yes|API-01 / IMP-03|Proven — completed lower count still fails with file and count, no incomplete note; explicit shrink works.|

## Compatibility / Legacy Scope Check
Neither approved behavior nor diff/test assertions retain a legacy path or introduce a compatibility shim. No persisted-data transition, no baseline edit. No UI, preload or server endpoint change.

## Durable Coverage Changed In The Codebase
IR-001 updated autobyteus-web/scripts/__tests__/build-release/typecheckGate.spec.ts (API-01). No further adds, edits, moves or removals. Proportional review N/A.

## Dependencies Mocked Or Emulated
IMP-03/09 use child Node scripts for deterministic partial output, signals and unexpected exits. They exercise real process and file handling, not the allocator; IMP-01,04–06 and API-03 use the real compiler. Harnesses use synthetic histories, not live inference. No provider required.

## Validation Confidence Scorecard

Post-repository scores cover the API/E2E scope in SR-003. AC-005 is not counted as passed or as risk accepted; separate hard gate. Scores judge evidence quality, not statistical probability.

|Category|Repository|Final|Evidence, limitations and improvement|
|---|---|---|---|
|Requirements and criteria|100%|100%|API-01/03: all six assigned criteria observed, incl. 75% heap and exact baseline. Matrix still separately required.|
|Changed-boundary directness|100%|100%|Actual CLI and compiler, generated config and child termination, both runner callers.|
|Cross-boundary realism|95%|95%|API-01/03/04/06: real build and harness; API-07 confirmed served output but not a phone UI.|
|Environment fidelity|95%|95%|Independent nested/standalone clones and Mac packaging; hosted capacity only at Delivery.|
|Failure, edge and recovery|95%|95%|Original abort and red-before, partial signal and shrink refusal, complete correction. No new forced OOM on shared machine.|
|User surface / shell|N/A|N/A|Only CLI output and configuration changed. Packaging covered above, not app behavior.|
|Durable coverage|95%|95%|Gate regression spec plus actual executable gates. Future growth needs continued fresh builds, not a pinned memory snapshot.|

Repository mean: 580/6 = 96.7%.

## Broader Validation Decision
Required — API-07, project CLI fixture on real built server to see the generated mobile bundle served and finish the catalog group. No browser or user desktop session: no changed interaction, rendering or lifecycle. Hosted matrix is not replaced by this check.

## Final assessment

API-07 confirmed the actual mobile output is served after correct setup. The scores stay at 96.7% (simple mean, six applicable categories, none below 90%): it strengthens UC-005 without changing confidence in hosted memory limits. All critical API/E2E criteria directly proven. The default 95% threshold is met for that scope only. No UI, phone-device, signing, notarization or remote target proof claimed. Existing install warnings on the unbuilt devkit bin and duplicate store imports did not prevent builds.

## Latest Authoritative Result

**API-REV-001: Pass for assigned API/E2E checks. Not a merge authorization.** Evidence decisions sought 2026-12-30; DEC-005 (SR-003) replaces DEC-004's owner. Delivery must first integrate personal, run the impact plan and secret scan, then establish AC-005 via a successful build-only run for all five desktop targets on that candidate. Record the SHA, link, all outcomes, both Mac typecheck excerpts and no publication. No merge without this gate. A runner memory failure calls the design into question. No release requested.

## Temporary Methods and Cleanup
Both loopback fixture runs returned 200 to /stop and exited 0. Removed the owned scratch directory containing both clones, builds, isolated homes, raw logs, fixture data and temporary scripts; retained redacted excerpts in evidence/. No user app interaction or credential use. Pre-existing untracked SDK dist directories in the ticket checkout left alone.
