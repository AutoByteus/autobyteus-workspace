# Implementation handoff — autobyteus-830 (round 2)

## Upstream Artifact Package

- Route: Small / Low, direct implementation (`handoff-implementation-round2.md`). Architecture review not selected.
  Round 1 is released (`handoff-summary.md`); its handoff is in this file's history.
- Requirements: `requirements-doc.md` (SR-008). Investigation: `investigation-notes.md`. Solution record:
  `solution-revision-record.md` (SR-005..SR-008). Design: `design-spec.md` § "Round 2: No Own Top Row". Supplements:
  `evidence/solution/`.
- Design review report and architecture review revision record: `N/A — not applicable`.
- Rework trigger: the founder's round-2 request. The Proofline half changed while it was built: SR-005 remove the row,
  SR-006 keep it and move up, SR-007 leave Proofline alone, SR-008 keep the move-up. **SR-008 is what is built.** It
  replaces the SR-007 request to state that Proofline is not part of the change: it is.

## Current Implementation Summary

- Cycle: `Rework` (round 2). Record: `implementation-revision-record.md`.
- Current revision: `IR-003`. Solution: SR-005..SR-008. Architecture review, code review, API/E2E and delivery
  revisions for this round: `N/A`. Triggering finding IDs: `N/A`.

| Repository | Worktree (branch `codex/autobyteus-830-top-row`) | Commit |
| --- | --- | --- |
| Lead Radar | `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-830-lead-radar-top-row`, base `origin/main` @ `3725266` | `f7c4b15` (1.2.2) |
| Proofline | `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-830-proofline`, base `origin/main` @ `4d543c3` | `bed662f` (0.3.1) |
| AutoByteus (documents only) | `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-830-top-row`, base `origin/personal` @ `b8485fcf1b` | this folder |

- Lead Radar 1.2.2: no top row of its own; the page starts with "Find people who need your product". A lead or draft
  scrolled into view lands 16 px from the top (was 72).
- Proofline 0.3.1: the row stays, with less space above and below it; the headline starts higher. CSS only.
- No AutoByteus or SDK change. **Nothing is pushed, tagged or published.** The release waits for the founder's word
  (REQ-009, DEC-007).

## Routing Classification (Mandatory)

- `task_size`: **Small**. `architectural_risk`: **Low**. `Confirmed` (design-spec, round 2 "Basis And Classification").
- Evidence: page markup and styles in two apps. Lead Radar 9 files (+34/−52, mostly tests), Proofline 5 files (+12/−11).
  No contract, stored data, SDK or host change.
- Selected route: `Direct API/E2E`. Lightweight self-review: `Yes`. New design impact or escalation trigger: `None`.

## Reviewed Behavior Implementation Trace

| UC ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| UC-007 | Lead Radar starts with its own content on desktop, Full screen and phone | `src/frontend/index.html` (header removed), `styles.css` (its rules removed) | Hero at 0, nothing of Studio over the top edge, on all surfaces (IMP-15) |
| UC-008 | Proofline: tighter top row, headline higher; row, "How we measure" and "Back to the app" as before | `src/frontend/style.css` | Figures below (IMP-15) |
| UC-009 | A lead or draft scrolled into view has a small margin above it | `styles.css` `scroll-margin-top: 16px` | 16.2 px desktop and Android, 15.6 px phone |
| UC-001..006 | Round 1's chat button and panel unchanged | — | ui and phone e2e pass (IMP-12); the docked chat starts at the frame's top |

- Changes stayed within the Scope Guardrail: `Yes`.

Proofline, measured before → after at the same window size (CSS px):

| Surface | Row height | Headline top | Row shorter by | Headline higher by |
| --- | --- | --- | --- | --- |
| Desktop 1440×900 | 60.8 → 48.8 | 116.8 → 72.8 | 12 | 44 |
| Phone 390×844 and Android emulator | 52.8 → 44.8 | 108.8 → 56.8 | 8 | 52 |

