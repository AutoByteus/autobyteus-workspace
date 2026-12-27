# API/E2E Coverage Investigation: configure-switches-running-98

## Investigation Meta

- Requirements Doc: `requirements-doc.md` (SR-013, Approved)
- Investigation Notes: `investigation-notes.md`
- Solution Revision Record: `solution-revision-record.md`
- Design Spec: `design-spec.md` (SR-013)
- Supplemental Task Artifacts: `solution-handoff.md`, `follow-ups.md`, `probes/implementation-switch-at-save.mjs`
- Design Review Report: `design-review-report.md`
- Architecture Review Revision Record: `architecture-review-revision-record.md` (ARCH-REV-011)
- Implementation Handoff: `implementation-handoff.md`
- Implementation Revision Record: `implementation-revision-record.md` (IR-005)
- Code Review Report: `code-review-report.md` (CRR-005, Pass)
- Code Review Revision Record: `code-review-revision-record.md`
- Delivery Revision Record (delivery re-entry only): `N/A`
- Relevant Delivery Revision IDs: `N/A`
- API/E2E Revision Record: `api-e2e-revision-record.md` (created after the first completed result)
- Current API/E2E Revision ID: `API-REV-001` (round 1, `Fail`)
- Current Investigation Round: 2
- Trigger: `/code_reviewer` passed source review round 5 (CRR-005) after the fixes of `F-1` to `F-3` (CR-004 to CR-006).
- Prior Investigation Reviewed: round 1 (this file, updated in place)
- Latest Authoritative Investigation: this file

Commit under test: `166b619beb` (code head `c48826b71c`). Merge base with `origin/personal`: `802029f87b` (autobyteus-87, merged); `origin/personal` is at `0101ce414a` (version bump and records, no code). Round 1 ran on code head `a81b33000e`; the rows below without "Round 2" in their ID group are round 1's plan.
Ticket: medium size, high architectural risk, reviewed route.

## Current Requirement And Design Basis

Saving or resetting an agent's or Team's runtime, model or model settings in an application's Configure switches the
conversations that already exist (REQ-001, 002). An agent that is working, a background task included, finishes first
(REQ-003). A conversation switched by hand switches again (REQ-004). Configure's sentence and its three result messages
change (REQ-005, 006). The open chat follows without a reload (REQ-007). A waiting switch survives a restart (REQ-008).
An installed application keeps working and is told no run end (REQ-009). A model picked in a chat is saved in Configure
and the other conversations follow (REQ-010). A conversation nobody has spoken in starts plainly (REQ-011).
Persisted data: `Directly Usable — No Migration`; the new table `__autobyteus_conversation_switches` is made on first write.

## Supported Scenarios And Real Usage

- Designer use cases covered: UC-001 to UC-013.
- Real-use scenarios added from the implemented behavior: an upgrade with conversations made by the old build (API-39);
  a wrong Save corrected while the agent still works (API-29).
- Scenarios that fit no listed use case: `None`.
- Scenarios the designer rejected as contrived: none recorded that a case below would touch.

## Changed Behavior Summary

| UC ID / Boundary | Status | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| UC-001, 002, 003, 005 Save/Reset switches agent and Team conversations, after work ends | `New` | REQ-001 to 003 | New behavior on real runtimes and in a real browser |
| UC-004 hand-picked conversations switch too | `Changed` | REQ-004 | Pick, Save, pick |
| UC-006 a conversation that cannot switch | `New` | REQ-006 | Real refusal, real counts in the rendered message |
| UC-007 restart while a switch waits | `New` | REQ-008 | Built server restarted |
| UC-008, UC-013 nobody has spoken | `Changed` | REQ-011 | Real Claude and Codex; no lost-session line |
| UC-009 pick in a chat saved to Configure | `Changed` | REQ-010 | Configure shows it; the others follow |
| UC-010, UC-011 folder only; Settings fields | `Passing through` | REQ-005 | Nothing switches |
| UC-012 installed application with an older SDK | `Passing through` | REQ-009 | Backend records no run end; chat works |
| Stored application data from before this change | `Passing through` | design, Persisted Data | Old build's conversations read and switch |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | `Yes` | save service, switch store, continuation, recovery, quiet switch, plain start | server unit, integration, E2E on scripted runtimes | real CLI sessions, restore and plain start | real CLIs on a built node |
| API / transport / contract | `Yes` | PUT/DELETE answer `conversationSwitches`; a turn end without a turn | E2E over REST and sockets; contract dist check | release build from a fresh clone | fresh-start build |
| Frontend component / state | `Yes` | Configure sentence and messages, desktop and phone | web specs; rendered checks with injected counts | messages from real counts | Chrome on a real node |
| Browser integration / user journey | `Yes` | open chat follows a switch | socket assertions only | header name, notice, live turn in the real chat | Chrome on a real node |
| Authentication / session / permissions | `No` | phone permissions already list both routes | unchanged tests | — | — |
| Desktop renderer / web-equivalent UI | `Yes` | same web pages | as frontend | — | covered by the browser journey |
| Desktop shell / Electron-specific integration | `No` | no Electron file changed | — | — | — |
| Process / lifecycle | `Yes` | waiting switches at rest, before input, at start; platform stop | unit, E2E (SV-01, SV-04) | real background task; live agent switch on real CLIs | real CLIs |
| Persisted-data transition | `Yes` | new table in the application database; existing overrides and runs read | store unit tests | data made by the old build | old-build then new-build run |
| Worker / queue / distributed coordination | `Yes` | per-binding queue, at most 4 at once | unit | — | — |
| External integration | `Yes` | Codex, Claude, AGY session handling | scripted stand-ins only | the real programs | real CLIs |

