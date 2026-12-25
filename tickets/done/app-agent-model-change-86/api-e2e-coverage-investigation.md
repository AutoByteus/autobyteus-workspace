# API/E2E Coverage Investigation

autobyteus-86. The plan: what must be proven, how, the decisions about existing tests, and the planned cases.

## Investigation Meta

- Requirements Doc: `requirements-doc.md` (SR-001)
- Investigation Notes: `investigation-notes.md`
- Solution Revision Record: `solution-revision-record.md` (SR-001)
- Design Spec (required on every route): `design-spec.md` (SR-001)
- Supplemental Task Artifacts: `solution-handoff.md`, `follow-ups.md`, `probes/configure-existing-conversation.mjs`, `evidence/reproduction/`
- Design Review Report: `N/A — not applicable`
- Architecture Review Revision Record: `N/A — not applicable`
- Implementation Handoff: `implementation-handoff.md`
- Implementation Revision Record: `implementation-revision-record.md` (IR-001)
- Code Review Report: `N/A — not applicable`
- Code Review Revision Record: `N/A — not applicable`
- Delivery Revision Record (delivery re-entry only): `N/A`
- Relevant Delivery Revision IDs: `N/A`
- API/E2E Revision Record (created after the first completed result): `api-e2e-revision-record.md`
- Current API/E2E Revision ID: `N/A`
- Current Investigation Round: 1
- Trigger: implementation handoff IR-001, direct route (Small, Low)
- Prior Investigation Reviewed: `N/A`
- Latest Authoritative Investigation: this file

All paths without a directory are in `tickets/in-progress/app-agent-model-change-86/`.

## Current Requirement And Design Basis

The change is one text. An application's Configure shows, once and above its agents and teams, always: "New conversations start with the model and folder set here. Conversations you already have keep theirs. If a chat shows its model at the top, you can change it there." (REQ-001; Chinese REQ-002). The "new work" note no longer shows for an agent or team change and still shows for a changed Settings field while the application runs (REQ-003). No agent or team: no sentence (REQ-004). Nothing saved or run changes.

Two things must therefore be proven: that the sentence shows where and when the requirements say, and that **what it says is true** (AC-007). A text whose whole point is to tell the user what happens is wrong if any part of it is. It names the model and the folder, sits above agents and teams, and speaks of conversations he "already has" (also after he closes AutoByteus and comes back).

## Supported Scenarios And Real Usage

- Designer use cases covered (`UC-*`): UC-001 to UC-006
- Real-use scenarios added from investigating the implemented behavior (case IDs in Planned Cases):
  - API-10: the user's own case, a change of **runtime** (his was Codex to Claude), not only of model; the **folder**, which the sentence names and no check so far has tried; the old conversation after AutoByteus is **closed and opened again** (the server restores it from its own run, another path than a live run). All under UC-004 to UC-006.
  - API-11: the same for a **team** conversation, including a teammate that gets its first work after the change (UC-004, UC-006).
- Scenarios that fit no listed use case: `None`
- Scenarios the designer rejected as `Technically Possible but Unsupported/Contrived` (not tested): Configure listing which conversations differ from it (not built).

## Changed Behavior Summary

| UC ID / Boundary | Status | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| UC-001 | Changed | REQ-001, AC-001, AC-002 | The sentence on the computer in every state |
| UC-002 | Changed | REQ-001, AC-004 | The same on the phone; needs a durable phone case (TESTING.md: renderer behavior the phone offers is proven on the phone bundle) |
| UC-003 | Passing through | REQ-003 | The note still shows by Save for a changed Settings field |
| UC-004 | Passing through | AC-007 | An existing conversation keeps model, runtime and folder |
| UC-005 | Passing through | AC-007 | Switching in the chat works and leaves Configure alone |
| UC-006 | Passing through | AC-007 | A new conversation starts on Configure's model, runtime and folder |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | No | — | — | The sentence describes it; its truth needs a live run | Live node probe |
| API / transport / contract | No | — | — | — | — |
| Frontend component / state | Yes | Two templates, one catalog key | Component specs | Real catalog resolution and layout in the built app | Browser |
| Browser integration / user journey | Yes | Configure on page, panel, phone | Implementation's probes | No durable phone case | Phone probe |
| Authentication / session / permissions | No | — | — | — | — |
| Desktop renderer / web-equivalent UI | Yes | Same renderer as the web app | Browser probe | None beyond the web | Browser |
| Desktop shell / Electron-specific integration | No | — | — | — | — |
| Process / lifecycle | No (described) | — | — | "Keep theirs" after a restart | Live node probe with a restart |
| Persisted-data transition | No | — | — | — | — |
| Worker / queue / distributed coordination | No | — | — | — | — |
| External integration | No | — | — | — | — |

