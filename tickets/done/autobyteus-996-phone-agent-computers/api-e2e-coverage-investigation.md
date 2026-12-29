# API/E2E Coverage Investigation: autobyteus-996

`server/` = `autobyteus-server-ts/`, `web/` = `autobyteus-web/`, `sdk/` = `autobyteus-application-frontend-sdk/`. Other paths are relative to this ticket folder.

## Investigation Meta

- Requirements Doc: `requirements-doc.md` (SR-003, approved baseline SR-002)
- Investigation Notes: `investigation-notes.md`
- Solution Revision Record: `solution-revision-record.md`
- Design Spec (required on every route): `design-spec.md` (SR-004)
- Supplemental Task Artifacts: `solution-handoff.md`, `follow-ups.md`, `evidence/phone-computers.png` (a drawing)
- Design Review Report: `design-review-report.md`
- Architecture Review Revision Record: `architecture-review-revision-record.md` (ARCH-REV-002)
- Implementation Handoff: `implementation-handoff.md`
- Implementation Revision Record: `implementation-revision-record.md` (IR-001)
- Code Review Report: `code-review-report.md`
- Code Review Revision Record: `code-review-revision-record.md` (CRR-001, Pass, one Low: CR-001, an outdated comment)
- Delivery Revision Record (delivery re-entry only): N/A
- Relevant Delivery Revision IDs: N/A
- API/E2E Revision Record (created after the first completed result): `api-e2e-revision-record.md`
- Current API/E2E Revision ID: API-REV-001
- Current Investigation Round: 1
- Trigger: `/code_reviewer`, CRR-001 Pass
- Prior Investigation Reviewed: none
- Latest Authoritative Investigation: this file
- Code under validation: `08f12bb57a`. HEAD `0f7c1bcf0f` differed from it only under `tickets/`. My test commit `44337673cf` changes only the phone probe.

## Current Requirement And Design Basis

A paired phone may list, watch and control the computers the desktop's Computers tab shows for the open run (the run's own and the ones that stay), and may start a stopped one that stays. It gains three routes and no other right over computers. The phone's ⋮ → Computers is a list like the desktop's tab; a row opens the existing viewer; the card's button reads **Open** and works on the phone. Removing the phone or turning Phone Access off ends access at once. An application page whose computer was removed says so, without Try again. The request itself: an agent makes a computer, and the user, out with only his phone, takes it over, signs in and gives it back (AC-002, AC-004).

## Supported Scenarios And Real Usage

- Designer use cases covered (`UC-*`): UC-001 to UC-008.
- Real-use scenarios added from investigating the implemented behavior (case IDs in Planned Cases): Android ends the app in the background while a computer is on screen and reopens the page without its history (API-09, API-14). Both fall under UC-002; the design names the rule.
- Scenarios that fit no listed use case (recorded under Ambiguities Or Reroute Triggers): None.
- Scenarios the designer rejected as `Technically Possible but Unsupported/Contrived` (not tested): none recorded. The requirements reject computers of a run on another node, and a second list of every computer.

## Changed Behavior Summary

| UC ID / Boundary | Status | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| UC-001 ⋮ → Computers list | Changed | requirements, design DS-001 | New behavior proven with a real computer on Android |
| UC-002 watch, Control, back | New | DS-002 | Same, with input checked inside the computer |
| UC-003 card's **Open** | New on the phone | DS-003 | Running, stopped and removed computers from the card |
| UC-004 Start on the phone | New on the phone | DS-004 | Real kept computer: stopped by the idle rule, started, sign-in still there |
| UC-005 removal ends access | New for these computers | DS-005 | Node tests, and once against a real computer's stream |
| UC-006 removal words in a page | Changed | DS-006 | Real application computer removed while the phone shows it |
| UC-007 other computer routes stay the owner's | Passing through | NAS-77 | Refusals unchanged |
| UC-008 desktop tab and applications on the phone | Passing through | 739, 986, 995 | Existing tests unchanged |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | No | no computer logic changed | unit suites | — | — |
| API / transport / contract | Yes | three routes join the phone's list | server unit and E2E on a real built node with a real phone credential | the stream of a real computer's screen to a phone | DSK-04, journeys |
| Frontend component / state | Yes | list screen, row, list composable, navigation, card, viewer event | web specs, phone probe with stand-in computers | real computer states and timing | Android journeys |
| Browser integration / user journey | Yes | phone journey end to end | phone probe (headless Chrome) | Android Back, restore, soft keyboard, finger tap | Android emulator |
| Authentication / session / permissions | Yes | a phone's credential gains rights | server E2E, route sweep, mutation run | none found beyond the real stream | DSK-04 |
| Desktop renderer / web-equivalent UI | Yes | card text; list rule moved out of the panel | panel specs | the panel and card in a browser with a real screen (CP-01..06 not run) | computers-panel probe |
| Desktop shell / Electron-specific integration | No | — | — | — | — |
| Process / lifecycle | No | how long a computer lives is unchanged; the screen reacts to it | specs | a real idle stop and idle removal as the phone sees them | Android journeys |
| Persisted-data transition | No | nothing stored | — | — | — |
| Worker / queue / distributed coordination | No | — | — | — | — |
| External integration | No | Computer Engine unchanged; a new reader | — | the engine's real computers | test engine |

