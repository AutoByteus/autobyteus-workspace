# API/E2E Coverage Investigation: autobyteus-995

## Investigation Meta

- Requirements Doc: `requirements-doc.md` (SR-001 baseline, SR-003 current)
- Investigation Notes: `investigation-notes.md`
- Solution Revision Record: `solution-revision-record.md`
- Design Spec: `design-spec.md`
- Supplemental Task Artifacts: `evidence/prototype/desktop.png` (approved look)
- Design Review Report: `design-review-report.md`
- Architecture Review Revision Record: `architecture-review-revision-record.md` (ARCH-REV-002)
- Implementation Handoff: `implementation-handoff.md`
- Implementation Revision Record: `implementation-revision-record.md` (IR-001)
- Code Review Report: `code-review-report.md`
- Code Review Revision Record: `code-review-revision-record.md` (CRR-001)
- Delivery Revision Record / IDs: `N/A`
- API/E2E Revision Record: `api-e2e-revision-record.md`
- Current API/E2E Revision ID: `API-REV-001`
- Current Investigation Round: 1
- Trigger: `/code_reviewer`, source review pass CRR-001 (CR-001 `Low` open, two outdated comments)
- Prior Investigation Reviewed: none (first round)
- Latest Authoritative Investigation: this file

All ticket paths are in `tickets/in-progress/autobyteus-995-computer-viewer-component/`.

## Current Requirement And Design Basis

The application frontend SDK gets `@autobyteus/application-frontend-sdk/computer-viewer` with
`mountComputerViewer({ client, element, computerId })`: the computer's screen with the state line, Take over / Give
back, Maximize, the end messages and Try again. The viewer alone holds the mode. On a phone in AutoByteus, Take over,
Maximize and a tap open AutoByteus's own viewer. Computer Desk uses it and drops its own controls.
`showComputerScreen` is unchanged. Base `cd65def067`, code head `ee8048cb1a`, validated HEAD `86b79c181f`
(`git diff --name-only ee8048cb1a 86b79c181f` lists ticket documents only).

## Supported Scenarios And Real Usage

- Designer use cases covered: UC-001 to UC-009.
- Real-use scenarios added from the implemented behavior:
  - the user restores the viewer after Maximize, or narrows the window, and the picture fits its new place (UC-003,
    UC-001; API-09, API-10);
  - the user chooses another computer in Computer Desk while one is shown: the old viewer is removed and one stream
    remains (UC-008; API-10);
  - the user opens Studio's web version and takes the computer over (UC-002; API-12).
- Scenarios that fit no listed use case: `None`.
- Scenarios not tested (rejected upstream): browser full screen (`Technically Possible but Unsupported`); CAND-02 of
  the code review (Maximize during the first load of a code-splitting bundler: two coincidences).

## Changed Behavior Summary

