# API/E2E Execution Coverage Report

Round 1 / API-REV-001. IR-001 (SR-001; SR-002 evidence decision), Small / Low, direct. Test review Not Required — direct low-risk route.

## Tested Builds And Environments

macOS arm64, Node 22.23.1. All commands from worktree root unless noted. Evidence paths relative to evidence/. Exact commands and SHAs in text headers.

- 30fefe22f8: updated tests. 97d1d9d39f: only SR-002 ticket records added; results unchanged. No release-input delta. No persisted data conversion, compatibility or legacy branch. Default is read from the schema; there is no name parser.
- Node probes and server runs: env -i, PATH, private resolved HOME, USER, TMPDIR, nice -n 19, GOMAXPROCS=1, npm_config_workspace_concurrency=1. DEC-007 per founder-rule-machine-load.md: one heavy run at a time; load adjacent to each command from 02 build onward; pre-decision readings API-02-load.txt (03a–e selected while above 20). Browser probes use a fresh output directory and private node ports or intercepted fixtures; Chrome 159.
- API-04 New chat through launch transport, app-shell reads and rejection fixture. API-05 actual node with agent-runtimes-fake-cli model/list. API-06/07 disposable PATH commands named codex and claude: tests/fixtures/codex-usage-limit-app-server.mjs in normal mode, model gpt-e2e (GPT E2E; medium, low, high), advertising serviceTiers [{id:priority}] in API-07 after API-07-setup.txt (fast is the UI value not the advertised ID), answering SEED-OK for D00; agent-runtimes-fake-cli.mjs linked as claude, signedIn, complete, Claude IDs and haiku/sonnet. Real Nuxt and built node; no paid inference, real provider credentials, old clients or shell-specific claims.

## Cases
|ID|UC/AC|Surface, step and environment|Result|Evidence; look for|Notes|
|---|---|---|---|---|---|
|API-01|001–008|IR commands in IMP-01–05,09,10.txt, a8daa911f2 then 77d11ff474|Pass|175 web, 90 server; 41+1 subset rechecked; IMP-04 wrapped Medium/High, blue; IMP-03 zero unresolved; IMP-09 PASS|No product change since. IMP-08 nested compiler OOM resolved by standalone IMP-09; preview not app proof.|
|API-02|005,008 /006|server test:integration:prepare (includes build), Vitest -t SW-01 in application-agent-conversation-switch, temporary HOME, scripted CLI|Pass|API-02a.txt, API-02.txt: prerequisites present, SW-01, 1 passed|Named assertion L309 exact GPT E2E; 23 unrelated tests filtered.|
|API-03|all|others inventory + gates, env -i, server typecheck and production mobile build|Pass|API-03a–i.txt: catalog/hygiene/license and 116 node, 4 core, 18 web, 100 server helpers + 2 native input, 86 architecture/integration, typecheck PASS, 85 order, /mobile no demo, video fixture /info 200 then stopped|03b native setup missing SDK dist fixed 03c→03d. Video node via node autobyteus-web/tests/e2e/others/native-video-node.mjs --output-dir=$D/video --origin-host=10.0.2.2, GET /info POST /stop. Cycles after clean commit.|

## Validation Confidence Scorecard

Post-repository (prior to browser probes), equal weights:
- Criteria 75%, directness 75%, integration 75%, environment 90%, edge/reset 90%, user surface 75%, durable coverage 90% = 81.4%.
- API-01 has mounted and fixture coverage, including blue text, wraps, resets, locales, tool output; API-02 built app name; API-03 builds and gates. Real navigation, persisted choices, phone routing and catalog delivery remain uncertain; strongest risk is a closed row without its catalog.
- Broader validation Required: API-04–09. No shell change, but prove the real journey on the isolated worktree build. SR-002 DEC-007 removes no checks.

