# API/E2E Coverage Investigation — chat-answer-images-1002

Paths are under `autobyteus-web/` unless they say otherwise.

## Investigation Meta

- Requirements Doc: `requirements-doc.md` (SR-003; round 1 used SR-001)
- Investigation Notes: `investigation-notes.md`
- Solution Revision Record: `solution-revision-record.md` (SR-001 to SR-003)
- Design Spec: `design-spec.md` (SR-003; round 1 used SR-002)
- Supplemental Task Artifacts: `evidence/reproduction-phone-cases.patch`, `evidence/prototype-source.patch` (reference only)
- Design Review Report: `N/A — not applicable`
- Architecture Review Revision Record: `N/A — not applicable`
- Implementation Handoff: `implementation-handoff.md`
- Implementation Revision Record: `implementation-revision-record.md` (IR-001, IR-002)
- Code Review Report / Revision Record: `code-review-report.md`, `CRR-001` (failure-origin review of round 1)
- Delivery Revision Record / IDs: `N/A`
- API/E2E Revision Record: `api-e2e-revision-record.md` (created with the first result)
- Current API/E2E Revision ID: `API-REV-002`
- Current Investigation Round: 2 (the round 2 plan is the last section; round 1 above it is history of the plan)
- Trigger: implementation's handoffs for direct API/E2E, rounds 1 and 2 (`task_size=Medium`, `architectural_risk=Low`)
- Prior Investigation Reviewed: none
- Latest Authoritative Investigation: this file

## Current Requirement And Design Basis

A picture that a conversation message names by an absolute path or `file://` shows on the phone, in the desktop app,
in a window that does not share the node's files and in a browser (REQ-001), read through
`GET /rest/node-files/content` with the phone's key in a header only (REQ-002), one after another per message
(REQ-003). The feed stays at its latest message when a picture arrives and does not move a reader who scrolled up
(REQ-004). A missing or refused picture shows icon and name (REQ-005). Nothing is read for another node's run
(REQ-006). Web, `data:`, `//host`, relative pictures, file previews and message media are unchanged (REQ-007).

Design (SR-002): the follow rule moves into `composables/workspace/useLatestEdgeFollow.ts` and, rule 3, follows on
**every change of the content's height** (a `ResizeObserver`), not only on the feed's component updates.

## Supported Scenarios And Real Usage

- Designer use cases covered: UC-001 to UC-007.
- Real-use scenarios added: a person at the latest message opens a collapsed section (API-06, API-09); a reader who
  scrolled up while pictures load above the reading position, on the iPhone's engine too (API-07); leaving a run while
  its pictures are read and coming back, and picture formats agents produce (API-08).
- Scenarios that fit no listed use case: opening a collapsed section at the latest message (existing behaviour that
  passes through the changed follow rule).
- Scenarios the designer rejected: raw HTML `<img>` in an answer (not tested).

## Changed Behavior Summary

| UC ID / Boundary | Status | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| UC-001 phone conversation pictures | `Changed` | INV-01 | Prove they show, in order, key in header |
| UC-002 window without the node's files | `Changed` | INV-02 | Prove on a real desktop window bound to another node |
| UC-003 desktop app, own node | `Refactored` | design | Prove the packaged app still shows them |
| UC-004 feed position | `Changed` | INV-04, INV-05 | Prove both halves of REQ-004, and that nothing else now moves the reader |
| UC-005 another node's run | `Changed` | INV-03 | No read, icon and name |
| UC-006 web/data/relative pictures | `Passing through` | design | Unit coverage |
| UC-007 previews and message media | `Passing through` | design | Unit coverage; probe neighbours |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | `No` | — | — | — | — |
| API / transport / contract | `No` | The existing node-file route gets a new caller | Server specs unchanged | What it serves to `<img>` for other formats | Live probe |
| Frontend component / state | `Yes` | renderer, resolver, map loader, follow rule | Vitest specs | Layout and scroll: happy-dom has none | Browser |
| Browser integration / user journey | `Yes` | pictures, scroll position | Phone probe (Chrome only) | WebKit scroll behaviour; other height changes | Browser (Chromium and WebKit) |
| Authentication / session / permissions | `Yes` | the window's credential on `<img>` requests | Phone probe; IMP-05 | A window bound to another node | Desktop journey |
| Desktop renderer / web-equivalent UI | `Yes` | same web code | as above | — | Desktop journey |
| Desktop shell / Electron-specific integration | `Yes` (existing credential attacher now used for pictures) | `electron/nodeAccess` unchanged | IMP-05 (embedded node) | Another node's origin | Desktop journey |
| Process / lifecycle | `Yes` (loader on leaving a screen) | map loader | unit spec | real navigation | Browser |
| Persisted-data transition | `No` | — | — | — | — |
| Worker / queue / distributed coordination | `No` | — | — | — | — |
| External integration | `No` | — | — | — | — |