## Project Execution Discovery

- Assigned task worktree / workspace: `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-86-app-agent-model-change`, branch `codex/autobyteus-86-app-agent-model-change`, HEAD at start `278c267daa`
- Project type and runtime stack: pnpm workspace; Nuxt web app (also the Electron renderer and the phone bundle), Node server
- Project testing guideline path(s): `TESTING.md`, `TEST-CATALOG.md`; also `AGENTS.md`, `autobyteus-web/AGENTS.md`
- Conflicting, missing, or unclear project instructions: none
- Changed build-input paths (`git diff --name-only 8fe116875f...HEAD` against the guideline's list): `None` (no manifest, lockfile, configuration, script or workflow; the new spec and test-support change import no other workspace package). No fresh-start build case.
- Required environment variables or secrets available: `N/A` (no provider is used)

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| `TESTING.md` | Project testing strategy | Phone behavior is proven in `test:e2e:mobile-shell`; new case ID `MSP-<ticket>-<n>`; probes own their stack; `env -i`; never the user's AutoByteus; secret gate after committing evidence |
| `TEST-CATALOG.md` | Groups | `app-pages`, `app-config`, `phone`, `web-shell`, `others` |
| `autobyteus-web/tests/e2e/phone/mobile-shell-probe.mjs` header | Phone probe | Needs a server build and `build:mobile-web`; `--cases=`, `--output-dir=<fresh>`, `--browser-executable=` |

| Component / Dependency | Working Directory | Start / Setup Command | Runtime / Resource Notes | Readiness Check | Stop / Cleanup Method |
| --- | --- | --- | --- | --- | --- |
| Test node | `autobyteus-server-ts` | built `dist/app.js --data-dir <owned>` | Built by implementation; no server file differs from that build | `GET /rest/health` | Signal its process group |
| Web app | `autobyteus-web` | `pnpm dev --port <free>` with the development owner credential | One at a time | `GET /applications` | Signal its process group |
| Phone bundle | `autobyteus-web` | `pnpm build:mobile-web` | Served by the test node at `/mobile` | Probe asserts it | Build output, ignored by git |
| Scripted runtimes | — | `tests/fixtures/agy-failure-cli.mjs` (Antigravity); a stand-in OpenAI-compatible endpoint in `LMSTUDIO_HOSTS` (AutoByteus runtime) | No account, key or outside request | Model lists | With the probe |

| Data / Fixture / Identity Need | Existing Project Mechanism Or Creation Method | Environment / Data-Safety Notes | Cleanup / Retention |
| --- | --- | --- | --- |
| A test application | `tests/fixtures/application-configuration/build-package.mjs` (single agent, team) | Invented names only; the repository is public | Removed with the probe's temp root |

## Independent Group Pick

I had read the implementation handoff, with its Test Impact Plan, before writing this, so my pick is not blind. It was made from the diff and the catalog.

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `app-pages` | Configure on the application page and in the entered application; also the SDK chat whose header the sentence speaks of | 3 (a shown note is replaced) |
| `phone` | The phone's Configure | 3 |
| `app-config` | The screen where an application's launch settings are set | — |
| `web-shell` | The localization catalogs gain a key | — |
| `others` | Every ticket | — |

Union, after reading the Test Impact Plan:

| Group | In Which Pick | What API/E2E Does With It |
| --- | --- | --- |
| `app-pages` | Both | Reuse specs and probes; new conversation probes |
| `phone` | Both | New durable case; run the application cases' whole stack |
| `app-config` | Both | Reuse |
| `web-shell` | Both | Reuse |
| `others` | Both | Reuse; rerun the cheap checks my own files reach |

Not picked: every server, runtime, SDK and other web feature group (no file of theirs changed). `app-runtime` owns the conversation behavior the sentence describes; no file of it changed, so its tests are not rerun; API-10 and API-11 drive that behavior for real.

Search for the removed or narrowed names (`changesApplyNote`, `runningNote`, `application-running-changes-note`, `mobile-application-configure-running-note`, "new work", "keep their current") over every `.ts`, `.vue`, `.mjs`, `.kt`, `.swift`, `.py` file outside build output and tickets: only the two changed components, `ApplicationConfigurationSection.vue` (unchanged, Settings), the catalogs and the ticket's three specs assert or render them. Other "new work" hits are unrelated (closed Tasks, worker restarts). No browser probe or phone case reads the removed note.

## Existing Durable Coverage Inventory

| Path / Test | Current Assertion Or Intent | Related Requirement / AC | Validity Decision | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| `components/applications/__tests__/ApplicationLaunchSetupPanel.newConversationsNote.spec.ts` (new) | Sentence once above the first agent, through change, refused and held Save; note for Settings only; none without agents; Chinese | AC-001, 002, 003, 005, 006 | Still Valid | Diff read; IMP-01 red, IMP-03 green | Reuse |
| `…/ApplicationLaunchSetupPanel.notRunnable.spec.ts` | Notice, sentence, first agent | AC-001 | Still Valid | Updated by implementation | Reuse |
| `…/ApplicationLaunchSetupPanel{,.configuration}.spec.ts` | Save and gate | preserved | Still Valid | No assertion on the section's children | Reuse |
| `components/mobile/applications/__tests__/MobileApplicationConfigure.spec.ts` | Order with notice; note only for Settings; none without agents | AC-004, AC-006 | Still Valid | Diff read | Reuse |
| `tests/e2e/phone/mobile-applications-789-cases.mjs` (MSP-789-1, -2) | Phone Configure's rows, Save bar, refusal | preserved | Still Valid; lacks the sentence | No assertion on it | Add MSP-86-1 here |
| `tests/e2e/phone/mobile-applications-781-cases.mjs` (MSP-781-3) | Phone finishes setup in Configure | preserved | Still Valid | — | Run with the stack |
| `tests/e2e/app-config/application-setup-without-default-runtime-probe.mjs` | Cannot-run notice and Save | preserved | Still Valid | IMP-05 | Reuse |
| `tests/e2e/app-pages/application-full-mode-probe.mjs`, `…/app-config/application-{configuration,required-extensions}-probe.mjs` | Full mode, Settings, extensions notice | preserved | Still Valid | No assertion on the removed note or on the section's first child | Not run: the change adds one paragraph inside the agents section |

## Planned Cases

| Case ID | Use Case And Criteria | Reality Check | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- | --- |
| API-01 | UC-001 to 003; AC-001 to 006 | No user sequence | Web components and catalogs | Reused | IMP-03 | No file outside `tickets/` changed since `f92a00678c` |
| API-02 | — (typechecks) | No user sequence | Repository | Reused | IMP-08 | Same |
| API-03 | — (guards, catalog, licensing, hygiene) | No user sequence | Repository | Reused | IMP-09 | Same; the catalog and hygiene checks run again in API-12 after my files |
| API-04 | — (`others` group) | No user sequence | Repository | Reused | IMP-10 | Same |
| API-05 | UC-001; AC-001, preserved Save | UC-001, as written | Application page, cannot run | Reused | IMP-05 | Same |
| API-06 | UC-001, 004 to 006; AC-001, 002, 005, 007 | Passed | Page, panel, chat, one runtime | Reused | IMP-04 | Same; the probe is the committed one |
| API-07 | UC-002, 003; AC-004, AC-005 | Passed | Phone bundle, test node | Durable | `test:e2e:mobile-shell --cases=MSP-86-1` | No committed phone case |
| API-08 | UC-002; AC-004 | Passed | Phone bundle built from the base's product source | Temporary Probe | API-07 on the base's two components and catalogs | Shows the case can fail; temporary by nature |
| API-09 | UC-002, 003; preserved phone behavior | No user sequence | Phone application stack | Existing Test | All `mobile-applications-781` stack cases (781, 789, 86, 39) | My case joins that stack and must not disturb it |
| API-10 | UC-001, 004, 005, 006; AC-002, AC-007 | Passed | Real node, web app, Chrome, two runtimes, restart | Temporary Probe | `probes/api-e2e-runtime-folder-restart.mjs` | Verifies unchanged platform behavior once, for this text's claim; 844 owns the durable tests |
| API-11 | UC-004, 006; AC-007 | Passed | Real node, team conversation | Temporary Probe | `probes/api-e2e-team-conversation.mjs` | Same |
| API-12 | — (my files) | No user sequence | Repository | Existing Test | Case-ID spec, `check:test-catalog`, hygiene, licensing, `check:module-cycles --ticket`, secret gate | Required after adding files and commits |

- Test progress log needed: `Yes`

### Reality Checks

| Case ID | The Whole Sequence | Who Does It, And Why | Coincidences It Needs | What The Test Holds, Delays Or Scripts | Result | For `Drop` |
| --- | --- | --- | --- | --- | --- | --- |
| API-06 | The designer's journey: talk, change the model in Configure, talk on, switch in the chat, new conversation | The user; it is what he did and what the sentence suggests | 0 | Model replies scripted; result line 700 ms late (a real turn takes seconds) | Passed | |
| API-07, API-08 | On the phone: open a running application, Configure, change an agent's folder, then a setting, Save; the same screen in Chinese; the screen of an application whose model cannot run | A user setting up his application from the phone (AC-004 names these states) | 0 | Nothing held; scripted runtime | Passed | |
| API-10 | Chat on runtime A; Configure: runtime B and another folder, Save; next message; close AutoByteus and open it again; next message in the same conversation; a new conversation; switch the old one to B in its chat, as the sentence says, and send | The user: he wants another model (his own case), and quitting the app is daily | 0 | Replies scripted; the restart is a stop and start of the node process, as quitting does | Passed | |
| API-11 | A team conversation with one member at work; Configure: another model and folder for the team, Save; the second member gets its first message in that conversation; then a new team conversation | The user changes his team's model and goes on; a teammate starting later is how teams work | 0 | The application sends the second member its message (the chat's member address), not the coordinator's own hand-off | Passed | |