## Broader Cases
|ID|UC/AC|Surface, step and environment|Result|Evidence; look for|Notes|
|---|---|---|---|---|---|
|API-04|003,004,006 /003,005,008|fresh-run-auto-approval; owned Chrome|Pass|API-04.txt: B04, Thinking: Low · Ask first; lead true, reviewer false|8 scenarios, intentional fixture rejection after payload capture.|
|API-05|005 /006|settings-model-drill-in; owned Chrome|Pass|API-05.txt: MENU-863; 14 exact names at both 1440 and 1024|Actual node, no inference.|
|API-06|003 /003|chat-draft-rows-live --cases D00,D01,D02; owned Chrome|Pass|API-06.txt: D02 writer High and Auto-approve after re-entry|Initial invocation omitted D01 → no New chat (API-06-setup.txt); included prerequisites D00,D01.|
|API-10|008 /006|Node built mapCodexModelListRowToModelInfo then modelSettingsView, gpt-e2e medium/high rows with and without displayName|Pass|API-10.txt: GPT E2E or gpt-e2e; default medium in both|Actual projection, not agent inference. Service/registry units API-01.|
|API-07|003–007 /003–006,008|run-settings-live --cases R01,R05,R02; owned Chrome|Pass|API-07.txt: R01 default Medium remains with Fast, R05 same closed and open, R02 docs-team-folder first and inherited by all three|Corrected Fast advertisement in CLI fixture (API-07-setup.txt).|
|API-09|002–007 /002–008|Isolated-app start --build, production desktop via CDP 1280×840 both locales|Pass|API-09-build.txt, API-09.txt: menu, field/row resets, mixed and all, saved Team, unsaved blue, placed team, Desktop PASS|Temp script details below.|
|API-08|001,002,007 /001,007,008|Production mobile-shell MSP-896-1; paired /mobile in Chrome 390×844, en-US and zh-CN, reopening API-09 English Team|Pass|API-08.txt, API-08b.txt: Medium before/after reopen, same docs_team_9adb…; Phone PASS|Mobile shell and paired contexts, not native apps.|
|API-11|all|Clean committed tree, ticket gates|Pass|API-11.txt: target 4eafa32e6b, base 952947ea34, HEAD d8557e2087 ticket mode, no reciprocal pairs added and no review finding; catalog, license, hygiene, diff and secret gates exit 0|No warning disposition needed. Delivery uses integrated mode.|
|API-12|003 /003|Closed member mount with switch schema and stored High, both states|Pass|API-12.txt: false omits Thinking, true shows High|Extra composition check after reviewing IMP-01. Initial setup logged missing contracts; rebuilt contracts and repeated cleanly. Removed temporary spec and dist.|

## Round and routing

First round from implementation-handoff.md; no prior result or merge. Plan: api-e2e-coverage-investigation.md. Log: api-e2e-test-progress.md. History: api-e2e-revision-record.md. Direct Low-Risk → Delivery, Small/Low, test review Not Required — direct low-risk route. Evidence: /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-1032-clean-settings-lines/tickets/in-progress/autobyteus-1032-clean-settings-lines/evidence. No dropped cases. Setup retries below and in the case notes. Baseline-only type errors: API-03f.txt (711 server test errors), API-09-build.txt (84 web test errors); zero production errors, both gates PASS.

## Broader Validation Decision and Desktop Application Validation

Required and executed (Browser, Live local API, Project Desktop Validation, CLI): the post-repository score did not establish that the real menu, catalog, saved Team, phone bundle and localized drawer would agree. No changed native-shell behavior. API-04–07 validate the renderer and transport, API-09 the packaged app, API-08 the phone client.

- API-09-build.txt: separate detached checkout at 97d1d9d39f to avoid parent-workspace compiler inputs, frozen offline install, personal unsigned isolated Electron 42.11.16 arm64, actual packaged node. Attached only to the returned control port for iso-56584-a77e. Temporary CDP automation seeded definitions via authenticated GraphQL (Docs Team with planner, drafter and checker; Org with placed Docs Team). CLI catalog fixtures as for API-07. Set renderer locale and reload; perform each journey in English and Simplified Chinese.
- Team Run → New chat → model menu → GPT E2E, inspect default → member drawer → drafter Thinking High → field reset to Medium → High, verify only one row Reset → row reset → High, close → inspect mixed, reset all → inspect uniform. Set drafter High and checker claude-opus-5-6; send and compare member runtime, model, config and approval via node readback. Stop Team, reopen history → Team settings, change planner Medium to High without saving; compare blue state. Org launch → closed placed team → open, set child High, check workspace and rows.
- API-09.txt contains retries in order. First helper incorrectly pressed Escape after a choice and closed the drawer. Removed that keystroke. Second passed English New chat through launch; reload cleared selection. Re-select the stopped Team in history rather than expecting immediate selection, detach setup listener after initialization. Third continued the same English run, then Chinese end to end; Desktop PASS. No changed product or skipped assertions.
- API-08b.txt: pair two clean Chrome phone contexts through the isolated node's real pairing API with production /mobile, LAN host mapped to loopback, HTTP and WS identity as for the project phone probe. Phone Access → pairing → tree → Team → planner → Settings → Team settings. Match API-09 English run docs_team_9adb834468d14a4e99f6403acba5542d in both locales. Compare text and scroll/client widths. This exercise and the bilingual packaged pass duplicate focused permanent checks across surfaces, so the one-off orchestration is not another permanent harness.

## Acceptance-Criteria Proof

All treated as critical. Case numbers below have prefix API-. Screens are supporting proof; text logs hold measured state. Desktop screenshot suffixes are en and zh-CN.

