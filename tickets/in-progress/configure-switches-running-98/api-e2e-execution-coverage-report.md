# API/E2E Execution Coverage Report: configure-switches-running-98

## Round

- Coverage investigation (the plan; it lists the upstream documents): `api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md`, `API-REV-001`
- Test progress log (when used): `api-e2e-test-progress.md`
- Round and trigger: 1; source review CRR-002 passed (IR-003, SR-009, ARCH-REV-007)
- Prior round reviewed: `N/A` (first round)
- Base merged since the prior round: `No` (`origin/personal` `9f784903c0` is the merge base)
- Deviations from the investigation's plan, and why: added during the round, each through its plan row first: `API-23b`, `API-23c`, `API-32b`, `API-35b`, `API-41`, `API-42`; `API-08` rerun instead of reused; `API-12` moved to the next round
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
| ENV-4 | `92defaa047` (journey and records only since the code head) | as ENV-1 | built node; real `codex-cli` 0.180.0 with its real provider; real Claude Code 2.1.358 with a local stand-in for its model provider; real `agy` 1.6.4 | invented content; throwaway `CODEX_HOME` holding a link to the user's sign-in file, removed after each run with its log database shredded; throwaway Claude config and scratch `HOME`; models `gpt-6.1-terra` medium and `gpt-5.6-luna` low, `haiku` and `sonnet` |
| ENV-5 | `c825dd44bc` | as ENV-1 | built server of this worktree; for API-39 also the base build `9f784903c0` of the 25 changed files | `env -i`, scratch `HOME`; scripted Codex app-server and a stand-in LM Studio; `dist` verified equal to the code head before and after |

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
| API-08 | UC-008, UC-013; AC-016 (a, b, c), REQ-011 | built server, Configure's route, conversations nobody has spoken in, AutoByteus and Codex | `probes/implementation-switch-at-save.mjs` unchanged (run 1), then my copy `probes/api-e2e/unspoken-conversation.mjs` (run 2) | ENV-5 | `Fail` | `API-08-unspoken-run-1-original-probe.log`, `.json`, `API-08-unspoken-run-2.log`, `.json` | `FAIL S3 the agent gets no hand-over (AC-016 b, REQ-011)`: `"answered": {"model": "switch-second", "handOver": true}`, `"shown": ["NOTICE:MODEL_CHANGED"]`; the other 16 checks of run 2 pass | See `F-3`. First recorded here as `Reused` IMP-01 `Pass`, which was wrong: IMP-01 ran on an older tree and its `S3` recorded a hand-over without asserting there is none. Run 1's two `FAIL` lines (`S4`, `S5`) are not defects: the probe lets the runtime start again before the message, so the retry of REQ-006 answers with the new model |
| API-09 | REQ-006; AC-015 | built server: the five Configure-saving files and the conversation file | batch A: `vitest run` of 13 files, two at a time | ENV-1 | `Pass` | `API-09-09b-10-14-batch-a.log` | `✓` rows: launch-settings 6, owner-actions 5, run-control 6, running-agents 4, account-switch 14, conversation 8 (with `CONV-03`) | `application-short-folders-upgrade` (UP-01, UP-02) was skipped: it needs a build from before autobyteus-732, which this ticket does not reach. `CONV-03` passed |
| API-09b | AC-015 | real Codex program; the provider refuses a synthetic key | batch A, `RUN_CODEX_E2E=1` | ENV-1 | `Pass` | `API-09-09b-10-14-batch-a.log` | `✓ … CONV-C01: a failed Codex turn reaches the application as one ERROR` | First run with the new expectation |
| API-14 | UC-002, 005, 010; AC-002, 003, 005, 011 | built server, Configure's route, a Team of two | the whole switch end-to-end file (`SV-07` new, `SV-06` corrected) | ENV-1 | `Pass` | `API-10-14-batch-b.log` | `19` `✓` rows of `application-agent-conversation-switch`, with `SV-07` and `SV-06` | In batch A `SV-06` failed because my second Team member made `leaves[0]` another member (leaves are ordered by address); it now reads the leaf by address |
| API-10 | REQ-008 | server and standalone host start and stop: `tests/e2e/startup`, `tests/e2e/shutdown` | batch A (two files at a time), batch B (alone); the three failing cases unmodified on the base build; copies with only the start-up limits lengthened; start-up timed on both builds | ENV-1 | `Pass` | `API-09-09b-10-14-batch-a.log`, `API-10-14-batch-b.log`, `API-10-start-up-timing.log`, `API-10-base-build.log`, `API-10-longer-start-limits.log`, `API-10-*-result.json` | `Tests  4 passed (4)` with the lengthened limits; `3 failed` on the base build with the same errors; first start `healthMs` 85339 and 119510 (this) against 111931 and 118058 (base) | `embedded-ipc-shutdown` 2 passed as is. Three cases exceed their fixed start-up limits on this host, on the base build too: `FU-004`. Shutdown itself took at most 3.2 s against the 10 s bound, nothing survived |
| API-11 | UC-001; AC-010 | the web configuration probe: setup page, entry gate and Configure in a browser against a built node | `pnpm -C autobyteus-web test:e2e:application-configuration -- --output-dir=<new>`, unmodified, with the repository's scripted `agy` | ENV-2 | `Pass` | `API-11-web-probe.json`, `API-11-web-probe-signed-out-agy.log` | `"result": "Pass"` with 7 cases `Pass` | The first run failed: the probe brings no Antigravity program, and the real `agy` under a scratch `HOME` is signed out (`the model isn't offered`). Cause shown by a diagnostic copy, since removed. `FU-006` |
| API-26 | UC-001, 010; AC-001, 005, 010 | a paired phone on the production phone bundle, a built node, a real conversation | `build:mobile-web`, then `test:e2e:mobile-shell --cases=MSP-98-1` | ENV-3 | `Pass` | `API-26-phone-probe.log`, `API-26-mobile-shell-probe.json`, `API-26-MSP-98-1-saved.png`, `-saved-360.png`, `-chinese.png` | `MSP-98-1 Pass`; `"text": "Saved. 1 conversation switched."`, `"colour": "green"`, `"sideways": 0`, `"afterFolder": "second-test-model"`; the Chinese screenshot shows `已保存。1 个对话已切换。` | The first attempt failed because my case's package had a page that never starts the frontend SDK (`API-26-first-attempt.log`); corrected. The phone's own row labels are English in Chinese, as on base: `FU-005` |
| API-20 | UC-001, 012; AC-001, 008, 014 | web app, Chrome, built node, two scripted runtimes: Save with the chat open, then application work, then a message | `browser-journey.mjs` (run 3) | ENV-2 | `Pass` | `API-20-29-browser-run-3.log`, `.json`, `API-20-configure-after-save.png`, `API-20-header-after-save.png`, `API-20-backend-turn.png` | `PASS API-20 the open chat header names B without a reload (AC-001)`; `PASS API-20 work given by the application shows live in the open chat (AC-014)`; `"messageAfterAnswerMs": 210` | In run 2 the count was taken before the chat had read the application's own message from the stored turn (mine; fixed). The unspoken conversation of the plan's row is proven by API-30 and API-33 |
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
| API-42 | UC-002, UC-009; REQ-007, AC-001, AC-002, AC-012, AC-014 | web app, Chrome: one Team member's chat | `browser-journey.mjs --cases=API-42` | ENV-2 | `Pass` | `API-42-team-member-chat.log`, `.json`, `API-42-member-chat-after-team-save.png`, `API-42-member-row-after-pick.png`, `API-42-member-chat-after-second-save.png` | four `PASS API-42` lines; `"openChatFollowed": true` both times, `"saved": {"team": "B", "members": [{"member": "/probe", "model": "C"}]}`, `"applicationWorkShown": true` | A member's chat keeps its connection through a pick |
| API-30 | UC-008; AC-008, 016 | real Codex: conversation nobody has spoken in, Save another model, first message | `live-host.mjs --cases=API-30,API-31,API-32` | ENV-4 | `Pass` | `API-30-31-32-live-codex-run-1.log`, `.json` | both `PASS API-30` lines; the turn's Codex record names `gpt-5.6-luna`, `handOverInTurn` false | |
| API-31 | UC-001; AC-001 | real Codex: spoken conversation at rest; a model setting, then a model | `--cases=API-31,API-32b,API-32` | ENV-4 | `Pass` | `API-31-32-live-codex-run-2.log`, `.json` | both `PASS API-31` lines; one session id, effort `low`, then model `gpt-5.6-luna` | In run 1 my assertion demanded an "Agent runtime changed" row for a model change on the same runtime; no requirement does (DEC-014) |
| API-32b | UC-003; REQ-003 | real Codex: a background command, no Save (control) | the same run | ENV-4 | `Pass` | `API-31-32-live-codex-run-2.*` | `"ranSeconds": 90`, turn over at 6 s | Codex keeps the command after its turn |
| API-32 | UC-003; REQ-003; AC-003 | real Codex: the same command, another model saved 10 s after the turn | the same run | ENV-4 | `Fail` | `API-31-32-live-codex-run-2.*`, `API-30-31-32-live-codex-run-1.*` | `"runningBeforeSave": true`, `"runningAfterSave": false`, `"ranSeconds": 19`, the Save answered `"switched": 3, "waiting": 0` | Seen in both runs (run 1: gone at the first look). See Preliminary Classification, `F-2` |
| API-33 | UC-008; AC-016 (a, b) | real Claude program: unspoken conversation, Save another model; reopened after a restart | `--cases=API-33,API-34` | ENV-4 | `Pass` | `API-33-34-live-claude.log`, `.json` | three `PASS API-33` lines; `"handOver": false`, `"lost": []` | The model's answers are the stand-in's |
| API-34 | UC-003; REQ-003 | real Claude program: Save while a background command runs, then at rest | the same run | ENV-4 | `Pass` | `API-33-34-live-claude.*` | `"waiting": 1`, switched at `"seconds": 60` for a 60 s command; at rest `"waiting": 0` | |
| API-35 | UC-001, 002, 007; REQ-008; `TESTING.md` Rule 10 | real Codex and Claude: an agent and both members of a team, Codex → Claude → Codex, restart between the return's Save and message | `--cases=API-35,API-36`, then `codex-records.py` | ENV-4 | `Pass` | `API-35-36-live-both.log`, `.json`, `API-35-codex-turn-records.txt` | `PASS API-35 Codex to Claude…`; on return `TEAL` recalled, and the records show `gpt-6.1-terra` with `"handOverInTurn": true` for Q22, Q23, Q24 | The script's return check reads `FAIL` in the log only because its matcher missed a marker after an escaped newline (`"records": [null, null, null]`); the records were read from the same run's session files. The single agent's chat shows a lost-session line: API-35b |
| API-36 | UC-006; AC-006 | real Codex signed out (the test's own sign-in link removed), then signed in again | the same run | ENV-4 | `Pass` | `API-35-36-live-both.*` | the failed turn says `Codex App Server isn't signed in on the node this agent runs on. Sign in …`; after sign-in `BACK` on `gpt-6.1-terra` | The Save answered `switched`: Codex accepts a start while signed out, so the turn says why, which AC-006 allows for this check |
| API-35b | UC-007, UC-013; REQ-008, REQ-011 | real Codex and Claude: a spoken conversation switched, then written, with and without a restart between | `--cases=API-35b` | ENV-4 | `Pass` | `API-35b-switch-then-restart.log`, `.json` | both `PASS` lines; `lostSessionLines` empty without a restart and for Claude, one line for Codex after a restart | Observation `O-1` |
| API-37 | UC-001, 008; AC-008, 016 | real Antigravity CLI: unspoken conversation, then a Save at rest | `--cases=API-37` | ENV-4 | `Next Round` | `API-37-live-agy.log`, `.json` | the Save answered `"switched": 1`, the turn launched with `--model gemini-4-carbon-low`, `"lost": []`; both turns end with `Individual quota reached … Resets in 4h7m45s.` | No answer from the live model: the host sign-in's quota was used up. Waits for the reset and the next round. The run added its invented conversation to the user's `agy` history |
| API-38 | UC-012; AC-009 | what the application's backend was told about runs | read in the browser journey and in the live runs; `git diff --stat application-sdk-v0.7.0 HEAD` over the four SDK packages | ENV-2, ENV-4 | `Pass` | `API-20-29-browser-run-2.log`, `-run-3.log`, `API-38-sdk-equals-release.txt`, `API-3*.log` | `PASS API-38 the backend was told of one start and no end (AC-009) after API-20`; `toldSinceLastStart` holds only `RUN_STARTED`, and in API-37 two `RUN_FAILED` for its two refused turns; `diff --stat lines: 0` | The live script keeps events since the node's last restart only |
| API-39 | UC-001, UC-002, UC-012; persisted data `Directly Usable — No Migration`; AC-001 | the base build's data on the code head, one data folder, Configure's route | `probes/api-e2e/upgrade.mjs` (run 4); run 3 is the control that restarts the base build | ENV-5 | `Pass` | `API-39-upgrade-run-4.log`, `.json`, `API-39-upgrade-run-1.*`, `API-39-upgrade-run-3-base-restart-control.*` | `PASS at start every conversation reads, on its old model, with no switch nobody asked for`; `PASS a Save switches every conversation made by the old build`; all four answer on `switch-third` with no error | Run 4's one `FAIL` line is one assertion of mine that expected no hand-over after any model change: for spoken conversations the hand-over is AutoByteus's existing rule, for the unspoken one it is `F-3`; the script now asserts the two apart. Run 1's other `FAIL` (failed binding reads `ATTACHED`) is base behaviour, shown by run 3. Run 3 also shows that the base build, restarted, loses the unspoken conversation (`ORPHANED`); this build keeps it |
| API-40 | all | repository gates on the committed state | `pnpm check:test-catalog`, `pnpm check:contract-dist`, `check_licensing.py`, `check_repository_artifact_hygiene.py`, `check_secrets.sh`; `node scripts/typecheck.mjs` in the server package | this worktree at `6dc5088766`; typecheck at `c825dd44bc` | `Pass` | | catalog `3827 test files in 66 groups … OK`; contract `PASS`; `Licensing is consistent.`; hygiene passed; `secret gate: PASS`; typecheck `production errors: 0; test-file errors: 760 in 261 files (baseline 760 in 261 files)` | The changed web test files are `.mjs`; web source is unchanged since the implementation's web typecheck (`IMP-23`, `IMP-26`) |
| API-41 | ticket limit: no run or override settings in logs | the node logs of this round, and the log calls the ticket adds | a search written by the command into the evidence file | ENV-2, ENV-4, ENV-5 | `Pass` | `API-41-logs-hold-no-settings.txt` | the added calls print ids and reason text; the only objects naming a settings key are three existing diagnostics that name the runtime kind; `0 lines` of them added by the diff | Node logs themselves are not committed |
| API-12 | build inputs | release build from a fresh clone | not run | | `Next Round` | | | Waits for the fix of `F-1` to `F-3`: the proof belongs to the code that will be delivered, and a fix may change the packages it builds |

