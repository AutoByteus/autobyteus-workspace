# API/E2E Execution Coverage Report: configure-switches-running-98

## Round

- Coverage investigation (the plan; it lists the upstream documents): `api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: written with the round's result
- Test progress log (when used): `api-e2e-test-progress.md`
- Round and trigger: 1; source review CRR-002 passed (IR-003, SR-009, ARCH-REV-007)
- Prior round reviewed: `N/A` (first round)
- Base merged since the prior round: `No` (`origin/personal` `9f784903c0` is the merge base)
- Deviations from the investigation's plan, and why: recorded at the end of the round
- Evidence folder (absolute path; the handoff message gives the commit that holds it): `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-98-configure-switches-running/tickets/in-progress/configure-switches-running-98/evidence`

## Routing Classification

- Task size (`Small`/`Medium`/`Large`): `Medium`
- Architectural risk (`Low`/`High`): `High`
- Input route (`Reviewed`/`Direct Low-Risk`): `Reviewed`
- Successful-output route (`Code Review`/`Delivery`): `Code Review`
- Proportional test-code review decision: `Required`

## Tested Builds And Environments

The product code under test is that of the reviewed code head `a81b33000e` in every environment: the later commits on the branch change only tickets and the three test files under Durable Coverage.

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter (data, identity, locale, viewport) |
| --- | --- | --- | --- | --- |
| ENV-1 | batch A `30f745dc2f` + `SV-07`; batch B `366098107f` + `SV-06`/`SV-07` | Ubuntu 26.04, Linux 7.0, Node 22 | built server of this worktree, under `vitest` | `env -i`, scratch `HOME` and `TMPDIR` on the hard drive; scripted and fake runtimes; `codex-cli` 0.180.0 with a synthetic invalid key for `CONV-C01`; a shared, loaded host (8 cores, load about 3.5 to 5) |
| ENV-2 | as recorded in the case's `result.json` | as ENV-1 | built node from this worktree, `nuxt dev`, Google Chrome 151 | own data on the hard drive, invented application; scripted AGY CLI (runtime A) and a stand-in OpenAI-compatible model server (runtime B); English and Chinese |
| ENV-3 | `faa06fb4a1` + `MSP-98-1` | as ENV-1 | built node, `build:mobile-web` (production phone bundle), Google Chrome 151 | a paired phone over this computer's network address, 390×844 and 360×780; scripted AGY with two models; for this run only the probe's node health limit was 300 s instead of 120 s (`FU-004`) |

## Cases

A `Reused` row leaves its environment and evidence to the implementation check it names (implementation handoff, Checks Run).

| Case ID | Use Case And Criteria (UC / AC / Requirement IDs) | Boundary / Surface | Command Or Steps | Env | Result (`Pass`/`Fail`/`Blocked`/`Not Tested`/`Next Round`) | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-01 | all | server units, migrations, architecture | `Reused` IMP-18 | | `Pass` | | | Later source changes are covered by the recorded merge and fix rerun plans |
| API-02 | all | server integration | `Reused` IMP-24 | | `Pass` | | | No integration test calls what changed later. Its first run's two failures were its own fakes, fixed and rerun |
| API-03 | REQ-010 | application unit folders, architecture, typecheck, build, gates | `Reused` IMP-28 | | `Pass` | | | Ran on code head `a81b33000e` |
| API-04 | AC-001, 003, 007, 012, 015 | switch E2E, 18 cases | `Reused` IMP-29 | | `Pass` | | | Code head. The one failure was the case's own helper, fixed, `SV-06` rerun alone |
| API-05 | UC-009 | Configure, import and usage-limit E2E | `Reused` IMP-30 | | `Pass` | | | Code head |
| API-06 | REQ-003, 011 | run restoring, restart, runtime switch, turn failure | `Reused` IMP-11, IMP-16, IMP-25 | | `Pass` | | | The files they exercise are unchanged since, or rerun per the plans. IMP-16's one failure is that test's own time limit, passed in a copy with longer limits |
| API-07 | AC-010, 014 | web suite, web typecheck, specs, sample app | `Reused` IMP-08, IMP-23, IMP-26 | | `Pass` | | | No web, contract or sample source changed since. IMP-08's one failure is recorded red on base |
| API-08 | AC-016 (a, b, c) | switch at Save of bound runs, scripted runtimes | `Reused` IMP-01 | | `Pass` | | | Restore code unchanged since `637a28b237` |
| API-09 | REQ-006; AC-015 | built server: the five Configure-saving files and the conversation file | batch A: `vitest run` of 13 files, two at a time | ENV-1 | `Pass` | `API-09-09b-10-14-batch-a.log` | `✓` rows: launch-settings 6, owner-actions 5, run-control 6, running-agents 4, account-switch 14, conversation 8 (with `CONV-03`) | `application-short-folders-upgrade` (UP-01, UP-02) was skipped: it needs a build from before autobyteus-732, which this ticket does not reach. `CONV-03` passed |
| API-09b | AC-015 | real Codex program; the provider refuses a synthetic key | batch A, `RUN_CODEX_E2E=1` | ENV-1 | `Pass` | `API-09-09b-10-14-batch-a.log` | `✓ … CONV-C01: a failed Codex turn reaches the application as one ERROR` | First run with the new expectation |
| API-14 | UC-002, 005, 010; AC-002, 003, 005, 011 | built server, Configure's route, a Team of two | the whole switch end-to-end file (`SV-07` new, `SV-06` corrected) | ENV-1 | `Pass` | `API-10-14-batch-b.log` | `19` `✓` rows of `application-agent-conversation-switch`, with `SV-07` and `SV-06` | In batch A `SV-06` failed because my second Team member made `leaves[0]` another member (leaves are ordered by address); it now reads the leaf by address |
| API-10 | REQ-008 | server and standalone host start and stop: `tests/e2e/startup`, `tests/e2e/shutdown` | batch A (two files at a time), batch B (alone); the three failing cases unmodified on the base build; copies with only the start-up limits lengthened; start-up timed on both builds | ENV-1 | `Pass` | `API-09-09b-10-14-batch-a.log`, `API-10-14-batch-b.log`, `API-10-start-up-timing.log`, `API-10-base-build.log`, `API-10-longer-start-limits.log`, `API-10-*-result.json` | `Tests  4 passed (4)` with the lengthened limits; `3 failed` on the base build with the same errors; first start `healthMs` 85339 and 119510 (this) against 111931 and 118058 (base) | `embedded-ipc-shutdown` 2 passed as is. Three cases exceed their fixed start-up limits on this host, on the base build too: `FU-004`. Shutdown itself took at most 3.2 s against the 10 s bound, nothing survived |
| API-26 | UC-001, 010; AC-001, 005, 010 | a paired phone on the production phone bundle, a built node, a real conversation | `build:mobile-web`, then `test:e2e:mobile-shell --cases=MSP-98-1` | ENV-3 | `Pass` | `API-26-phone-probe.log`, `API-26-mobile-shell-probe.json`, `API-26-MSP-98-1-saved.png`, `-saved-360.png`, `-chinese.png` | `MSP-98-1 Pass`; `"text": "Saved. 1 conversation switched."`, `"colour": "green"`, `"sideways": 0`, `"afterFolder": "second-test-model"`; the Chinese screenshot shows `已保存。1 个对话已切换。` | The first attempt failed because my case's package had a page that never starts the frontend SDK (`API-26-first-attempt.log`); corrected. The phone's own row labels are English in Chinese, as on base: `FU-005` |
| API-20 | UC-001, 012; AC-001, 008, 014 | web app, Chrome, built node, two scripted runtimes: Save with the chat open, then application work, then a message | `browser-journey.mjs` (run 3) | ENV-2 | `Pass` | `API-20-29-browser-run-3.log`, `.json`, `API-20-configure-after-save.png`, `API-20-header-after-save.png`, `API-20-backend-turn.png` | `PASS API-20 the open chat header names B without a reload (AC-001)`; `PASS API-20 work given by the application shows live in the open chat (AC-014)`; `"messageAfterAnswerMs": 210` | In run 2 the count was taken before the chat had read the application's own message from the stored turn (mine; fixed). The unspoken conversation of the plan's row is proven by API-30, 33, 37 |
| API-21 | UC-003; AC-003, 010 | the same: Save while the agent answers | run 3 | ENV-2 | `Pass` | `API-20-29-browser-run-3.*`, `API-21-configure-while-working.png` | `"message": "Saved. 2 conversations switched. 1 conversation switches when its agent has finished."`, `"savedSecondsIntoTheTurn": 9`, `"switchedSecondsAfterAnswer": 1` | Earlier failures were mine: reading an absent message waited 30 s and delayed the Save past the turn |
| API-22 | UC-006; AC-006 | the same: one conversation's program cannot start | run 2 | ENV-2 | `Pass` | `API-20-29-browser-run-2.log`, `.json`, `API-22-configure-one-refused.png` (folder path covered) | amber `Saved. 3 conversations switched. 1 conversation could not switch: AGY_STARTUP_REFUSED: … It is tried again with its next message.`; the failed one still answers on B, later switches | |
| API-23 | UC-004, 009; AC-001, 004, 012 | the same: pick in the chat, Configure, Save B, pick again | runs 2 and 3 | ENV-2 | `Fail` | `API-20-29-browser-run-2.*`, `-run-3.*`, `API-23-saved-B.png`, `API-23-open-chat-after-save-B.png` | `FAIL API-23 then Save B: the open chat header names B without a reload`; `"openChatFollowed":false`, header `Retiring test model Antigravity CLI`, Configure and `server` on `second-runtime-model` | Configure, both stored conversations and the node are right (the other 4 checks pass). See Preliminary Classification, `F-1` |
| API-23b | UC-009, 012; REQ-007, AC-014 | the same: pick in the chat, then application work | run 2 | ENV-2 | `Fail` | `API-20-29-browser-run-2.*`, `API-23b-application-work-after-pick.png` | `"applicationWorkShown": false`, `"occurrences": 0`; after a reload `2`; in `sockets`, the chat's socket 12 closed at `01:11:59`, the pick, and no other opened before the reload | `F-1` |
| API-23c | UC-001; REQ-007, AC-001, 014 | the same, both changes made in Configure (control) | run 2 | ENV-2 | `Pass` | `API-20-29-browser-run-2.*` | `PASS API-23c two changes made in Configure both reach the open chat, and application work shows live (control)` | Isolates the pick as the trigger |
| API-24 | UC-010; AC-005 | the same: another folder only | run 2 | ENV-2 | `Pass` | `API-20-29-browser-run-2.*` | `PASS API-24 a folder alone switches nothing and restarts nothing (AC-005)` | |
| API-25 | UC-005; AC-011 | the same: Reset to defaults | run 2 | ENV-2 | `Pass` | `API-20-29-browser-run-2.*` | `Defaults restored. 1 conversation switched.`, run on A | |
| API-27 | UC-001; AC-015 | the same after a failed turn, chat open since before and opened after | run 2 | ENV-2 | `Pass` | `API-20-29-browser-run-2.*`, `API-27-opened-after.png` | both `PASS API-27` lines | |
| API-28 | UC-003; REQ-003 | the same with a background task running | run 3 | ENV-2 | `Pass` | `API-20-29-browser-run-3.*`, `API-28-configure-background.png` | `"savedSecondsSinceSend": 14`, still on A at 22 s, `"switchedSecondsSinceSend": 42` for a 40 s task | |
| API-29 | UC-003, 004 | the same: Save B, then Save back | run 3 | ENV-2 | `Pass` | `API-20-29-browser-run-3.*`, `API-29-saved-back.png` | first message counts one waiting, second none; notices 7 before and after; `"handOver": false` | |
| API-20-zh | AC-010 | Configure in Chinese, a real Save | run 2 | ENV-2 | `Pass` | `API-20-29-browser-run-2.*`, `API-20-zh-configure.png` | both `PASS API-20 Chinese` lines | |
