# API/E2E Execution Coverage Report: configure-switches-running-98

## Round

- Coverage investigation (the plan; it lists the upstream documents): `api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md`, `API-REV-003`
- Test progress log (when used): `api-e2e-test-progress.md`
- Round and trigger: 3; source review CRR-006 passed (IR-006, SR-016, SR-017, ARCH-REV-015). The requirements changed: a Save stops a working agent, switches it and tells it to go on
- Prior round reviewed: 1 (`API-REV-001`, `Fail`). Round 2 (`API-REV-002`) was stopped before its end when the requirements changed; it has no result
- Base: `origin/personal` `802029f87b` is still the merge base. `origin/personal` has since moved (v1.5.22-beta.1); it is merged after this round (Solution Designer's decision), not before
- Deviations from the investigation's plan, and why: `API-62` added during the round through its plan row (the end-to-end files of the test groups only my pick had)
- Evidence folder (absolute path; the handoff message gives the commit that holds it): `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-98-configure-switches-running/tickets/in-progress/configure-switches-running-98/evidence`. Round 3 files start with `R3-`; reused earlier cases keep their names

## Routing Classification

- Task size (`Small`/`Medium`/`Large`): `Medium`
- Architectural risk (`Low`/`High`): `High`
- Input route (`Reviewed`/`Direct Low-Risk`): `Reviewed`
- Successful-output route (`Code Review`/`Delivery`): `Code Review`
- Proportional test-code review decision: `Required`

## Tested Builds And Environments

The product code under test is that of `eac3eda3cb` and `061119df04` (branch head `f836fba024` when the round began). Later commits change documents, this round's tests and probes, and one secret-gate exception. The server was rebuilt from `f836fba024` for the round.

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter (data, identity, locale, viewport) |
| --- | --- | --- | --- | --- |
| ENV-11 | `f836fba024` + `SV-12`, `SV-13` | Ubuntu 26.04, Linux 7.0, Node 22 | built server of this worktree, under `vitest` | `env -i`, scratch `HOME` and `TMPDIR` on the hard drive; scripted and fake runtimes; a shared host (other agents' tests run beside it) |
| ENV-12 | `f836fba024` code | as ENV-11 | built node, `nuxt dev`, Google Chrome 151; `API-45` bundles the published SDK 0.7.0 | own data on the hard drive, invented application "Garden Notes"; scripted AGY CLI and a stand-in OpenAI-compatible model server; English and Chinese |
| ENV-13 | `f836fba024` code | as ENV-11 | built node; real `codex-cli` 0.180.0 with a scripted model, real Claude Code 2.1.358 with a local stand-in for its provider, real `agy` 1.6.4 with its provider, real Grok Build 2.0.25 with Grok's models | invented content; throwaway `CODEX_HOME`, Claude config, `GROK_HOME` and scratch `HOME` |

## Cases

A `Reused` row leaves its environment and evidence to the implementation check it names (implementation handoff, Checks Run).

| Case ID | Use Case And Criteria (UC / AC / Requirement IDs) | Boundary / Surface | Command Or Steps | Env | Result (`Pass`/`Fail`/`Blocked`/`Not Tested`/`Next Round`) | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-01 | all | server units, migrations, architecture | `Reused` IMP-45 |  | `Pass` |  |  | Ran on the code under test: 12502 passed, 10 skipped. Its one failure was the tracked-imports check before the new files were tracked; it then passed |
| API-02 | all | server integration | `Reused` IMP-51 |  | `Pass` |  |  | The 31 integration files that import a module the last round changed, on `061119df04`; 161 passed, 15 skipped (live suites) |
| API-03 | REQ-010 | architecture, typecheck, module cycles | `Reused` IMP-46, IMP-49, IMP-53, and `API-40` |  | `Pass` |  |  | Server typecheck at its baseline, no unused declarations, no new module cycle |
| API-04 | AC-001, AC-003, AC-012, AC-015 | switch end-to-end file | the whole file in `API-56` | ENV-11 | `Pass` | `evidence/R3-API-56-57-switch-e2e.txt` | 24 tests passed | `AC-007` is withdrawn |
| API-05 | UC-009 | Configure, import and usage-limit end-to-end | `Reused` IMP-55 |  | `Pass` |  |  | 16 built-server files the change reaches, on `061119df04` |
| API-06 | REQ-003, REQ-011 | run restoring, restart, runtime switch, turn failure | `Reused` IMP-51, IMP-55 |  | `Pass` |  |  | The same |
| API-07 | AC-010 | web specs, web typecheck, frontend SDK, sample application | `Reused` IMP-47, IMP-52 |  | `Pass` |  |  | No frontend-SDK or sample source changed since round 2 (`git diff c48826b71c 061119df04`) |
| API-08 | UC-008, UC-013; AC-016, REQ-011 | conversations nobody has spoken in, built server | `Reused` IMP-54 (16 of 16) |  | `Pass` |  |  | Replaces the round-2 run: `S4`, `S5` now expect no way back to the old launch |
| API-09 | REQ-006; AC-015, AC-023 | built-server end-to-end | `Reused` IMP-50, IMP-55 |  | `Pass` |  |  |  |
| API-09b | AC-015 | real Codex program; the provider refuses a synthetic key | `Reused` IMP-41 (`RUN_CODEX_E2E=1`) |  | `Pass` |  |  |  |
| API-14 | UC-002, UC-005, UC-010; AC-002, AC-005, AC-011 | built server, a Team of two | `Reused` IMP-50 (`SV-07`) |  | `Pass` |  |  | Also in `API-56`'s run of the whole file |
| API-10 | REQ-008 | server and standalone host start and stop: the `server-lifecycle` group (end-to-end startup and shutdown, its unit and integration folders) | end-to-end one file at a time; the two opt-in files with their switches; the two cases over their fixed start-up limit again in copies with only the time limits lengthened | ENV-6 | `Pass` | `R2-API-10-server-lifecycle.log`, `R2-API-10-start-limits.log` | `3 passed` end to end; `289 passed`, 2 skipped; opt-in run `1 passed` and two `Timed out: standalone ready`; copies `2 passed` | The two cases exceed a 45 s start limit on this host, as in round 1, where the same two did so on the build from before this ticket (`API-10-base-build.log`). `FU-004` |
| API-11 | UC-001; AC-010 | the web configuration probe: setup page, entry gate and Configure in a browser against a built node | `pnpm -C autobyteus-web test:e2e:application-configuration`: first unmodified with the repository's scripted `agy`, then after fixing the probe with no Antigravity settings | ENV-7 | `Pass` | `R2-API-11-web-probe.json` (unmodified), `R2-API-11-web-probe-fixed.json` | 7 of 7 cases `Pass` in both; `browserErrors` empty after the fix | The unmodified run listed one page error: the probe's start script wrote web storage in the sandboxed application frame. The user asked for it to be fixed; the probe now writes only in the web app's own window and brings the scripted `agy` itself (`FU-006`, done here) |
| API-26 | UC-001, 010; AC-001, 005, 010 | a paired phone on the production phone bundle, a built node, a real conversation | `build:mobile-web`, then `test:e2e:mobile-shell --cases=MSP-98-1` (unmodified, 120 s node health limit) | ENV-10 | `Pass` | `R2-API-26-phone-probe.log`, `R2-API-26-mobile-shell-probe.json`, `R2-API-26-MSP-98-1-saved.png`, `-chinese.png` | `MSP-98-1 Pass`; `"text": "Saved. 1 conversation switched."`, `"colour": "green"`, `"sideways": 0` at 390 and 360 wide; Chinese `已保存。1 个对话已切换。` | `FU-005` (phone row labels) stands |
| API-20 | UC-001, UC-012; AC-001, AC-008, AC-014 | real web app and built node | `node probes/api-e2e/browser-journey.mjs` (all default cases) | ENV-12: built node, Nuxt dev web app, headless Chrome, scripted AGY and stand-in model | `Pass` | `evidence/R3-API-20-61-journey-result.json` | 6 checks of `API-20`: Save message, `REQ-005` sentence once, header names B without reload, answer from B with hand-over |  |
| API-21 | UC-003; AC-003, REQ-009 | real web app and built node | `node probes/api-e2e/browser-journey.mjs` (all default cases) | ENV-12: built node, Nuxt dev web app, headless Chrome, scripted AGY and stand-in model | `Pass` | `evidence/R3-API-20-61-journey-result.json`, `R3-API-21-goes-on-by-itself.png` | 5 checks; `after.toldB` one notice; header and changed row while the continued turn runs | A Save while the agent is in a turn that would not end: to another runtime, then to another model of the same runtime |
| API-22 | UC-006; AC-023, REQ-006 | real web app and built node | `browser-journey.mjs --cases=API-22` | ENV-12: built node, Nuxt dev web app, headless Chrome, scripted AGY and stand-in model | `Pass` | `evidence/R3-API-22-journey-result.json`, `R3-API-22-configure-could-not-start.png`, `R3-API-22-chat-could-not-start.png` | 7 checks: amber message with the reason, one end told, reason in the chat, answered after a usable model is saved; the same at work | Two earlier runs of it failed on faults of the probe (it also failed the model lookup; it expected the plural wording for one conversation) |
| API-23 | UC-004, UC-009; AC-004, AC-012 | real web app and built node | `node probes/api-e2e/browser-journey.mjs` (all default cases) | ENV-12: built node, Nuxt dev web app, headless Chrome, scripted AGY and stand-in model | `Pass` | `evidence/R3-API-20-61-journey-result.json` | 5 checks of `API-23` |  |
| API-23b | UC-009, UC-012; REQ-007, AC-014 | real web app and built node | `node probes/api-e2e/browser-journey.mjs` (all default cases) | ENV-12: built node, Nuxt dev web app, headless Chrome, scripted AGY and stand-in model | `Pass` | `evidence/R3-API-20-61-journey-result.json` | after a pick, application work shows live |  |
| API-23c | UC-001; REQ-007, AC-001 | real web app and built node | `node probes/api-e2e/browser-journey.mjs` (all default cases) | ENV-12: built node, Nuxt dev web app, headless Chrome, scripted AGY and stand-in model | `Pass` | `evidence/R3-API-20-61-journey-result.json` | control: two Configure changes reach the open chat |  |
| API-24 | UC-010; AC-005 | real web app and built node | `node probes/api-e2e/browser-journey.mjs` (all default cases) | ENV-12: built node, Nuxt dev web app, headless Chrome, scripted AGY and stand-in model | `Pass` | `evidence/R3-API-20-61-journey-result.json` | a folder alone switches nothing |  |
| API-25 | UC-005; AC-011 | real web app and built node | `node probes/api-e2e/browser-journey.mjs` (all default cases) | ENV-12: built node, Nuxt dev web app, headless Chrome, scripted AGY and stand-in model | `Pass` | `evidence/R3-API-20-61-journey-result.json` | Reset switches back |  |
| API-27 | UC-001; AC-015 | real web app and built node | `node probes/api-e2e/browser-journey.mjs` (all default cases) | ENV-12: built node, Nuxt dev web app, headless Chrome, scripted AGY and stand-in model | `Pass` | `evidence/R3-API-20-61-journey-result.json` | both checks: chat open since before the failure, and opened after it |  |
| API-28 | UC-003; AC-021, REQ-003 | real web app and built node | `node probes/api-e2e/browser-journey.mjs` (all default cases) | ENV-12: built node, Nuxt dev web app, headless Chrome, scripted AGY and stand-in model | `Pass` | `evidence/R3-API-20-61-journey-result.json`, `R3-API-28-after.png` | `toldB[0].cut` false, `tasks` true; one notice | Only a background command running |
| API-29 | UC-003, UC-004; AC-003, REQ-004 | real web app and built node | `node probes/api-e2e/browser-journey.mjs` (all default cases) | ENV-12: built node, Nuxt dev web app, headless Chrome, scripted AGY and stand-in model | `Pass` | `evidence/R3-API-20-61-journey-result.json`, `R3-API-29-after.png` | one notice for each of the two Saves; ends on the model saved last | Save B while it works, then A while it goes on |
| API-20-zh | UC-001; AC-010 | real web app and built node | `node probes/api-e2e/browser-journey.mjs` (all default cases) | ENV-12: built node, Nuxt dev web app, headless Chrome, scripted AGY and stand-in model | `Pass` | `evidence/R3-API-20-61-journey-result.json` | 2 checks "API-20 Chinese" |  |
| API-42 | UC-002, UC-009; REQ-007, AC-001, AC-002, AC-012 | real web app and built node | `node probes/api-e2e/browser-journey.mjs` (all default cases) | ENV-12: built node, Nuxt dev web app, headless Chrome, scripted AGY and stand-in model | `Pass` | `evidence/R3-API-20-61-journey-result.json`, `R3-API-42-member-chat-after-second-save.png` | 4 checks of `API-42` |  |
| API-30 | UC-008; AC-008, AC-016 | a Codex conversation nobody has spoken in | `node probes/api-e2e/live-host.mjs --codex-standin --cases=API-30,…,API-36,API-49` | ENV-13: built node; real `codex-cli` 0.180.0 and Claude Code 2.1.358, each with a scripted model on this machine | `Pass` | `evidence/R3-API-30-36-49-live-codex-claude.json` | 3 checks |  |
| API-31 | UC-001; AC-001 | another model and another setting of Codex | `node probes/api-e2e/live-host.mjs --codex-standin --cases=API-30,…,API-36,API-49` | ENV-13: built node; real `codex-cli` 0.180.0 and Claude Code 2.1.358, each with a scripted model on this machine | `Pass` | `evidence/R3-API-30-36-49-live-codex-claude.json` | 2 checks |  |
| API-32b | UC-003; REQ-003 | real Codex program: a background command, no Save (control) | `Reused` round 2's run | ENV-8 | `Pass` | `evidence/R2-API-32b-codex-standin.log`, `.json` | `ranSeconds` 90: not stopped, the command runs its whole time | Still the control of `API-32`: Codex and the command are the same, and no Save is involved |
| API-32 | UC-003; AC-021 | real Codex program, a background command, an application agent | `node probes/api-e2e/live-host.mjs --codex-standin --cases=API-32,API-43` | ENV-13: built node; real `codex-cli` 0.180.0 with a scripted model on this machine | `Pass` | `evidence/R3-API-32-43-live-codex.json` | `steps.API-32.save`: `ranSeconds` 13 with the Save at 11 (the control `API-32b` ran 90); `told` cut false, tasks true; `ends` 0 | The first run of this round stopped on a fault of the probe |
| API-33 | UC-008, UC-013; AC-016 | a Claude conversation nobody has spoken in, also after a restart | `node probes/api-e2e/live-host.mjs --codex-standin --cases=API-30,…,API-36,API-49` | ENV-13: built node; real `codex-cli` 0.180.0 and Claude Code 2.1.358, each with a scripted model on this machine | `Pass` | `evidence/R3-API-30-36-49-live-codex-claude.json` | 4 checks |  |
| API-34 | UC-003; AC-021 | real Claude Code, a background command | `node probes/api-e2e/live-host.mjs --codex-standin --cases=API-30,…,API-36,API-49` | ENV-13: built node; real `codex-cli` 0.180.0 and Claude Code 2.1.358, each with a scripted model on this machine | `Pass` | `evidence/R3-API-30-36-49-live-codex-claude.json` | `API-34.save`: the command gone at once, `told` tasks true and cut false; at rest no notice |  |
| API-35 | UC-001, UC-002; AC-001 | Codex to Claude and back: one agent and a Team, the way back across a restart | `node probes/api-e2e/live-host.mjs --codex-standin --cases=API-30,…,API-36,API-49` | ENV-13: built node; real `codex-cli` 0.180.0 and Claude Code 2.1.358, each with a scripted model on this machine | `Pass` | `evidence/R3-API-30-36-49-live-codex-claude.json` | 2 checks |  |
| API-36 | UC-006; AC-023, REQ-006 | signed-out Codex; a Claude program that does not start for the saved model | `node probes/api-e2e/live-host.mjs --codex-standin --cases=API-30,…,API-36,API-49` | ENV-13: built node; real `codex-cli` 0.180.0 and Claude Code 2.1.358, each with a scripted model on this machine | `Pass` | `evidence/R3-API-30-36-49-live-codex-claude.json` | `signedOut.next` and `brokenProgram.failed`: the chat names the reason; answered again after sign-in or a usable model | For Claude, Configure says "switched" and the chat names the failed start: its program starts with the next message (`FU-015`) |
| API-35b | UC-001; AC-016 | with and without a restart between the Save and the message | `node probes/api-e2e/live-host.mjs --codex-standin --cases=API-30,…,API-36,API-49` | ENV-13: built node; real `codex-cli` 0.180.0 and Claude Code 2.1.358, each with a scripted model on this machine | `Pass` | `evidence/R3-API-30-36-49-live-codex-claude.json` | 2 checks |  |
| API-37 | UC-001, 008; AC-008, 016 | real Antigravity CLI and model: unspoken conversation, then a Save at rest | `live-host.mjs --codex-standin --cases=API-37` | ENV-8 | `Pass` | `R2-API-37-live-agy.log`, `.json` | two `PASS API-37` lines: `READY` on the newly saved model, then `AGAIN` after a Save at rest; launched with:       1 gemini-4-neon-low;      1 gemini-4-carbon-low;      1 gemini-4-neon-low; | The run adds its invented conversation to the user's `agy` history |
| API-38 | UC-012; AC-009 | what the application's backend was told about runs | read in the browser journey and the live runs | ENV-7 | `Pass` | `R2-API-20-29-42-journey.log`, `.json` | `PASS API-38 the backend was told of one start and no end (AC-009) after API-20`; `no run end told after the failures and switches` | The released SDK no longer equals this worktree's; API-45 covers released applications |
| API-39 | UC-001, UC-002, UC-012; persisted data `Directly Usable — No Migration`; AC-001 | conversations made by the build before this ticket, on one data folder, switched by this build through Configure's route | `probes/api-e2e/upgrade.mjs` against base `802029f87b` | ENV-9 | `Pass` | `R2-API-39-upgrade.json`, `R2-API-39-upgrade.log` | `checks: 7 passed, 0 failed`; `29 of 29 ... equals the built dist` | Scripted runtimes. The built server was restored afterwards |
| API-40 | all | repository gates on the committed state | `pnpm check:test-catalog`, `pnpm check:contract-dist`, `check_licensing.py`, `check_repository_artifact_hygiene.py`, `check_secrets.sh`; `node scripts/typecheck.mjs` in the server package | this worktree at `6dc5088766`; typecheck at `c825dd44bc` | `Pass` | | catalog `3827 test files in 66 groups … OK`; contract `PASS`; `Licensing is consistent.`; hygiene passed; `secret gate: PASS`; typecheck `production errors: 0; test-file errors: 760 in 261 files (baseline 760 in 261 files)` | The changed web test files are `.mjs`; web source is unchanged since the implementation's web typecheck (`IMP-23`, `IMP-26`) |
| API-41 | ticket limit: no run or override settings in logs | the node logs of this round, and the log calls the ticket adds | a search written by the command into the evidence file | ENV-7, ENV-8, ENV-9 | `Pass` | `R2-API-41-logs-hold-no-settings.txt` | 19 node logs; 14 added log calls print ids and reason text | The only objects naming a settings key are three existing diagnostics that name the runtime kind; none is added by the diff. Run at `7823a81c02` |
| API-12 | build inputs | release build from a fresh clone | not run | | `Not Tested` | | | Belongs to the code that will be delivered, which is being changed. Job scripts are prepared |
| API-45 | AC-017, AC-009, UC-012; REQ-007 | released SDK 0.7.0 in the real web app | `node probes/api-e2e/browser-journey.mjs --sdk=<released SDK> --cases=API-45` | built server, Nuxt dev web app, headless Chrome, scripted AGY and a stand-in model | `Pass` | `evidence/R3-API-45-released-sdk-result.json`, `R3-API-45-released-chat-goes-on.png`, `R3-API-45-released-chat-reloaded.png` | 7 checks, among them the two for a Save while the agent works | After reload the line "Stopped. What the agent found so far is kept." is not shown again: the ready-made chat draws it from the live event only, since before this ticket (`cf6643c5eb`), also for a person's own Stop |
| API-46 | UC-012; AC-017 | this ticket's chat on the server from before the ticket | `Reused` round 2's run | ENV-7 | `Pass` | `evidence/R2-API-46-older-node.log`, `.json` | three `PASS API-46` lines | Neither the ready-made chat nor the base server changed since |
| API-47 | UC-007; AC-018 | web app: a Team works, Save, the application is updated through its own Applications page, one agent replaced | `browser-journey.mjs --update --cases=API-47,API-48` | ENV-7 | `Pass` | `R2-API-47-48-update-through-page.log`, `.json`, `R2-API-47-configure-while-the-team-works.png`, `R2-API-47-replace-dialog.png` | four `PASS API-47` lines: the unchanged member on the saved model; the replacing agent on its own default (C), no row, no hand-over | Run 1 failed two assertions of mine **Not reusable after the requirement change: its Save expects to wait while the Team works; the update and replaced-agent part does not depend on that.** |
| API-48 | UC-002; AC-019 | the same for an ended Team conversation, one agent replaced and one added | the same run | ENV-7 | `Pass` | `R2-API-47-48-update-through-page.log`, `.json`, `R2-API-48-configure-save-for-the-ended-team.png` | `Saved. 1 conversation switched.`; unchanged, replaced and added member on the saved model A although the new agents' own default is C |  |
| API-50 | UC-007, UC-013; AC-016, REQ-011 | an unspoken conversation reopened or restarted | `Reused` IMP-54 (16 of 16) |  | `Pass` |  |  |  |
| API-51 | UC-008; AC-008, AC-016, REQ-011 | built server, another model and another runtime before the first message | `Reused` IMP-50 (`SV-09`) |  | `Pass` |  |  | Also in `API-56`'s run of the whole file |
| API-43 | UC-003; AC-003, DEC-020 | real Codex program; a message written while the Save is applied | `node probes/api-e2e/live-host.mjs --codex-standin --cases=API-43,API-59` | ENV-13: built node; real `codex-cli` 0.180.0 and Claude Code 2.1.358, each with a scripted model on this machine | `Pass` | `evidence/R3-API-43-59-live-codex-claude.json` | `rightAfterSave.sequence`: the message joins the turn still running, then the notice on the new model; `afterTheStop`: `noticeAt` before `messageAt` | Right after Save the message can still reach the old turn (answered there), as `DEC-020` decides; nothing is lost. Its two earlier failures were my assertions |
| API-44 | UC-002, UC-003; AC-020, AC-021 | real Codex program, an application Team: one member with a background command, one in a turn | `node probes/api-e2e/live-host.mjs --codex-standin --cases=API-32,API-43,API-44` | ENV-13: built node; real `codex-cli` 0.180.0 with a scripted model on this machine | `Pass` | `evidence/R3-API-43-44-live-codex-first-run.json` | `steps.API-44.team`: one notice; the other member answers `FINISHED` on its model | Model of the turns scripted; program, sessions, shell and background terminals real |
| API-49 | UC-008; AC-016 (b), REQ-011 | an unspoken conversation moved between Codex and Claude | `node probes/api-e2e/live-host.mjs --codex-standin --cases=API-30,…,API-36,API-49` | ENV-13: built node; real `codex-cli` 0.180.0 and Claude Code 2.1.358, each with a scripted model on this machine | `Pass` | `evidence/R3-API-30-36-49-live-codex-claude.json` | 4 checks |  |
| API-53 | AC-003; REQ-003 | real Grok, a Team: Save while one member works | `live-host.mjs --grok` | ENV-8 | `Not Tested` |  |  | Stopped seconds after it started: the behaviour it asks for is being changed |
| API-54 | REQ-007, REQ-011; AC-005 | real Grok as target and source of a runtime change | `live-host.mjs --grok` | ENV-8 | `Not Tested` |  |  | Not started: the run was stopped. No working agent is involved; for the next round |
| API-55 | AC-003; REQ-003, DEC-016 | a background command on Grok during a Save | `live-host.mjs --grok` | ENV-8 | `Not Tested` |  |  | Not started: the behaviour it asks for is being changed |
| API-52 | AC-001, AC-008, AC-016; REQ-001, REQ-011 | real Grok Build and model, one agent: unspoken, spoken, restart between Save and message | `live-host.mjs --grok --cases=API-52` | ENV-8 | `Pass` | `R2-API-52-grok.json`, `R2-API-52-grok.log` | `checks: 3 passed, 0 failed`; each `ran` names the model set on the Grok session (`grok-4.7`, `grok-4.6`) | Added after the user allowed Grok. No working agent is involved |
| API-56 | UC-001, UC-003; AC-020, AC-021 | built server, application orchestration | `pnpm -C autobyteus-server-ts exec vitest run autobyteus-server-ts/tests/e2e/applications/app-pages/application-agent-conversation-switch.e2e.test.ts` (case `SV-12`) | `env -i`, Node 22, throwaway HOME; server built from `f836fba024`; scripted Codex and AGY programs | `Pass` | `evidence/R3-API-56-57-switch-e2e.txt` | the `SV-12` line; 24 tests passed | New durable case. A lead and a helper of one Team are both in held turns; a Save for the helper only leaves the lead in its turn, with no interrupt and no notice |
| API-57 | UC-006; AC-006; design AR-014 | built server, application orchestration | the same run (case `SV-13`) | `env -i`, Node 22, throwaway HOME; server built from `f836fba024`; scripted Codex and AGY programs | `Pass` | `evidence/R3-API-56-57-switch-e2e.txt` | `SV-13 the Save answered after 21 s`: `notSwitched` count 1, the others switched | New durable case. The scripted program ignores the interrupt |
| API-61 | UC-009; AC-022 | real web app and built node | `node probes/api-e2e/browser-journey.mjs` (all default cases) | ENV-12: built node, Nuxt dev web app, headless Chrome, scripted AGY and stand-in model | `Pass` | `evidence/R3-API-20-61-journey-result.json` | a pick in one chat: the other, working conversation of the same agent is stopped, switched and told |  |
| API-58 | UC-002, UC-006; AC-020 | real web app, two installed applications | `browser-journey.mjs --cases=API-22,API-58` | ENV-12: built node, Nuxt dev web app, headless Chrome, scripted AGY and stand-in model | `Pass` | `evidence/R3-API-22-58-journey-result.json`, `R3-API-58-after.png` | one notice in all; the Team member and the other application's agent keep working | Its first run did not finish: the page was left on a member's chat by the case before |
| API-59 | UC-003; AC-003, AC-020 | real Codex and Claude in a foreground command: one agent and a Team member; same and other runtime | `node probes/api-e2e/live-host.mjs --codex-standin --cases=API-43,API-59` | ENV-13: built node; real `codex-cli` 0.180.0 and Claude Code 2.1.358, each with a scripted model on this machine | `Pass` | `evidence/R3-API-43-59-live-codex-claude.json` | six entries under `steps.API-59`: `commandGoneAfter` 0, one notice each, `cut` true, hand-over only across runtimes | The Save answered in 2 to 5 s |

## Acceptance-Criteria Proof

Each criterion and the cases that prove it; the cases hold the evidence. Where a case uses the real Codex program, the model behind it was scripted (the account was out of usage).

| Acceptance-Criteria ID | Critical (`Yes`/`No`) | Proven By Case IDs | Result (`Proven`/`Not Proven`/`Only The User Can Check`/`Accepted Unverified Risk (DEC-*)`) | For A User-Only Or Accepted-Risk Part: What You Tried And Why It Could Not Be Proven Here |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | `API-20`, `API-23c`, `API-31`, `API-42` | `Proven` | |
| AC-002 | Yes | `API-14` (`SV-07`), `API-42`, `API-44` | `Proven` | |
| AC-003 | Yes | `API-21`, `API-28`, `API-29`, `API-34`, `API-32`, `API-43`, `API-44` | `Proven` | |
| AC-004 | Yes | `API-23`, `API-42` | `Proven` | |
| AC-005 | Yes | `API-24`, `API-14` | `Proven` | |
| AC-006 | Yes | `API-22`, `API-36`, `API-08` (`S4`, `S5`) | `Proven` | |
| AC-007 | Yes | `API-04` (`SV-04`: a waiting switch across a restart), `API-35`, `API-39` | `Proven` | |
| AC-008 | Yes | `API-30`, `API-33`, `API-37`, `API-08` (`S1` to `S3`), `API-51` | `Proven` | |
| AC-009 | Yes | `API-45` (released SDK), `API-38`, `API-39`, `API-47` | `Proven` | |
| AC-010 | Yes | `API-20`, `API-20-zh`, `API-21`, `API-22`, `API-26`, `API-07`, `API-11` | `Proven` | |
| AC-011 | Yes | `API-25`, `API-14` | `Proven` | |
| AC-012 | Yes | `API-23`, `API-42`, `API-14` (`SV-06`) | `Proven` | |
| AC-013 | Yes | `API-04` (`SW-02`, `SW-05`), `API-01` | `Proven` | |
| AC-014 | Yes | `API-20`, `API-23b`, `API-42` | `Proven` | |
| AC-015 | Yes | `API-27`, `API-09b`, `API-04` | `Proven` | |
| AC-016 | Yes | `API-08`, `API-50`, `API-30`, `API-33`, `API-49`, `API-37`, `API-51` | `Proven` | |
| AC-017 | Yes | `API-23b` (this SDK), `API-45` (released SDK), `API-46` (AutoByteus from before the ticket) | `Proven` | |
| AC-018 | Yes | `API-47`, `API-09` (the across-update file) | `Proven` | |
| AC-019 | Yes | `API-48`, `API-09` (the across-update file) | `Proven` | |

## Validation Confidence Scorecard (Mandatory)

Not scored: the round was stopped before its end and the behaviour it validated is changing. Round 1's scores are in
`API-REV-001`.

## Broader Validation Decision (Mandatory)

- Decision: `Required`, and run
- Execution mode: `Browser`, `Live API`, `CLI` (real runtimes), `Lifecycle`
- Confidence gap or residual risk it addresses, and the expected gain: the open chat and Configure with real counts, the real programs' session handling and background tasks, and data made by the old build; the repository suites use scripted runtimes and socket assertions
- Browser validation needed, and why or why not: needed; two of the three findings' surfaces are only reachable there or through the real programs
- If `Not Required`: the cases that already exercise the real changed boundary: `N/A`
- If `Blocked`: the exact unavailable dependency or access, and what you tried: `N/A`; `API-37`'s quota only defers a case

## Desktop Application Validation (When Applicable)

- Approach executed, and any deviation from the investigation's plan: no desktop shell run. No Electron file changed; Configure, the application page and its chat are web pages, driven in Chrome against a built node (ENV-7) and, on the phone bundle, from a paired phone (ENV-10).
- Cases proving web-equivalent behavior, and cases proving shell-specific or lifecycle behavior: web-equivalent `API-20` to `API-29`, `API-42`, `API-45` to `API-48`, `API-11`, `API-26`; node lifecycle `API-10`, `API-35`, `API-35b`, `API-39`, `API-50`. No shell-specific behavior is changed.
- Effect on any already-running desktop application: `None`. Every node, data folder and browser was this run's own.
- Behavior not directly proven and its confidence consequence: none for the shell.

## Persisted-Data Transition Checks (When Applicable)

- Approved persisted-data decision: `Directly Usable — No Migration` (design spec; the implementation handoff follows it)
- Representative existing data used: made in one data folder by the base build of this round (`802029f87b`, autobyteus-87 included): a spoken conversation, a failed one, one nobody has spoken in, and a Team's, with their saved launch configurations
- Approved transition followed without an unnecessary migration: `Yes`
- Cases proving the direct-use, discard/rebuild, or migration outcome (completion and recovery only when `Migration Required`): `API-39` (7 of 7)
- Version-specific runtime branch, dual read/write, or compatibility fallback observed: `No`
- Residual untested persisted-data risk: data made by releases older than the base build was not used; the change adds one table and reads the existing rows with the current readers

## Compatibility / Legacy Scope Check

- Reviewed requirements/design introduce, tolerate, or ambiguously describe backward compatibility in scope: `No`
- Compatibility-only or legacy-retention behavior observed in implementation: `No`
- Durable coverage added or retained only for compatibility-only behavior: `No`
- If compatibility-related invalid scope was observed, reroute classification used: `N/A`
- Upstream recipient notified: `N/A`

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added, updated, or removed this round: `Yes`. None of rounds 1 to 3's test changes has had a test-code review yet

| Path / Test | Change (`Added`/`Updated`/`Removed`) | Case IDs | For A Removal: Obsolete Assertion, Upstream Evidence, And Replacement Or No-Replacement Rationale |
| --- | --- | --- | --- |
| `autobyteus-server-ts/tests/e2e/applications/app-pages/application-agent-conversation-switch.e2e.test.ts` (`SV-12`, `SV-13` this round; `SV-09`, `SV-07` added and `SV-06` corrected earlier) | `Added`, `Updated` | `API-56`, `API-57`, `API-51`, `API-14` | |
| `autobyteus-server-ts/tests/fixtures/codex-usage-limit-app-server.mjs` (can ignore an interrupt; logs each one) | `Updated` | `API-56`, `API-57` | |
| `autobyteus-web/tests/e2e/app-config/application-configuration-probe.mjs` (two fixes, at the user's request; round 2) | `Updated` | `API-11` | |
| `autobyteus-web/tests/e2e/phone/mobile-applications-98-cases.mjs` (`MSP-98-1`, round 1) | `Added` | `API-26` | |
| `autobyteus-web/tests/e2e/phone/mobile-shell-probe.mjs` (runs `MSP-98-1`; round 1) | `Updated` | `API-26` | |

- Added or updated paths attached for proportional test-code review: `Yes`
- Diff or repository evidence supplied for removed paths: `N/A`, nothing removed

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| Codex's model provider | a local stand-in (`probes/api-e2e/codex-standin.mjs`) behind the real Codex program, signed in with a made-up key in a throwaway `CODEX_HOME` | the account signed in on this computer is out of usage until 2027-01-02 23:33 (`R2-API-31-32-codex-usage-limit.log`); no test vault on this host | the model's choice to run a command in the background and its answers are scripted; the program's sessions, resume, shell tool and background terminals are its own |
| Claude's model provider | a local stand-in behind the real Claude Code program | no test vault on this host; the user's Claude files are off limits | the same as above |
| Antigravity CLI | the repository's scripted CLI, in the browser, web probe and phone cases; the real `agy` in `API-37` | turns have to be held, counted and failed on demand, without an account | see `API-37` |
| Model behind AutoByteus's own runtime | a local OpenAI-compatible stand-in (end-to-end, browser, upgrade) | no account or local model needed; it records each request | answers are fixed text; what is asserted is which model was asked and with what |
| Application | the configuration fixture package as an invented "Garden Notes" application | the ticket forbids private application names | its backend is small |
| Published frontend SDK | the real package 0.7.0 from npm, bundled into that application (`API-45`) | — | the page is the test's own, not a released application |
| A node from before the ticket | 29 base files of `802029f87b` in this worktree's `dist` (`API-46`) | no released node with this application on this host | the base build, not the released installer |

## Preliminary Classification (On `Fail`)

`N/A` — no case fails in this round.

Round 1's three failures, rechecked first:

| Round 1 ID | What it was | Now | Cases |
| --- | --- | --- | --- |
| `F-1` | after a model picked in a chat, the open chat stopped following | fixed in this worktree's SDK; applications on the released SDK keep the gap, which REQ-007 and DEC-015 now state (`FU-009`) | `API-23`, `API-23b`, `API-45` |
| `F-2` | a Save ended a Codex agent's background command | fixed: the switch waits, the command runs to its end, the switch follows | `API-32`, `API-43`, `API-44` |
| `F-3` | an unspoken conversation got a hand-over after a model change on AutoByteus's own runtime | fixed: no hand-over, no line | `API-08`, `API-50`, `API-51` |

`O-1` of round 1 (an extra "session was no longer available" line after a switch to Codex and a restart) is follow-up `FU-008`.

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

- Result: none; round 2 stopped at the Solution Designer's request (see the top)
- Criteria not proven, parts only the user can check, or accepted as unverified risk (IDs, with `DEC-*`): not assessed; the criteria are being revised
- Evidence decisions requested (criterion, date sent, `DEC-*` once decided): `None`
- Preliminary classification and recommended owner (on `Fail`): `N/A`, no failure
- Next recipient from `get_handoff_rules` (`Blocked`: none): none. The ticket is with the Solution Designer
- Notes: the node shutdown error seen once in round 1 (`Application platform lifecycle cleanup failed`) did not appear in the 63 log files of this round, and `CONV-03` did not fail. No model answer from Codex could be had (the account's quota; `R2-API-31-32-codex-usage-limit.log`), so Codex ran with a scripted model