## Acceptance-Criteria Proof

Each criterion and the cases that prove it; the cases hold the evidence.

| Acceptance-Criteria ID | Critical (`Yes`/`No`) | Proven By Case IDs | Result (`Proven`/`Not Proven`/`Only The User Can Check`/`Accepted Unverified Risk (DEC-*)`) | For A User-Only Or Accepted-Risk Part: What You Tried And Why It Could Not Be Proven Here |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | `API-20`, `API-23c`, `API-31`, `API-42` | `Proven` | |
| AC-002 | Yes | `API-14` (`SV-07`), `API-42` | `Proven` | |
| AC-003 | Yes | `API-21`, `API-28`, `API-34`, `API-29`; `API-32` fails | `Not Proven` (`F-2`) | |
| AC-004 | Yes | `API-23` | `Not Proven` (`F-1`: the open chat stays on the picked model after Save B) | |
| AC-005 | Yes | `API-24`, `API-14` | `Proven` | |
| AC-006 | Yes | `API-22`, `API-36`, `API-08` (`S4`, `S5`) | `Proven` | |
| AC-007 | Yes | `API-14` and `API-04` (`SV-04`: a waiting switch across a restart), `API-35` | `Proven` | |
| AC-008 | Yes | `API-30`, `API-33`, `API-08` (`S1` to `S3`) | `Proven` | |
| AC-009 | Yes | `API-38`, `API-39` | `Proven` | |
| AC-010 | Yes | `API-20`, `API-20-zh`, `API-21`, `API-22`, `API-26`, `API-07`, `API-11` | `Proven` | |
| AC-011 | Yes | `API-25`, `API-14` | `Proven` | |
| AC-012 | Yes | `API-23`, `API-42`, `API-14` (`SV-06`) | `Proven` | |
| AC-013 | Yes | `API-03` (the service tests the criterion asks for) | `Proven` | |
| AC-014 | Yes | `API-20`, `API-42` | `Proven` | As written. After a pick in a single agent's chat it does not hold (`F-1`, `API-23b`) |
| AC-015 | Yes | `API-27`, `API-09b`, `API-04` | `Proven` | |
| AC-016 | Yes | `API-08`, `API-33` | `Not Proven` (`F-3`: (b) on AutoByteus's own runtime; (a) and (c) pass) | |

## Validation Confidence Scorecard (Mandatory)

The post-repository column was assessed at the end of the round from the repository cases alone (`API-01` to `API-10`, `API-14`).

| Confidence Category | Post-Repository Score (`0-100%`/`N/A`) | Final Score (`0-100%`/`N/A`) | What Supports It (Case IDs) | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 75% | 50% | the table above | three critical criteria fail | fixes for `F-1` to `F-3` |
| Changed-boundary execution directness | 75% | 90% | real node, web app, phone, real Codex and Claude, the base build's data (`API-20` to `API-42`) | no model answer from the real Antigravity CLI | `API-37` after the quota resets |
| Cross-boundary integration realism and mock gap | 60% | 90% | `API-30` to `API-36`, `API-38`, `API-39` | Claude's model was a stand-in; Antigravity live as above | `API-37` |
| Environment, configuration, identity, and fixture fidelity | 75% | 90% | built server, production phone bundle, released SDK, old-build data | the web app ran from `nuxt dev`; no build from a fresh clone | `API-12` |
| Failure, edge-case, lifecycle, and recovery evidence | 75% | 50% | `API-10`, `API-22`, `API-27`, `API-32`, `API-35`, `API-36`, `API-08` | a Save ends Codex background work; the hand-over of an unspoken run | fixes for `F-2`, `F-3` |
| User-surface, browser, and desktop-shell confidence when applicable | 50% | 50% | `API-11`, `API-20` to `API-29`, `API-42`, `API-26` | the open chat after a pick | fix for `F-1` |
| Durable regression coverage quality and relevance | 90% | 90% | `SV-07`, `SV-06`, `MSP-98-1`, the implementation's tests | no durable test yet for the three failing behaviors | tests with each fix |

- Overall post-repository confidence: 71%
- Overall final confidence: 73%
- Calculation method: plain average of the seven categories
- Every critical acceptance criterion directly proven, apart from parts only the user can check or accepted as unverified risk: `No`
- Any final applicable category below `90%`: `Yes` — requirement proof; failure and lifecycle evidence; user surface
- Default final confidence target of `95%` met: `No`
- Confidence-limiting residual risks: `F-1`, `F-2`, `F-3`; `API-37` and `API-12` not run

## Broader Validation Decision (Mandatory)

- Decision: `Required`, and run
- Execution mode: `Browser`, `Live API`, `CLI` (real runtimes), `Lifecycle`
- Confidence gap or residual risk it addresses, and the expected gain: the open chat and Configure with real counts, the real programs' session handling and background tasks, and data made by the old build; the repository suites use scripted runtimes and socket assertions
- Browser validation needed, and why or why not: needed; two of the three findings' surfaces are only reachable there or through the real programs
- If `Not Required`: the cases that already exercise the real changed boundary: `N/A`
- If `Blocked`: the exact unavailable dependency or access, and what you tried: `N/A`; `API-37`'s quota only defers a case

## Desktop Application Validation (When Applicable)

- Approach executed, and any deviation from the investigation's plan: no desktop shell run. No Electron file changed; Configure, the application page and its chat are web pages, driven in Chrome against a built node (ENV-2) and, on the phone bundle, from a paired phone (ENV-3).
- Cases proving web-equivalent behavior, and cases proving shell-specific or lifecycle behavior: web-equivalent `API-20` to `API-29`, `API-42`, `API-11`, `API-26`; node lifecycle `API-10`, `API-35`, `API-35b`, `API-39`. No shell-specific behavior is changed.
- Effect on any already-running desktop application: `None`. Every node, data folder and browser was this run's own.
- Behavior not directly proven and its confidence consequence: none for the shell.

## Persisted-Data Transition Checks (When Applicable)

- Approved persisted-data decision: `Directly Usable — No Migration` (design spec; the implementation handoff follows it)
- Representative existing data used: made by the base build `9f784903c0` in one data folder: a spoken conversation, a failed one, one nobody has spoken in, and a Team's, with their saved launch configurations
- Approved transition followed without an unnecessary migration: `Yes`
- Cases proving the direct-use, discard/rebuild, or migration outcome (completion and recovery only when `Migration Required`): `API-39`
- Version-specific runtime branch, dual read/write, or compatibility fallback observed: `No`
- Residual untested persisted-data risk: data made by releases older than the base build was not used; the change adds one table and reads the existing rows with the current readers

## Compatibility / Legacy Scope Check

- Reviewed requirements/design introduce, tolerate, or ambiguously describe backward compatibility in scope: `No`
- Compatibility-only or legacy-retention behavior observed in implementation: `No`
- Durable coverage added or retained only for compatibility-only behavior: `No`
- If compatibility-related invalid scope was observed, reroute classification used: `N/A`
- Upstream recipient notified: `N/A`

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added, updated, or removed this round: `Yes`

| Path / Test | Change (`Added`/`Updated`/`Removed`) | Case IDs | For A Removal: Obsolete Assertion, Upstream Evidence, And Replacement Or No-Replacement Rationale |
| --- | --- | --- | --- |
| `autobyteus-server-ts/tests/e2e/applications/app-pages/application-agent-conversation-switch.e2e.test.ts` (`SV-07` added; `SV-06` reads its Team member by address) | `Added`, `Updated` | `API-14` | |
| `autobyteus-web/tests/e2e/phone/mobile-applications-98-cases.mjs` (`MSP-98-1`) | `Added` | `API-26` | |
| `autobyteus-web/tests/e2e/phone/mobile-shell-probe.mjs` (runs `MSP-98-1`; its header comment) | `Updated` | `API-26` | |

- Added or updated paths attached for proportional test-code review: `No` — the result is `Fail`; the message goes to failure-origin review, and the test-code review follows a passing round
- Diff or repository evidence supplied for removed paths: `N/A`, nothing removed

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| Antigravity CLI | the repository's scripted CLI, in the browser, web probe and phone cases | turns have to be held, counted and failed on demand, without an account | the real program was tried in `API-37`, which gave no model answer (quota) |
| Model behind AutoByteus's own runtime | a local OpenAI-compatible stand-in (browser, upgrade) | no account or local model needed; it records each request | answers are fixed text; what is asserted is which model was asked and with what |
| Claude's model provider | a local stand-in behind the real Claude Code program | no test vault on this host; the user's Claude files are off limits | the answers and the decision to use a background command are scripted; session, resume and task handling are the program's own |
| Codex usage limit | the repository's fake Codex app server, `API-39` | to make a failed conversation on demand | the real Codex is used in `API-30` to `API-36` |
| Application | the configuration fixture package as an invented "Garden Notes" application | the ticket forbids private application names | its backend is small; it uses the released SDK packages (`API-38-sdk-equals-release.txt`) |

## Preliminary Classification (On `Fail`)

Three product failures. Each has a control that differs in one step. No case's result depends on a held or delayed step. What was scripted: the runtimes of each environment (below) and, in every browser case, a scripted program that writes a turn's result 700 ms late so that it does not end before the page has "input accepted". The Reality Checks stand (`API-23` follows `UC-004` and `API-08` `UC-008` as written; `API-23b` and `API-32` are `Passed` rows).

### `F-1`: after a model picked in the chat, the open chat stops following the conversation

- Cases: `API-23` (check "then Save B: the open chat header names B without a reload"), `API-23b`. Criteria: REQ-007, and AC-004 as far as what the open chat shows. AC-001 and AC-014 as written have no pick in them and pass (`API-20`).
- Sequence: an application's chat is open; the user picks another model at its top; then (a) saves another model in Configure, or (b) uses the application, which gives the same agent work.
- Expected: the open chat names the saved model, shows the "Agent runtime changed" row and shows the application's work live.
- Observed: (a) Configure says `Saved. 2 conversations switched.`, Configure, both stored conversations and the node's conversation read are on B, and the open chat still names C with no new row; (b) the work does not appear. Both appear after the next message the user types, or after a reload. Seen in three journey runs.
- Control: `API-23c`, the same two changes both made in Configure, passes, application work included.
- Cause (read, and matching the socket record): `autobyteus-application-frontend-sdk/src/agent-chat/agent-chat.ts:94`, inside `switchModel`: `if (!conversation!.address.memberAddress) disconnect();`, then one `settle(true)`. Nothing connects again until `sendText`, `continueTurn` or a load. The server tells only open page sessions (`application-agent-communication-service.ts`, `conversationChanged`). `design-spec.md` DS-006 assumes the chat "stays connected", and rejects closing connections for exactly this effect (AR-004).
- Reach: a single agent's chat. A team member's chat keeps its connection through a pick and follows the later Save (`API-42`). The line is in the released SDK, from autobyteus-844 (`971448af50`), unchanged by this ticket; on the base build a pick also ended the run. What is new is that the ticket keeps the binding attached and promises that the open chat follows. DEC-010 and `FU-001` except only a stopped conversation or one whose program died; this one is live.
- Preliminary classification: `Design Impact`. Recommended owner: Solution Designer. Installed applications carry the released SDK, and a server cannot reconnect a chat that closed its own socket, so the choice between an SDK change and an accepted exception touches intended behavior.

### `F-2`: a Save ends a Codex agent's background command

- Case: `API-32`. Criteria: REQ-003, UC-003 ("Nothing of the work is lost"), AC-003.
- Sequence: a Codex agent is asked to start a long command in the background and ends its turn; while the command runs, the user saves another model in Configure.
- Expected: the Save says the conversation switches when its agent has finished; the command runs to its end; then the conversation switches.
- Observed: the Save answers `"switched": 3, "waiting": 0`; the command, running before the Save, is gone 3 s after it, 19 s into its 90 s. Seen in both runs that reached it.
- Control: `API-32b`, the same without a Save: the command runs its full 90 s after the turn ended.
- Cause (read): `autobyteus-server-ts/src/agent-execution/domain/agent-background-task-count.ts` counts running tasks only for an `event-stream` inspection; Codex's is `snapshot` (`backends/codex/backend/codex-agent-run-backend.ts:50`), with `backgroundTaskNotices` `unsupported`. So `tryPrepareIfQuiescent` takes the run as quiet and the switch stops it. `design-spec.md` defines at rest as "its status is not `running` and no background task of it runs".
- Reach: Codex. A team member's switch goes through the same gate (read, not run; `API-42` used a scripted runtime with no background command). Claude waits correctly (`API-34`), and so does the scripted Antigravity background step (`API-28`). Idle shutdown uses the same count already; the Save is the new path that reaches it.
- Preliminary classification: `Design Impact`. Recommended owner: Solution Designer. Waiting for a Codex command needs both a check that asks Codex for its terminals and a way to learn that the last one ended, which Codex does not announce to AutoByteus today.

### `F-3`: a conversation nobody has spoken in gets a hand-over after a model change on AutoByteus's own runtime

- Case: `API-08` (`S3`), seen also in `API-39`. Criteria: AC-016 (b), REQ-011 ("no hand-over"), UC-008.
- Sequence: an application opens a conversation; the user writes nothing, saves another model of AutoByteus's runtime in Configure, then writes.
- Expected: the new model answers; the agent gets no hand-over.
- Observed: the new model answers; the first request carries `[System: runtime hand-over] Another agent worked on this run before you …`, naming journals with no work in them, and the empty chat shows a "Model changed from … to …" row.
- Control: the same change on Codex (`S2`), and on the real Codex and Claude programs (`API-30`, `API-33`): no hand-over, no row.
- Cause (read): `llm-management/services/run-model-selection-service.ts`, `continuationFor`, keeps the session on AutoByteus only when both models' context capacities are verified and the new one is not smaller. A started run nobody has spoken in still counts as having a session (`startedAt` is set), so a switch is recorded and its hand-over sent. LM Studio models are built without `resolved_model_metadata` (`autobyteus-ts/src/llm/lmstudio-provider.ts`), so by the code every change between them takes this path; with verified capacities, by the code, only a smaller model does (not run). Neither file is changed by this ticket; the promise is new (REQ-011, AC-016).
- Design: `design-spec.md` leaves alone only a pending switch "to another runtime" that nobody has spoken in; the same-runtime one is not considered, and DEC-014 hands over on a smaller model.
- Effect: the message is answered and nothing is lost; the agent is told to take over work that does not exist.
- Preliminary classification: `Design Impact`. Recommended owner: Solution Designer (either a run nobody has spoken in changes model without a hand-over, or AC-016 (b) is narrowed).

### `O-1` (observation, against no stated criterion): a lost-session line after a switch to Codex and a restart

A conversation that has been spoken in is switched back to Codex in Configure, AutoByteus is restarted before the next message, and the chat gets the row `The saved Codex App Server session of this run was no longer available, so a new session continues from the work journal.` The message is answered, with the hand-over; nothing is lost (`API-35`: `TEAL` recalled). Without the restart there is no row, and Claude shows none with a restart (`API-35b`). The row names a session that never held anything: the Save started it at once (new with this ticket, DEC-014) and Codex keeps no session until a message is sent. AC-016 and REQ-011 cover only a conversation nobody has spoken in, and `design-spec.md` accepts "spoken, then switched, then nothing said" as "restore as today". For the Solution Designer to decide together with `F-1` and `F-2`.

## Temporary Methods And Cleanup

| Item | Owned By This Run (`Yes`/`No`) | Cleanup Action | Result |
| --- | --- | --- | --- |
| Ticket probes in `probes/api-e2e/` (browser journey, live host, upgrade and base build swap, unspoken conversation, start-up timing, phone case driver, Codex record reader) | Yes | kept as the rerun scripts | committed |
| The base build's 25 files put into the server `dist/` for `API-39` and the start-up comparison | Yes | restored after each run | `base-dist.mjs verify`: 25 of 25 equal the code head |
| Node health limit of the phone probe raised to 300 s for one run (`FU-004`) | Yes | reverted before commit | the committed probe change is the case's import and call |
| Throwaway `CODEX_HOME` folders with a link to the user's sign-in file | Yes | the run's log database shredded, the folder removed; the link's target untouched | done after each live run |
| Throwaway Claude config and the stand-in model provider | Yes | removed with the run folder | done |
| Test nodes, web servers, Chrome, scripted programs | Yes | stopped by pid | no process left with a working directory in the worktree or the test folders |
| Test folders `~/hdd_drive/t98-api` and `t98p` | Yes | removed after the evidence was checked | removed; no server test runtime folder of the probes left |
| The user's Antigravity history: the invented conversation of `API-37` | No (the user's data) | left as it is | `agy` keeps it under the user's login |

## Latest Authoritative Result

- Result: `Fail`
- Criteria not proven, parts only the user can check, or accepted as unverified risk (IDs, with `DEC-*`): `AC-003` (`F-2`), `AC-004` (`F-1`), `AC-016` (`F-3`); no user-only part, no accepted risk
- Evidence decisions requested (criterion, date sent, `DEC-*` once decided): `None`
- Preliminary classification and recommended owner (on `Fail`): `Design Impact` for `F-1`, `F-2` and `F-3`; Solution Designer. `O-1` is an observation for the same owner
- Next recipient from `get_handoff_rules` (`Blocked`: none): `/code_reviewer`, for failure-origin review
- Notes: `API-37` (no answer from the real Antigravity model: quota) and `API-12` (fresh-start build) are `Next Round`. Seen once, cause not found: a node stopping at the end of browser run 2 printed `Backend shutdown incomplete … Application platform lifecycle cleanup failed` with its inner errors hidden; four later runs and the live nodes stopped without it (`API-20-29-browser-run-1-node-stop.log`). `CONV-03`, which the reviewer asked about, passed (`API-09`). One urgent follow-up of this round was sent earlier (`FU-004`); `FU-005` and `FU-006` wait with the ticket.