|AC|Critical|Cases|Result and observation|
|---|---|---|---|
|001|Yes|01,08,09|Proven. API-08b.txt, API-08-phone-en-US.png: 390 px, planner Medium and drafter High on the same saved Team, no extra label or overflow (374/374).|
|002|Yes|01,09|Proven. API-09.txt saved-en, preview-en and API-09-preview-en.png: approval follows level; only the unsaved planner change turns blue.|
|003|Yes|01,04,06,07,09,12|Proven. API-09-drawer-en.png: only drafter High and one row Reset. API-09.txt claude-en and API-08.txt show unavailable Thinking omitted; IMP-01 covers Off control, API-12 proves Off hides even a stored effort. D02 restores High.|
|004|Yes|01,07,09|Proven. API-09.txt closed team has no child count; API-09-org-en.png shows child setting. API-07.txt R02 has explicit docs-team-folder first and inherited readback.|
|005|Yes|01,04,07,09|Proven. API-09-mixed-en.png and mixed/reset all lines: Not all members use these settings · Edit · Reset → All 3 members use these settings · Customize members. IMP-01 includes all overridden.|
|006|Yes|01,02,05,07,09,10|Proven. API-05 exact menu equality, API-09 menu/composer and default Medium, API-02 application answer and API-10 exact name or bare ID with schema default medium.|
|007|Yes|01,08,09|Proven. API-08-phone-zh-CN.png, API-09-{drawer,mixed,preview,org}-zh-CN.png and corresponding logs: localized 思考 and 并非所有成员都使用这些设置, no 已自定义.|
|008|Yes|01,04,07,08,09|Proven. API-09 field, row and all resets, exact claude-opus-5-6 in menu, launch, saved desktop and paired mobile. API-04/07 approval flags unchanged.|

## Durable Coverage Changed In The Codebase

Updated in 30fefe22f8; no removals, moves, production edits or test-code review request.

|Path|Case and update|
|---|---|
|autobyteus-server-ts/tests/e2e/applications/app-pages/application-agent-conversation-switch.e2e.test.ts|02 SW-01 exact application name|
|autobyteus-web/tests/e2e/run-settings/fresh-run-auto-approval-probe.mjs|04 B04 effective settings and mixed state|
|autobyteus-web/tests/e2e/run-settings/settings-model-drill-in-cases.mjs|05 MENU-863 equality|
|autobyteus-web/tests/e2e/composer/chat-draft-rows-live-probe.mjs|06 D02 effort and approval after re-entry|
|autobyteus-web/tests/e2e/run-settings/run-settings-live-probe.mjs|07 R01, R05, R02 effective lines and workspace|
|autobyteus-web/tests/e2e/phone/mobile-every-run-settings-cases.mjs|08 MSP-896-1 new closed-row assertions including saved reopen|

## Dependencies Mocked Or Emulated / Compatibility and Cleanup

- Provider model lists and deterministic turns via scripted CLIs avoid paid inference and unstable catalogs; no assertion about account readiness. B04 simulates rejection to inspect payload, complemented by real local creation and readback. Phone is the actual web bundle in a mobile viewport, not a physical device. No user desktop, shared identity or provider credentials used.
- No compatibility requirement, implementation branch or legacy-only coverage. No persisted-data transition. Normal current-run persistence verified via API-06–09.
- Only owned instances, browser profiles, node data and CLI fixtures. Browser probes ended; video fixture stopped. API-09stop.txt records isolated-app stop (forced), both ports released, data root removed and list absence. Removed detached build worktree, temporary scripts, outputs, private HOME, generated SDK artifacts and fixture files. No impact on other applications.

## Final Confidence

|Category|Post-repository|Final|Evidence, limits and possible improvement|
|---|---:|---:|---|
|Requirements and criteria|75%|100%|All eight traced above, no uncovered condition.|
|Changed-boundary directness|75%|100%|01,02,05–10 exercise actual normalization and consumers; no indirect-only changed boundary.|
|Integration realism|75%|95%|07–10 real persistence, pairing and readback; provider catalogs scripted. A separate live-provider smoke could sample catalog drift.|
|Environment and identity|90%|95%|08–09 production bundle, isolated local identity, macOS arm64; other OS builds not sampled.|
|Edge, lifecycle and recovery|90%|95%|01,04,06–10 unavailable effort, reset, reopen, blank name, mixed and all. Extra long-session switching could extend this.|
|User surfaces|75%|95%|05,08,09 widths, actual desktop, paired phone, two locales. Hardware touch and native shells not exercised.|
|Durable coverage|90%|95%|01–08 focused tests and six updated files. Paired multilingual comparison still temporary; automate if repeated.|

Equal-weight mean: 81.4% → 96.4% (675/7); target 95% met, none below 90%. No user-only proof, waiver or unresolved failure. DEC-007 requested 2026-12-30 for AC-001–008 and resolved the same day; completed all affected checks under load.

## Latest Authoritative Result

Pass, API-REV-001, 96.4%. All twelve cases completed. All eight criteria proven. DEC-007 changed execution scheduling only. Direct handoff to /delivery_engineer for integration and finalization; no release.
