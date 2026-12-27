# API/E2E Execution Coverage Report: configure-switches-running-98

## Round 2 Stopped Before Its End (read this first)

On 2026-12-27 the Solution Designer paused this round: the user changed `REQ-003` / `DEC-001`. His words: "I wouldn't wait for
the agent to finish using the current model. I would do it similarly, like how they stop it and do the switch and then do the
handoff. [...] the agent might work for two hours in a row. Why would you wait for that?" A Save will stop a working agent and
switch it at once. Requirements and design are being revised; architecture review, implementation and code review come before
the next API/E2E round. **This round has no `Pass` or `Fail` and no score, and nothing goes to delivery.** No case that ran failed.

- **Do not involve a working agent** (usable next round as far as the changed files allow; the switch code will change, so
  expect to rerun the switching cases): `API-08`, `API-10`, `API-11`, `API-20`, `API-20-zh`, `API-23` to `API-27`, `API-30`,
  `API-31`, `API-33`, `API-35`, `API-35b`, `API-37`, `API-39`, `API-41`, `API-42`, `API-45`, `API-46`, `API-49` to
  `API-52`, and the gates of `API-40` (to rerun on the new commit).
- **Expect a waiting switch** (not to be reused): `API-21`, `API-28`, `API-29`, `API-32`, `API-32b`, `API-34` (first part),
  `API-43`, `API-44`, `API-47` (the Save while the Team works).
