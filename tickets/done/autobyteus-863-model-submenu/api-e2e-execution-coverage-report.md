# API/E2E Execution Coverage Report — autobyteus-863
**Current: API-REV-002 — Fail, release recovery (below).**

## Round 1 / routing
1, direct IR-001, SR-001 → SR-002 (release only), Small / Low → Delivery on pass. Test review Not Required — direct low-risk route. No prior round, no base merge. See api-e2e-coverage-investigation.md, api-e2e-test-progress.md and api-e2e-revision-record.md API-REV-001.
Evidence: /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-863-model-submenu/tickets/done/autobyteus-863-model-submenu/evidence

## Tested Builds And Environments
Root commands, Darwin arm64, Node 22.23.1, pnpm 10.28.2, 2026-12-16. ENV-1 per implementation handoff.

## Cases
|Case|UC / AC|Boundary|Command or steps|Env|Result|Evidence|Look for|Notes|
|---|---|---|---|---|---|---|---|---|
|API-01|001–006 / 001,003–005|card and controls|Reused IMP-01 through IMP-08; see Checks Run|ENV-1|Pass|See implementation-handoff.md|2 red → 2 green; 255/255; application screenshot|Only tickets since 04ad2a2354ec at intake; later probe scripts do not change product/specs; preview is not workspace proof.|
|API-02|all|project gates|node --check four changed scripts; pnpm check:test-catalog; python3 scripts/check_licensing.py; python3 scripts/check_repository_artifact_hygiene.py; pnpm check:module-cycles --ticket; pnpm -C autobyteus-web typecheck; pnpm -C autobyteus-server-ts typecheck|ENV-2|Pass|API-02-gates.txt|3657 files OK, MENU-863 registered, review: no finding, production errors: 0 both|bbde42304dda for syntax/catalog/global checks; clean df67b79b51d3 ticket cycles vs origin/personal target and base d3474a7b99, no warnings. Typechecks df67b79b51d3; web 85/35, server 848/275 at baselines, existing Nuxt duplicated import warnings. Full logs /tmp/api863.b6REty/{web,server}.txt.|

## Post-repository confidence and broader-validation decision
AC proof 50% (real layout missing), boundary directness 90% (real controls, not workspace), integration 75% (preview feedback only), environment 75% (simulated chrome), edge/recovery 90% (unit and preview), user surface 75% (simulated docks), durable 90% (red/green; new probe not yet exercised): 545/7 = 77.9%. **Required — Browser** to close AC-002–004, draft/keyboard, and direct caller gaps. Reuse scoped Nuxt coverage for AC-005. Not a shell change. SR-002 (39602816d5, handoff-sr-002.md) adds post-finalization AC-006 to delivery only.

ENV-2 as above, low priority, serialized. ENV-3: same host, probe commits as listed, worktree build, isolated loopback node, test owner, Nuxt dev, headless Chrome 159.0.8154.107, en-US. Clean env and invocation in evidence headers. No live credentials. D=/tmp/api863.b6REty. API-03 uses scripted Codex discovery plus LM Studio stand-in. API-04 uses scripted AGY + native stand-in. API-05 uses scripted CLI accounts and a scratch application package.

