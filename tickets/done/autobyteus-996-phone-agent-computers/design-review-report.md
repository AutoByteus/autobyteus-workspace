# Design Review Report: autobyteus-996

## Review Round Meta

- Upstream Requirements Doc: `requirements-doc.md` (SR-002 approved by the user, 2026-12-29; SR-003 clarifies two details; unchanged in SR-004)
- Upstream Investigation Notes: `investigation-notes.md`
- Upstream Solution Revision Record: `solution-revision-record.md`
- Reviewed Design Spec: `design-spec.md`
- Supplemental Task Artifacts Reviewed: `evidence/phone-computers.png`, `evidence/design-walk/`
- Relevant Solution Revision IDs: `SR-001`, `SR-002`, `SR-003`, `SR-004`
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-002`
- Current Review Round: 2
- Trigger: SR-004, the revision after ARCH-REV-001
- Prior Review Round Reviewed: 1 (Fail, 9.5)
- Latest Authoritative Round: 2
- Current-State Evidence Basis: the code at `aae0b37b50` (`origin/personal` has not moved); the designer's prototype of SR-004 run again by the reviewer in a throwaway clone, with cases of the reviewer's own and the SDK's own tests (`evidence/architecture-review/walk-checks.txt`, round 2)

`web/` = `autobyteus-web/`, `srv/` = `autobyteus-server-ts/`, `sdk/` = `autobyteus-application-frontend-sdk/`.

## Routing Classification Review

- Task size: `Medium`; architectural risk: `High`
- Rationale reviewed: a paired phone's credential gets three more routes. Confirmed
- Independent Architecture Review required by the classification: `Yes`
- User approval of the design: `Not required`; it holds, the user decided which computers a phone reaches (DEC-001), the look and the release

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`
- Approved behavior understood: the phone's Computers does what the desktop's Computers tab does
- Existing behavior confirmed: the phone list and gate, the computer routes, `ComputerManager.list`, `desktopTarget` and `startKept`, `DesktopViewers`, `ComputersPanel`, the store, the phone's navigation and viewer, the card, the SDK's hosted screen
- Scope guardrail confirmed: Yes
- Every prospective blocking `Design Impact` finding is traceable: Yes
- Remaining material ambiguity: none
- Use cases missing from the design: none

| UC ID | Status | Alignment | Trigger And Evidence | Spines | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 | Changed | Pass | Pass | Pass | Confirmed | None |
| UC-002 | New | Pass | Pass | Pass | Confirmed | None |
| UC-003 | New on the phone | Pass | Pass | Pass | Confirmed | None |
| UC-004 | New on the phone | Pass | Pass | Pass | Confirmed | None |
| UC-005 | New for these computers | Pass | Pass | Pass | Confirmed | None |
| UC-006 | Changed | Pass | Pass | Pass | Confirmed | None |
| UC-007 | Passing through | Pass | Pass | Pass | Confirmed | None |
| UC-008 | Passing through | Pass | Pass | Pass | Confirmed | None |

### The three points of round 1

1. **The permission holds** (carried from ARCH-REV-001; SR-004 does not touch it). One owner (`phone-permissions.ts`), compared by method and registered route, so the other computer routes stay closed. An application page's pass is read only on its own page path (NAS-73). Removing the phone closes these sockets by client identity. `DesktopViewers.admit` counts them in "2 per phone". `startKept` finds only the user's computers.
2. **What Open does** is now decided from an answer asked for after he arrived.
3. **The SDK rule** now covers every way into the phone's viewer. Its one wrong case, a page that opened a computer still starting, is named, and Try again starts anew.

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose Clear? | Linked? | Complete? | Consistent? | Status Clear? | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `phone-computers.png` | Pass | Pass | Pass | Pass | Pass | None |
| `evidence/design-walk/` | Pass | Pass | Pass | Pass | Pass | None; a prototype, the spec wins over it |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment present | Pass | Feature, with the list rule named as the thing a second reader would copy | None |
| Root cause explicit and evidence-backed | Pass | `ComputersPanel.vue:119-140` | None |
| Refactor decision explicit | Pass | `useListedComputers`, and one event name | None |
| Supported by the design sections | Pass | Ownership map, file mapping, sequence | None |

## Data Contract Verdict

