# API/E2E execution · autobyteus-884
API-REV-001 Medium / High, Darwin arm64. Commands from root unless noted.
## Cases
API- prefix omitted. Receipt = evidence/API-checks.txt (look up case ID); raw captures filtered to test outcomes and relevant nonprivate facts. Selected NI-02/07 (04a), NI-08 (05i) returns: evidence/API-node.txt. Failures are retained; dispositions below.

|ID|Scope|Command|Result|Evidence and notes|
|---|---|---|---|---|
|01|UC-001–009|IR-001 commands in receipts|Reused|IMP-05/06/07/10/11b/13/14/15/17/18/21–23/27, unchanged product files; see Checks Run, final runs supersede red. UI control not connected server.|
|02|AC-001|git clone --no-local . $D/fresh; from clone docker buildx build --platform linux/arm64 --progress plain --load -t g884-gc0xvm:local --build-arg CLI_INSTALL_CACHE_BUSTER=g884gc0xvm -f autobyteus-server-ts/docker/Dockerfile.monorepo .|Pass|API-checks.txt. New 6c809d3604 checkout; frozen Docker build; no mounted level.|
|02b|01 image|See receipt|Pass|API-checks.txt (02b)|
|02c|01 image|See receipt|Pass|API-checks.txt (02c)|
|02d|package from fresh clone|See receipt|Not Tested (cancelled)|API-checks.txt (02d)|
|02e|beta test fixture|docker create --name g884-gc0xvm-export g884-gc0xvm:local; docker cp g884-gc0xvm-export:/opt/autobyteus/server-package $D/pkg; docker rm -v g884-gc0xvm-export|Pass|02d buildx export stalled mid-file transfer (~12MB for 90s), cancelled. Use same built package via docker cp; never used partial output.|
|03a|prepare|See receipt|Pass|API-checks.txt (03a)|
|03b|09/10 real focused|See receipt|Fail|API-checks.txt (03b)|
|05a|image no level override|See receipt|Pass|API-checks.txt (05a)|
|05b|adoption + restarts|See receipt|Fail|API-checks.txt (05b)|
|05c|adoption + restarts|See receipt|Fail|API-checks.txt (05c)|
|03c|09/10 real focused|See receipt|Fail|API-checks.txt (03c)|
|05d|adoption + restarts|See receipt|Fail|API-checks.txt (05d)|
|03d|09/10 real focused|See receipt|Fail|API-checks.txt (03d)|
|05e|adoption + restarts|See receipt|Fail|API-checks.txt (05e)|
|03e|09/10 real focused|See receipt|Pass|API-checks.txt (03e)|
|05p|diagnostic copiesChanged during check|See receipt|Fail|API-checks.txt (05p)|
|05g|isolated CLI config control|See receipt|Pass|API-checks.txt (05g)|
|05h|isolated CLI config control|See receipt|Pass|API-checks.txt (05h)|
|05i|adoption + restarts|See receipt|Pass|API-checks.txt (05i)|
|04a|beta + package|See receipt|Pass|API-checks.txt (04a)|
|06a|server-types|See receipt|Pass|API-checks.txt (06a)|
|06b|scripted-GraphQL|See receipt|Fail|API-checks.txt (06b)|
|06e|catalog and cycles|See receipt|Pass|API-checks.txt (06e)|
|06f|catalog and cycles|See receipt|Pass|API-checks.txt (06f)|
|06g|catalog and cycles|See receipt|Pass|API-checks.txt (06g)|
|06h|catalog and cycles|See receipt|Pass|API-checks.txt (06h)|
|06i|catalog and cycles|See receipt|Pass|API-checks.txt (06i)|
|06b3|AR GraphQL recheck|See receipt|Pass|API-checks.txt (06b3)|
|06b2|AR-04 rerun|harness log setup|Not Tested|Stopped before launch; see 06b3 for passing 15/15.|
|08|Cleanup|Compare sorted Docker inventory to pre-run lists; remove owned image and transient checkout|Pass|No container or volume delta.|


## Round, tested builds and environments
2026-12-21 UTC. API-REV-001, Medium / High, reviewed route, CRR-001. Base 150b52b217; 6c809d3604 intake; executable source 4de5735244 unchanged. Test commits 1c458d10e1, 89f667a243, 7688ec0424. No merge with newer personal. Cases and timestamps above in run order. In evidence/API-checks.txt find a case by line beginning with its ID, commands include their launch environment (quote Vitest -t patterns as a single string). Headers show HEAD at start, not uncommitted fixture edits. Local Docker 29 on Darwin ARM64. Disposable app state, synthetic keys and sign-in markers only. Real signed-out Grok clients with a local HTTP stand-in, no account, vault, live app, deployed nodes or paid model. Only the package-on-old-image path uses the level mount. The CLI smoke, adoption and rollback checks on the new image have **no** package, level or executable replacement.