## Browser cases
|Case|UC / AC|Boundary|Command or steps|Env|Result|Evidence|Look for|Notes|
|---|---|---|---|---|---|---|---|---|
|API-03|001–003 / 001–004 QR-001|actual Team workspace, browser → node|pnpm -C autobyteus-server-ts build; pnpm -C autobyteus-web test:e2e:settings-model-drill-in --output-dir $D/menu2|ENV-3 de53dc798f68|Pass|API-03-browser.txt (menu2 section)|MENU-863 Pass; worker stopped, both docks, 14 name ranges per width, scrollTop 159, GPT-5.6-MINI, Save enabled, draftPreserved + no browser errors|Build df67b79b51d3; first attempt there failed checking metadata, see API-03-initial.png and investigation. Only case changed. Full title retained; reasoning suffix can ellipsize. Cancel between widths, no member persistence claimed.|
|API-04|003 / 001,003|standalone root|pnpm -C autobyteus-web test:e2e:runtime-switch --output-dir $D/standalone|ENV-3 de53dc798f68|Pass|API-04-standalone.txt|RSW-01 Pass; RSW-02 Pass; server pending switch after Save, reload marker|Separate saved runs in opposite directions, not a lifecycle or repeated-switch qualification.|
|API-05|003 / 001, ASM-001|application team profile|pnpm -C autobyteus-web test:e2e:application-setup-without-default-runtime --output-dir=$D/app|ENV-3 de53dc798f68|Pass|API-05-application.txt|S01–05 Pass; S02 writer and reviewer M2, S03 reset and next run|Real app configuration, next-run readback; scripted sign-in states.|
|API-03 (final)|001–003 / 001–004 QR-001|actual Team workspace|pnpm -C autobyteus-web test:e2e:settings-model-drill-in --output-dir $D/menu3|ENV-3 4dc178e94524|Pass|API-03-browser.txt (last run), API-03-{1440,1024}-{runtimes,models,last,choice}.png from this run|all runtime kinds, 14 complete display names and hit tests, chip and title, Save, draftPreserved|New synchronization and chip/subject checks. API-04/05 unaffected by this case-only change.|
|API-06|all|final gates|node --check MENU-863 and runner; pnpm check:test-catalog; python3 scripts/check_licensing.py; python3 scripts/check_repository_artifact_hygiene.py; pnpm check:module-cycles --ticket|ENV-2 bc5e45f61b|Pass|API-06-final.txt|3657 files OK, no new pairs; review: no finding|Clean HEAD vs origin/personal merge base d3474a7b99, no warnings. Since API-02, only mjs test edits and ticket; types and guards still valid.|

## Acceptance-Criteria Proof

|AC (all Must)|Cases|Result and observations|
|---|---|---|
|001|API-01/03/04/05|Proven. IMP-01/02 fail then pass at hover on focused and root cards. No side submenu. Click replaces runtime rows with Back and the Codex list.|
|002|API-03 final|Proven. Actual Runs tree → worker selected and stopped → Team Configuration → This agent, Activity open. At 1440×900, menu x=460–764 in 323–988; 1024×768 after dragging Activity divider, x=331–614 in 323–622. All six runtime rows and 14 Codex names within bounds. Each model row scrolled into view and name hit-tested at both ends, with room for ellipsis on optional reasoning information. Last row selected after 159px scroll at each width. See the models and last screenshots and DOM range output.|
|003|API-01/03/04|Proven. Last option closes menu, chip text and title change to GPT-5.6-MINI with Codex App Server, Save appears enabled. Existing compact closed chip can ellipsize strongly (FU-003); the title preserves both. API-04 additionally covers standalone Save and server readback.|
|004, QR-001|API-01/03|Proven. Back returns to runtimes, Escape restores trigger focus; outside click on subject name closes menu. ArrowRight, Down, Left exercise actual back, model and runtime focus. Draft unchanged throughout dismissals.|
|005|API-01|Proven. IMP-03: ChatModelMenu specs cover 390px sheet and default desktop flyout, refresh and unavailable states; ExistingRunSettings.runtime and RunMemberRow.runtime preserve runtime locks. No placement code change.|
|006|DR-002, API-07–09|Not Proven. Beta chosen and published with desktop/server artifacts; iOS rejected. See recovery below.|

## Validation Confidence Scorecard

