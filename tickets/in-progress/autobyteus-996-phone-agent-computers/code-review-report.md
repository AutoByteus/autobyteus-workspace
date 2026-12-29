# Code Review Report: autobyteus-996

`server/` = `autobyteus-server-ts/`, `web/` = `autobyteus-web/`, `sdk/` = `autobyteus-application-frontend-sdk/`.

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: `requirements-doc.md`
- Investigation Notes Reviewed As Context: `investigation-notes.md`, through the design's references to it
- Solution Revision Record Reviewed As Context: `solution-revision-record.md`
- Design Spec Reviewed As Context: `design-spec.md` (SR-004)
- Supplemental Task Artifacts Reviewed As Context: `evidence/phone-computers.png` (approved look)
- Relevant Solution Revision IDs: `SR-004`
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
- Classification evidence or correction required: confirmed; a paired phone's credential gets three more routes

## Review Scope

- Changed implementation and behavior reviewed: `aae0b37b50..08f12bb57a` (3 commits), documents at `ba5fcb5d33`
- Files / areas reviewed: every changed source file, test, probe, fixture and guide
- Explicit exclusions: no recorded check was run again; the results used are the implementer's IMP-01 to IMP-14. No real computer, phone or Android emulator was used. `origin/personal` is 10 commits ahead (autobyteus-998) and not merged; its only file in common with this change is `GLOSSARY.md`

## Use Cases And Behavior Basis

- Approved requirements basis understood: the phone shows the computers agents create and the ones the user keeps, lets him watch, control and start them, and gets no other right over computers
- Design spec's use cases and production paths verified against the implementation: UC-001 to UC-008, DS-001 to DS-006
- Design review report and round confirmed: round 2, `Pass`; its open AR-004 (DSK-04) is done in the test, which needs Docker and has not run
- Behavior-basis status: `Confirmed`
- Changed or newly discovered behavior, if any: none
- Remaining material ambiguity, if any: none

| UC ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting Or Newly Discovered Supported Behavior Evidence |
| --- | --- | --- | --- |
| UC-001 | Confirmed | `MobileRunMenu` → `MobileComputers.vue`: the list shows after both first answers asked for since he arrived (`:76`, `:117-124`); straight to the node desktop only on arrival, once, in the list's place | |
| UC-002 | Confirmed | `openComputer` pushes the viewer (`useMobileNavigation.ts`); the node admits the stream in its one viewer count (`websocket/computer-desktop.ts:69`); ← closes it | |
| UC-003 | Confirmed | `ToolCallIndicator` → `openComputer` over the conversation. Not running → the list (`:99-101`); not listed or list error → the viewer says why (`:107`); hidden for a run on another node | |
| UC-004 | Confirmed | `MobileComputerRow` → `store.startComputer` → `POST …/start`; only for a kept, stopped computer; a refusal shows under the row | |
| UC-005 | Confirmed | The gate closes a phone's sockets when it is removed or Phone Access goes off; nothing new was needed. IMP-02 | |
| UC-006 | Confirmed | `hosted-computer-screen.ts`: `wasShown`, set by a picture or by the closing of AutoByteus's viewer, turns only `not-available` into `removed` | |
| UC-007 | Confirmed | `phone-permissions.ts` adds exactly three entries; the list is matched by method and registered route | |
| UC-008 | Confirmed | The list rule moved unchanged to `useListedComputers.ts`; `ComputersPanel` keeps `includeKept` for the desktop app only; an application's viewer checks the session on `not-allowed`, as before | |

## Supported Product Scenario And Reachability Gate