## Preliminary classification — APIF-001 (UC-004, AC-008 with AC-006 adoption)
**Fail.** Recreating the older node can show the previous Grok version on the new channel. 05c: the real launcher was 2.0.25 [unified]; the non-CHECKING GraphQL row already had channel unified and a latest version, but installedVersion was 1.0.106. A later successful startup does not resolve that observation. No evidence that the underlying stored copy was lost.

05p reproduces the order in isolation: first command in flight, active copy changes, copiesChanged calls checkInBackground, old command returns, latest reads the new channel. Actual status after completion: installed 1.0.106, latest 2.0.25, unified, updateAvailable. Second explicit check returns installed 2.0.25/upToDate. Expected this on completion without another click. To reproduce, from root:
```sh
f=autobyteus-server-ts/tests/unit/runtime-management/agent-runtimes/api-status-at-adoption.test.ts
test ! -e "$f" || exit 1
cp tickets/in-progress/grok-node-managed-channels-884/probes/api-status-at-adoption.ts "$f"
trap 'rm "$f"' EXIT
(cd autobyteus-server-ts && node_modules/.bin/vitest run "${f#*/}" --no-watch)
```
See investigation for source path. Preliminary owner: product implementation (status / copy-change handling); Code Reviewer to determine failure origin, including scope of the pre-existing skip-while-checking guard. Do not mask with sleeps or another page refresh. Diagnostic probe uses real status service with controlled command completion, not a reconstruction of actual timestamps inside the container.

### Fixture resolutions
- 02d interrupted by tester (export stalled), 02e extracted the same built package. 03b/c/d only failed 1.x compact: a short default summary, non-agent-only fallback and one queued answer respectively were insufficient. 03e supplied a full default for the compact operation and proved both commands with recovery; 03b already passed both HTTP 400 variants per line and all 2.x compact paths.
- 05b sampled CHECKING; 05c waits for a settled channel. 05d/e compared a never-used config across a 1.x sign-in status read. 05g/h isolate 1.x's first-run marketplace write by hash even offline, no installer. Pre-seeded that existing-user flag, kept comparisons of all three files. 05d got through both restarts and auto update before that final config comparison.
- API-06b: 42/43. The scripted Claude AR-04 test required UPDATE_AVAILABLE on a still CHECKING row. runChange reports the operation result and starts the independent re-check; the test awaited only the operation. Neither that source nor the test was changed before this failure. Baseline test fix 39c5859a9d, e2e/runtime/runtime-management/agent-runtimes-graphql.e2e.test.ts, now awaits the settled recheck without changing any expected result. Distinct from 05c (already not CHECKING). 06b2 log setup stopped before Vitest ran; see 06b3 rerun. 06a baseline 840/272 unchanged before the wait-condition edit. 06e–i catalog, cycles, 116 script checks, 4 core and 18 Nuxt controls passed. Same existing edge at two depths as IMP-26: shared Grok release-channel facts, no reciprocal folder pair; no new API test production edges.


## Acceptance-Criteria Proof
See Cases and the corresponding section of evidence/API-checks.txt; IMP cases use the identically named evidence from IR-001. Criteria 014–015 are release work, not pre-merge sign-off.