| Record / Message | Meaning, Writer, Reader? | Identity And Lifecycle? | Flows Walked? | Checked Against Reality? | Layers Follow It? | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| `ComputersView`, now also read by the phone | Pass | Pass | Pass | Pass | Pass | Pass |
| `answerAskedAt` in the store | Pass | Pass | Pass | Pass | Pass | Pass |
| Route query `computerId`, `nodeDesktop`, `full` | Pass | Pass | Pass | Pass | Pass | Pass |

`answerAskedAt` has one writer (the store, with every answer it takes, a list or an error) and one meaning: when the answer shown now was asked for. An answer asked for on an earlier visit does not count, however late it comes (run, R2).

## Persisted-Data Transition Verdict

`N/A`: nothing stored changes.

## Spine Inventory Verdict

| Spine ID | Scope | Readable | Narrative | Facade Vs Owner | Naming | One Owner, Call Order | Off-Spine | Attached | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-002 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-003 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-004 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-005 | Return-Event | Pass | Pass | N/A | Pass | Pass | Pass | Pass | Pass |
| DS-006 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |

## Boundary Encapsulation Verdict

| Boundary / Owner | Entry Clear? | Internals Stay Internal? | Bypass Controlled? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `managedComputersStore` | Pass | Pass | Pass | Pass | It says when its answer was asked for; the screen compares that with its own arrival |
| `useMobileNavigation` | Pass | Pass | Pass | Pass | Stays the only writer of the query |
| `computersClient` | Pass | Pass | Pass | Pass | Through the store only |
| `phone-permissions.ts` | Pass | Pass | Pass | Pass | |

## Existing Capability / Subsystem Reuse Verdict

| Need | Checked? | Decision Sound? | New Piece Justified? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Phone viewer, titles, remote run, phone branch in the card | Pass | Pass | N/A | Pass | `controlled.follow` does nothing without the desktop app, as stated |
| The list rule | Pass | Pass | Pass | Pass | `useListedComputers`: two readers, one rule |

## Ownership Overlap Verdict

| Item | Owners | Design's Verdict | Holds? | Problem |
| --- | --- | --- | --- | --- |
| Which computers a run shows, order, title | panel, phone list | `useListedComputers` | Pass | |
| Whether the shown list is new enough to decide | store, `MobileComputers`, panel | The fact has one owner, the store | Pass | |
| What a 4404 means | `desktopStreamClient.ts:90-94`, SDK | Separate | Pass | They ship apart |
| Phone routes | `phone-permissions.ts` | One | Pass | |

## Dependency Graph Verdict

Module graph: `scripts/module-cycles` (type-only imports included), base `aae0b37b50`. The planned files and imports, committed as stubs in a throwaway clone: **0 new pairs, exit 0** (carried from ARCH-REV-001: the base has not moved and SR-004 adds no edge between modules). The planned graph is explicit: `Pass`.

| Common Dependency Break | Added Or Extended? | Evidence | Cause And Move | Verdict |
| --- | --- | --- | --- | --- |
| A cycle between modules | No | Check above | | Pass |
| An edge back against a spine | No | `useListedComputers` imports no component | | Pass |
| A lower module depending on a feature | No | `components/conversation` already imports the phone navigation (`TurnFailureSegment.vue`) | | Pass |
| A boundary bypass | No | | | Pass |
| A hidden dependency | No | Navigation taken in setup, the existing shape | | Pass |
| An unused or missing edge | No | | | Pass |

## Interface Boundary Verdict

| Interface | Subject | Singular | Identity | Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| The three routes | Pass | Pass | Pass | Low | Pass |
| `openComputer(computerId)`, `openNodeDesktop({ replace })`, `toComputersList()` | Pass | Pass | Pass | Low | Pass |
| `stream-ended` with `DesktopStreamEnd` | Pass | Pass | Pass | Low | Pass |
| `useListedComputers({ includeKept })` | Pass | Pass | Pass | Low | Pass |

Empty indirection check: `Pass`

## Subsystem / Capability-Area Allocation Verdict

| Area | Allocation | Decision | Supports Owners | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Server security, phone screens, tools panel, SDK | Pass | Pass | Pass | Pass | |

## Reusable Owned Structures Verdict

| Structure | Evaluated | File Sound | Owner Clear | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| The list rule | Pass | Pass | Pass | Pass | |

## Shared Structure Tightness Verdict

| Structure | One Meaning | No Redundancy | No Overlap | Core Vs Variant | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `ComputersView` for both readers | Pass | Pass | Pass | Pass | Pass | Not giving the phone a second, shorter shape is right |

