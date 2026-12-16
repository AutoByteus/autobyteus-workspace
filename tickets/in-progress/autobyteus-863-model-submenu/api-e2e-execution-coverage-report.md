# API/E2E Execution Coverage Report — autobyteus-863
## Round / routing
1, direct IR-001, SR-001 → SR-002 (release only), Small / Low → Delivery on pass. Test review Not Required — direct low-risk route. No prior round, no base merge. See api-e2e-coverage-investigation.md, api-e2e-test-progress.md and api-e2e-revision-record.md API-REV-001.
Evidence: /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-863-model-submenu/tickets/in-progress/autobyteus-863-model-submenu/evidence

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
|006|Delivery only|Not proven here. SR-002 UC-007 applies after finalization into personal. Delivery must verify checks, tag, rollout and assets under RELEASE.md; confirm DEC-004 if still open. Not part of executable pre-integration score.|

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

## Latest Authoritative Result
**Pass** — API-REV-001, direct to Delivery, no outstanding executable failure. AC-006 remains a delivery obligation; SR-002 supersedes the original no-release instruction. Apply 729 REQ-015 only once. FU-003 is non-blocking.