The CSS values are exactly the design's. The design walk's totals differ (desktop "about 16 px shorter, 32 px higher",
phone "44 px higher"): the row's padding before was 16 px, not 18, and the headline also moves by what the row lost.

Beyond the design's change list, please note:

1. Lead Radar `styles.css`: `--agent-chat-top: 55px` is removed too. It only cleared the removed row; kept, the docked
   chat would start 55 px below the top.
2. Both READMEs' version lines, and the two e2e files' header comments.
3. The design says to drop "the two top-row tests" in `topbar-style.test.ts`; there was only one (round 1 removed the
   other). The search-box case moved to `tests/search-style.test.ts`.

## Key Files Or Areas

- Lead Radar: `src/frontend/{index.html,styles.css}`, `tests/search-style.test.ts`,
  `tests/e2e/lead-radar.{ui,phone}.e2e.test.ts`, `package.json`, `package-lock.json`, `README.md`.
- Proofline: `src/frontend/style.css`, `test/manifest.test.js`, `package.json`, `package-lock.json`, `README.md`.

## Important Assumptions

- AutoByteus server and web for the rendered checks were built at `0cb73348f5` (the ticket's base plus its documents).

## Known Risks

- On the phone, Lead Radar's name now shows nowhere: AutoByteus's bar says "Applications". This is the design
  (DEC-008, a suggestion to the founder, not done).
- **In Full screen too.** The design walk expects the name in "the host's strip" there, but since 749 Full screen has no
  host strip (`ApplicationFullModeHost.vue`; only a 3 s "Esc" note in the desktop app; see
  `IMP-15-desktop-fullscreen.png`). Beside the navigation, the name stays in the navigation. Worth telling the founder
  together with DEC-008.
- **Testing Proofline on macOS with a moved `HOME` puts keychain dialogs on the screen** (IMP-14, FU-006). Point
  `CHROME_BIN` at a wrapper that runs the Playwright Chromium with `--use-mock-keychain --password-store=basic`.
- Lead Radar's phone e2e is skipped without any failure when AutoByteus's mobile web bundle is not built.

## Task Design Health Assessment Implementation Check

- Posture: small look change. Root cause: `No Design Issue Found`. Refactor: `No Refactor Needed`.
- Implementation matched: `Yes`. Routed as Design Impact: `N/A`.

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms: `None`. Old behavior retained: `No`.
- Dead code in touched files removed: `Yes` (top-row and brand styles, `--agent-chat-top`, Proofline's overridden
  `.hero { padding-top: 24px }`, the top-row test). Found elsewhere: none.
- Shared structures tight: `Yes`. Design guidance reapplied: `Yes`. Deviations from a design principle: `None`.
- Size guardrail: `Yes`. Proofline `style.css` is 406 non-blank lines; this change adds one.

## Persisted Data Transition Check

- `Not Affected`: no stored data changes.

## Environment Or Dependency Notes

- No dependency added. The lockfiles change only the apps' own versions. SDK: Lead Radar `^0.4.2`, Proofline `^0.4.1`.
- Android emulator: run it `-read-only -no-window`; grant Chrome `POST_NOTIFICATIONS`, or its "notifications" sheet
  covers the page; quote the whole `--host-resolver-rules` value.
- Screenshots in Studio web: wait for the host page's animations too, or the app is caught while it fades in.

## Test Impact Plan

`N/A — no test catalog`. Investigation before code (2026-12-14). Search: Lead Radar
`topbar|brand|scroll-margin|sticky|\.pill`; Proofline `\.bar|logo|nav-view|back|header|scroll-margin|sticky`.

| Test Path Or Case | Decision | Behavior / AC | Reason |
| --- | --- | --- | --- |
| Lead Radar `tests/topbar-style.test.ts` | `Replace` / `Stale / Remove` | AC-008 | The row is gone; its search-box case moved to `search-style.test.ts` |
| Lead Radar ui and phone e2e | `Needs Update` | AC-008 | They read the top row and the 72 px margin |
| Lead Radar other unit tests | `Still Valid` | AC-005 | No behavior they cover changed |
| Lead Radar real-node, search-deletion and upgrade e2e | `Still Valid`, not selected | — | Backend and agents unchanged |
| Proofline `test/manifest.test.js` | `Needs Update` | — | Asserts the version |
| Proofline `test/page.test.js` and others | `Still Valid` | AC-009 | Markup and script unchanged |

- Selected to run: IMP-11..IMP-15.

## Checks Run

One heavy run at a time, at load averages of about 17–75 (quoted in the files). Files are in
`evidence/implementation/`.

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-11 | The steps of Lead Radar's `check.yml` in a fresh clone | `f7c4b15` | macOS arm64, published SDK 0.4.2 | Lead Radar 1.2.2 | REQ-007, AC-005 | `Pass` | `IMP-11-lead-radar-ci.log` | `254 passed \| 42 skipped`, `Package is valid`, `lead-radar-1.2.2.tar.gz: OK` |
| IMP-12 | Lead Radar ui and phone e2e | `f7c4b15` | isolated node, scripted model, Playwright Chromium | page, chat panel, phone | AC-005, AC-008 | `Pass` | `IMP-12-lead-radar-e2e.log` | `9 passed (9)`, `1 passed (1)`, `"leadTop":15.640625` |
| IMP-13 | Proofline `npm test`, secret check, build, validate | `bed662f` | macOS arm64, mock-keychain Chromium | Proofline 0.3.1 | AC-009 | `Pass` | `IMP-13-proofline-ci.log` | `# pass 118`, `# fail 0`, `# skipped 5` |
| IMP-14 | Proofline `npm test` without the mock keychain (first run) | `bed662f` | same, scratch `HOME` | `test/helpers/browser.js` (unchanged) | — | `Fail` (environment; passes in IMP-13) | `IMP-14-proofline-keychain.log` | `not ok 22`, `# fail 3` |
| IMP-15 | Screenshots with inspections: desktop, Full screen, phone, Android; Proofline 0.3.0 and 0.3.1 | `f7c4b15`; `bed662f` against `4d543c3` | isolated node; Chromium 145; Android 15 emulator | both apps as rendered | AC-008, AC-009 | `Pass` | `IMP-15-screenshots.log`, `IMP-15-screenshots.ts`, `IMP-15-*.png` | `page errors 0`, `PASS` |

- Base merged this round: `No`. Both apps' `origin/main` have not moved. AutoByteus `origin/personal` has moved on
  (other tickets); this ticket's round 2 adds documents only there.
- Not run: a real phone; iOS; Lead Radar's real-node, search-deletion and upgrade e2e; Proofline's release workflow
  steps (its 5 package tests need GNU tar) and a live search with a real key; hosted CI; anything that publishes.

## Frontend Rendered-Result Check

- Surfaces: both apps in Studio web beside the navigation (1440×900), Lead Radar also in Full screen, and AutoByteus's
  phone page in a 390×844 Chromium window and in Chrome on an Android 15 emulator.
- References: `design-spec.md` § "Round 2" and its design walk.
- Testing guideline: the projects' `TESTING.md`; isolated node with test doubles, a fake Nebius key for Proofline
  (nothing is called).
- States: Lead Radar start page, a search with results, a lead scrolled into view, docked chat (desktop); Proofline
  start page before and after, "How we measure" and back.
- Found and corrected: none in the apps. My first Android shots had Chrome's notification sheet over the page and one
  desktop "before" was caught mid fade-in; both were retaken.
- Not verified: a real device, iOS Safari.

## Downstream Coverage Hints / Suggested Scenarios

- AC-009: open Proofline's evaluation view and a running or saved dossier on a phone under the tighter row.
- Lead Radar: the jump from the chat's "Show" to a lead on a phone, and Full screen with the chat docked.

## API / E2E / Executable Coverage Investigation And Execution Still Required

Yes: AC-008 and AC-009 on real surfaces. The checks above are not sign-off. AC-010 is delivery's, after the founder's
word.