## File Responsibility Mapping Verdict

| File | Singular | Matches Owner | Re-Tightened | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| The mapped source files | Pass | Pass | Pass | Pass | |
| Documents and tests that state today's rule | Pass | Pass | N/A | Pass | One test is still missing (AR-004, Low) |

## Subsystem / Folder / File Placement Verdict

| Path | Clear | Folder Fits | Risk | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `web/composables/useListedComputers.ts`, `web/components/mobile/views/MobileComputers.vue` | Pass | Pass | Low | Pass | |

## Removal / Decommission Completeness Verdict

| Item | Named | Replacement | Scope Explicit | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| The rule in the panel, `refused`, `showDesktop`'s question, the card's exclusion | Pass | Pass | Pass | Pass | |

## Legacy / Backward-Compatibility Verdict

| Area | Wrapper Or Dual Path? | Clean Cut | Verdict | Notes |
| --- | --- | --- | --- | --- |
| Web, server, SDK | No | Pass | Pass | |

## Change / Refactor Safety Verdict

| Area | Realistic | Seams | Cleanup | Verdict |
| --- | --- | --- | --- | --- |
| Six steps, the phone's access proven first | Pass | Pass | Pass | Pass |

## Example Adequacy Verdict

| Topic | Needed | Clear | Avoided Shape | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Route query | Yes | Pass | N/A | Pass | |

## Design Walk Verdict

`Pass`

| Walk | Result |
| --- | --- |
| UC-001; Docker node, first look, ← | Pass, run (W1) |
| UC-001; page reopened at the node desktop's viewer, in full screen, or at the list; ← | Pass, run (W2, W2b, W2c) |
| UC-001; page reopened at a computer; ← twice | Pass, run (W2d) |
| UC-001; node with both: a second look after the agent made a computer; ← from a removed computer; the last computer goes while he looks | Pass, run (W3, W4, W4b) |
| UC-001; node that can't be asked, page hidden and back | Pass, run (W9, W10) |
| UC-001; an answer from the earlier visit arrives after he came back | Pass, run (R2) |
| UC-002; Control, full screen, Back, phone locked; too many viewers | Pass |
| UC-002; the computer stops while viewed in full screen from the list | Pass, run (W8), also with a Back that takes effect later, as a browser's (R3); see Residual Risks |
| UC-003; seen Stopped before, running now; stopped; unknown; removed; remote run | Pass, the first two run (W5, W7) |
| UC-004; four running; a temporary computer; a start that fails later | Pass; the last one as the tab does today (FU-002) |
| UC-005; phone removed, Phone Access off | Pass |
| UC-006; picture shown first, Take over or a tap, locked meanwhile; Take over before the first picture; a page that opens in control | Pass, run (S1 to S4) |
| UC-007; every other computer, folder and engine route | Pass |
| UC-008; the panel, an application's computer, the demo | Pass |

## Material Premise Validation

### `MP-001` — the phone's page starts on a viewer with no entry below it

- Related approved requirement or established contract: REQ-003, "as today"; autobyteus-426 REQ-003 (Android reopens the page it had)
- Relevant use case(s): UC-001
- Initiating basis kind: `System`
- Independent trigger: Android ends the app in the background, and the user comes back to it
- Support evidence: `OpenPageRestore.kt` saves the page's URL and `MainActivity.kt:140-144` opens it as a new page. The navigation has a rule for it (`useMobileNavigation.ts:92-108`) and tests ("← in Computers view full screen entered by a reload …")
- Forward path: the node desktop's viewer is open → he leaves to read a code elsewhere → Android ends the app → he returns → the page starts at `screen=desktop&nodeDesktop=1` → ←
- Reality check: leaving the app for a code or a password is what this ticket is about. One event
- Consequence: ← shows the same viewer again, every time
- Reachability: `Reachable`
- Review consequence: AR-001, resolved in SR-004

### `MP-002` — Computers is opened again after the list has changed

- Related approved requirement or established contract: UC-001, UC-003
- Relevant use case(s): UC-001, UC-003
- Initiating basis kind: `User`
- Independent trigger: he opens Computers, goes back to the conversation, and later opens it again or taps Open on the card
- Support evidence: both ways in are the approved ones
- Forward path: the store outlives the screen, and `status` is `loading` only until its first answer (`managedComputersStore.ts:40, 83-95`); the screen decides at once from the earlier list
- Reality check: looking, seeing nothing yet, and looking again when the agent says it is ready is the ordinary order
- Consequence: the wrong screen
- Reachability: `Reachable`
- Review consequence: AR-002, resolved in SR-004

