# Code Review Report: autobyteus-995

`sdk/` = `autobyteus-application-frontend-sdk/`, `web/` = `autobyteus-web/`, `desk/` = `applications/computer-desk/`.

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: `requirements-doc.md` (SR-001)
- Investigation Notes Reviewed As Context: `investigation-notes.md`, through the design's references to it
- Solution Revision Record Reviewed As Context: `solution-revision-record.md`
- Design Spec Reviewed As Context: `design-spec.md` (SR-003)
- Supplemental Task Artifacts Reviewed As Context: `evidence/prototype/desktop.png` (approved look)
- Relevant Solution Revision IDs: `SR-001`, `SR-002`, `SR-003`
- Design Review Report Reviewed As Context: `design-review-report.md`
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md`
- Relevant Architecture Review Revision IDs: `ARCH-REV-002`
- Implementation Handoff Reviewed As Context: `implementation-handoff.md`
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md`
- Relevant Implementation Revision IDs: `IR-001`
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-001`
- Current Review Round: 1
- Review Scope: `Full Review`
- Review Scope Evidence (round >1): `N/A`
- Trigger: `/implementation_engineer`, IR-001 ready for source review
- Prior Review Round Reviewed: `N/A`
- Latest Authoritative Round: 1
- Failure-origin, API/E2E and delivery fields: `N/A`

## Routing Classification Review

- Task size: `Medium`
- Architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: confirmed; a new public entry of a published npm package, with no stored data, server or security change

## Review Scope

- Changed implementation and behavior reviewed: `cd65def067..ee8048cb1a` (4 commits; `origin/personal` is still `cd65def067`)
- Files / areas reviewed: every changed source file of `sdk/src` and `desk/src`, the changed SDK tests, the new viewer probe, the phone cases, `TEST-CATALOG.md`, `GLOSSARY.md`, the changed guides, `tsconfig.tests.json`, both `package.json`; noVNC's focus, clipboard and disconnect code, which the viewer relies on
- Explicit exclusions: no recorded check was run again; the results used are the implementer's IMP-01 to IMP-11 at `ee8048cb1a`. No real computer or phone was used

## Use Cases And Behavior Basis

- Approved requirements basis understood: one SDK part shows a computer with its state, buttons and messages, and alone knows who has control, on desktop and phone; the bare picture stays as it is
- Design spec's use cases and production paths verified against the implementation: UC-001 to UC-009, DS-001 to DS-007
- Design review report and round confirmed: round 2, `Pass`
- Behavior-basis status: `Confirmed`
- Changed or newly discovered behavior, if any: none
- Remaining material ambiguity, if any: none

| UC ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting Or Newly Discovered Supported Behavior Evidence |
| --- | --- | --- | --- |
| UC-001 | Confirmed | `computer-viewer.ts:149-178`: draws the bar, loads the screen by `import()`, opens it in view; "Connecting…" only after 600 ms (`:134-138`) | |
| UC-002 | Confirmed | `setMode` → the screen reports the mode → `mode` and drawing (`:171-175`); the picture gets the keyboard when it has arrived (`:165-170`), by `focus({ preventScroll: true })` | |
| UC-003 | Confirmed | `setLarge` (`:115-132`): manual popover, kept height; `holdFocus` (`:111-113`) on every way into "maximized and view"; Escape (`:188-193`) | |
| UC-004 | Confirmed | `hosted-computer-screen.ts:83-97`: control opens the host's viewer; its close shows the picture in view and tells the mode | |
| UC-005 | Confirmed | `openHostViewer` (`hosted-computer-screen.ts:153-157`) opens it in view and answers `false` when there is none; then the viewer fills the page | |
| UC-006 | Confirmed | `end` (`:140-147`): Maximize left first, text and Try again by reason; Try again starts a new screen in view | |
| UC-007 | Confirmed | `giveBack` asks only when the last reported mode is `control` | |
| UC-008 | Confirmed | `dispose` clears the timer, closes the screen and removes the root; `disposed` is checked after the load, so nothing opens late | |
| UC-009 | Confirmed | `computer-screen.ts:19-24`: the same function and type; the colour option is not passed on | |

## Supported Product Scenario And Reachability Gate

| Scenario ID | Related IDs | Kind | Actor | Goal Or Event | Entry Surface | Shape | Forward Path | Expected Outcome | Independent Evidence | Validity | Review Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SC-01 | UC-001 to UC-003, UC-006 | User | A user of an application on the desktop | Watch the agent's computer, sign in for it, give it back | The viewer's buttons | Normal | Button → screen → reported mode → drawing | As AC-001 to AC-004, AC-007 | Requirements, SR-001 | Supported Normal Scenario | Use |
| SC-02 | UC-004, UC-005 | User | The same user on the phone | Work in the computer on a small screen | Take over, Maximize, a tap on the picture | Normal | Hosted screen → AutoByteus's viewer → back in view | As AC-005, AC-006 | Requirements | Supported Normal Scenario | Use |
| SC-03 | UC-007 to UC-009 | Contract | An application's author | End the user's turn, remove the viewer, use the bare picture | The published SDK | Normal | `giveBack()`, `dispose()`, `showComputerScreen` | As AC-003, AC-008, AC-010 | Published contract | Supported Normal Scenario | Use |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation | Scenario / Contract | Reality Check | Path / Consequence | Evidence | Disposition | Scope | Reason / Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| CAND-01 | Two comments describe the code before the change | Engineering contract: cleanup (Principle 17) | A developer who follows the comment opens the wrong file; no coincidence needed | No behavior; a wrong pointer | `sdk/src/computer-screen-session.ts:77-78`, `sdk/src/application-client.ts:92` | Promote | This ticket | CR-001, `Low` |
| CAND-02 | Maximize while the screen's code still loads fills the application's page on a phone instead of opening AutoByteus's viewer | SC-02 | Needs an application whose bundler splits code (the devkit makes one file) and a tap within the first load. Two coincidences | The viewer is larger in the page; Restore brings it back, and the next Maximize is right | `computer-viewer.ts:181-184`; the design allows Maximized in every state but ended | Reject | — | No guard is worth adding |
| CAND-03 | noVNC reads the clipboard when the picture gets the keyboard, now at Take over instead of at the first click | SC-01 | Every Take over | The clipboard goes to the computer as the user types into it; the read is noVNC's and existed at the first click | `core/clipboard.js` `_handleFocus`; `ApplicationIframeHost.vue:6` allows only `clipboard-write` | Reject | — | A consequence of AC-002. What the user sees in a real Studio is a check for API/E2E |
| CAND-04 | The state texts are written again at every drawing, also when unchanged | SC-01 | A user with a screen reader | At most a repeated short announcement; not observed | `computer-viewer.ts:92-105` | Reject | — | No evidence of a problem and no requirement |

## Structural / Design Checks

| Check | Category | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness of each use case | 1 | Pass | Traced above, errors included; IMP-03, IMP-04 and IMP-10 confirm it | None |
| Approved supplemental artifacts matched | 1 | Pass | Pictures IMP-07 against `desktop.png`: same bar, texts, buttons, frame and panel; the accent is the application's (CV-14) | None |
| Data contract followed | 2 | Pass | Three options, two methods, seven custom properties, as designed; type tests keep the three internal methods and `background` off the published screen | None |
| Persisted-data transition | 2 | N/A | Nothing is stored | None |
| Reusable owned structures | 2 | Pass | `page-style.ts` is used by the chat and the viewer | None |
| Shared-structure tightness | 2 | Pass | `InlineComputerScreen` holds what a stream can do, `ComputerScreenForViewer` adds the host's viewer | None |
| Data-flow spine preserved | 3 | Pass | DS-001 to DS-007 run through the designed owners in order | None |
| Off-spine concerns | 3 | Pass | Style, focus and timer stay in the viewer; noVNC stays in `open-computer-screen.ts` | None |
| Design health assessment preserved | 4 | Pass | Computer Desk's own copy of the mode is gone | None |
| Ownership boundaries | 4 | Pass | The mode is copied only from the screen's report and reset for each new screen (`:140-151`, `:171-175`) | None |
| Existing capability reuse | 4 | Pass | The session, the hosted screen and the tap layer are reused | None |
| Repeated coordination | 4 | Pass | Tap and Maximize both reach `showHosted("view")` | None |
| Duplication | 4 | Pass | The end texts are separate from the web app's by design: those are localized | None |
| Empty indirection | 4 | Pass | `showComputerScreen` forwards, but is the published boundary and narrows the type | None |
| Authoritative Boundary Rule | 4 | Pass | Computer Desk uses only the viewer; the viewer uses only the screen and touches no noVNC element | None |
| Dependency graph | 5 | Pass | IMP-01, `pnpm check:module-cycles --ticket`, base `cd65def067`, candidate `ee8048cb1a`: `new reciprocal folder pairs: 0`, `result: no new reciprocal folder pair (exit 0)`. Imports read against the design's table: all planned; no screen file imports `computer-viewer/*`; noVNC only in `open-computer-screen.ts`. One type import of `@autobyteus/application-sdk-contracts` in the viewer is not in the table and is the package's normal lower dependency | None |
| Visible dependencies | 5 | Pass | Collaborators are passed in; the older `WeakMap` lookup is only used, and `null` is a supported state | None |
| Interface clarity | 6 | Pass | One subject, `computerId` explicit | None |
| Separation of concerns | 7 | Pass | One owner per file | None |
| File placement | 7 | Pass | `src/computer-viewer/` beside `src/agent-chat/` | None |
| Layout | 7 | Pass | Three small files for the part | None |
| Naming | 8 | Pass | `Host…` now marks the host's viewer, so "computer viewer" has one meaning; `GLOSSARY.md` says both | None |
| Patch-on-patch | 9 | Pass | The function's body moved to its own file; nothing is wrapped around it | None |
| Test scenarios and assertions | 11 | Pass | CV-01 to CV-16 observe the page, the keyboard and what reaches the computer; eight deliberate breaks were each caught (IMP-05) | None |
| Fixtures and structure | 11 | Pass | One stand-in computer that speaks the screen's protocol, one page script, one runner | None |
| No stale tests | 11 | Pass | The phone cases press the new buttons; the old names are gone from the tests | None |
| Tests changed outside the picked groups | 11 | Pass | None | None |
| Placement and names | 11 | Pass | The probe is in `web/tests/e2e/app-pages/`; the renamed SDK test follows its module | None |
| Catalog entries and check | 11 | Pass | `app-pages` Proves and Code lines updated; `check:test-catalog` OK, 3759 files in 80 groups (IMP-01) | None |
| Group evaluation | 11 | Pass | `app-pages`, `app-sdks`, `phone`: still one feature, borne out by their files; `others` has no changed test | None |
| API/E2E readiness | 11 | Pass | Runs from `pnpm install`; both browser engines | None |

## Source File Size And Structure Audit

| Source File | Lines Before | Lines After | `>500` Check | `>220` Delta Check | SoC / Ownership | Placement | Classification | Required Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `sdk/src/computer-viewer/computer-viewer.ts` | 0 | 198 | Pass | Pass | Pass | Pass | — | None |
| `sdk/src/computer-viewer/computer-viewer-styles.ts`, `index.ts` | 0 | 38, 7 | Pass | Pass | Pass | Pass | — | None |
| `sdk/src/open-computer-screen.ts`, `page-style.ts` | 0 | 61, 8 | Pass | Pass | Pass | Pass | — | None |
| `sdk/src/computer-screen.ts` | 60 | 22 | Pass | Pass | Pass | Pass | — | None |
| `sdk/src/computer-screen-session.ts` | 159 | 187 | Pass | Pass | Pass | Pass | — | None (CR-001 is a comment) |
| `sdk/src/hosted-computer-screen.ts` | 127 | 147 | Pass | Pass | Pass | Pass | — | None |
| `sdk/src/host-computer-viewer.ts` (renamed) | 83 | 83 | Pass | Pass | Pass | Pass | — | None |
| `sdk/src/agent-chat/agent-chat-styles.ts` | 238 | 233 | Pass | Pass | Pass | Pass | — | None |
| `sdk/src/application-startup/*` (four files, a rename), `novnc.d.ts` | 43, 116, 84, 136, 15 | 43, 116, 84, 136, 19 | Pass | Pass | Pass | Pass | — | None |
| `desk/src/frontend/app.ts`, `styles.css` | 231, 104 | 178, 95 | Pass | Pass | Pass | Pass | — | None |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms in changed scope | Pass | `showComputerScreen` is a published contract of its own (REQ-007), not a compatibility path |
| No legacy old-behavior retention in changed scope | Pass | Computer Desk's own controls, state and texts are removed |
| Dead code removed in the touched files and modules | Pass | No old name is left outside tickets; no unused rule found in Computer Desk's stylesheet |

## Dead / Obsolete / Legacy Items Requiring Removal

None.

## Docs-Impact Verdict

- Docs impact: `Yes`
- Why: a new public entry. The builder's guide, the SDK README, the glossary and the bridge contract are already updated
- Files or areas likely affected: `web/docs/applications.md:579` and `web/docs/remote_access.md:299` name Take over and a tap as what opens the phone's viewer; Maximize now does too. For delivery's docs sync

## Additional Material Premise Validation

`MP-001` of the design review: `Confirmed`, handled by `giveBack` (CV-15). New or reclassified premises: `None`.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Runtime Correctness And Behavioral Fidelity` | 10 | |
| 2 | `Data Contract And Data-Model Tightness` | 10 | |
| 3 | `Data-Flow Spine Clarity And Preservation` | 10 | |
| 4 | `Ownership Clarity And Boundary Encapsulation` | 10 | |
| 5 | `Dependency Graph And Direction` | 10 | |
| 6 | `API / Interface / Query / Command Clarity` | 10 | |
| 7 | `Separation Of Concerns And File Placement` | 10 | |
| 8 | `Naming Quality And Local Readability` | 10 | |
| 9 | `No Backward-Compatibility / No Legacy Retention` | 10 | |
| 10 | `Cleanup Completeness` | 9.5 | CR-001 |
| 11 | `Tests And API/E2E Readiness` | 10 | |

- Overall: `10.0` (109.5 of 110, rounded to one decimal)

## Findings

### CR-001 — two comments still describe the code before the change

- Severity: `Low`, category 10
- Contract and candidate: cleanup of what the change replaced (Principle 17), CAND-01
- Problem: both comments point a developer to the wrong place.
  - `sdk/src/computer-screen-session.ts:77-78`: "the `computer-screen` entry gives the real ones". The real noVNC and WebSocket now come from `open-computer-screen.ts`.
  - `sdk/src/application-client.ts:92`: the desktop stream's address is "for the `computer-screen` entry only". The computer viewer reads it too, through `open-computer-screen.ts`.
- Required action: name `open-computer-screen.ts` in the first, both entries in the second. It does not hold the ticket up: correct it with the next source change on this ticket, if there is one
- Classification and owner: `Local Fix`, Implementation Engineer

## Follow-ups

- Follow-ups this review added: None

## Classification

`N/A` (Pass)

## Recommended Recipient

- `/api_e2e_engineer`; `/implementation_engineer` for information

## Residual Risks

- R-001: a real computer and a real phone have not been tried. API/E2E.
- CAND-03: what Take over does with the clipboard in Studio (the desktop app, and Studio opened in a browser) has been seen only in a headless browser, which refuses the read. A standalone application has no computers, so it is not affected. API/E2E.
- FU-004 and FU-002: the chat's message box probe (6 of 97) and three checks of `others` fail on the base in the same way; they say nothing about this change.
- For delivery: the ticket's follow-ups name private applications, and this repository is public. The design spec asks to keep such names out of the documents; settle it before the ticket folder is published.

## Latest Authoritative Result

- Review Decision: `Pass` (CRR-001)
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall `10`; category 10 at `9.5` (CR-001)
- Failure Origin: `N/A`
- Recommended Recipient: `/api_e2e_engineer`
- Notes: passed with one `Low`, CR-001