- **Added 2026-12-27 10:08, after `SR-016`** (the Solution Designer's message; `requirements-doc.md`): `AC-007`, `AC-018` and
  `AC-019` are withdrawn (nothing is stored or tried again), and `AC-023` is new (a runtime that does not start is not
  undone: the conversation stays on the saved model, stopped). So these are not to be reused either: `API-22`, `API-36` and
  the scenarios `S4` and `S5` of `API-08` (they expected the old model to go on answering), and `API-47`, `API-48` (their
  criteria are withdrawn). `AC-020` to `AC-023` have no case yet.
- **Not run:** `API-12`, `API-53` (stopped at its start), `API-54`, `API-55`.
- **Durable tests that the new behaviour will make untrue** (this ticket's work): `SV-01`, `SV-04`, `SV-07` (the step with a
  working lead) and `SV-08` in `application-agent-conversation-switch.e2e.test.ts`; `SW-05` there too if a pick in a chat also
  changes. `SV-09` and the phone case `MSP-98-1` involve no working agent.
- **Test changes not yet reviewed** (a test-code review follows a `Pass`): `SV-07`, `SV-06`, `MSP-98-1` (round 1), `SV-09`
  (`166ef48ef6`) and the two fixes in the web configuration probe (`7823a81c02`).

## Round

- Coverage investigation (the plan; it lists the upstream documents): `api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md`, `API-REV-002`
- Test progress log (when used): `api-e2e-test-progress.md`
- Round and trigger: 2; source review CRR-005 passed (IR-005, SR-013, ARCH-REV-011), after round 1's `Fail` (`F-1`, `F-2`, `F-3`)
- Prior round reviewed: 1 (`API-REV-001`, `Fail`)
- Base merged since the prior round: `Yes` — `origin/personal` `802029f87b` (autobyteus-87: an application's Team follows its definition) is the merge base
- Deviations from the investigation's plan, and why: added during the round, each through its plan row first: `S9` of `API-50` (a restarted node had already started the runs, so the stopped path was not reached), `API-51` (no built-server case covered a Save on an unspoken conversation)
- Evidence folder (absolute path; the handoff message gives the commit that holds it): `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-98-configure-switches-running/tickets/in-progress/configure-switches-running-98/evidence`. Round 2 files start with `R2-`; round 1's keep their names

## Routing Classification

- Task size (`Small`/`Medium`/`Large`): `Medium`
- Architectural risk (`Low`/`High`): `High`
- Input route (`Reviewed`/`Direct Low-Risk`): `Reviewed`
- Successful-output route (`Code Review`/`Delivery`): `Code Review`
- Proportional test-code review decision: `Required`

## Tested Builds And Environments

The product code under test is that of code head `c48826b71c` (branch head `166b619beb`) in every environment. The later commits change only the ticket folder and one test file. The server was rebuilt from that head before the round.

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter (data, identity, locale, viewport) |
| --- | --- | --- | --- | --- |
| ENV-6 | `335c1534c6` + `SV-09` | Ubuntu 26.04, Linux 7.0, Node 22 | built server of this worktree, under `vitest` | `env -i`, scratch `HOME` and `TMPDIR` on the hard drive; scripted and fake runtimes; a shared, loaded host (8 cores, load about 5 to 6) |
| ENV-7 | `166b619beb` / `166ef48ef6` (same product code) | as ENV-6 | built node, `nuxt dev`, Google Chrome 151; `API-45` bundles the published SDK 0.7.0; `API-46` runs the base server | own data on the hard drive, invented application "Garden Notes"; scripted AGY CLI and a stand-in OpenAI-compatible model server; English and Chinese |
| ENV-8 | `166ef48ef6` (same product code) | as ENV-6 | built node; real `codex-cli` 0.180.0 with a scripted model on this machine, signed in with a made-up key (`API-37` uses the real `agy` and its provider); real Claude Code 2.1.358 with a local stand-in for its provider | invented content; throwaway `CODEX_HOME`, Claude config and scratch `HOME`; models `gpt-6.1-terra` medium and `gpt-5.6-luna` low, `haiku` and `sonnet` |
| ENV-9 | `166b619beb` | as ENV-6 | built server of this worktree; for `API-39` (at `fe93e5f5ef`, same product code) also the base build of the changed files | `env -i`, scratch `HOME`; scripted Codex app-server and a stand-in LM Studio |
| ENV-10 | `166ef48ef6` (same product code) | as ENV-6 | built node, `build:mobile-web`, Google Chrome 151 | a paired phone over this computer's network address |

## Cases

A `Reused` row leaves its environment and evidence to the implementation check it names (implementation handoff, Checks Run).

| Case ID | Use Case And Criteria (UC / AC / Requirement IDs) | Boundary / Surface | Command Or Steps | Env | Result (`Pass`/`Fail`/`Blocked`/`Not Tested`/`Next Round`) | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-01 | all | server units, migrations, architecture | `Reused` IMP-37, IMP-44 |  | `Pass` |  |  | They ran on the merged tree; the one later code commit, `c48826b71c`, only removes unused code and IMP-44 covers it |
| API-02 | all | server integration | `Reused` IMP-39 |  | `Pass` |  |  | The merge-rerun selection on the merged tree |
| API-03 | REQ-010 | architecture, typecheck, gates | `Reused` IMP-44, and API-40 |  | `Pass` |  |  |  |
| API-04 | AC-001, 003, 007, 012, 015 | switch E2E | the whole file, rerun by me in API-51 | ENV-6 | `Pass` | `R2-API-51-sv09.log` | `Tests  21 passed (21)` |  |
| API-05 | UC-009 | Configure, import and usage-limit E2E | `Reused` IMP-41 |  | `Pass` |  |  | Its header, file list and totals were read |
| API-06 | REQ-003, 011 | run restoring, restart, runtime switch, turn failure | `Reused` IMP-39, IMP-41 |  | `Pass` |  |  |  |
| API-07 | AC-010, 014 | web specs, web typecheck, frontend SDK, sample app | `Reused` IMP-33, IMP-43 |  | `Pass` |  |  | No web, SDK or sample source changed since |
| API-08 | UC-008, UC-013; AC-016 (a, b, c), REQ-011 | built server, Configure's route, conversations nobody has spoken in, AutoByteus and Codex | `probes/api-e2e/unspoken-conversation.mjs` (`S1` to `S6`, with `S1b`) | ENV-9 | `Pass` | `R2-API-08-50-unspoken.json`, `.log` | 34 of 34 checks `Pass`; `S3 no hand-over and no line in the chat`; `"answered": {"model": "switch-second", "handOver": false}`, `"shown": []` | Round 1 failed here (`F-3`) |
| API-09 | REQ-006; AC-015 | built server: Configure-saving files and the conversation file | `Reused` IMP-41 |  | `Pass` |  |  | 20 files on a server build of `0c28ee9964` |
| API-09b | AC-015 | real Codex program; the provider refuses a synthetic key | `Reused` IMP-41 (`RUN_CODEX_E2E=1`) |  | `Pass` |  |  |  |
| API-14 | UC-002, 005, 010; AC-002, 003, 005, 011 | built server, Configure's route, a Team of two | `SV-07`, `SV-08` in API-51 | ENV-6 | `Pass` | `R2-API-51-sv09.log` | `Tests  21 passed (21)` |  |
| API-10 | REQ-008 | server and standalone host start and stop: the `server-lifecycle` group (end-to-end startup and shutdown, its unit and integration folders) | end-to-end one file at a time; the two opt-in files with their switches; the two cases over their fixed start-up limit again in copies with only the time limits lengthened | ENV-6 | `Pass` | `R2-API-10-server-lifecycle.log`, `R2-API-10-start-limits.log` | `3 passed` end to end; `289 passed`, 2 skipped; opt-in run `1 passed` and two `Timed out: standalone ready`; copies `2 passed` | The two cases exceed a 45 s start limit on this host, as in round 1, where the same two did so on the build from before this ticket (`API-10-base-build.log`). `FU-004` |
| API-11 | UC-001; AC-010 | the web configuration probe: setup page, entry gate and Configure in a browser against a built node | `pnpm -C autobyteus-web test:e2e:application-configuration`: first unmodified with the repository's scripted `agy`, then after fixing the probe with no Antigravity settings | ENV-7 | `Pass` | `R2-API-11-web-probe.json` (unmodified), `R2-API-11-web-probe-fixed.json` | 7 of 7 cases `Pass` in both; `browserErrors` empty after the fix | The unmodified run listed one page error: the probe's start script wrote web storage in the sandboxed application frame. The user asked for it to be fixed; the probe now writes only in the web app's own window and brings the scripted `agy` itself (`FU-006`, done here) |
| API-26 | UC-001, 010; AC-001, 005, 010 | a paired phone on the production phone bundle, a built node, a real conversation | `build:mobile-web`, then `test:e2e:mobile-shell --cases=MSP-98-1` (unmodified, 120 s node health limit) | ENV-10 | `Pass` | `R2-API-26-phone-probe.log`, `R2-API-26-mobile-shell-probe.json`, `R2-API-26-MSP-98-1-saved.png`, `-chinese.png` | `MSP-98-1 Pass`; `"text": "Saved. 1 conversation switched."`, `"colour": "green"`, `"sideways": 0` at 390 and 360 wide; Chinese `已保存。1 个对话已切换。` | `FU-005` (phone row labels) stands |
| API-20 | UC-001, 012; AC-001, 008, 014 | web app, Chrome, built node, two scripted runtimes: Save with the chat open, then application work, then a message | `browser-journey.mjs` | ENV-7 | `Pass` | `R2-API-20-29-42-journey.log`, `.json`, `R2-API-23-saved-B.png` | `PASS API-20 the open chat header names B without a reload (AC-001)`; `checks: 34 passed, 0 failed` |  |
| API-21 | UC-003; AC-003, 010 | the same: Save while the agent answers | the same run | ENV-7 | `Pass` | `R2-API-20-29-42-journey.log`, `.json` | three `PASS API-21` lines |  **Not reusable after the requirement change: expects a waiting switch.** |
| API-22 | UC-006; AC-006 | the same: one conversation's program cannot start | the same run | ENV-7 | `Pass` | `R2-API-20-29-42-journey.log`, `.json` | three `PASS API-22` lines |  |
| API-23 | UC-004, 009; AC-001, 004, 012 | the same: pick in the chat, Configure, Save B, pick again | the same run | ENV-7 | `Pass` | `R2-API-20-29-42-journey.log`, `.json`, `R2-API-23-open-chat-after-save-B.png` | `PASS API-23 then Save B: the open chat header names B without a reload (AC-001, AC-004, REQ-007)`; the picture shows header `second-runtime-model` and the "Agent runtime changed" row (cut to header and last rows) | Round 1 failed here (`F-1`) |
| API-23b | UC-009, 012; REQ-007, AC-014 | the same: pick in the chat, then application work | the same run | ENV-7 | `Pass` | `R2-API-20-29-42-journey.log`, `.json`, `R2-API-23b-application-work-after-pick.png` | `PASS API-23b after a pick in the chat, work given by the application shows live in the open chat` | Round 1 failed here (`F-1`) |
| API-23c | UC-001; REQ-007, AC-001, 014 | the same, both changes made in Configure (control) | the same run | ENV-7 | `Pass` | `R2-API-20-29-42-journey.log`, `.json` | `PASS API-23c` |  |
| API-24 | UC-010; AC-005 | the same: another folder only | the same run | ENV-7 | `Pass` | `R2-API-20-29-42-journey.log`, `.json` | `PASS API-24` |  |
| API-25 | UC-005; AC-011 | the same: Reset to defaults | the same run | ENV-7 | `Pass` | `R2-API-20-29-42-journey.log`, `.json` | `PASS API-25` |  |
| API-27 | UC-001; AC-015 | the same after a failed turn, chat open since before and opened after | the same run | ENV-7 | `Pass` | `R2-API-20-29-42-journey.log`, `.json` | both `PASS API-27` lines |  |
| API-28 | UC-003; REQ-003 | the same with a background task running | the same run | ENV-7 | `Pass` | `R2-API-20-29-42-journey.log`, `.json` | both `PASS API-28` lines |  **Not reusable after the requirement change: expects a waiting switch over a background task.** |
| API-29 | UC-003, 004 | the same: Save B, then Save back | the same run | ENV-7 | `Pass` | `R2-API-20-29-42-journey.log`, `.json` | `PASS API-29` |  **Not reusable after the requirement change: expects a waiting switch.** |
| API-20-zh | AC-010 | Configure in Chinese, a real Save | the same run | ENV-7 | `Pass` | `R2-API-20-29-42-journey.log`, `.json` | both `PASS API-20 Chinese` lines |  |
| API-42 | UC-002, UC-009; REQ-007, AC-001, 002, 012, 014 | web app, Chrome: one Team member's chat | the same run | ENV-7 | `Pass` | `R2-API-20-29-42-journey.log`, `.json` | four `PASS API-42` lines |  |
| API-30 | UC-008; AC-008, 016 | real Codex program: conversation nobody has spoken in, Save another model, first message | `live-host.mjs --codex-standin` | ENV-8 | `Pass` | `R2-API-30-31-32-43-44-codex-standin.log`, `.json` | three `PASS API-30` lines |  |
| API-31 | UC-001; AC-001 | real Codex program: spoken conversation at rest; a model setting, then a model | `live-host.mjs --codex-standin` | ENV-8 | `Pass` | `R2-API-30-31-32-43-44-codex-standin.log`, `.json` | two `PASS API-31` lines; one session, effort `low`, then `gpt-5.6-luna`, and the secret word is still in the history sent |  |
| API-32b | UC-003; REQ-003 | real Codex program: a background command, no Save (control) | `live-host.mjs --codex-standin` | ENV-8 | `Pass` | `R2-API-32b-codex-standin.log`, `.json` | `"turnOverAt":2`, `"ranSeconds":90` |  **Not reusable after the requirement change: the control of `API-32`.** |
| API-32 | UC-003; REQ-003; AC-003 | real Codex program: the same command, another model saved 10 s after the turn | `live-host.mjs --codex-standin` | ENV-8 | `Pass` | `R2-API-30-31-32-43-44-codex-standin.log`, `.json` | `"waiting": 1`, `"runningAfterSave": true`, `"ranSeconds": 90`, `"switchedSecondsAfterEnd": 0`; next message on `gpt-5.6-luna` | Round 1 failed here (`F-2`) **Not reusable after the requirement change: expects the Save to wait for the command.** |
| API-33 | UC-008; AC-016 (a, b) | real Claude program: unspoken conversation, Save another model; reopened after a restart | `live-host.mjs --codex-standin` | ENV-8 | `Pass` | `R2-API-33-36-49-standin.log`, `.json` | four `PASS API-33` lines |  |
| API-34 | UC-003; REQ-003 | real Claude program: Save while a background command runs, then at rest | `live-host.mjs --codex-standin` | ENV-8 | `Pass` | `R2-API-33-36-49-standin.log`, `.json` | three `PASS API-34` lines |  **Not reusable after the requirement change: its first part expects a wait; its Save at rest stands.** |
| API-35 | UC-001, 002, 007; REQ-008; `TESTING.md` Rule 10 | real Codex and Claude programs: an agent and both members of a team, Codex → Claude → Codex, restart between the return's Save and message | `live-host.mjs --codex-standin` | ENV-8 | `Pass` | `R2-API-33-36-49-standin.log`, `.json` | two `PASS API-35` lines; on return each request holds the hand-over |  |
| API-36 | UC-006; AC-006 | real Codex program signed out (its key file removed), then signed in again | `live-host.mjs --codex-standin --cases=API-36` | ENV-8 | `Pass` | `R2-API-36-signed-out.log`, `.json` | the turn says `Codex App Server isn't signed in on the node this agent runs on. …`; after sign-in `BACK` on `gpt-6.1-terra` | The first run's `FAIL` was my stand-in answering a request without a key |
| API-35b | UC-007, UC-013; REQ-008, REQ-011 | real Codex and Claude programs: a spoken conversation switched, then written, with and without a restart between | `live-host.mjs --codex-standin` | ENV-8 | `Pass` | `R2-API-33-36-49-standin.log`, `.json` | both `PASS API-35b` lines | Observation `O-1` |
| API-37 | UC-001, 008; AC-008, 016 | real Antigravity CLI and model: unspoken conversation, then a Save at rest | `live-host.mjs --codex-standin --cases=API-37` | ENV-8 | `Pass` | `R2-API-37-live-agy.log`, `.json` | two `PASS API-37` lines: `READY` on the newly saved model, then `AGAIN` after a Save at rest; launched with:       1 gemini-4-neon-low;      1 gemini-4-carbon-low;      1 gemini-4-neon-low; | The run adds its invented conversation to the user's `agy` history |
| API-38 | UC-012; AC-009 | what the application's backend was told about runs | read in the browser journey and the live runs | ENV-7 | `Pass` | `R2-API-20-29-42-journey.log`, `.json` | `PASS API-38 the backend was told of one start and no end (AC-009) after API-20`; `no run end told after the failures and switches` | The released SDK no longer equals this worktree's; API-45 covers released applications |
| API-39 | UC-001, UC-002, UC-012; persisted data `Directly Usable — No Migration`; AC-001 | conversations made by the build before this ticket, on one data folder, switched by this build through Configure's route | `probes/api-e2e/upgrade.mjs` against base `802029f87b` | ENV-9 | `Pass` | `R2-API-39-upgrade.json`, `R2-API-39-upgrade.log` | `checks: 7 passed, 0 failed`; `29 of 29 ... equals the built dist` | Scripted runtimes. The built server was restored afterwards |
| API-40 | all | repository gates on the committed state | `pnpm check:test-catalog`, `pnpm check:contract-dist`, `check_licensing.py`, `check_repository_artifact_hygiene.py`, `check_secrets.sh`; `node scripts/typecheck.mjs` in the server package | this worktree at `6dc5088766`; typecheck at `c825dd44bc` | `Pass` | | catalog `3827 test files in 66 groups … OK`; contract `PASS`; `Licensing is consistent.`; hygiene passed; `secret gate: PASS`; typecheck `production errors: 0; test-file errors: 760 in 261 files (baseline 760 in 261 files)` | The changed web test files are `.mjs`; web source is unchanged since the implementation's web typecheck (`IMP-23`, `IMP-26`) |
| API-41 | ticket limit: no run or override settings in logs | the node logs of this round, and the log calls the ticket adds | a search written by the command into the evidence file | ENV-7, ENV-8, ENV-9 | `Pass` | `R2-API-41-logs-hold-no-settings.txt` | 19 node logs; 14 added log calls print ids and reason text | The only objects naming a settings key are three existing diagnostics that name the runtime kind; none is added by the diff. Run at `7823a81c02` |
| API-12 | build inputs | release build from a fresh clone | not run | | `Not Tested` | | | Belongs to the code that will be delivered, which is being changed. Job scripts are prepared |
| API-45 | UC-012; AC-009, AC-017 | a page bundled with the published SDK 0.7.0 from npm, web app, Chrome | `browser-journey.mjs --sdk=<0.7.0> --cases=API-45` | ENV-7 | `Pass` | `R2-API-45-released-sdk.log`, `.json` | `checks: 5 passed, 0 failed`: no connection after a pick (the stated exception), the next message or a reopen shows the work and the saved model, no error, no run end | Two earlier runs failed only my control assertion (socket count; no pause after the second pick) |
| API-46 | UC-012; AC-017 | this worktree's chat on the server from before the ticket (29 files of `802029f87b` in `dist`) | `base-dist.mjs apply`, `--cases=API-46`, `restore` | ENV-7 | `Pass` | `R2-API-46-older-node.log`, `.json` | three `PASS API-46` lines; `dist restored: 29 files, checksums equal` |  |
| API-47 | UC-007; AC-018 | web app: a Team works, Save, the application is updated through its own Applications page, one agent replaced | `browser-journey.mjs --update --cases=API-47,API-48` | ENV-7 | `Pass` | `R2-API-47-48-update-through-page.log`, `.json`, `R2-API-47-configure-while-the-team-works.png`, `R2-API-47-replace-dialog.png` | four `PASS API-47` lines: the unchanged member on the saved model; the replacing agent on its own default (C), no row, no hand-over | Run 1 failed two assertions of mine **Not reusable after the requirement change: its Save expects to wait while the Team works; the update and replaced-agent part does not depend on that.** |
| API-48 | UC-002; AC-019 | the same for an ended Team conversation, one agent replaced and one added | the same run | ENV-7 | `Pass` | `R2-API-47-48-update-through-page.log`, `.json`, `R2-API-48-configure-save-for-the-ended-team.png` | `Saved. 1 conversation switched.`; unchanged, replaced and added member on the saved model A although the new agents' own default is C |  |
| API-50 | UC-007, UC-013; AC-016, REQ-011 | built server: unspoken conversation after a restart, and one the application ended and reopens | `unspoken-conversation.mjs` `S7`, `S8`, `S9a`, `S9b` | ENV-9 | `Pass` | `R2-API-08-50-unspoken.json` | `S9a`, `S9b`: `stopped at the Save, which counts it as switched`, `no hand-over and no line in the chat` |  |
| API-51 | UC-008; AC-008, AC-016 (b), REQ-011 | durable: built server, Configure's route, another model and another runtime | whole switch end-to-end file; then `-t "SV-09"` with the plain-start branch disabled in `dist` | ENV-6 | `Pass` | `R2-API-51-sv09.log` | `Tests  21 passed (21)`; with the branch disabled `1 failed`: the agent got `[System: runtime hand-over]` |  |
| API-43 | UC-003; AC-003, REQ-003 | real Codex program: a message sent while the command runs and the switch waits | `live-host.mjs --codex-standin` | ENV-8 | `Pass` | `R2-API-30-31-32-43-44-codex-standin.log`, `.json` | answered `MEANWHILE` on the old model with the command still running; `"ranSeconds": 120`, switched 1 s after |  **Not reusable after the requirement change: expects a waiting switch.** |
| API-44 | UC-002, 003; AC-002, 003 | real Codex program, a Team: one member has a background command, the other works in the foreground | `live-host.mjs --codex-standin` | ENV-8 | `Pass` | `R2-API-30-31-32-43-44-codex-standin.log`, `.json` | three `PASS API-44` lines; the first member switched 1 s after its command, with `"bStillRunning": true` on the old model |  **Not reusable after the requirement change: expects a waiting switch.** |
| API-49 | UC-008; AC-016 (b) | real Codex and Claude programs: an unspoken conversation moved to the other runtime | `live-host.mjs --codex-standin` | ENV-8 | `Pass` | `R2-API-33-36-49-standin.log`, `.json` | four `PASS API-49` lines: answered; no hand-over, no changed-model line, no lost-session line |  |
| API-53 | AC-003; REQ-003 | real Grok, a Team: Save while one member works | `live-host.mjs --grok` | ENV-8 | `Not Tested` |  |  | Stopped seconds after it started: the behaviour it asks for is being changed |
| API-54 | REQ-007, REQ-011; AC-005 | real Grok as target and source of a runtime change | `live-host.mjs --grok` | ENV-8 | `Not Tested` |  |  | Not started: the run was stopped. No working agent is involved; for the next round |
| API-55 | AC-003; REQ-003, DEC-016 | a background command on Grok during a Save | `live-host.mjs --grok` | ENV-8 | `Not Tested` |  |  | Not started: the behaviour it asks for is being changed |
| API-52 | AC-001, AC-008, AC-016; REQ-001, REQ-011 | real Grok Build and model, one agent: unspoken, spoken, restart between Save and message | `live-host.mjs --grok --cases=API-52` | ENV-8 | `Pass` | `R2-API-52-grok.json`, `R2-API-52-grok.log` | `checks: 3 passed, 0 failed`; each `ran` names the model set on the Grok session (`grok-4.7`, `grok-4.6`) | Added after the user allowed Grok. No working agent is involved |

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

- Repository-resident durable coverage added, updated, or removed this round: `Yes` (with round 1's three changes, not yet reviewed)

| Path / Test | Change (`Added`/`Updated`/`Removed`) | Case IDs | For A Removal: Obsolete Assertion, Upstream Evidence, And Replacement Or No-Replacement Rationale |
| --- | --- | --- | --- |
| `autobyteus-server-ts/tests/e2e/applications/app-pages/application-agent-conversation-switch.e2e.test.ts` (`SV-09` added this round; `SV-07` added and `SV-06` corrected in round 1) | `Added`, `Updated` | `API-51`, `API-14` | |
| `autobyteus-web/tests/e2e/app-config/application-configuration-probe.mjs` (two fixes, at the user's request: no web storage write in the sandboxed frame; the scripted `agy` by default) | `Updated` | `API-11` | |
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