|AC|Verdict|Look for|
|---|---|---|
|001|Proven locally, arm64 only|02/02b/c: actual level 4, native /usr/local/bin/grok, 2.0.25, no suffix after [unified] on combined streams, no global npm package; both homes offline. IMP-05/06/27 guards. Both architectures require build_only before merge.|
|002|Proven|04a NI-02 and NI-07: stable Update 1.0.106 to 1.0.116, Claude still RUNNING at first completion; [alpha] due to stale cache, stable current, unified offer only, clean staging, no home changes.|
|003|Proven|05i: running real Grok 1.x rejects Update and Switch; automatic updates enabled via API; no upgrade through one pass (75s), then automatic UPDATE to 1.0.116, not 2.x, after stop.|
|004|Proven|IMP-07/17/18 installer failure, skip and active-copy checks; no hanging real downloads required.|
|005|Proven|05i: back to 1.0.106 and restart, Switch back to retained unified, back and restart, stable update, back and restart. Stable channel and unified offer each time. No newer released unified existed; IMP-07 covers different newer version, as design Guidance allows.|
|006|Storage proven, status affected|05i: real npm 1.0.106 copied offline into old layout, synthetic pre-seenImage state in named volume, previous=1.0.106, actual launches before/after restart. IMP-07 previous layout. APIF-001 on first status read.|
|007|Proven, stand-in model|04a NI-07 GROK_AGENT unified after Switch: real CLI + launcher, real AutoByteus list_available_agents, two local model requests and streamed answer; synthetic file digests unchanged. 05i also exercised 1.x.|
|008|FAIL|05a fresh image, 05i successful adoption, IMP-11b/15 own/remote and desktop controls. Counterexample 05c + 05p. A UI assertion on a correct input cannot cover the inconsistent row.|
|009|Proven|03b four matching passes (real 1.0.116 & 2.0.25), local HTTP 400; failure text, joined answer before failure, next message. IMP-10/17.|
|010|Proven|03b 2.x, 03e 1.x, IMP-10/17. Manual with/without words, resumed; 2.x stopped manual and automatic start/end.|
|011|Proven|IMP-11b/15/21–23 xAI contacts in both locales; rendered keyboard and narrow-width checks. CR-001 doc still due.|
|012|Proven|04a NI-07 stable → unified → previous → restart → unified. Operation and channel rows; store holds single executables. 05i running-agent refusal. IMP-07/17 error recovery and IMP-11b/15 controls.|
|013|Proven|IMP-17/18 stopped/timed-out script, group cleanup and error.|
|014,015|Not Tested — Delivery only|No release, artifact, previous-to-published migration or downloaded image claim. Read SR-004 and implementation handoff.|


## Durable coverage and test surface
All test changes relative to 6c809d3604. No product edits or test removals. Paths below under autobyteus-server-ts/tests unless noted.
- support/grok-local-model.ts and e2e/helpers/grok-provider-turns.ts: HTTP 400, summary response, token-driven automatic threshold, joined recovery. e2e/runtime/grok-runtime/grok-build-real-versions.e2e.test.ts: compaction assertions. No paid suite.
- e2e/helpers/grok-node-installs.ts; e2e/runtime/runtime-management/agent-runtime-node-installs-container.e2e.test.ts: NI-02 Claude delay, NI-07 managed update/switch and real tool, NI-08 new image and persisted rollback. Fresh/adoption paths use the actual image; no sharing of the user's runtime or data. No database migration or compatibility installer. Prior version support intentional.
- support/docker-node-system-level.ts reads the level and produces a read-only mount for older-base package tests. Also wired to e2e/restart-resume/running-runs-docker-node.e2e.test.ts, e2e/integrations/github-private-repository-docker-node.e2e.test.ts, e2e/credential-proxy/codex-login-token-relay-docker.e2e.test.ts, Computers setup in e2e/computers/computer-live.e2e.test.ts and root TESTING.md. Not Tested: private GitHub, signed-in Codex and live Computers (no account access). Not necessary to accept a mount that does not change those flows.
- Ticket probe for the reviewer, not a passing regression: probes/api-status-at-adoption.ts. After repair, keep a deterministic check in the appropriate durable suite.
- Desktop component evidence is reused, not a live connected desktop run. Manager uses the same server operation. Assert the real server's returned status rather than trying to make a stale row look right with a UI-only test.

## Broader validation and confidence
The real CLI pair, build, container, persisted-data and local-model cases above go beyond scripted repository checks. Required because a mock cannot decide the real CLI tag, previous npm layout, event behavior or process startup. A bad settled status on a supported path blocks Pass at any average. No user-only evidence requested. Reassess after correction; no load override.
|Category|Repository only|With real boundaries|Evidence and remaining work|
|---|---:|---:|---|
|Requirements|50|50|Direct AC-008 counterexample. Rerun adoption and status regression.|
|Changed boundaries|80|96|Real image, actual clients, two production protocols. Confirm two-architecture release job.|
|Integration realism|75|94|Container plus real agent and local HTTP; no signed-in service (RK-001).|
|Environment and identity|75|94|Local ARM64, disposable authentic old npm binary, synthetic account state. No amd64 or real account.|
|Failure/lifecycle|75|80|Stop, recovery, previous, restart and timeouts covered; stale-on-switch unresolved.|
|User surface|90|90|IMP-11b/15 rendered controls; no connected desktop proof of the timing case.|
|Regression quality|85|91|Real-version and container tests, deterministic diagnostic must move to durable coverage after repair.|
|Simple mean|75.7|85.0|Fail, not a waiver.|

