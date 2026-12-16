# API/E2E Execution Coverage Report — autobyteus-863
## Round / routing
1, direct IR-001 on SR-001, Small / Low → Delivery on pass. Test review Not Required — direct low-risk route. No prior round, no base merge. See api-e2e-coverage-investigation.md, api-e2e-test-progress.md and api-e2e-revision-record.md API-REV-001.
Evidence: /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-863-model-submenu/tickets/in-progress/autobyteus-863-model-submenu/evidence

## Tested Builds And Environments
Root commands, Darwin arm64, Node 22.23.1, pnpm 10.28.2, 2026-12-16. ENV-1 per implementation handoff.

## Cases
|Case|UC / AC|Boundary|Command or steps|Env|Result|Evidence|Look for|Notes|
|---|---|---|---|---|---|---|---|---|
|API-01|001–006 / 001,003–005|card and controls|Reused IMP-01 through IMP-08; see Checks Run|ENV-1|Pass|See implementation-handoff.md|2 red → 2 green; 255/255; application screenshot|Only tickets since 04ad2a2354ec; preview is not workspace proof.|
|API-02|all|project gates|node --check four changed scripts; pnpm check:test-catalog; python3 scripts/check_licensing.py; python3 scripts/check_repository_artifact_hygiene.py; pnpm check:module-cycles --ticket; pnpm -C autobyteus-web typecheck; pnpm -C autobyteus-server-ts typecheck|ENV-2|Pass|API-02-gates.txt|3657 files OK, MENU-863 registered, review: no finding, production errors: 0 both|bbde42304dda for syntax/catalog/global checks; clean df67b79b51d3 ticket cycles vs origin/personal target and base d3474a7b99, no warnings. Typechecks df67b79b51d3; web 85/35, server 848/275 at baselines, existing Nuxt duplicated import warnings. Full logs /tmp/api863.b6REty/{web,server}.txt.|

## Post-repository confidence and broader-validation decision
AC proof 50% (real layout missing), boundary directness 90% (real controls, not workspace), integration 75% (preview feedback only), environment 75% (simulated chrome), edge/recovery 90% (unit and preview), user surface 75% (simulated docks), durable 90% (red/green; new probe not yet exercised): 545/7 = 77.9%. **Required — Browser** to close AC-002–004, draft/keyboard, and direct caller gaps. Reuse scoped Nuxt coverage for AC-005. Not a shell change. SR-002 (39602816d5, handoff-sr-002.md) adds post-finalization AC-006 to delivery only.

ENV-2 as above, low priority, serialized. ENV-3: same host, probe commits as listed, worktree build, isolated loopback node, test owner, Nuxt dev, headless Chrome, en-US. Clean env and invocation in evidence headers. No live credentials. D=/tmp/api863.b6REty. API-03 uses scripted Codex discovery plus LM Studio stand-in. API-04 uses scripted AGY + native stand-in. API-05 uses scripted CLI accounts and a scratch application package.

## Browser cases
|Case|UC / AC|Boundary|Command or steps|Env|Result|Evidence|Look for|Notes|
|---|---|---|---|---|---|---|---|---|
|API-03|001–003 / 001–004 QR-001|actual Team workspace, browser → node|pnpm -C autobyteus-server-ts build; pnpm -C autobyteus-web test:e2e:settings-model-drill-in --output-dir $D/menu2|ENV-3 de53dc798f68|Pass|API-03-browser.txt (menu2 section)|MENU-863 Pass; worker stopped, both docks, 14 name ranges per width, scrollTop 159, GPT-5.6-MINI, Save enabled, draftPreserved + no browser errors|Build df67b79b51d3; first attempt there failed checking metadata, see API-03-initial.png and investigation. Only case changed. Full title retained; reasoning suffix can ellipsize. Cancel between widths, no member persistence claimed.|
|API-04|003 / 001,003|standalone root|pnpm -C autobyteus-web test:e2e:runtime-switch --output-dir $D/standalone|ENV-3 de53dc798f68|Pass|API-04-standalone.txt|RSW-01 Pass; RSW-02 Pass; server pending switch after Save, reload marker|Separate saved runs in opposite directions, not a lifecycle or repeated-switch qualification.|
|API-05|003 / 001, ASM-001|application team profile|pnpm -C autobyteus-web test:e2e:application-setup-without-default-runtime --output-dir=$D/app|ENV-3 de53dc798f68|Pass|API-05-application.txt|S01–05 Pass; S02 writer and reviewer M2, S03 reset and next run|Real app configuration, next-run readback; scripted sign-in states.|
|API-03 (final)|001–003 / 001–004 QR-001|actual Team workspace|pnpm -C autobyteus-web test:e2e:settings-model-drill-in --output-dir $D/menu3|ENV-3 4dc178e94524|Pass|API-03-browser.txt (last run), API-03-{1440,1024}-{runtimes,models,last,choice}.png from this run|all runtime kinds, 14 complete display names and hit tests, chip and title, Save, draftPreserved|New synchronization and chip/subject checks. API-04/05 unaffected by this case-only change.|