### `MP-003` — the phone's viewer opens before a picture has arrived in the page

- Related approved requirement or established contract: REQ-007, AC-007
- Relevant use case(s): UC-006
- Initiating basis kind: `User` (Take over), `Contract` (a page that opens in control)
- Independent trigger: Take over is enabled as soon as the screen's code is loaded, before the picture (`computer-viewer.ts:97, 164`); `showComputerScreen({ mode: "control" })` opens the host's viewer directly (`hosted-computer-screen.ts:99`)
- Support evidence: both are published behavior of the SDK (995, 986)
- Forward path: Take over → the picture closes before it came → he works in AutoByteus's viewer → the agent removes the computer → he goes back → 4404
- Reality check: he comes to take over, and on a mobile network the picture takes a moment. One early tap
- Consequence: "This computer can't be shown", with Try again, for a computer he was just using
- Reachability: `Reachable`
- Review consequence: AR-003, resolved in SR-004

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Pass`. The High and the two Medium findings of round 1 are resolved in the design spec. One Low stays open, a test missing from a list; it does not change what is built and goes to implementation with this report.

## Findings

AR-001, AR-002 and AR-003 are resolved; the evidence is in `architecture-review-revision-record.md`, ARCH-REV-002.

### AR-004 — One test that states today's rule is still missing from the file mapping

- Type: `Design Impact`; severity `Low` (what is built does not change); category 9
- Protects: AC-005; the project's design rule 11
- Scope status: `Within Approved Scope`; changes approved behavior: `No`
- Resolved in SR-004: the documents, the tests named in round 1 and the probe guidance
- Remaining: `srv/tests/e2e/computers/computer-desktop-live.e2e.test.ts`, case DSK-04 (header lines 25-27, assertions at 378-380), expects a paired phone to be refused `GET /rest/computers` and the desktop stream with 403 `NODE_ROUTE_NOT_PERMITTED`. It is a live test, so a normal run does not show that it is out of date
- Required update: change the phone's part of DSK-04 to the new rule together with `node-route-permissions.test.ts`; the closes 4429 and 4404 in the same case stay
- Recipient: `/implementation_engineer`, as part of the implementation

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Use Cases And Behavior Basis` | 10 | |
| 2 | `Data Contract And Persisted Data` | 10 | |
| 3 | `Data-Flow Spines` | 10 | |
| 4 | `Boundary Encapsulation` | 10 | |
| 5 | `Ownership Overlap And Reuse` | 10 | |
| 6 | `Dependency Graph` | 10 | |
| 7 | `Interface Boundaries` | 10 | |
| 8 | `Shared Structures` | 10 | |
| 9 | `Owner-To-File Mapping` | 9.5 | AR-004 |
| 10 | `Removal And Legacy` | 10 | |
| 11 | `Design Walk` | 10 | |

- Overall: `10.0` (the average, 9.95; every category is at 9.5 or above)

## Classification

`N/A` (Pass)

## Recommended Recipient

`/implementation_engineer`, with AR-004; `/solution_designer` for information

## Residual Risks

- `toComputersList()` called a second time while its first step back is still under way steps back twice, and he lands on the run instead of the list (run, R3 and R4). The design has one rule that calls it, so this is no finding. An implementation can still call it from two places: from watching the list, and after a stream's end has asked the list again. `closeApplicationComputer()` in the same file already lets such calls share one walk (`closingComputer`); the same guard fits here. The repository's test router goes back at once and hides this; a delayed `go` shows it.
- R-001 (a shared folder opened on a computer's screen) is the user's decision DEC-001 and belongs in NAS-69, as planned.
- R-003: nobody has tried the routes with a phone's credential yet; step 1 proves it.
- FU-002: a Start that fails after the node accepted it goes back to Stopped without a word, as in the tab today.

## Latest Authoritative Result

- Review Decision: `Pass` (ARCH-REV-002)
- Material-Premise Gate: `Pass` (MP-001 to MP-003 reachable, all handled)
- Score: overall `10.0`; below `10`: Owner-To-File Mapping 9.5 (AR-004)
- Notes: run on the repository's own store, navigation and SDK module, with a stubbed node; nothing was run on a phone or a real node