| Scenario ID | Related IDs | Kind | Actor | Goal Or Event | Entry Surface | Shape | Forward Path | Expected Outcome | Independent Evidence | Validity | Review Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SC-01 | UC-001 to UC-003 | User | The user on his phone | Sign in for an agent on its computer | ⋮ → Computers, or the card's **Open** | Normal | List or card → viewer → Control → ← | As AC-001 to AC-003 | Requirements | Supported Normal Scenario | Use |
| SC-02 | UC-004 | User | The same user | Go on with a computer he keeps | **Start** in the list | Normal | Start → Starting… → Running → tap | As AC-004 | Requirements | Supported Normal Scenario | Use |
| SC-03 | UC-005, UC-007 | Security | The owner | Remove a phone; keep the other actions his | Phone Access settings; any computer route | Normal | Gate → stream closed, next request refused | As AC-005, AC-006 | Requirements, NA-7, NA-11 | Supported Normal Scenario | Use |
| SC-04 | UC-006 | Contract | An application's page | Say why its computer is gone | The published SDK | Normal | Refusal after shown → `removed` | As AC-007 | Requirements | Supported Normal Scenario | Use |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation | Scenario / Contract | Reality Check | Path / Consequence | Evidence | Disposition | Scope | Reason / Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| CAND-01 | A comment in a file this ticket changes names the wrong place for the real noVNC and WebSocket | Engineering contract: cleanup (Principle 17) | A developer who follows it opens the wrong file | No behavior | `sdk/src/computer-screen-session.ts`, comment over `createComputerScreenSession`; open since autobyteus-995's CR-001 | Promote | This ticket | CR-001, `Low` |
| CAND-02 | The text of a refused Start is chosen in a third place (`MobileComputerRow`, `StoppedComputerTile`, Settings' `ComputerRow`) | Engineering contract: one owner | Matters when the notes change, which is FU-002 | Today one line over shared texts and the store's one note; the store decides everything else | `MobileComputerRow.vue:71-75` | Reject | FU-002 | No rule is duplicated. FU-002 has to touch all three, so its row now says to put the choice in one place |
| CAND-03 | `useMobileNavigation` imports `NODE_DESKTOP_TARGET` from `utils/desktopStreamClient`, which the design's table does not list | Design's Dependency Rules | — | A constant and its type from a lower, light module without noVNC | `useMobileNavigation.ts:3` | Reject | — | Right direction, no cycle (IMP-07) |
| CAND-04 | The computers list might tell a phone something secret | SC-03 | Every phone that opens Computers | None: names, states, folder names, node address; the access code has its own route, still the owner's | `computer-views.ts` `ComputerListItem` | Reject | — | Nothing secret in it |
| CAND-05 | The card's **Open** is about 27 px high on the phone, and beside it the card opens Activity | SC-01 | A tap that misses | Activity opens; one ← back | `IMP-09-MSP-996-2-card.png`; Approve and Deny on the same card have the same size | Reject | — | The card's own style, no size asked for. API/E2E can try it with a finger's size |

## Structural / Design Checks

| Check | Category | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness of each use case | 1 | Pass | Traced above, with old answers, errors, hidden page, reload and Back; IMP-02, IMP-04, IMP-09 confirm it; two mutations fail as they should (IMP-03, IMP-10) | None |
| Approved supplemental artifacts matched | 1 | Pass | The list, card and viewer pictures match `phone-computers.png`; the card says **Open**, as decided | None |
| Data contract followed | 2 | Pass | No contract changes; three permissions, one store fact (`answerAskedAt`) | None |
| Persisted-data transition | 2 | N/A | Nothing is stored | None |
| Reusable owned structures | 2 | Pass | `ListedComputer`, `NodeDesktopTarget` | None |
| Shared-structure tightness | 2 | Pass | The navigation's target is the narrow type: a computer or the node desktop | None |
| Data-flow spine preserved | 3 | Pass | DS-001 to DS-006 through the designed owners | None |
| Off-spine concerns | 3 | Pass | Polling stays in the store, history in the navigation | None |
| Design health assessment preserved | 4 | Pass | The list rule has one owner for both shells | None |
| Ownership boundaries | 4 | Pass | The route says what is open, the store what is true, the screen decides | None |
| Existing capability reuse | 4 | Pass | Viewer, store, gate and texts are reused | None |
| Repeated coordination | 4 | Pass | Both walks back share `sharedWalk` | None |
| Duplication | 4 | Pass | CAND-02 | None |
| Empty indirection | 4 | Pass | None added | None |
| Authoritative Boundary Rule | 4 | Pass | `MobileComputers` uses the store only, not `computersClient` | None |
| Dependency graph | 5 | Pass | IMP-07, `pnpm check:module-cycles --ticket`: `new reciprocal folder pairs: 0` (exit 0). Imports read against the design's table: the forbidden ones are absent, `MobileRunTargetView` → `useNodeDesktopAvailability` is removed; CAND-03 is the only one not listed | None |
| Visible dependencies | 5 | Pass | Router and remote run are taken in setup | None |
| Interface clarity | 6 | Pass | `stream-ended` carries why; each opener acts on it | None |
| Separation of concerns | 7 | Pass | Screen, row, list rule and navigation apart | None |
| File placement | 7 | Pass | As designed; the row file was allowed | None |
| Layout | 7 | Pass | Beside the viewer it opens | None |
| Naming | 8 | Pass | `showComputers`, `stream-ended`, `toComputersList` say what they are | None |
| Patch-on-patch | 9 | Pass | `refused` and `showDesktop` are replaced, not kept beside the new ones | None |
| Test scenarios and assertions | 11 | Pass | They observe what shows, the route, the requests and what reaches the screen | None |
| Fixtures and structure | 11 | Pass | The screen stand-in moved to one helper; the stand-in computers hook into a test-started server only | None |
| No stale tests | 11 | Pass | Tests of the old rule are changed; no old name left | None |
| Tests changed outside the picked groups | 11 | Pass | None; the two baseline fixes are in `others`, which is picked, and narrow what the checks read without weakening them | None |
| Placement and names | 11 | Pass | New files in their groups' folders | None |
| Catalog entries and check | 11 | Pass | `check:test-catalog` OK, 3762 files in 80 groups (IMP-07) | None |
| Group evaluation | 11 | Pass | `node-access` 28 → 29, `phone` 108 → 110; still one feature each | None |
| API/E2E readiness | 11 | Pass | Runs from the built server and phone bundle; what needs Docker is named | None |

## Source File Size And Structure Audit

Non-empty lines. No file is over 500 and none changed by more than 220.

| Source File | Lines Before | Lines After | `>500` Check | `>220` Delta Check | SoC / Ownership | Placement | Classification | Required Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `web/components/mobile/views/MobileComputers.vue`, `MobileComputerRow.vue` | 0 | 121, 72 | Pass | Pass | Pass | Pass | — | None |
| `web/composables/useListedComputers.ts` | 0 | 44 | Pass | Pass | Pass | Pass | — | None |
| `web/composables/mobile/useMobileNavigation.ts` | 205 | 254 | Pass | Pass | Pass | Pass | — | None |
| `web/stores/managedComputersStore.ts` | 253 | 259 | Pass | Pass | Pass | Pass | — | None |
| `web/components/workspace/tools/ComputersPanel.vue` | 178 | 150 | Pass | Pass | Pass | Pass | — | None |
| `web/components/mobile/views/MobileDesktopViewer.vue` | 290 | 291 | Pass | Pass | Pass | Pass | — | None |
| `web/components/mobile/MobilePairedShell.vue`, `applications/MobileApplicationHost.vue` | 274, 180 | 268, 182 | Pass | Pass | Pass | Pass | — | None |
| `web/components/mobile/runScreen/MobileRunMenu.vue`, `MobileRunTargetView.vue` | 63, 91 | 63, 89 | Pass | Pass | Pass | Pass | — | None |
| `web/components/conversation/ToolCallIndicator.vue` | 203 | 214 | Pass | Pass | Pass | Pass | — | None |
| `web/localization/messages/{en,zh-CN}/workspace.ts`, `web/demo/rest/index.ts` | 383, 382, 27 | 384, 383, 33 | Pass | Pass | Pass | Pass | — | None |
| `server/src/api/security/phone-permissions.ts` | 150 | 158 | Pass | Pass | Pass | Pass | — | None |
| `server/src/api/rest/computers.ts`, `websocket/computer-desktop.ts` (comments) | 47, 70 | 48, 70 | Pass | Pass | Pass | Pass | — | None |
| `sdk/src/hosted-computer-screen.ts`, `computer-screen-session.ts` | 147, 187 | 155, 191 | Pass | Pass | Pass | Pass | — | None (CR-001 is a comment) |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms in changed scope | Pass | None |
| No legacy old-behavior retention in changed scope | Pass | Going straight to the node desktop is approved behavior, not a leftover |
| Dead code removed in the touched files and modules | Pass | Searched for the old names, texts and rules outside tickets: none left |

## Dead / Obsolete / Legacy Items Requiring Removal

None.

## Docs-Impact Verdict

- Docs impact: `Yes`
- Why: a phone's rights and its Computers changed. The node access model (NA-7, NAS-68, 69, 77, 78), the phone and computers guides, the glossary, the builder's guide and design Case 92 are already updated and match the code
- Files or areas likely affected: none further found

## Additional Material Premise Validation

`MP-001`, `MP-002` and `MP-003` of the design review: `Confirmed`, handled as designed. New or reclassified premises: `None`.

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

### CR-001 — a comment names the wrong place for the real noVNC

- Severity: `Low`, category 10
- Contract and candidate: cleanup in the files a ticket touches (Principle 17), CAND-01
- Problem: `sdk/src/computer-screen-session.ts`, over `createComputerScreenSession`: "the `computer-screen` entry gives the real ones". Since autobyteus-995 `open-computer-screen.ts` gives them. It was CR-001 of that ticket too, left for the next change of the file, which is this one. Its second half is in a file this ticket does not touch: `sdk/src/application-client.ts:92` says "for the `computer-screen` entry only", but the computer viewer reads it as well
- Required action: name `open-computer-screen.ts` in the first; "for the two entries that show a computer" in the second. It does not hold the ticket up: correct it with the next source change, if there is one
- Classification and owner: `Local Fix`, Implementation Engineer

## Follow-ups

- Follow-ups this review added: None. FU-002's row got one sentence (CAND-02)

## Classification

`N/A` (Pass)

## Recommended Recipient

- `/api_e2e_engineer`; `/implementation_engineer` for information

## Residual Risks

- No real computer has been used: the list, Start and screens ran on stand-ins. The live test DSK-04 and the desktop's `computers-panel-probe` (CP-02, CP-05) changed and have not run, since both need Docker. API/E2E.
- Android's own Back button, and a page Android restores without its earlier entries: covered in the design and by specs, not seen on an emulator. API/E2E.
- Red before this ticket and unrelated to it: `test:native-input-history` (FU-003) and the demo crawl (FU-004). API/E2E should not count them against this change.
- `origin/personal` moved by autobyteus-998; the only common file is `GLOSSARY.md`. Delivery.

## Latest Authoritative Result

- Review Decision: `Pass` (CRR-001)
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall `10.0`; category 10 at `9.5` (CR-001)
- Failure Origin: `N/A`
- Recommended Recipient: `/api_e2e_engineer`
- Notes: passed with one `Low`, CR-001