| UC ID / Boundary | Status | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| UC-001 picture with state and buttons | New | AC-001, AC-009 | Prove in browser and on a real computer |
| UC-002 take over, type, Escape | New | AC-002 | Prove in browser and on a real computer in Studio |
| UC-003 Maximize / Restore | New | AC-004 | Prove, including inside Studio's real application frame |
| UC-004, UC-005 phone | New (viewer) / Changed (Maximize opens AutoByteus's viewer) | AC-005, AC-006 | Phone bundle cases and the Android app |
| UC-006 ends and Try again | New | AC-007 | Scripted ends, plus removal and the stream limit on a real node |
| UC-007 `giveBack` | New | AC-003 | Browser probe |
| UC-008 `dispose` | New | AC-008 | Browser probe; computer switch on a real node |
| UC-009 `showComputerScreen` | Refactored | AC-010, QR-001 | SDK tests, earlier-SDK page, public type surface |
| Computer Desk's own controls | Removed | AC-011 | Source check; cases rewritten by implementation |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | No | — | — | — | — |
| API / transport / contract | Yes | A new public SDK entry of a published package; internal renames | SDK tests, type tests, verify from a fresh clone | A removed or changed public name | Public type surface compared with the base |
| Frontend component / state | Yes | The viewer and screen session | SDK tests, viewer probe | — | — |
| Browser integration / user journey | Yes | Focus, keys, popover, layout, clipboard at focus | Viewer probe (Chromium, WebKit) with a scripted computer | A real computer's picture and input; rescaling after layout changes | Real node with real computers |
| Authentication / session / permissions | Yes | Clipboard permission in the application frame | None (headless refuses the read) | What the user sees in Studio | Desktop app and web Studio |
| Desktop renderer / web-equivalent UI | Yes | The viewer inside Studio's sandboxed application frame | CV-12 (same sandbox string) | The real host frame and layout | Isolated desktop app |
| Desktop shell / Electron-specific integration | No | No Electron change | — | — | — |
| Process / lifecycle | Yes | Streams opened and closed by the viewer | Viewer probe counts streams | The node's own stream admission | Real node |
| Persisted-data transition | No | Nothing stored | — | — | — |
| Worker / queue / distributed coordination | No | — | — | — | — |
| External integration | Yes | The phone's AutoByteus viewer through the host line | Phone cases in headless Chrome | Android WebView, touch, keyboard | Android emulator |

## Project Execution Discovery

- Assigned task worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-995-computer-viewer-component`
- Stack: pnpm monorepo, TypeScript; application SDK, Nuxt/Electron desktop, Fastify server, Android app; Node 22
- Testing guideline: `TESTING.md`; catalog `TEST-CATALOG.md`
- Conflicting, missing or unclear project instructions: none
- Changed build-input paths: the application SDK package (`autobyteus-application-frontend-sdk/**`, proven by IMP-02,
  the SDK workflow's `verify` job from a fresh clone, API-02) and `autobyteus-server-ts/tsconfig.tests.json`
  (`**/tsconfig*.json`). No release job compiles the latter or any frontend SDK source (the server image copies only
  the SDK's `package.json`; the desktop build compiles no SDK source); the typecheck gate on a fresh clone is API-08.
  `autobyteus-web/package.json` adds only a `test:*` line.
- Required secrets available: `N/A` (the applications' runtime is the scripted AGY CLI; no provider key)

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| `TESTING.md` | Project guideline | `env -i` for anything that starts a server; own emulator and ports; test-owned computers only, removed by exact name; isolated desktop for desktop journeys; one heavy run at a time |
| `TEST-CATALOG.md` | Groups | `app-pages`, `app-sdks`, `phone`, `others` |
| `autobyteus-server-ts/tests/e2e/computers/helpers/test-engine-host.mjs` | Test-owned container engine for computers | `--package <computer-engine> --dir --short-dir --share-rw … --remove`; stop with SIGTERM |
| Ticket autobyteus-986 `evidence/API-05-harness-journey-node-stack.e2e.test.ts.txt` | Temporary journey-node harness | Built server, signed test catalog, Computer Desk, scripted agent, control port |

| Component / Dependency | Working Directory | Start / Setup Command | Runtime / Resource Notes | Readiness Check | Stop / Cleanup Method |
| --- | --- | --- | --- | --- | --- |
| Test container engine | scratch | `node …/test-engine-host.mjs …` | Own VM; image pull on first use | Its printed env file | SIGTERM (`--remove`) |
| Journey node | worktree server | Temporary vitest file (copied from 986) | Built `dist/app.js`, loopback | `stack-info.json`, `stack.log` | `/quit` on the control port |
| Isolated desktop | worktree | `pnpm --silent isolated-app start --build` | Own data and ports | Reported instance | `isolated-app stop <id>` |
| Web Studio | worktree web | `pnpm -C autobyteus-web dev` pointed at the journey node | Loopback | Page loads | Stop the process |
| Android emulator | own AVD | `emulator -avd <mine> -port <mine> -no-window` | Headless | `sys.boot_completed` | `adb emu kill`, delete the AVD |

| Data / Fixture / Identity Need | Existing Project Mechanism Or Creation Method | Environment / Data-Safety Notes | Cleanup / Retention |
| --- | --- | --- | --- |
| Real computers | The application's agent (`create_computer` through the scripted CLI) on the test engine | Containers only on the test engine | Destroyed by the harness; engine removed |
| Page inside the computer | A local HTML file opened in the computer's browser; its state read from the page title | No outside network needed | Goes with the computer |
| Node pairing / access | Access code and pairing link written to mode-600 files | Never printed or committed | Deleted with the scratch folder |

## Persisted Data Transition Coverage Basis

Not applicable: nothing is stored.

## Independent Group Pick

Written from `TEST-CATALOG.md` and `git diff --name-only cd65def067 ee8048cb1a` before opening
`implementation-handoff.md` and `code-review-report.md`.

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `app-pages` | The SDK's computer viewer is new behavior that the group names (controls, keys, Maximize); `page-style.ts` also changes how the chat's ready-made look is added to a page | 3 (behavior replaced: Computer Desk's own Take over) |
| `app-sdks` | `autobyteus-application-frontend-sdk` sources, a new package export and tests; `applications/computer-desk` | 3 |
| `phone` | The SDK's hosted screen and AutoByteus-viewer client changed, and the 986 phone cases that drive Computer Desk were updated | 3 |
| `others` | Runs on every ticket | — |

Considered and not picked: `computers` (no file under the server's `computers`, `application-computers`,
`desktop-streams` or web computers code changes, and a search finds no server or `computers` test that imports the
SDK's screen modules; a real computer is still needed for the journeys below, which are realistic-system validation,
not this group's tests); `app-runtime` (the startup-provider edits are in the frontend SDK, tested in `app-sdks`; no
server host or orchestration code changes).

Union, after reading the Test Impact Plan:

| Group | In Which Pick | What API/E2E Does With It |
| --- | --- | --- |
| `app-pages` | Both | Reuses the implementation's probe and chat results; extends the viewer probe (API-09) |
| `app-sdks` | Both | Reuses IMP-02 and IMP-06; public type surface (API-07) |
| `phone` | Both | Reuses IMP-10; Android app (API-15) |
| `others` | Both | Reuses IMP-09 |

### Group Evaluation

Judged from the groups' files after the cases ran (`pnpm check:test-catalog`: 3759 test files in 80 groups, OK).

| Group | Tests This Ticket Adds, Changes Or Moves | Still Exactly One Feature? | Reason | Against The Plan |
| --- | --- | --- | --- | --- |
| `app-pages` | Adds `tests/e2e/app-pages/application-computer-viewer-probe.mjs` | Yes | Its seven probes all show how an application appears in its page or window; the added one is how the SDK's ready-made viewer behaves there, as the group's updated `Proves` line says. It drives a scripted computer, so it does not belong in `computers` | Same |
| `app-sdks` | Changes five SDK test files; renames `application-computer-viewer.test.mjs` to `host-computer-viewer.test.mjs` | Yes | All are the application SDK packages' own tests; the new name says what the file proves (the line to the host's viewer). The renamed file ran in IMP-02 after the rename | Same |
| `phone` | Changes `tests/e2e/phone/mobile-applications-986-cases.mjs` | Yes | Phone screens of an application's computers, run by the phone shell probe | Same |

No group needs correcting.

## Existing Durable Coverage Inventory

| Path / Test | Current Assertion Or Intent | Related AC / Design | Validity Decision | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| `autobyteus-web/tests/e2e/app-pages/application-computer-viewer-probe.mjs` (CV-01 to CV-16) | The viewer's states, keys, Maximize, ends, dispose, theme, phone host | AC-001 to AC-008, QR-002 | Needs Update | CV-05 and CV-13 measure right after Restore and after narrowing and never wait for the picture to fit; the recorded rects show a canvas wider than its stage | API-09: wait for the picture to fit after Restore and after narrowing |
| SDK `computer-screen-session`, `hosted-computer-screen`, `host-computer-viewer`, `application-startup` tests and the two type tests | Screen session, hosted screen, host line, startup names, public types | AC-001, AC-002, AC-005, AC-006, AC-010, QR-001 | Still Valid | IMP-02 | Reused |
| `autobyteus-web/tests/e2e/phone/mobile-applications-986-cases.mjs` (MSP-986-1 to -11) | Computer Desk on the phone bundle | AC-005, AC-006, AC-010 | Still Valid | IMP-10; diff read | Reused |
| `phone/fixtures/application-sdk-0.7.1/` | An application built on the earlier SDK | AC-010 | Still Valid | MSP-986-9 in IMP-10 | Reused |
| `applications/computer-desk/src/backend/index.test.ts` | Backend handlers | — | Still Valid | IMP-06 | Reused |
| `application-chat-message-box-probe.mjs` | Chat look and sizing | Shared style helper | Still Valid | IMP-08: same 6 cases red on the base (FU-004) | Reused |
| `others` architecture and script tests | Whole tree rules | — | Still Valid | IMP-09 (FU-002 red on the base) | Reused |

## Planned Cases

| Case ID | Use Case And Criteria | Reality Check | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- | --- |
| API-01 | Gates | No user sequence | Tree | Reused | IMP-01 | Same code |
| API-02 | QR-001, AC-010; fresh-start | No user sequence | SDK packages | Reused | IMP-02 | Fresh clone of the code head |
| API-03 | — | No user sequence | `others` | Reused | IMP-09 | Same code |
| API-04 | — | No user sequence | Typechecks | Reused | IMP-11 | Same code |
| API-05 | AC-011 | No user sequence | Sample applications | Reused | IMP-06 | Same code |
| API-06 | AC-005, AC-006, AC-010 | UC-004, UC-005, UC-009, as written | Phone bundle, real node | Reused | IMP-10 | Same code |
| API-07 | QR-001 | No user sequence | Published types | Temporary Probe | Build the SDK at base and head; compare every public entry's exported names and their types | A one-off comparison with the released surface; the type tests already guard the three kept-off methods |
| API-08 | Build input (`tsconfig.tests.json`) | No user sequence | Fresh clone | Temporary Probe | `git clone` of HEAD, `pnpm install --frozen-lockfile`, both typechecks | The guideline's proof for this build input |
| API-09 | AC-004, AC-009 | UC-003, as written | Browser | Durable | Viewer probe with the added waits, Chromium and WebKit | Gap in CV-05 and CV-13 |
| API-10 | AC-001, AC-002, AC-003, AC-004, AC-008, AC-009 | UC-001 to UC-003, UC-008, as written | Desktop app, real computer | Journey | Computer Desk in a node window: Show, Take over, type, Escape, Give back, Maximize, Restore, resize, switch computer | R-001 |
| API-11 | AC-002 (clipboard consequence) | UC-002, as written | Desktop app frame | Journey | Observe the clipboard permission state, console and dialogs at Take over | Requested by review; CAND-03 |
| API-12 | AC-002 | Passed | Web Studio in Chrome | Journey | Same application page from the web build: Take over, type; clipboard state and console | Requested by review |
| API-13 | AC-007 (removed) | UC-006, as written | Desktop app, real node | Journey | Remove the computer while watching, in control and in view | Real end |
| API-14 | AC-007 (too many screens) | UC-006, as written | Desktop app, real node | Journey | With four streams open, show the computer; then free one and Try again | Real node limit |
| API-15 | AC-005, AC-006, AC-007 | UC-004, UC-005, as written | Android app on an emulator, real computer | Journey | Take over, type, leave; Maximize, leave; tap the picture; remove while watching in AutoByteus's viewer | AC-005 names the emulator |
| API-16 | AC-011 | No user sequence | Source and guide | Temporary Probe | Read Computer Desk's page source and the builder's guide | Source criterion |
| API-17 | AC-005, AC-006; UC-005 then UC-004 (added during the run) | Passed | Android app on an emulator, real computer | Journey | Maximize; press Control in AutoByteus's viewer; type; leave; read the page and the open streams | The design's first risk: control taken there is not reported to the page |

- Test progress log needed: `Yes`

### Reality Checks

| Case ID | The Whole Sequence | Who Does It, And Why | Coincidences It Needs | What The Test Holds, Delays Or Scripts | Result | For `Drop` |
| --- | --- | --- | --- | --- | --- | --- |
| API-12 | A user runs Studio's web version, opens an application that shows a computer and takes it over | A developer or self-hosting user of the documented web build (`autobyteus-web/README.md`, "Web Version"), to work with the agent's computer | 0 | The agent that creates the computer is scripted; no timing is held | Passed | — |
| API-17 | On the phone the user presses Maximize to see the computer large, then presses Control in AutoByteus's viewer, types, and goes back to the application | A phone user who opened the large picture to look and then wants to type | 0 | The agent that creates the computer is scripted; no timing is held | Passed | — |

## Durable Coverage To Add

None.

## Durable Coverage To Update

| Case ID | Existing Path / Test | Required Update | Notes |
| --- | --- | --- | --- |
| API-09 | `application-computer-viewer-probe.mjs` CV-05, CV-13 | After Restore and after narrowing, wait until the picture fits its stage (`fills`) | Assertion only |

## Durable Coverage To Remove

None.

## Desktop Application Validation Plan

- Desktop framework: Electron with a Nuxt renderer.
- Instructions: `TESTING.md`, `docs/isolated-app-instances.md`.
- Web-equivalent behavior: the viewer in the application page.
- Shell-specific behavior: none changed; the clipboard permission in the frame is observed in the shell (API-11).
- Approach: isolated desktop built from the worktree, with a window on the test-owned journey node (which holds the
  Computer Engine), so the application page runs in Studio's real frame against a real computer.
- How it avoids the user's running application: own instance, data folder and ports.

## Live Environment And Fixture Plan

- Startup order: engine host → server build and Computer Desk build → journey node → desktop instance → add node with
  an access code → agent creates computers → journeys; then the Android app paired with the same node.
- Health checks: engine env file; `stack-info.json`; instance report; `sys.boot_completed`.
- Fixtures: a test page inside each computer with an autofocused field and a key counter, read from its title.
- Evidence: page and computer state as JSON, screenshots, node log lines for streams.
- Cleanup: computers, node, engine, desktop instance, emulator and AVD, build outputs this run made, scratch folders.

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up Or Escalation |
| --- | --- | --- | --- | --- |
| A physical phone and the iPhone app | No physical device; AC-005 names the Android emulator. The phone path of this change is a button press handled by the same page code in both apps (WebKit covered by the probe) | Low | No | None |

## Ambiguities Or Reroute Triggers

None.

## Investigation Decision

- Proceed To API/E2E Execution: `Yes`
- Repository-Resident Durable Coverage Will Be Added / Updated / Moved / Removed: `Yes` (one probe updated)
- Reroute Required Before Validation Execution: `No`
- Recommended Owner If Reroute Required: —
- Notes: —