## Project Execution Discovery

- Assigned task worktree: `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-98-configure-switches-running`
- Project type: pnpm workspace; Node 22 server (`autobyteus-server-ts`), Nuxt web app (`autobyteus-web`), contract and SDK packages.
- Project testing guideline: `TESTING.md` (repository root), with `TEST-CATALOG.md`.
- Conflicting or missing instructions: `AUTOBYTEUS_TEST_VAULT` is unset on this host and no vault access key file exists, so a
  real-account Claude cannot run here (TESTING.md allows Claude only through the vault).
- Changed build-input paths: `autobyteus-agent-presentation-contracts/**` (`src/` and tracked `dist/`), and a new import of it in
  web files. Fresh-start build required: API-12.
- Required secrets available: Codex `Yes` (throwaway `CODEX_HOME` with a link to the user's login file); Claude real account `No`.

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| `TESTING.md` | layers, environments, rules | `env -i` with a scratch HOME; one heavy run at a time; web `--maxWorkers=2`; Rules 9, 10, 12; live Codex model `gpt-6.1-terra` |
| `TEST-CATALOG.md` | groups | `pnpm check:test-catalog` after adding or moving a test |
| `AGENTS.md`, `RELEASE.md` | repository rules | no keys from `.env`; fresh-start build mirrors the release job |
| reviewer's ticket limits | safety | test-owned instances and invented data on the HDD; never the user's running AutoByteus; no private application's name; no run or override settings in logs |

| Component / Dependency | Working Directory | Start / Setup Command | Runtime / Resource Notes | Readiness Check | Stop / Cleanup Method |
| --- | --- | --- | --- | --- | --- |
| Built server | `autobyteus-server-ts` | `pnpm build`, `node dist/app.js --data-dir <test folder>` | 70 to 200 s to answer on this HDD | `/rest/health` | stop own process group |
| Web app | `autobyteus-web` | `pnpm dev` with `BACKEND_NODE_BASE_URL`; static build if inotify is short | check free inotify instances first | page loads | stop own process group |
| Chrome | — | Playwright with `/usr/bin/google-chrome`, headless | — | — | closed by the script |
| Codex CLI 0.180.0 | — | `CODEX_HOME` throwaway | real account, small turns | model list | removed with its folder |
| Claude Code 2.1.358 | — | `CLAUDE_CONFIG_DIR` throwaway, `ANTHROPIC_BASE_URL` local stand-in | real program, scripted model | stand-in receives requests | removed with its folder |
| AGY 1.6.4 | — | wrapper that gives only `agy` the real HOME | no token file on this host; host login only if signed in | `agy` model list | says which conversations it added |

| Data / Fixture / Identity Need | Existing Project Mechanism Or Creation Method | Environment / Data-Safety Notes | Cleanup / Retention |
| --- | --- | --- | --- |
| Application with agent and Team slots | `tests/fixtures/application-configuration/build-package.mjs`, with a page and queries added by the probe | invented content | removed with the run folder |
| Node data | `autobyteus-server-ts/tests/.tmp/` and a short folder of this run on the HDD | never `~/.autobyteus` | removed after evidence is written |
| Scripted models | AGY stand-in CLI fixture, local OpenAI and Messages stand-ins | loopback only | closed by the script |

## Persisted Data Transition Coverage Basis

- Approved decision: `Directly Usable — No Migration`.
- References: design spec "Persisted Data / State Transition Decision"; implementation handoff "Persisted Data Transition Check".
- Representative existing data: overrides, bindings and runs made by the base build `9f784903c0`: a spoken conversation, a
  failed one, an unspoken one.
- Evidence planned: API-39 restarts the same data on this build, saves, and checks each conversation.
- Migration-specific scenarios: `N/A`.
- Upstream ambiguity: `None`.

## Independent Group Pick

Written from `TEST-CATALOG.md`, the requirements, the design and the diff against the base (103 files outside `tickets/`), before reading the implementation handoff's Test Impact Plan.

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `others` | The catalog runs it on every ticket; the change edits an architecture boundary test. | — |
| `app-runtime` | Orchestration host, continuation, recovery, observer, launch save, new switch store, platform lifecycle. | 3, 4, 9 |
| `app-config` | Save and Reset now answer with `conversationSwitches`; Configure's message and fixed sentence change. | 3 |
| `app-pages` | Open conversations follow a switch: conversation read, communication session, streaming subscription, pick in chat. | 3, 4 |
| `app-sdks` | New presentation contract file and tracked `dist`; a sample app's chat session changes; released SDK apps must keep working. | — |
| `agent-runs` | `restoreStarted` chooses plain start or restore; new quiet-run switch; lifecycle observer. | 4 |
| `runtime-switch` | A Save moves a conversation to another runtime with hand-over (TESTING.md Rule 10: A to B to A). | — |
| `teams` | Member-only switch; team lifecycle observer. | 4 |
| `memory` | `AgentConversationActivityInspector` changed (also counts a Model Router runtime request). | — |
| `restart-resume` | Waiting switches survive a restart and are applied at start. | — |
| `run-history` | Ended and failed runs: a `FAILED` conversation no longer reads as ended. | 4 |
| `streaming` | The open page is told with a `TURN_COMPLETED` that has no turn. | 4 |
| `phone` | Phone Configure stays open with the new message. | 3, 4 |
| `web-shell` | New English and Chinese texts. | — |
| `stream-contracts` | `autobyteus-agent-presentation-contracts` changes. | — |
| `llm-providers` | The inspector counts a Model Router request; the usage-limit switch E2E changed. | — |
| `collaboration` | Delegated standalone runs restart through `restoreStarted`. | 4 |
| `codex-runtime`, `claude-runtime`, `antigravity-runtime`, `autobyteus-runtime` | All four go through the changed restore and switch paths; people use the external three and only scripted runtimes ran so far. | — (live proof) |
| `orgs`, `conversation-view` | Named by rule 4. No org or rendering code changed. | 4 |
| `server-lifecycle`, `migrations`, `projects`, `remote-collaboration` | Named by rule 9: recovery now does work at start and platform stop has a new first step. No data migration; the new table is made inside an application's own database. | 9 |

Union, after reading the Test Impact Plan (the plan adds `runtime-management`, which the pick above missed: it has a
changed test file, so it is in):

| Group | In Which Pick | What API/E2E Does With It |
| --- | --- | --- |
| `others`, `app-runtime`, `app-config`, `app-pages` | `Both` | Reuse IMP-18, 24, 28, 29, 30, 25; rerun the Configure-saving files not run since the last fix (API-09); web probe (API-11); journeys |
| `app-sdks`, `web-shell`, `stream-contracts` | `Both` | Reuse IMP-08, 09, 23, 26; fresh-start build (API-12) |
| `agent-runs`, `runtime-switch`, `teams`, `memory`, `restart-resume`, `run-history`, `streaming`, `collaboration`, `orgs`, `conversation-view` | `Both` | Reuse IMP-11, 16, 18, 24, 25 (no file they exercise changed since); live runtimes (API-30 to 38) |
| `phone` | `Both` | Reuse IMP-15; real counts on the phone page (API-26) |
| `runtime-management` | `Implementation only` | Missed by me; its changed account-switch file is in API-09 |
| `codex-runtime`, `claude-runtime`, `antigravity-runtime`, `autobyteus-runtime` | `API/E2E only` | No backend source changed, so no suite of theirs; the behavior is proven live (API-30 to 38) and in the browser journey |
| `llm-providers` | `API/E2E only` | Only the inspector reads the router's request: covered by the memory unit test in IMP-18; nothing more run |
| `server-lifecycle` | `API/E2E only` | Startup and shutdown E2E on this build (API-10): platform stop has a new first step |
| `remote-collaboration`, `projects`, `migrations` | `API/E2E only` | No code of theirs or server wiring of theirs changed; migration unit and release tests are in IMP-18; not run further. Every built-server case composes the application platform |

### Round 2 pick (head `166b619beb`, code `c48826b71c`)

Written from the catalog, SR-013's requirements and design, and the files of this round's ticket commits (`ccff8ce607`,
the merge `fa1f62646c`, `0c28ee9964`, `54c90eb137`, `c48826b71c`), before reading the handoff's Test Impact Plan.

| Group | Reason |
| --- | --- |
| `others` | every ticket |
| `app-runtime` | waiting switches in their own class with a repeat timer, Codex asked before a stop, a row names its agent, switches started after a start or an update, merged with autobyteus-87 |
| `app-pages` | the ready-made chat connects again after a pick; the page stream merged with 87's `MEMBERS` |
| `app-sdks` | `agent-chat.ts` and a contract comment change; applications on the released SDK must keep working |
| `background-tasks` | new this round: a Codex background command now holds a switch (missed in round 1's pick) |
| `codex-runtime` | only real Codex proves the question about background commands |
| `agent-runs`, `restart-resume`, `runtime-switch` | `activateOnce` now decides the plain start of an unspoken run before a switch and before a restore, for every standalone run; a spoken one still hands over |
| `teams`, `agent-packages`, `app-catalog` | a member's own command, a member an update replaced, removed or added (AC-018, AC-019), and the update through the application's page |
| `server-lifecycle` | recovery starts the waiting switches and the platform's stop drops the timers |
| `phone`, `app-config`, `web-shell` | the ticket's web files did not change this round; 87 and 784 changed the install dialog and texts |

## Existing Durable Coverage Inventory

Server paths are under `autobyteus-server-ts/tests/`.

| Path / Test | Current Assertion Or Intent | Related Requirement / Acceptance Criteria / Design | Validity Decision | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| `e2e/applications/app-pages/application-agent-conversation-switch.e2e.test.ts` (SW, TM, PH, SV cases) | pick and Save switch on a built server with scripted runtimes | AC-001, 003, 007, 012, 015 | `Needs Update` | No case saves for one Team member only, saves a folder only, or asserts a Reset switching back | Reuse IMP-29; add SV-07 (API-14) |
| `e2e/applications/app-pages/application-agent-conversation.e2e.test.ts` (CONV-03) | failed conversation not read as ended | AC-015 | `Still Valid` | updated by this ticket | run once on this build (API-09); keep its text if it fails |
| `e2e/applications/app-pages/application-agent-conversation-codex-failure.e2e.test.ts` (CONV-C01, gated `RUN_CODEX_E2E`) | the same on real Codex | AC-015 | `Still Valid` | expectation changed by this ticket; recorded as skipped, never run | run (API-09b) |
| `e2e/applications/app-pages/application-agent-conversation-claude-background-task.e2e.test.ts` (gated, needs the vault) | background task, then idle shutdown | unchanged behavior near REQ-003 | `Still Valid` | asserts nothing this change alters | cannot run here; live background-task case instead (API-34) |
| `unit/application-orchestration/*`, `unit/agent-execution/runtime-switch/*`, lifecycle observer tests | service behavior, waiting switches, counts, refused pick | AC-005, 006, 012, 013, 015 | `Still Valid` | reviewed source and tests (CRR-002) | reuse IMP-18, IMP-28 |
| `e2e/applications/app-config/application-launch-settings.e2e.test.ts`, `runtime/runtime-management/application-account-switch`, `agent-runtimes-running-agents`, `app-data-migrations/application-short-folders-upgrade`, `app-pages/application-owner-actions-and-link-trust`, `app-pages/application-run-control` | other users of the Save and Reset routes | REQ-006 data contract | `Still Valid` | five of them last ran before the last fix | rerun those five (API-09) |
| `autobyteus-web` Configure specs, `composables/__tests__/app-config/useApplicationLaunchSetup.spec.ts`, sample app test | sentence, messages | AC-010 | `Still Valid` | IMP-08, IMP-26 | reuse |
| `autobyteus-web` `test:e2e:application-configuration` | Configure's page in a real browser | UC-001 | `Still Valid` | run only with a temporary block in IMP-14 | run unmodified (API-11) |
| `autobyteus-web/tests/e2e/phone/mobile-applications-789-cases.mjs` (MSP-86-1) | the sentence on the phone | AC-010 | `Still Valid` | IMP-15 | reuse |
| application frontend SDK tests and web app-page probes with `ended: true` | the chat of an ended conversation | UC-012 | `Still Valid` | their own fake pages; the SDK is unchanged | none |

No test of a tracked file asserts autobyteus-86's replaced sentence (text search over the repository outside `tickets/`).

> **Paused 2026-12-27:** the user changed `REQ-003` / `DEC-001` (a Save stops a working agent and switches it at once). The
> cases about a waiting switch below belong to the old behaviour. Plan the next round from the revised requirements and design;
> the report's top section lists what is still usable.

## Planned Cases

| Case ID | Use Case And Criteria | Reality Check | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- | --- |
| API-01 | all | `No user sequence` | server units, migrations, architecture | `Reused` | IMP-18 | `bed77ac15d`; later changes covered by the recorded merge and fix rerun plans |
| API-02 | all | `No user sequence` | server integration | `Reused` | IMP-24 | same; no integration test calls the method changed later |
| API-03 | REQ-010 | `No user sequence` | application unit folders, architecture, typecheck, build, gates | `Reused` | IMP-28 | ran on code head `a81b33000e` |
| API-04 | AC-001, 003, 007, 012, 015 | `No user sequence` | switch E2E, 18 cases | `Reused` | IMP-29 | code head |
| API-05 | UC-009 | `No user sequence` | Configure, import and usage-limit E2E | `Reused` | IMP-30 | code head |
| API-06 | REQ-003, 011 | `No user sequence` | run-restoring, restart, runtime-switch, turn-failure E2E | `Reused` | IMP-11, IMP-16, IMP-25 | files they exercise unchanged since, or rerun per the plans |
| API-07 | AC-010, 014 | `No user sequence` | web suite, web typecheck, specs, sample app | `Reused` | IMP-08, IMP-23, IMP-26 | no web, contract or sample source changed since |
| API-08 | AC-016 (a, b, c); REQ-011 | `UC-008, as written` | built server of the reviewed head, Configure's route, unspoken conversations on AutoByteus and Codex | `Temporary Probe` | rerun `probes/implementation-switch-at-save.mjs` unchanged; read each scenario's recorded `handOver`, rows and markers, not only its PASS lines | was `Reused` IMP-01: wrong, IMP-01 ran on an older tree, its `S3` asserts no "no hand-over" for AutoByteus and recorded one; API-39 saw the same |
| API-09 | REQ-006; AC-015 | `No user sequence` | five Configure-saving E2E files and the conversation E2E | `Existing Test` | `vitest run` of the six files on a fresh build | not run since the last fix; CONV-03 watch |
| API-09b | AC-015 | `UC-001, as written` | real Codex program, provider refuses a synthetic key | `Existing Test` | `RUN_CODEX_E2E=1 vitest run …codex-failure…` | never run with the new expectation |
| API-10 | REQ-008 | `No user sequence` | server start and stop | `Existing Test` | `vitest run tests/e2e/startup tests/e2e/shutdown` | platform stop changed |
| API-11 | UC-001 | `No user sequence` | Configure page | `Existing Test` | `pnpm -C autobyteus-web test:e2e:application-configuration` | unmodified probe |
| API-12 | build inputs | `No user sequence` | release build from a fresh clone | `Temporary Probe` | frozen install, then the server release job's and the Linux desktop job's build commands | guideline: contract package changed |
| API-14 | UC-002, 005, 010; AC-002, 003, 005, 011 | `UC-002, as written` | built server, Configure's route, two-member Team | `Durable` | new case SV-07 in the switch E2E file | no boundary case shows that only the saved member switches |
| API-20 | UC-001, 012; AC-001, 008, 014 | `UC-001, as written` | web app, Chrome, built node, two scripted runtimes | `Journey` | chat open, Save runtime B, header and notice without reload; the application gives work; send; then an unopened-and-unspoken conversation | probe; no durable browser harness for application chat exists |
| API-21 | UC-003; AC-003 | `UC-003, as written` | same | `Journey` | Save while the agent works; message counts; answer completes on A; header then names B | same |
| API-22 | UC-006; AC-006 | `Passed` | same | `Journey` | two conversations, the new runtime fails to start for one; read Configure's message; both answer | same |
| API-23 | UC-004, 009; AC-004, 012 | `UC-004, as written` | same | `Journey` | pick C in chat, Configure; save B; pick C; Configure | same |
| API-23b | UC-009, 012; REQ-007, AC-014 | `Passed` | web app, Chrome, built node | `Journey` | chat open, pick another model in the chat, then the application gives the agent work: does the open chat show it live? | observed in API-23: the chat stopped updating after its own pick |
| API-23c | UC-001; REQ-007, AC-001 | `UC-001, as written` | same | `Journey` | control for API-23: the same two changes of model both made in Configure, chat open, no pick | tells the pick apart from the Save |
| API-24 | UC-010; AC-005 | `UC-010, as written` | same | `Journey` | save another folder only | same |
| API-25 | UC-005; AC-011 | `UC-005, as written` | same | `Journey` | Reset to defaults | same |
| API-26 | UC-001, 010; AC-001, 005, 010 | `UC-001, as written` | built node, production phone bundle, a paired phone at 390 and 360 px, both languages | `Durable` | new case MSP-98-1: `build:mobile-web`, then `test:e2e:mobile-shell --cases=MSP-98-1` | TESTING.md proves phone behaviour on the phone bundle; the phone alone keeps Configure open to show the message; IMP-15 injected the counts |
| API-27 | UC-001; AC-015 | `UC-001, as written` | web app and Chrome | `Journey` | a turn fails; Save another model; chat open since before and opened after | same |
| API-28 | UC-003; REQ-003 | `UC-003, as written` | web app, Chrome, built node, scripted runtime with a background task | `Journey` | a turn leaves a background command running; Save; read the message; wait | the real waiting message and header in the page |
| API-29 | UC-003, 004 | `Passed` | same | `Journey` | while the agent works, Save B, then Save A again | a corrected mistake |
| API-30 | UC-008; AC-008, 016 (b) | `UC-008, as written` | real Codex, built node | `Journey` | open, send nothing, Save another model, send | only scripted runtimes ran |
| API-31 | UC-001; AC-001, 003 | `UC-001, as written` | real Codex | `Journey` | spoken conversation at rest, Save, then send | same |
| API-32 | UC-003; REQ-003 | `Passed` | real Codex | `Journey` | a background command runs; Save; wait | reviewer's first case |
| API-32b | UC-003; REQ-003 | `No user sequence` | real Codex | `Journey` | control for API-32: the same background command and no Save; how long it runs after its turn ended | tells the Save apart from Codex's own handling of a command |
| API-33 | UC-008; AC-016 (b) | `UC-008, as written` | real Claude program, scripted model | `Journey` | as API-30 | plain start was only read in the code |
| API-34 | UC-003; REQ-003 | `Passed` | real Claude program | `Journey` | as API-32, then a Save at rest | reviewer's first case |
| API-35 | UC-001, 002, 007; TESTING.md Rule 10 | `Passed` | real Codex and Claude on one node | `Journey` | agent and Team member Codex, Claude, Codex; restart between the return's Save and message | round trip |
| API-35b | UC-007, UC-013; REQ-008, REQ-011 | `Passed` | real Codex and Claude on one node | `Journey` | spoken conversation: switch and write (control); switch, restart, write, in each direction; read the chat's notices | API-35 showed a lost-session line after switch and restart |
| API-36 | UC-006; AC-006 | `Passed` | real CLI that is signed out | `Journey` | save that runtime; read the answer and message; sign in; save again | reviewer's hint |
| API-37 | UC-001, 008 | `UC-008, as written` | real AGY, if signed in | `Journey` | as API-30 and API-31 | reviewer asked for AGY |
| API-38 | UC-012; AC-009 | `UC-012, as written` | the application backend's recorded events | `Journey` | read what the backend was told in API-30 to 36 | released SDK equality is checked first |
| API-39 | persisted data | `Passed` | base build's data on this build | `Temporary Probe` | make conversations on base, restart on this build, Save, send | upgrade, run once |
| API-40 | all | `No user sequence` | repository gates on the final commit | `Existing Test` | catalog, hygiene, licensing, secret gate, typecheck of changed tests | before handoff |
| API-41 | ticket limit: no run or override settings in logs | `No user sequence` | the built node's log in the browser and live runs, and the log calls the ticket adds | `Existing Test` | search the node logs for the settings a Save carries; read the log lines the ticket adds | the reviewer's limit; no other case covers it |
| API-42 | UC-002, UC-009; REQ-007, AC-001, AC-002, AC-012 (what a team member's open chat shows) | `Passed` | web app, Chrome, built node, one member's chat of the Team | `Journey` | `browser-journey.mjs --cases=API-42`: with the member's chat open, Save another model for the Team; then pick in that chat; then Save again, and give the member work from the application | added after the run of API-23: every browser case mounts a single agent's chat, AC-002 asks for the proof of AC-001 (real node, web app, Chrome), and how far F-1 reaches was only read |

- Test progress log needed: `Yes`

### Round 2 plan

Round 1's three failures are rechecked first. Implementation's `IMP-41` (built-server end-to-end, on `54c90eb137`) and
unit, integration, web and SDK runs stand: the only later code commit, `c48826b71c`, removes unused code and `IMP-44`
covers it. My two probes that need my judgement are run by me on the final build, as the review asks ("rebuild first").

| Case ID | Use Case And Criteria | Reality Check | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- | --- |
| API-01 to API-07 | all | `No user sequence` | server, web, SDK suites and gates | `Reused` | IMP-33, IMP-37, IMP-39, IMP-43, IMP-44 | they ran on the merged tree; see above |
| API-09, 09b, 14 | AC-001, 003, 007, 012, 015, 018, 019 | `No user sequence` | built-server end-to-end | `Reused` | IMP-41 (20 files, `SV-06`, `SV-07`, the gated Codex failure case) | its header, file list and totals were read |
| API-23, 23b | AC-004, AC-017 | as round 1 | web app, Chrome, built node | `Journey` | the full `browser-journey.mjs` | recheck of `F-1` |
| API-20 to 22, 23c to 29, 20-zh, 42 | as round 1 | as round 1 | the same | `Journey` | the same run | the orchestration they use changed |
| API-32, 32b | AC-003 | `Passed` | real Codex | `Journey` | `live-host.mjs` | recheck of `F-2` |
| API-08 | AC-016, REQ-011 | `UC-008, as written` | built server, scripted Codex and LM Studio | `Temporary Probe` | `unspoken-conversation.mjs`, `S1` now asserting no hand-over and no chat line, plus the direction AutoByteus to Codex | recheck of `F-3`; `AC-016 (b)` now names another runtime |
| API-30, 31, 33, 34, 35, 35b, 36 | as round 1 | as round 1 | real Codex and Claude | `Journey` | `live-host.mjs` | the switch and restore code changed |
| API-37 | AC-008, 016 | as round 1 | real Antigravity | `Journey` | `--cases=API-37` | no answer in round 1 (quota) |
| API-43 | AC-003, REQ-003 | `Passed` | real Codex | `Journey` | a message sent while the background command runs and a switch waits | the next thing a user does; `beforeInput` must not stop the command |
| API-44 | AC-003 (team) | `Passed` | real Codex, application team | `Journey` | one member's command ends while another member still works | asked for by the review; only scripted so far (`SV-08`) |
| API-45 | AC-017, AC-009, UC-012 | `UC-009, as written` | released SDK 0.7.0 from npm, web app, Chrome | `Journey` | the journey's page bundled with the published package | replaces `API-38`: the SDK no longer equals the release |
| API-46 | AC-017 (older AutoByteus) | `UC-012, as written` | this ticket's chat on the base server | `Temporary Probe` | base versions swapped into `dist` | only a component test so far |
| API-47 | AC-018 | `UC-007, as written` | web app: the application updated through its own page | `Journey` | team working, Save, install the new version in the web app, continue | only the server's package route so far The agents that join at the update carry a default of their own (model C), so that the own default, the Save (A) and the first launch (B) are told apart. |
| API-48 | AC-019 | `UC-002, as written` | the same | `Journey` | ended team conversation, update, Save, continue | the same The agents that join at the update carry a default of their own (model C), so that the own default, the Save (A) and the first launch (B) are told apart. |
| API-49 | AC-016 (b) | `UC-008, as written` | real Codex and Claude | `Journey` | unspoken conversation moved to another runtime | the plain start was read, not run, for external runtimes |
| API-50 | AC-016, REQ-011; UC-007 | `Passed` | built server, scripted | `Temporary Probe` | unspoken conversation, AutoByteus restarted, Save, first message (`S7`, `S8`); and one the application ended, saved, then reopened (`S9`, added after `S7`/`S8` showed the node restores the run at start) | a stopped run holds a pending switch, `CR-006`'s second path; `REQ-011` says "for any reason" |
| API-51 | AC-008, AC-016 (b), REQ-011 | `UC-008, as written` | built server, Configure's route, a conversation nobody has spoken in | `Durable E2E` | `SV-09` in the switch end-to-end file: another model of AutoByteus's runtime, then Codex, then the first message | `F-3` had no durable test on the built server |
| API-10 | REQ-008 | `No user sequence` | startup and shutdown end-to-end | `Existing suite` | the server-lifecycle group | recovery changed; not in `IMP-41` |
| API-11 | AC-010 | `No user sequence` | web configuration probe | `Existing suite` | with the scripted `agy` | the save route it uses changed |
| API-26 | AC-010 | as round 1 | phone bundle | `Journey` | `--cases=MSP-98-1` | my durable case on the merged tree |
| API-39 | persisted data | as round 1 | data of the base build | `Temporary Probe` | `upgrade.mjs` against `802029f87b` | the base and the store changed |
| API-12 | build inputs | `No user sequence` | fresh checkout | `Lifecycle` | the release job's install and build commands | manifests changed |
| API-40, 41 | gates; log limit | `No user sequence` | repository | `Existing suite` | as round 1 | final commit |
| API-52 | AC-001, AC-003, AC-008, AC-016; REQ-001, REQ-011 | `UC-001, as written` | real Grok Build program and model, built node, Configure's route, one agent | `Temporary Probe` | `live-host.mjs --grok`: an unspoken conversation, a spoken one (secret word), then a restart between Save and message | the user allowed Grok on 2026-12-27; no real model had yet answered a switched conversation except Antigravity's |
| API-53 | AC-003; REQ-003 | `UC-003, as written` | the same, a Team | `Temporary Probe` | one member works (a foreground command), the other is at rest; Save another model | a real working turn across a Save |
| API-54 | REQ-007, REQ-011; AC-005 | `Passed` | real Grok as the target and the source of a runtime change; Codex and Claude with their scripted models | `Temporary Probe` | Codex to Grok to Claude to Grok, asking the secret word | whether a real model takes the hand-over |
| API-55 | AC-003; REQ-003, DEC-016 | `Passed` | a background command on Grok | `Temporary Probe` | Save while it runs; record whether the switch waits and whether the command lives on | DEC-016 says Grok cannot be asked; observe what a user gets |

### Reality Checks

| Case ID | The Whole Sequence | Who Does It, And Why | Coincidences It Needs | What The Test Holds, Delays Or Scripts, And How Long That Takes In Real Use | Result | For `Drop` |
| --- | --- | --- | --- | --- | --- | --- |
| API-22 | two conversations of an application exist, in different folders; the user saves another runtime; it cannot start for one of them | a user changing model; a runtime can fail to start for one conversation (folder or program trouble) | one: the start failure falls on one conversation only: 1 | a wrapper makes the scripted program exit at start in one folder; a real start failure ends in seconds | `Passed` | |
| API-29 | agent working; user saves B, sees it was wrong, saves A again before the turn ends | a user correcting a mistake | one: the turn is still running 2 to 20 s later: 1 | holds the turn a few seconds; real turns run longer | `Passed` | |
| API-23b | user picks another model in the application's chat and leaves the chat open; he then uses the application (a button of its page, or its backend on its own) and that gives the same agent work | a user trying a model and going on using the application | none: the order is ordinary use | the application's work is given by its backend query, as a button of its page does; nothing is held | `Passed` | |
| API-32 | user asks the agent to run a long command in the background; while it runs, changes the model in Configure | ordinary use of Codex for builds and tests | one: the Save falls while the command runs, which is what UC-003 is about: 1 | a 90 s command on Codex, 60 s on Claude (`API-34`); real builds take as long or longer. The row first said 40 to 60 s; `API-32` lost its command 19 s in, inside that too | `Passed` | |
| API-34 | the same on Claude | same | 1 | same; the model's decision to use a background command is scripted, the program and its task are real | `Passed` | |
| API-35 | user moves a conversation to Claude in Configure, later back to Codex, quits AutoByteus, reopens it and writes | a user trying a runtime and returning | one: the quit falls between Save and message: 1 | nothing held | `Passed` | |
| API-35b | a conversation that has been spoken in is switched in Configure; before writing again, the user restarts AutoByteus (or it updates); he writes. Once without the restart, as control | every update restarts AutoByteus (UC-007's own reason) | one: the restart falls between the Save and the next message: 1 | nothing held | `Passed` | |
| API-36 | a runtime's login has expired or was never made; the user picks it in Configure | a user choosing another runtime without noticing it is signed out | one: signed out: 1 | a `CODEX_HOME` without a login file, which is what signed out is | `Passed` | |
| API-39 | user has application conversations, updates AutoByteus, changes the model in Configure | every user who updates | 0 | the old build is made from the same checkout by building the base files | `Passed` | |
| API-42 | an application's page shows a Team member's chat; the user saves another model for the Team in Configure; later picks another in that chat, leaves it open, saves again and uses the application | a user of an application with a Team, changing its model | none: ordinary order | the member's work is given by the backend query, as a button of the page does; nothing is held | `Passed` | |
| API-43 | user asks a Codex agent for a long command in the background, saves another model while it runs, then writes in the chat before it ends | a user who goes on talking while a build runs | one: the Save falls while the command runs | a 90 s command; builds take as long or longer | `Passed` | |
| API-44 | a team application: member A has a command in the background and member B is working; the user saves another model for A; A's command ends while B still works | a user of a team whose agents work side by side | one: B is still working when A's command ends | A's command 90 s, B's turn longer; real turns run minutes | `Passed` | |
| API-50 | the application opened a chat and nothing was written; AutoByteus is restarted; the user saves another model or runtime, then writes | a user who comes back after an update or the next day | one: the restart before the first message; for `S9`, an application that ends a conversation nobody wrote in (its own call) before the Save | none held; the restart is a real stop and start of the node, the end is the application's `stop` call | `Passed` | |
| API-54 | a conversation spoken on Codex is moved to Grok in Configure and asked about what was said; later to Claude, then back | a user trying another runtime and returning | none: ordinary order | Codex's and Claude's model answers are scripted; Grok's are real; nothing is held | `Passed` | |
| API-55 | the user asks a Grok agent for a long command in the background, then changes the model in Configure while it runs | a user running builds or a server with a Grok agent | one: the Save falls while the command runs, which is UC-003 | a 90 s command; builds take as long or longer | `Passed` | |

Round 2 addition (the user's word, 2026-12-27: fix what is easy to fix): `autobyteus-web/tests/e2e/app-config/application-configuration-probe.mjs`
is `Needs Update` (its start script raised a page error in the sandboxed application frame; it needed an Antigravity
account it did not name, `FU-006`). Both are fixed in the probe; no assertion changes. It is test code outside the
ticket's feature, committed on its own so that the test-code review can weigh it.

## Durable Coverage To Add

| Case ID | Planned Test Path | Why Durable Coverage Is Needed |
| --- | --- | --- |
| API-14 | `autobyteus-server-ts/tests/e2e/applications/app-pages/application-agent-conversation-switch.e2e.test.ts` (SV-07) | AC-002, AC-005 and AC-011 have unit tests only; the route from Configure to the running members is what a regression would break |
| API-26 | `autobyteus-web/tests/e2e/phone/mobile-applications-98-cases.mjs` (MSP-98-1), registered in `mobile-shell-probe.mjs` | the phone stays on Configure after a Save only when there is something to say about conversations: no phone probe case covers that with a real conversation |

## Durable Coverage To Update

SV-06, in the same file (found in batch A, after SV-07 was added): it read the picked member as `leaves[0]`. SV-07 needs a second Team member, `/helper`, and leaves are ordered by member address, so `leaves[0]` became the other member. SV-06 now reads the leaf by address and also asserts that `/helper` keeps its model (AC-012, "for that member only").

## Durable Coverage To Remove

None.

## Live Environment And Fixture Plan

- Startup order: build the server; browser journey (node, web app, Chrome) alone; live runtimes alone; upgrade probe alone; fresh-start build alone. One heavy run at a time.
- Environment: `env -i`, throwaway `HOME`, `CODEX_HOME`, `CLAUDE_CONFIG_DIR`, `TMPDIR`, all on the HDD; loopback ports chosen free.
- Readiness: `/rest/health`, the runtime's model list, the page's test ids.
- Data: the configuration fixture package with a chat page and record-keeping queries; invented text only.
- Evidence: per case, step results written as they happen; stored launch configuration, run metadata, what the backend was told, screenshots.
- Owned processes and state: every process is started in its own group and stopped by its pid; run folders are removed after their evidence is checked.

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up Or Escalation |
| --- | --- | --- | --- | --- |
| Claude answering from the real provider | no test vault on this host; `~/.claude` is off limits | negligible: the change is in how sessions start and switch, which the real program does in API-33 to 35 | `No` | none |
| macOS and Windows builds | other operating systems | no file of theirs changed | `No` | release pipeline |

## Ambiguities Or Reroute Triggers

None.

## Investigation Decision

- Proceed To API/E2E Execution: `Yes`
- Repository-Resident Durable Coverage Will Be Added / Updated / Removed: `Yes` (SV-07 and MSP-98-1 added, SV-06 updated)
- Reroute Required Before Validation Execution: `No`
- Recommended Owner If Reroute Required: `N/A`
- Notes: API-12 runs last among the heavy runs.