|Category|Repository|Final|Evidence, limits and possible improvement|
|---|---:|---:|---|
|Requirements/AC|50%|95%|API-01/03–05 cover all executable criteria. Additional sizes could extend geometry sampling.|
|Boundary directness|90%|100%|Real card, menu, member selection, draft and save bar; exact trigger and state exercised in API-03.|
|Integration realism|75%|95%|API-03–05 use actual worktree node, WebSocket, GraphQL and renderer. Provider inference scripted; live calls would not test placement better.|
|Environment and fixtures|75%|95%|Fresh desktop owner, two viewport sizes, user drag, app setup. Different fonts/locale not sampled.|
|Edge/recovery|90%|95%|API-01 refresh/unavailable and API-03 scroll, repeated dismissal, focus and Cancel. Further cases could stress catalog changes mid-selection.|
|User surface|75%|95%|Chrome screenshots and geometry for both docks, smaller closed chip noted; packaged shell outside renderer scope.|
|Durable coverage|90%|95%|Red/green pair plus registered probe, two repaired callers, final inventory synchronization and gates. Additional browser engines not exercised.|

Mean: 77.9% → **95.7%** (670/7), all ≥90%, critical API/E2E criteria directly proven. No remaining material browser gap. No unverified-risk decision or user-only validation. No Electron launch, packaging, inference quality or migration claim. No compatibility branch, retention-only test, API or persisted-data transition.

## Durable Coverage Changed In The Codebase
Paths under autobyteus-web:
- API-03 added tests/e2e/run-settings/settings-model-drill-in-cases.mjs; updated tests/e2e/runtime-switch/runtime-switch-members-probe.mjs (opt-in registration, shared stopped Team preparation) and package.json (test:e2e:settings-model-drill-in).
- API-04 updated tests/e2e/runtime-switch/runtime-switch-probe.mjs, both directions.
- API-05 updated tests/e2e/app-config/application-setup-without-default-runtime-probe.mjs.
- No removal, no proportional test review on this route. FU-001/002 not expanded.

## Temporary Methods And Cleanup
One targeted check at a time under high system load, low priority, no concurrent builds/probes. All final browser receipts show no page errors, owned servers stopped and scratch roots removed (verified absent), Chrome closed; app fake servers left running: none. Raw scratch probe folders, temporary HOME, generated untracked SDK dist and temporary helpers cleared; retained evidence in ticket and console logs in D. No installed desktop, user environment keys, data or running app used.

## API-REV-001 result (pre-integration)
**Pass** — API-REV-001, direct to Delivery, no outstanding executable failure. AC-006 remains a delivery obligation; SR-002 supersedes the original no-release instruction. Apply 729 REQ-015 only once. FU-003 is non-blocking.

## API-REV-002 — DR-002 recovery / SR-002
Small / Low, retained finalize branch at 94089a3cbdd2. Reuse AC-001–005 as above. New cases concern only UC-007 / AC-006. Commands from clean checkout root; E denotes the absolute archived evidence directory above. Local Python, no Apple credentials. The last section supersedes the earlier pre-integration result.

### Cases — recovery
|Case|Boundary and command|Result|Evidence and observations|
|---|---|---|---|
|API-07|Fresh git clone --no-local -b v1.5.18-beta.5; python3 "$E/API-07-ios-floor.py" v1.5.18-beta.5 1.5.18 406; python3 scripts/check_licensing.py|**Fail**|API-07-fresh.txt, API-07-ios-floor.py. Workflow resolver succeeds (publish_requested=true); local eligibility exit 1: “FAIL: marketing 1.5.18 must exceed approved 1.5.18”. Apple 90062 provides that floor. Prepare job requires no install.|
|API-08|Same clean tag, python3 autobyteus-ios/scripts/ios-release-contract-check.py; python3 -B -m unittest scripts.tests.test_release_versions.{NextBetaTest,IsNewestTest,AndroidVersionCodeTest,NextBetaAndroidLimitTest}; python3 scripts/release_versions.py next-beta [--tags-file pre-cut, default, --base 1.5.19]; API-07 check on both new outputs, 1.5.18 floor and synthetic build 407; android-version-code and is-newest|Pass (controls)|API-08-recovery.txt. 23/23, iOS contract green. Pre-cut inventory = git tag -l excluding just v1.5.18-beta.5, reproduces beta.5. Actual inventory gives beta.6 rejected as expected; 1.5.19-beta.1 passes the floor, is newest and Android 10051901 > 10051805. No tag created.|