## Next round, cleanup and Delivery constraints
- Next Round on a reviewed fix: start with 05p, 05c/05i, status and install controls and changed dependencies. Finish the full unfiltered Grok versions suite (03f), remaining server integration/architecture and shared-status controls (06c/d/j–m, including running refusal, restart and conversation order), fresh unsigned macOS ARM64 build with hygiene/licensing, frozen install and bundled Prisma/terminal probes (07). Current results do not authorize a release. The realistic startup failure prevents sign-off; avoid a fresh desktop build of superseded status code. No signing, notarization or other desktop architectures tested.
- 08 cleanup: container and volume inventories identical to prior snapshot, disposable image untagged/removed, fresh clone and transient package deleted. Local receipts are filtered, selected facts only; temporary probe removed from unit tests. No changes to the three user nodes, apps, Grok files or accounts, no credentials captured.
- Delivery after validation: CR-001 correct autobyteus-web/docs/settings.md:747 xAI contacts. Keep RK-001 (signed-in Docker turn unverified), Task Manager answers in handoff.md (npm updater stays on 1.x; fixed node launcher unaffected; vendor installer plus node safety rules). Before merge: nonpublishing Server Docker Release build_only for both architectures. Check release hold lifted before one approved post-merge beta from personal; no stable, deployment or live changes. AC-014 all guide artifacts and “## What you need to do” in release-notes.md: recreate containers once with new image keeping root-home, data and Chromium volumes and Grok sign-in. AC-015 exercise published image fresh and recreated from preceding image with persisted 1.x, test-owned volumes only. See implementation-handoff.md release section.

## API-REV-001 result (historical)
**Fail — 85.0%, APIF-001.** Request focused failure-origin review, not successful-test review. No approval to merge or publish. High-risk test-code review still due on eventual Pass.

## API-REV-002 Cases

|Case|Boundary|Result|Evidence|
|---|---|---|---|
|05p|APIF-001 durable adoption ordering|Pass|API-R2.txt 05p (command and outcome)|
|05u|Grok channel unit control|Pass|API-R2.txt 05u (command and outcome)|
|06m|release scripts|Pass|API-R2.txt 06m (command and outcome)|
|05v|ordinary row and automatic update controls|Setup failure: 32 status tests passed, automation Not Tested|API-R2.txt 05v (command and outcome)|
|02/05c,i + 03f/06/07|Rebuilt image, adoption, remaining controls and builds|Not Tested yet|05:19–05:21 UTC one-minute load 24.79–37.93, limit 20. No heavy runs started. SD evidence decision requested; use actual runs once safe.|
|06n|Computers file, older-base mount, exclusive write and disposal|Pass|API-R2.txt 06n (command and outcome)|
|05w|copy listener and fallback|Pass|API-R2.txt 05w (command and outcome)|

### API-REV-002 checkpoint — paused pending scope, not a validation result
- APIF-001: 05p replaces the historical diagnostic with IR-002's four order-specific checks (page, background, stale version / channel and account responses). 4/4 passed; see evidence/API-R2.txt. No additional read to mask stale data. 05u 12/12, 05w 3/3 including the installer listener, 06m 30/30, 06n file/mount checks passed. CR-001 doc fixed in IR-002. FU-003 not reproduced.
- 05v is a missing prerequisite, **not an observed product failure**. agent-runtime-status-service passed 32/32; agent-runtime-update-automation did not load. The workspace link exists, but its package entrypoint autobyteus-application-sdk-contracts/dist/index.js is unbuilt. IMP-28 prepared SDK outputs; IMP-30 includes 10 passing automation tests on d5ea0fe881. On resumption run pnpm -C autobyteus-server-ts prepare:source before this control.
- DEC-011, SR-005 keeps actual image evidence mandatory. Superseding instruction at 05:22 UTC: **hold all heavy runs even at low load** pending the user decision on old npm copies, node 1.x and Switch. 02 image / 05c,05i adoption, 03f full versions, SDK preparation / shared controls and 07 fresh unsigned build not started. AC-008 stays open; no waiver, handoff, merge or release. Revise cases against the next authorized scope before running. No test processes, images or containers started by this round remain.