## Project Execution Discovery

- Assigned task worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-1002-chat-answer-images`
- Project type: pnpm workspace; Nuxt web app (also the Electron desktop app and the phone page) and a Node server
- Testing guideline: `TESTING.md` (repository root); no closer guideline under `autobyteus-web/`
- Conflicting, missing, or unclear instructions: none met
- Changed build-input paths: `None` (web source, specs, one probe case module, docs, ticket files). No fresh-start
  build case.
- Required secrets: `N/A` (scripted agent and scripted model on loopback; no provider)

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| `TESTING.md` | layers, probes, isolation, load | phone bundle before the phone probe; `isolated-app`; a window on another node: `upsertNodeRegistry`, `connectNode`, `openNodeWindow`; `env -i`; one heavy run at a time |
| `TEST-CATALOG.md` | test groups | see the group pick |
| `docs/isolated-app-instances.md` | isolated desktop instance | `pnpm --silent isolated-app start --from-worktree`, `stop` |

| Component / Dependency | Working Directory | Start / Setup Command | Runtime / Resource Notes | Readiness Check | Stop / Cleanup Method |
| --- | --- | --- | --- | --- | --- |
| Built node from this worktree | `autobyteus-server-ts` | `node dist/app.js --host 127.0.0.1 --port <free> --data-dir <temp>` | server source unchanged; `dist` built 2026-12-29 08:20 | `GET /rest/health` | SIGTERM own child |
| Phone page (head) | `autobyteus-web` | `build:mobile-web` (08:50, at `d80ebea5e7`; no source change since) | served by the node at `/mobile` | page loads | — |
| Phone page (base `1b88350f44`) | scratch worktree | `build:mobile-web` | served to the browser by request interception | page loads | `git worktree remove` |
| Desktop app | worktree `electron-dist` (built at `52cd33cc08`; no app source change since) | `isolated-app start --from-worktree` | own data root and ports | `start` result | `isolated-app stop` |

| Data / Fixture / Identity Need | Existing Project Mechanism Or Creation Method | Environment / Data-Safety Notes | Cleanup / Retention |
| --- | --- | --- | --- |
| Agent answers with chosen Markdown | scripted AGY CLI (`ECHO_INPUT`), scripted OpenAI-compatible model on loopback | test-owned data roots only | removed with the temp root |
| Node credential | launch owner credential; phone pairing | never printed or stored in evidence | removed with the temp root |
| Pictures | generated in the temp root | no user data | removed |

## Persisted Data Transition Coverage Basis

`Not Affected`.

## Independent Group Pick

**Not independent in this round:** I read the implementation handoff, its Test Impact Plan included, together with the
requirements and design before writing this pick. The pick below rests on the catalog and on my own search
(`git grep` over all specs and probes for every changed owner), but I had seen the other pick.

| Group | Reason | Cross-cutting kind |
| --- | --- | --- |
| `conversation-view` | renderer, follow rule, the messages that show pictures | 3 (a follow rule replaced) |
| `user-files` | path decoding, resolver, object-URL loader | — |
| `phone` | the reported surface; the probe case module | — |
| `file-explorer` | `MarkdownPreviewer` renders through the changed `MarkdownRenderer` | — |
| `others` | every ticket | — |

Search hits outside these groups (specs that mount a changed component): `agent-runs`, `compaction`,
`person-profile`, `workspaces`, `teams`, `orgs`, `collaboration`, `run-history`, `context-files`.

| Group | In Which Pick | What API/E2E Does With It |
| --- | --- | --- |
| `conversation-view`, `user-files`, `phone`, `others` | `Both` | reuse IMP-03, IMP-06, IMP-07; own journeys |
| `agent-runs`, `workspaces` | `Implementation only` | reuse IMP-03, IMP-06 |
| `file-explorer` | `API/E2E only` | viewer specs reused (IMP-03); run the other search hits (API-01) |
| search-hit specs not in IMP-03 | `API/E2E only` | run them (API-01) |

### Group Evaluation

Filled after the cases ran, from each group's files and catalog entry. `pnpm check:test-catalog` passed on `50e2038980`
(3762 test files in 80 groups). The moved spec has a result since its move (IMP-06 at `fea35e67eb`, 8 tests).

| Group | Test Files Now | Your Answer | Reason | The Plan's Answer | Where They Differ |
| --- | --- | --- | --- | --- | --- |
| `conversation-view` | `useLatestEdgeFollow.spec.ts` added; `AgentConversationFeed.spec.ts`, `MarkdownRenderer.spec.ts` changed | Still one feature | All prove how a run's conversation renders and scrolls | Still one feature | None |
| `user-files` | `conversationImage.spec.ts` added; `useAuthorizedObjectUrl.spec.ts` changed; `AgentEventMonitor.remoteRunFiles.spec.ts` moved in | Still one feature | A node's file named by path: resolved, read and shown, or refused for another node's run | Still one feature | None |
| `agent-runs` | `AgentEventMonitor.remoteRunFiles.spec.ts` moved out | Still one feature | The moved spec was about opening files, not about a run's lifecycle | One file moved out | None |
| `phone` | `mobile-file-open-cases.mjs`: `MSP-1002-1..3` added | Still one feature | Cases of the phone probe for files | Still one feature; calls all three phone cases | `MSP-1002-2` is a desktop-sized window, not the phone. Kept: the module already holds such stand-ins (`MSP-37`, `MSP-90`) |

## Existing Durable Coverage Inventory

| Path / Test | Current Assertion Or Intent | Related | Validity Decision | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| `utils/eventMonitorFilePaths/__tests__/conversationImage.spec.ts` (new) | resolver's three answers | REQ-001, 006, 007 | `Still Valid` | read, IMP-03 | reuse |
| `composables/__tests__/conversation-view/useLatestEdgeFollow.spec.ts` (new) | follow rule | REQ-004 | `Still Valid` for what it asserts; says nothing about a section the person opens | read | API-06 |
| `composables/__tests__/user-files/useAuthorizedObjectUrl.spec.ts` | loader rules | REQ-003, 005 | `Still Valid` | IMP-03 | reuse |
| `components/conversation/segments/renderer/__tests__/MarkdownRenderer.spec.ts` | resolver choice, shown src, 404/403 | AC-005, 008, 010 | `Still Valid` | IMP-03 | reuse |
| `components/workspace/agent/__tests__/conversation-view/AgentConversationFeed.spec.ts` | feed scrolling | REQ-004 | `Still Valid` | IMP-03 | reuse |
| `components/workspace/agent/__tests__/user-files/AgentEventMonitor.remoteRunFiles.spec.ts` | the run view's file rule | REQ-006 | `Still Valid` | IMP-06 | reuse |
| `tests/e2e/phone/mobile-file-open-cases.mjs` `MSP-1002-1..3` | pictures on phone and a desktop window stand-in | AC-001, 002, 004–009 | `Still Valid`; its scrolled-up reader reads a row **above** the pictures, so it does not show that pictures loading above a reading position leave it in place | read | reuse IMP-07; API-07 |
| same module `MSP-28..30`, `MSP-89`; `MSP-685-1`, `MSP-688-1/2`, `MSP-44..46` | attachments, links, media, earlier pages | UC-004, 007 | `Still Valid` | IMP-02 | reuse |

## Planned Cases

| Case ID | Use Case And Criteria | Reality Check | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- | --- |
| API-01 | UC-006, 007 / AC-010 | `No user sequence` | web specs | `Existing Test` | `vitest run` on the search-hit specs IMP-03 did not include | they mount changed components |
| API-02 | AC-005, 008, 009, 010 | `No user sequence` | web specs | `Reused` | IMP-03, IMP-06 | app source unchanged since `346a6e9175` |
| API-03 | AC-011 | `No user sequence` | gates | `Existing Test` | IMP-04 reused; `pnpm check:module-cycles --ticket` and the server diff on HEAD | TESTING.md asks API/E2E for the cycle check |
| API-04 | UC-001, 002, 004, 005 / AC-001, 002, 004–009 | `UC-*, as written` | phone probe | `Reused` | IMP-02, IMP-07 | app source unchanged since the commits they ran on |
| API-05 | UC-003 / AC-003 | `UC-*, as written` | packaged desktop app, embedded node | `Reused` | IMP-05 | app built at `52cd33cc08`; no app source change since |
| API-06 | UC-004 (preserved behaviour) / REQ-004 | `Passed` | phone page, base and head | `Temporary Probe` | at the latest message, tap "Thinking" of the last answer; read where the tapped header stands | the intended behaviour is not in the requirements; a durable assertion waits for it |
| API-07 | UC-004 / AC-007, REQ-004 | `Passed` | phone page in Chromium and WebKit | `Temporary Probe` | scroll up in the last answer's text while the pictures above it arrive; read where the read line stands | the phone probe runs Chrome only |
| API-08 | UC-001 / REQ-001, REQ-003 | `Passed` | phone page | `Temporary Probe` | open a run with png, jpg, gif, webp and svg pictures, go back while they are read, open it again | one-off check of formats and leaving |
| API-09 | UC-002 / AC-002, 005, 008 | `UC-*, as written` | packaged desktop app, window on another node | `Journey` | add and open a test-owned node; a live and a reopened answer with pictures | the implementation used a browser stand-in |
| API-10 | UC-004 (preserved behaviour) | `Passed` | packaged desktop app | `Temporary Probe` | API-06 in the desktop window | the desktop has the same feed |

- Test progress log needed: `Yes`

### Reality Checks

| Case ID | The Whole Sequence | Who Does It, And Why | Coincidences It Needs | What The Test Holds, Delays Or Scripts | Result | For `Drop` |
| --- | --- | --- | --- | --- | --- | --- |
| API-06 | A conversation stands at its latest message (where it opens). The last answer has a "Thinking" section and a short reply. The person taps "Thinking". | Any user who wants to see how the agent got to its reply | none (0) | a scripted model writes the reasoning and the reply; nothing held | `Passed` | |
| API-07 | A person opens a run on the phone; the last answer has pictures at its top and text below; while pictures are still arriving they scroll up a little and read | Anyone reading the answer on a phone link | none (0): a few seconds of loading is the case REQ-003 names | each picture response is delayed 1.5 s (measured 1.7–1.8 s per 1.6 MB picture at 8 Mbit/s, IMP-02) | `Passed` | |
| API-08 | A person opens a run, goes back to the list while pictures are still arriving, and opens it again | Someone who opened the wrong run or had a quick look | none (0) | the same 1.5 s delay per picture | `Passed` | |
| API-10 | as API-06, in the desktop app | as API-06 | none (0) | as API-06 | `Passed` | |

## Durable Coverage To Add

None in this round. API-06 and API-07 failed and the intended behaviour is a design decision, so durable coverage waits
for the fix (`Next Round`): a `useLatestEdgeFollow` spec for a section the person opens at the latest message, and a case
for pictures loading **above** a reading position that also runs on an engine without scroll anchoring.

## Durable Coverage To Update

None.

## Durable Coverage To Remove

None.

## Desktop Application Validation Plan

- Desktop framework: Electron. Instructions: `TESTING.md`, `docs/isolated-app-instances.md`.
- Web-equivalent behaviour: rendering, loading, scrolling (API-06, 07, 08 on the phone bundle).
- Shell-specific behaviour: the main process attaches each node's credential to picture requests (IMP-05 for the
  embedded node; API-09 for another node).
- Approach: an isolated instance of the worktree's own build; a second, test-owned node from this worktree.
- The user's running AutoByteus is not used, stopped or restarted.

## Live Environment And Fixture Plan

- Start the node(s) with temp data roots and a temp HOME under `env -i`; create agents, runs and messages through
  GraphQL and the run socket; pair the phone through `pairing-sessions`.
- Evidence: request lists (path and status only), DOM geometry read in the page, screenshots.
- Cleanup: stop own children and instance, remove temp roots and the scratch base worktree.

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up |
| --- | --- | --- | --- | --- |
| A node on another computer (the second node ran on loopback) | one machine | low: the picture rule does not read the window's file-sharing flag, and every read in API-09 went to the node's route | `No` | — |
| Safari / iOS 27 scroll anchoring | no such engine here | unknown: WebKit states it adds anchoring in Safari 27 | `No` | — |
| A real iPhone or Android phone, the phone apps | no device for this round; Chromium and WebKit with a phone's viewport stand in | low–medium: engine versions differ | `Yes` (his phone) | name in the result |

## Ambiguities Or Reroute Triggers

| Issue | Classification | Evidence | Recommended Owner |
| --- | --- | --- | --- |
| A section the person opens at the latest message leaves the screen (API-06 phone, API-10 desktop; the base phone page keeps it in place) | `Design Impact` | design follow rule 3 follows on every height change; the requirements do not ask for that | Solution Designer |
| A reader above the arriving pictures is moved on WebKit (API-07) | `Design Impact` | the follow rule has no part that holds a reading position; Chromium's scroll anchoring does it, WebKit 26.0 has none | Solution Designer |
| A message from an agent on another node, shown in a local run, would have its picture read from this node (read in code, not run; the same as file links in such a message) | follow-up, outside this ticket | `AgentEventMonitor.vue`: the rule is the view's run | Solution Designer (`follow-ups.md`) |

## Investigation Decision

- Proceed To API/E2E Execution: `Yes`
- Repository-Resident Durable Coverage Will Be Added / Updated / Moved / Removed: `No` this round (next round, with the fix)
- Reroute Required Before Validation Execution: `No`
- Notes: none

---

# Round 2 (SR-003, IR-002; after CRR-001)

Trigger: implementation's handoff for direct API/E2E on `f40b797d67` (source `9e53dc45b7`). `Medium` / `Low`, direct.
Prior result: `Fail`, 75% (API-REV-001). `origin/personal` moved to `2b3c5294be`; not merged into the branch (15 commits,
shared files are `docs/remote_access.md` and `docs/design-cases.md` only).

## What the revised basis asks (SR-003)

- New: UC-008 / REQ-008 / AC-012 (what a person opens stays where it is, "Thinking" and "Full message", also while its
  own pictures arrive), AC-013 (iOS finger drag and glide).
- Sharper: AC-006 (every frame; picture last in the feed; named twice), AC-007 (1 px, every frame, Chromium and WebKit,
  the line measured on the screen; a picture on the screen opens in place).
- Design: the base's follow rule again; a picture is loaded off the page, then `useKeepPlace` measures, puts it in and
  corrects `scrollTop` in one step; a picture above the reader, or at the latest message under a finger, waits for rest.

## Independent Group Pick (round 2)

Written before the implementation handoff was opened. From requirements, design, catalog, the diff and a search of the
tests for changed and removed names (no test or doc names the removed `useLatestEdgeFollow` any more).

| Group | Reason | Cross-cutting kind |
| --- | --- | --- |
| `conversation-view` | renderer, feed, place keeper, image loading and their specs; the feed spec back to the base's | 3 (the follow rule replaced back) |
| `user-files` | resolver, object-URL loader, the run view's file rule | - |
| `phone` | the reported surface; `mobile-file-open-cases.mjs` | - |
| `file-explorer` | `MarkdownPreviewer` uses the renderer: preview pictures now load off the page first | - |
| `agent-runs` | code map: `AgentEventMonitor` | - |
| `workspaces` | code map: `composables/workspace/useKeepPlace.ts` | - |
| `others` | every ticket | - |

## Planned Cases (round 2)

| Case ID | Use Case And Criteria | Reality Check | Boundary / Surface | Kind | Planned Command Or Steps |
| --- | --- | --- | --- | --- | --- |
| API-01 | UC-006, 007 / AC-010 | `No user sequence` | web specs of the picked groups and search hits | `Reused` if the recorded run covers them, else run | |
| API-03 | AC-011 | `No user sequence` | gates | `Existing Test` | server diff, module cycles, catalog check |
| API-04 | AC-001, 004, 008, 009 | `UC-*, as written` | phone probe | `Reused` if it holds | implementation's run |
| API-05 | AC-003 | `UC-*, as written` | packaged app, embedded node | `Reused` if it holds | implementation's run |
| API-06 (recheck) | UC-008 / AC-012 | `Passed` | phone page, Chromium and WebKit | `Temporary Probe` | "Thinking" at the latest message |
| API-07 (recheck) | UC-004 / AC-007 | `Passed` | phone page, Chromium and WebKit | `Temporary Probe` | reader below arriving pictures, every frame; also a picture on the screen |
| API-08 | UC-001 / REQ-003 | `Passed` | phone page | `Temporary Probe` | five formats; leave and return (renderer changed) |
| API-09 | UC-002 / AC-002, 005, 008 | `UC-*, as written` | desktop window on another node | `Journey` | as round 1 |
| API-10 (recheck) | UC-008 / AC-012 | `Passed` | packaged desktop app | `Temporary Probe` | "Thinking", also with pictures inside |
| API-11 | UC-008 / AC-012 | `UC-*, as written` | phone page, both engines | `Temporary Probe` | open "Thinking", scroll down in it while its pictures above arrive |
| API-12 | UC-008 / AC-012 | `UC-*, as written` | phone page, both engines | `Temporary Probe` | "Full message" opens in place, with a picture in it |
| API-13 | UC-004 / AC-013 | `UC-*, as written` | iOS simulator | judge the implementation's run; run my own if it does not hold | drag and fling while pictures above arrive |
| API-14 | UC-007 / AC-010 | `UC-*, as written` | file preview, phone | `Temporary Probe` | a Markdown file with relative pictures |
| API-15 | UC-004 / AC-006 | `UC-*, as written` | phone page, both engines | `Temporary Probe` | pictures last in the answer, one named twice; every frame |
| API-16 | UC-004 / REQ-003, AC-006 | `Passed` | phone page, Chromium with real touch events; iOS if available | `Temporary Probe` | touch the text while it is being written, lift; then a picture arrives |

### Reality Checks (round 2, new cases)

| Case ID | The Whole Sequence | Who Does It, And Why | Coincidences It Needs | What The Test Holds, Delays Or Scripts | Result |
| --- | --- | --- | --- | --- | --- |
| API-16 | The agent is writing an answer that names pictures. The person, at the latest message on the phone, puts a finger on the text being written and lifts it (a tap, or the start of a drag). A picture arrives afterwards. | Anyone who touches the screen while reading a live answer | The finger is down while the touched text is redrawn: text is redrawn with every streamed piece, many times a second (1: expected, not luck) | scripted model writes in pieces about 100 ms apart; a touch of a few hundred ms; nothing held | `Passed` |

## Durable Coverage Plan (round 2)

Judge the ticket's new specs and phone cases first; add only what a failure or a gap asks for.

### After reading the implementation handoff and evidence

- The handoff's group pick equals mine (7 groups). Its `phone` reason matches; no group is in only one pick. It names no
  cross-cutting kind for `conversation-view`; mine names kind 3. No test follows from that difference (the feed spec is
  the base's and passed).
- Source is unchanged since `9e53dc45b7`; its runs were on `6c59e01de6`. Reused, after reading each file's header and
  lines:
  - API-02 = IMP-14 (1773 web specs), API-03 = IMP-15 (gates), API-04 = IMP-13 (phone probe), API-05 = IMP-12 (packaged
    app, AC-003, AC-012 on the desktop with pictures in "Thinking").
  - API-11 = IMP-09 (`openedThinking`), API-12 = IMP-10 (`fullMessageAtLatest`), API-15 = IMP-09
    (`picturesLastAtLatest`) and IMP-10 (`namedTwiceAtLatest`).
  - API-13 = IMP-11 (iOS 26.1): holds up. Its control (`spacer`, content corrected at once under the finger) jumps 253
    and 275 px, so its 0.0 px is a measurement that can fail.
- Run by me: API-01 (the 7 specs naming a changed owner that IMP-14 did not run), API-06, API-07 (with every frame
  sampled), API-08, API-09, API-10, API-14, API-16, and the new API-17.

| Case ID | Use Case And Criteria | Reality Check | Boundary / Surface | Kind | Planned Command Or Steps |
| --- | --- | --- | --- | --- | --- |
| API-17 | UC-004 / AC-007 | `UC-*, as written` | phone page, both engines | `Temporary Probe` | a long run whose older messages hold pictures; scroll to the top so the earlier page loads; read a line while its pictures arrive |

Existing durable tests of this round: `useKeepPlace.spec.ts`, `useLoadedImages.spec.ts`, the renderer's new tests and
the restored feed spec are `Still Valid`; `useLatestEdgeFollow.spec.ts` was rightly removed with its owner;
`MSP-1002-*` are `Still Valid` with the stated limit (Chrome holds a reader's line by itself).

## Run notes (round 2)

Results are in the execution report's Cases. Two changes to the plan:

- API-16 reproduced in Chromium, so it got a real-touch run on an iOS 26.1 simulator (adapted from the IMP-11 harness:
  `evidence/API-16-ios-touch/`). Its reality check holds as written; a quick tap shorter than the gap between two
  pieces was heard.
- API-14 was extended with a base comparison by reading: the base loader also read one picture after another.

## Durable coverage for the next round

- Add, with the fix: a feed spec for API-16 — `touchstart` on a node inside the feed, remove that node, dispatch
  `touchend` on it, then a picture at the latest message is put in. By the DOM rules an event on a removed node does not
  reach its former ancestors, so the spec should fail today (not tried).
- Group Evaluation (round 2): `Next Round`. It is due before a `Pass`; this round fails and the fix may change the
  tests.

## Investigation Decision (round 2)

No durable test is added, changed or removed by API/E2E in this round. The result and its classification are in the
execution report.

---

# Round 3 (SR-004, IR-003; after CRR-002)

Trigger: implementation's handoff for direct API/E2E on `311457ade6` (app source `3f842d9a52`). `Medium` / `Low`, direct.
Prior result: `Fail`, 79% (API-REV-002, API-16).

## What the revised basis asks (SR-004)

- AC-014 (new): a touch on the text being written, rest or swipe, lifted; then a picture arrives: at the latest message
  it shows as soon as it has arrived, above a reader who swiped up once the page is still. The same on `touchcancel`.
- REQ-003 made precise: lifting the finger ends the wait, also when the text under it was written anew.
- Design: the feed hears `touchend` / `touchcancel` at `event.target`. AC-001 to AC-013 stay valid; AC-006, 007, 013
  need one iOS drag round.
- Source change since round 2: `AgentConversationFeed.vue` only, plus a new spec.

## Independent Group Pick (round 3)

Written before the round 3 handoff and its evidence were opened.

| Group | Reason | Cross-cutting kind |
| --- | --- | --- |
| `conversation-view` | the feed, its spec and the new touch-end spec | - |
| `phone` | the surface with a finger | - |
| `agent-runs` | `AgentEventMonitor` hosts the feed; its spec mounts it (search hit) | - |
| `others` | every ticket | - |

## Planned Cases (round 3)

| Case ID | Use Case And Criteria | Reality Check | Boundary / Surface | Kind | Planned Command Or Steps |
| --- | --- | --- | --- | --- | --- |
| API-01 | UC-001, 004 | `No user sequence` | web specs that mount the feed | `Reused` if a recorded run covers them | |
| API-20 | AC-014 | `No user sequence` | the new spec against the round 2 feed | `Temporary Probe` | it must fail there and pass now |
| API-06 (rerun) | UC-008 / AC-012 | `Passed` (round 2) | phone page | `Temporary Probe` | a tap goes through the changed handlers; half a minute |
| API-16 (recheck) | UC-001, 004 / AC-014 | `Passed` | phone page, Chromium and iOS 26.1, real touches | `Temporary Probe` | rest and swipe on text being written: at the latest message (picture read held until the answer has ended) and with the picture above a reader who swiped up; `touchCancel` in Chromium |
| API-18 | AC-014 | `No user sequence` (a count) | iOS simulator | `Temporary Probe` | many swipes on text being written, one picture released after each: how many are not put in |
| API-13 | UC-004 / AC-006, 007, 013 | `UC-*, as written` | iOS simulator, real drag | `Temporary Probe` | drag while pictures above arrive (with the control), and at the latest message |

In every API-16 round the probe records whether the feed itself heard the lift. When it did not, the round met the
condition that failed in round 2. The probe keeps no reference to the touched element (it would mask the iOS case where a
replaced element is collected).

### After reading the round 3 handoff and evidence

- Reused, each file opened: API-20 = IMP-17 (the new spec fails 4 of 6 with the change taken out, passes with it);
  API-18 = IMP-22 (120 swipes on the iOS simulator, none lost on `3f842d9a52`; 9 of 120 when the element is not held);
  API-01 = IMP-18 (704 tests) plus a run of the specs outside its folders; API-03 = IMP-19; the phone-probe cases of
  API-04 = IMP-24; the fling of API-13 = IMP-23.
- Round 2 results kept: since `f40b797d67` only `AgentConversationFeed.vue` (the end of a touch), its new spec and one
  line of `docs/design-cases.md` changed (`git diff --stat`). API-02, 05, 07 to 12, 14, 15 and 17 send no touch.
- Group pick: the handoff's pick is for the whole ticket (`conversation-view`, `user-files`, `agent-runs`, `workspaces`,
  `file-explorer`, `phone`, `others`). Mine is for this round's change and is inside it. No finding.
- Existing tests: `AgentConversationFeed.touchEnd.spec.ts` and `AgentConversationFeed.spec.ts` `Still Valid`.
- Not guarded by any spec: that the feed **holds** the touched element (the iOS case). happy-dom delivers an event to a
  removed node whether or not anything holds it. A comment at `touchedElement` says why it is held.

### Group Evaluation (round 3, for the whole ticket)

`pnpm check:test-catalog` on `311457ade6`: 3764 test files in 80 groups, OK. Files from `pnpm test-catalog:files`. The
moved spec has a result since its move (IMP-18).

| Group | Test Files Now | Your Answer | Reason | The Plan's Answer | Where They Differ |
| --- | --- | --- | --- | --- | --- |
| `conversation-view` | 56; `useKeepPlace`, `useLoadedImages`, `AgentConversationFeed.touchEnd` specs added, `MarkdownRenderer.spec.ts` changed | Still one feature | All prove how a run's conversation renders and scrolls; a lifted finger releasing a waiting picture is part of that | Still one feature | None |
| `user-files` | 39; `conversationImage.spec.ts` added, `useAuthorizedObjectUrl.spec.ts` changed, `remoteRunFiles` moved in | Still one feature | A node's file named by its path | Still one feature | None |
| `agent-runs` | 128; `remoteRunFiles` moved out | Still one feature | What left was about opening files | One file moved out | None (the plan names the move, not a second feature) |
| `phone` | 108; `MSP-1002-1..3` in `mobile-file-open-cases.mjs` | Still one feature | Cases of the phone probe for files; `MSP-1002-2` is a desktop-sized stand-in, as `MSP-37` and `MSP-90` are | Still one feature | None |

## Investigation Decision (round 3)

No durable test is added, changed or removed by API/E2E. All planned cases ran or reuse a recorded result. The result is
in the execution report.