### Post-repository decision
80.0% (560/7; details below). **Required**: compare with the actual signed release job. A local floor comparison alone cannot establish what Apple received or whether the service failed transiently. Use the existing immutable job receipt and upload error output; no resubmission. No second browser, simulator or desktop build will test admission.

### External cases
|Case|Boundary and command|Result|Evidence and observations|
|---|---|---|---|
|API-09|DR-002 push run 49736469753 attempt 1; reviewed archived Upload IPA to App Store Connect/TestFlight and checked JSON tag, SHA, job 153232798658 and error text against API-07|**Fail**|DR-002-rollout.json, DR-002-ios-upload.txt. “UPLOAD FAILED with 2 errors”, 90186 closed train, 90062 previous approval 1.5.18, build 406. Not Tested locally: signed archive/export/upload, which require signing and store access and would repeat a prohibited external action. Actual job reached upload, so no evidence waiver needed.|

### Acceptance-Criteria Proof — recovery
AC-006 **Not Proven** (partial rollout). DR-002 confirms the chosen Beta tag contains the merged fix, desktop, server and Android success and 30/30 GitHub assets. RELEASE.md Watching The Rollout also expects TestFlight. The actual upload failed, not merely unverified. No user-only evidence or waiver. AC-001–005 stand. The SHA shown by the clean clone is the peeled release commit; the annotated tag object is not the commit.

### Validation Confidence Scorecard — recovery
|Category|Post-repo|Final|Evidence, limits and improvement|
|---|---|---|---|
|Requirement / acceptance|50%|50%|AC-006 incomplete; requires successful authorized rollout.|
|Boundary directness|95%|100%|Real resolver and output file; exact upload rejection confirms the archive version.|
|Integration realism|75%|95%|Local comparison uses supplied floor; real upload proves this failure, not future admission.|
|Environment and fixtures|95%|95%|Clean SHA and recorded build, confirmed by runner. Refresh approved state and tags before further selection.|
|Failure and recovery|75%|75%|Negative and positive controls, but recovery not published; verify next authorized upload.|
|User surface|95%|95%|Picker proof reused; no renderer change. No new iOS distribution claimed.|
|Durable coverage|75%|75%|Repeatable local floor check added; not an automatic release guard. A standing gate needs separately approved scope.|

Final mean **83.6%** (585/7). Recovery validation remains red regardless of score.

### Durable check, cleanup and latest authoritative result
Added only evidence/API-07-ios-floor.py as a reusable local test. Before release, from the proposed checkout, run python3 "$E/API-07-ios-floor.py" TAG APPROVED_X.Y.Z BUILD with a current externally confirmed approval floor and positive representative build number. It runs the actual resolver under tag-push inputs with an isolated output file and rejects equal/lower numeric marketing versions. It cannot discover current Apple state or grant publication clearance. This is not a change to any release script, workflow or project rule. Fresh clone and temporary inventory removed from /tmp. No retry, tag, dispatch, push, merge, distribution or deployment.

**Fail — API-REV-002.** Preliminary origin: ours, deterministic release-base selection, not the picker or an Apple outage. The helper uses Git stable tags; it does not know which iOS marketing core is already approved. A higher beta or build alone still fails. Recommend focused failure-origin review → Solution Designer for release recovery scope per RELEASE.md Recovery, then Delivery for authorized fix-forward using an eligible base. The existing --base option needs no software change; process changes are explicitly outside SR-002. Preserve the partial release, do not re-merge. Recheck API-07 on a proposed successor and API-09 on the subsequent authorized rollout.