## Project Execution Discovery

- Assigned task worktree / workspace: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-996-phone-agent-computers`
- Project type and runtime stack: pnpm monorepo; Fastify/TypeScript server; Nuxt web and phone bundle; Android wrapper; Computer Engine extension (VM with Docker)
- Project testing guideline path(s): `TESTING.md` and `TEST-CATALOG.md` at the repository root
- Conflicting, missing, or unclear project instructions: none
- Changed build-input paths: `autobyteus-application-frontend-sdk/**` (`autobyteus-application-*` in the guideline's list). Fresh-start case: API-07. No new import of another workspace package found in a changed file.
- Required environment variables or secrets available: N/A (no provider key is needed; the agent is scripted)

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| `AGENTS.md`, `TESTING.md` | project rules | `env -i` for anything starting a server; one heavy run at a time; own headless emulator; no `uiautomator dump` in landscape; never the user's app or data |
| `TESTING.md` § Computers, `server/tests/e2e/computers/helpers/test-engine-host.mjs` | real computers | a test engine VM of this run's own, never the host's Docker |
| `server/tests/e2e/computers/computer-desktop-live.e2e.test.ts` header | live suite gate | `RUN_COMPUTER_LIVE_E2E=1`, the engine's three values, `COMPUTER_LIVE_E2E_PACKAGE`, `COMPUTER_DESKTOP_LIVE_E2E_IMAGE`, scripted AGY CLI |
| `web/tests/e2e/computers/computers-panel-probe.mjs` header | panel probe | `--image=<base image>`; uses the `docker` on PATH (pointed at the test engine) |
| `.github/workflows/release-application-sdk.yml` | build proof for the SDK | the `verify` job's steps from a fresh clone |
| `tickets/done/autobyteus-995-computer-viewer-component/evidence/API-08-17-harness/` | my earlier journey node and Android driver | reused and adapted |

| Component / Dependency | Working Directory | Start / Setup Command | Runtime / Resource Notes | Readiness Check | Stop / Cleanup Method |
| --- | --- | --- | --- | --- | --- |
| Test engine VM | worktree | `node …/test-engine-host.mjs --package <extensions>/computer-engine --dir <scratch>/engine --short-dir /tmp/a996s … --remove` | first image pull is several GB | prints its `COMPUTER_LIVE_E2E_*` values | SIGTERM its node process, wait for "removed" |
| Journey node | worktree | a temporary vitest file under `server/tests/`, `env -i` | built `dist/app.js`, engine installed from a test-signed catalog | writes its info file | control route `/quit`; file deleted |
| Android emulator | scratch | own AVD, `-port` not in use, `-no-window` | system image android-35 | `getprop sys.boot_completed` | `emu kill`, AVD deleted by name |

| Data / Fixture / Identity Need | Existing Project Mechanism Or Creation Method | Environment / Data-Safety Notes | Cleanup / Retention |
| --- | --- | --- | --- |
| Paired phone | the node's pairing link, shared to the app | link in a mode-600 file, never printed | node data removed at quit |
| Computers | the agent's `create_computer` (scripted CLI calls the real tool) | only on the test engine | destroyed, engine removed with `--remove` |
| A sign-in site | a tiny server inside the computer that sets a persistent cookie | invented name and password | goes with the computer |

## Independent Group Pick

Order slip, stated openly: the implementation handoff came back in one read, so I saw its Test Impact Plan before writing this pick. The pick below is derived from `git diff --name-only aae0b37b50 08f12bb57a` against the catalog's group folders and its "Changes that reach other features" list, but it is not blind.

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `node-access` | three routes join the phone's list | 3 (a refusal removed) |
| `computers` | list rule moved, store fact, route comments, panel | 3 |
| `phone` | new screen, navigation, viewer event, ⋮ | 3 |
| `conversation-view` | the tool card | 3 |
| `app-sdks` | frontend SDK source | — |
| `app-pages` | what a page says after a removal; its folder holds `server/tests/unit/api/security/` | — |
| `web-shell` | localization and demo node | — |
| `build-release` | `autobyteus-web/demo/**` requires the demo coverage spec and build | — |
| `remote-access` | tests there sweep what a paired phone reaches | 3 |
| `antigravity-runtime` | the shared scripted CLI fixture gained a branch; its routing unit test | 7 (shared test infrastructure) |
| `others` | every ticket | — |

Union, after reading the Test Impact Plan:

| Group | In Which Pick | What API/E2E Does With It |
| --- | --- | --- |
| `node-access`, `computers`, `phone`, `conversation-view`, `app-sdks`, `app-pages`, `web-shell`, `remote-access`, `others` | Both | reuse IMP results; run the two Docker-needing checks in `computers` |
| `build-release` | Both (the plan names its two checks under "Added") | reuse IMP-13 |
| `antigravity-runtime` | API/E2E only | run the fixture's routing unit test (API-08). The new branch answers only the new keyword `CREATED_COMPUTER:`, which no other test sends, so the other users of the fixture are not reached |

### Group Evaluation

Made after the cases ran, from the changed test files under each group's folders (`git diff --name-status aae0b37b50..HEAD`) and from running them. My durable case (MSP-996-7) sits in a module the implementation added to `phone`; it adds no file.

| Group | Answer | Reason | Against the plan's answer |
| --- | --- | --- | --- |
| `node-access` | still one feature | the new E2E is who may reach the node with which credential | same |
| `computers` | still one feature | DSK-04, the store spec and the panel probe are all about computers | same |
| `phone` | still one feature | the new spec and case module are a phone screen's | same |
| `conversation-view` | still one feature | one spec of the tool card | same |
| `app-sdks` | still one feature | one spec of the frontend SDK | same |
| `web-shell` | still one feature | one case added to the demo node's inventory spec | same |
| `others` | still one feature | two baseline fixes to checks that read the whole code base | same |

No correction to the groups. `pnpm check:test-catalog` passes with the durable case (API-09).

## Execution Notes (deviations from the plan)

- API-10..API-17 need a real tool card. The repository's scripted CLI calls a tool without streaming its step, so the journey node used a temporary copy of it with a `TOOL_STEP:` branch (`evidence/API-10-17-harness/tmp-a996-agy-cli.diff.txt`); the real computer tools are called.
- API-14 also restored from full screen. Its first attempt was invalid: the app had last been started by the pairing share intent, so the launcher added a second activity instead of restoring one. The valid attempts start the app from the launcher.
- API-16 ran both triggers of UC-005: Phone Access off, then the phone removed.
- API-13 ran before API-12, on the same stopped computer.
- No new case was added during the run beyond these.

## Existing Durable Coverage Inventory

| Path / Test | Current Assertion Or Intent | Related | Validity Decision | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| `server/tests/e2e/node-access/phone-computers-access.e2e.test.ts` (new) | a real phone credential lists, starts, watches; removal and Phone Access off end it | AC-005, AC-006 | Still Valid | IMP-02, IMP-03 | reuse |
| `server/tests/e2e/node-access/phone-list-surface.e2e.test.ts` | every registered route off the list answers a phone 403 | AC-005 | Still Valid | IMP-02 | reuse |
| `server/tests/unit/node-access/node-route-permissions.test.ts` | the phone's list | AC-005 | Still Valid (updated) | IMP-01 | reuse |
| `server/tests/e2e/computers/computer-desktop-live.e2e.test.ts` DSK-04 | a phone lists and watches a real computer; 4429, 4404 | REQ-007 (AR-004) | Still Valid (updated), never run | diff | run (API-05) |
| `web/tests/e2e/computers/computers-panel-probe.mjs` | card reads Open, named "Open computer"; zh-CN | AC-003, AC-008 | Still Valid (updated), never run | diff | run (API-06) |
| web specs of the changed screens, card, store, navigation, panel, demo | as named | AC-001..004, AC-008 | Still Valid | IMP-04 | reuse |
| `sdk/tests/hosted-computer-screen.test.mjs` | the removal rule | AC-007 | Still Valid | IMP-05 | reuse |
| `web/tests/e2e/phone/mobile-computers-996-cases.mjs`, `…-986-cases.mjs`, `mobile-shell-probe.mjs` | phone journeys with stand-in computers | AC-001..004, AC-007, AC-008 | Still Valid; no case opens a viewer with no history below | IMP-09, IMP-10 | reuse; add MSP-996-7 (API-09) |
| `web/tests/e2e/app-pages/application-computer-viewer-probe.mjs` | the SDK's viewer | AC-008 | Still Valid | IMP-11 | reuse |

## Planned Cases

| Case ID | Use Case And Criteria | Reality Check | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- | --- |
| API-01 | UC-005, UC-007; AC-005, AC-006 | No user sequence | server | Reused | IMP-01, IMP-02, IMP-03 | code unchanged since `aec0f19ceb`; each log shows its stated line |
| API-02 | AC-001..004, AC-007, AC-008 | No user sequence | web, SDK, typechecks, repository checks, builds | Reused | IMP-04, IMP-05, IMP-06, IMP-07, IMP-08 | same |
| API-03 | AC-001..004, AC-007, AC-008 | No user sequence | phone probe, its mutation, application viewer probe | Reused | IMP-09, IMP-10, IMP-11 | same |
| API-04 | AC-008 | No user sequence | `others`, demo build, demo probes | Reused | IMP-12, IMP-13, IMP-14 | same; the two red checks are base failures (FU-003, FU-004) |
| API-05 | REQ-001; AC-005 | No user sequence | real computer's screen to a phone credential | Existing Test | `computer-desktop-live.e2e.test.ts -t "DSK-04"` on the test engine | changed and never run |
| API-06 | AC-003 (desktop), AC-008 | No user sequence | panel and card in a browser with a real screen | Existing Test | `computers-panel-probe.mjs --image=<pinned base>` | changed and never run |
| API-07 | build | No user sequence | fresh clone | Temporary Probe | the SDK workflow's `verify` steps | build input changed; a one-off release proof |
| API-08 | fixture | No user sequence | scripted CLI routing | Existing Test | `agy-failure-cli-routing.test.ts` | shared fixture changed |
| API-09 | UC-002; design restore rule | Passed | phone bundle in a browser, real vue-router | Durable | a case that opens a computer's viewer (and full screen) in a fresh page and walks ← to the list and the run | only a mocked router covers it |
| API-10 | UC-003, UC-002; AC-001, AC-002, AC-003 | Passed | Android app, real computer | Journey | agent makes a kept computer; card **Open** by finger tap; View only; Control; type into a sign-in page and press its button; ← ; page state and stream count read | the request itself; real computers have no durable phone harness |
| API-11 | UC-001, UC-002; AC-001 | Passed | Android app, real computers | Journey | ⋮ → Computers; this run's and kept ones by name, not another run's; open a row; Control; full screen; Android Back step by step | same |
| API-12 | UC-004, UC-003; AC-004 | Passed | Android app, real kept computer | Journey | after the idle stop: card **Open** → list with Start → Start → Running → tap → still signed in | same |
| API-13 | UC-004; AC-004 | UC-004, as written | Android app, four real computers | Journey | four running; Start on the stopped one → the desktop's note | same |
| API-14 | UC-002 | Passed | Android app process death | Journey | app killed in the background with a computer on screen; reopen; ← and Android Back | Android-only |
| API-15 | UC-003; R-002 | UC-003, as written | Android app, real idle removal | Journey | a temporary computer left unused for over 30 minutes; card **Open** | real timing |
| API-16 | UC-005; AC-006 | UC-005, as written | Android app, real stream | Journey | Phone Access off while the viewer shows a computer | real computer's stream |
| API-17 | UC-006; AC-007 | UC-006, as written | Android app, application page, real computer | Journey | the application's computer removed while AutoByteus's viewer shows it | real computer and published SDK built from this tree |

- Test progress log needed (more than one case, or a long case): Yes (`api-e2e-test-progress.md`)

### Reality Checks

| Case ID | The Whole Sequence | Who Does It, And Why | Coincidences It Needs | What The Test Holds, Delays Or Scripts | Result | For `Drop` |
| --- | --- | --- | --- | --- | --- | --- |
| API-09 | He has a computer on screen on the phone, leaves the app, Android ends it in the background, he returns to the same page and taps ← | The user, fetching a sign-in code from SMS or an authenticator app while signing in; Android ends background apps when memory is short (the shell restores the page for that, autobyteus-426) | 1: the app is ended | A fresh page at the same URL stands for the shell's restore; no timing | Passed | |
| API-10 | The agent makes a computer and asks him to sign in; he opens it from the card, takes Control, signs in, goes back | The user, out with his phone: the request | 0 | The scripted agent calls the real `create_computer`; the sign-in site is a local one inside the computer | Passed | |
| API-11 | He opens ⋮ → Computers, picks one, controls it, uses full screen, and leaves with Android's Back | Same user; Back is how Android users leave a screen | 0 | — | Passed | |
| API-12 | The computer that stays stopped after 30 idle minutes; later he taps the card, starts it and finds himself signed in | Same user, coming back to the agent's message later (DEC-004 names this) | 0 | Real time; no idle setting changed | Passed | |
| API-14 | As API-09, on the real app | As API-09 | 1 | `am kill` of the background app, what Android does itself | Passed | |

## Durable Coverage To Add

| Case ID | Planned Test Path | Why Durable Coverage Is Needed |
| --- | --- | --- |
| API-09 | `web/tests/e2e/phone/mobile-computers-996-cases.mjs` | the steps back from a page with no history depend on the real router's `history.state.back`; only a mocked router covers them |

## Durable Coverage To Update

None.

## Durable Coverage To Remove

None.

## Desktop Application Validation Plan (When Applicable)

- Desktop framework / shell: Electron. Not changed by this ticket.
- Web-equivalent behavior: the Computers tab and the card, proven in a browser (API-06 and the panel specs). No desktop instance is planned.
- Shell-specific or lifecycle behavior: none changed.
- How the run avoids disturbing an already-running desktop application: nothing desktop is started.

## Live Environment And Fixture Plan (When Broader Validation Is Likely)

- Startup order and commands: test engine; journey node (server built from this tree, phone bundle `build:mobile-web`); application SDK and Computer Desk built from this tree; debug APK; emulator.
- Environment choices that materially affect the run: the node has no node desktop of its own (AC-001); Phone Access on; the phone reaches the node through a loopback forwarder that records each desktop stream; idle time left at 30 minutes.
- Health / readiness checks: node info file, engine values, emulator boot flag.
- Seed data / fixtures: two runs (to see that another run's computer is not listed); the sign-in site.
- Test identities, authentication, permissions, or session state: the paired phone; the node's owner credential stays in the harness.
- Requirement-linked journeys or scenarios: API-10..API-17.
- DOM, screenshot, log, API, process, or other evidence to capture: phone screenshots, the page state read inside the computer, stream open/close times, the node's computer list.
- Owned processes and temporary state to clean up: engine VM, node, forwarder, emulator, AVD, scratch folders, the temporary test file, build outputs this run creates.

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up Or Escalation |
| --- | --- | --- | --- | --- |
| A physical phone; iPhone app and Safari | no device of the user's; the change is in the web page both apps show, with no native code | safe areas and a real finger on glass | Yes | the user's beta (DEC-003) |

## Ambiguities Or Reroute Triggers

None.

## Investigation Decision

- Proceed To API/E2E Execution: Yes
- Repository-Resident Durable Coverage Will Be Added / Updated / Moved / Removed: Yes (API-09)
- Reroute Required Before Validation Execution: No
- Recommended Owner If Reroute Required: N/A
- Notes: implementation results are reused where their code is unchanged; this round's own runs are the two unrun checks, a fresh-start build, one durable case and the real-computer journeys.