## Durable Coverage To Add

| Case ID | Planned Test Path | Why Durable Coverage Is Needed |
| --- | --- | --- |
| API-07 (MSP-86-1) | `autobyteus-web/tests/e2e/phone/mobile-applications-789-cases.mjs` | TESTING.md asks for a phone case; only the component spec covers the phone's sentence |

## Durable Coverage To Update

None.

## Durable Coverage To Remove

None.

## Desktop Application Validation Plan

- Desktop framework / shell: Electron
- Testing guideline used: `TESTING.md`, Test layers
- Web-equivalent behavior: all of it (two Vue templates and one catalog key)
- Shell-specific or lifecycle behavior: none changed
- Chosen validation approach: browser probes and the phone bundle; no desktop instance
- How the run avoids disturbing an already-running desktop application: it starts no desktop application; test nodes on free ports with owned data

## Live Environment And Fixture Plan

- Startup order: test node, web app, headless Chrome (each probe owns its own)
- Environment choices: `env -i`, scratch `HOME` and `TMPDIR`; Node 22; `LMSTUDIO_HOSTS` points at the stand-in only
- Evidence to capture: what the chat header shows, what each runtime was launched with (CLI arguments; the stand-in's requests), the node's run records, screenshots
- Owned processes and temporary state to clean up: the probes' node, web app, browser, stand-in server and temp roots

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up |
| --- | --- | --- | --- | --- |
| A real provider's reply (real Codex or Claude) | Which runtime, model and folder a conversation uses is decided by AutoByteus before any provider is asked; the change is a text | Negligible | No | None |
| Desktop instance | Renderer-only text | Negligible | No | None |

## Ambiguities Or Reroute Triggers

None at planning.

## Investigation Decision

- Proceed To API/E2E Execution: `Yes`
- Repository-Resident Durable Coverage Will Be Added / Updated / Removed: `Yes`
- Reroute Required Before Validation Execution: `No`
- Recommended Owner If Reroute Required: `N/A`
- Notes: `origin/personal` is at `1dd12584ed`, 94 commits past the base; none changes an application or localization file of the web app. Delivery integrates.
