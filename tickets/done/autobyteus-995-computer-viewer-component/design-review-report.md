# Design Review Report: autobyteus-995

## Review Round Meta

- Upstream Requirements Doc: `requirements-doc.md` (SR-001 approved by the user, 2026-12-28)
- Upstream Investigation Notes: `investigation-notes.md`
- Upstream Solution Revision Record: `solution-revision-record.md`
- Reviewed Design Spec: `design-spec.md`
- Supplemental Task Artifacts Reviewed: `evidence/prototype/` (`desktop.png`, `computer-viewer.ts.txt`, `sdk-additions.patch`, `checks.txt`)
- Relevant Solution Revision IDs: `SR-001`, `SR-002`, `SR-003`
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-002`
- Current Review Round: 2
- Trigger: SR-003, the revision after ARCH-REV-001
- Prior Review Round Reviewed: 1 (Fail, 9.1)
- Latest Authoritative Round: 2
- Current-State Evidence Basis: the code at `cd65def067` (`origin/personal` has not moved), the revised prototype run again by the reviewer in Chromium and WebKit (`evidence/architecture-review/walk-checks.txt`)

`sdk/` = `autobyteus-application-frontend-sdk/`, `web/` = `autobyteus-web/`.

## Routing Classification Review

- Task size: `Medium`; architectural risk: `High`
- Rationale reviewed: a new public contract of a published npm package; no persistence, server, security or host change. Confirmed
- Independent Architecture Review required by the classification: `Yes`
- User approval of the design: `Not required`, with a reason that holds (the look and the release are approved)

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`
- Approved behavior understood: one part from the SDK shows a computer with its state, buttons and messages, and alone holds who has control, on desktop and phone
- Existing behavior confirmed: `showComputerScreen` and its two forms (`sdk/src/computer-screen.ts:28-63`), the session (`computer-screen-session.ts:67-173`), the hosted form (`hosted-computer-screen.ts:20-137`), the bridge, the phone's viewer, Computer Desk
- Scope guardrail confirmed: Yes
- Every prospective blocking `Design Impact` finding is traceable: Yes
- Remaining material ambiguity: none
- Use cases missing from the design: none. The forms are three, not two: no host line (standalone), a host line without a viewer, and with one; the design now traces all three
- Cited statements about existing code: opened; A-1 to A-6, A-8, A-9 and A-11 hold

| UC ID | Status | Alignment | Trigger And Evidence | Spines | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 | Changed | Pass | Pass | Pass | Confirmed | None |
| UC-002 | Changed | Pass | Pass | Pass | Confirmed | None |
| UC-003 | New | Pass | Pass | Pass | Confirmed | None |
| UC-004 | Changed | Pass | Pass | Pass | Confirmed | None |
| UC-005 | Changed | Pass | Pass | Pass | Confirmed | None |
| UC-006 | Changed | Pass | Pass | Pass | Confirmed | None |
| UC-007 | Changed | Pass | Pass | Pass | Confirmed | None |
| UC-008 | Changed | Pass | Pass | Pass | Confirmed | None |
| UC-009 | Passing through | Pass | Pass | Pass | Confirmed | None |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose Clear? | Linked? | Complete? | Consistent? | Status Clear? | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `desktop.png` | Pass | Pass | Pass | Pass | Pass | None |
| `computer-viewer.ts.txt`, `sdk-additions.patch` | Pass | Pass | Pass | Pass | Pass | None; the spec's names, types and files win over it, and it says so |
| `checks.txt` | Pass | Pass | Pass | Pass | Pass | None; it honestly lists what was not tried |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment present | Pass | Feature, with the boundary issue named | None |
| Root cause explicit and evidence-backed | Pass | Computer Desk keeps the mode (`app.ts:82, 90-95`) | None |
| Refactor decision explicit | Pass | The rename, and the function's body in its own file | None |
| Supported by the design sections | Pass | File mapping, sequence | None |

## Data Contract Verdict

| Record / Message | Meaning, Writer, Reader? | Identity And Lifecycle? | Flows Walked? | Checked Against Reality? | Layers Follow It? | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| `ComputerViewerOptions` | Pass | Pass | Pass | Pass | Pass | Pass |
| `ComputerViewerHandle.giveBack` | Pass | Pass | Pass | Pass | Pass | Pass |
| `ComputerViewerHandle.dispose` | Pass | Pass | Pass | Pass | Pass | Pass |
| Seven custom properties | Pass | Pass | Pass | Pass | Pass | Pass |
| `InlineComputerScreen`, `ComputerScreenForViewer`, `background`, the mode invariant | Pass | Pass | Pass | Pass | Pass | Pass |

Three inputs, two methods and no events is the right size: every field has a reader, and a contract can grow by optional fields. The names agree with the chat's (`mountAgentChat`, `client`, `dispose`).

## Persisted-Data Transition Verdict

`N/A`: nothing is stored.

## Spine Inventory Verdict

| Spine ID | Scope | Readable | Narrative | Facade Vs Owner | Naming | One Owner, Call Order | Off-Spine | Attached | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-002 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-003 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-004 | Return-Event | Pass | Pass | N/A | Pass | Pass | Pass | Pass | Pass |
| DS-005 | Return-Event | Pass | Pass | N/A | Pass | Pass | Pass | Pass | Pass |
| DS-006 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-007 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |

## Boundary Encapsulation Verdict

| Boundary / Owner | Entry Clear? | Internals Stay Internal? | Bypass Controlled? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `./computer-viewer` | Pass | Pass | Pass | Pass | |
| `showComputerScreen` / `openComputerScreen` | Pass | Pass | Pass | Pass | The three internal methods stay out of the published type |
| `openComputerScreen`, `ComputerScreenForViewer` | Pass | Pass | Pass | Pass | It now offers the colour around the picture (`background`); the viewer styles no noVNC element |

## Existing Capability / Subsystem Reuse Verdict

| Need | Checked? | Decision Sound? | New Piece Justified? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| A viewer with controls | Pass | Pass | Pass | Pass | `DesktopTile.vue` and `MobileDesktopViewer.vue` need Vue and the app's stores; an application's page is a frame of its own |
| Style once per page | Pass | Pass | Pass | Pass | Extracted from `agent-chat-styles.ts:252-261` |

## Ownership Overlap Verdict

| Item | Owners | Design's Verdict | Holds? | Problem |
| --- | --- | --- | --- | --- |
| Who has control | session `:73`, hosted `:36`, `app.ts:82`, viewer | The screen | Pass | |
| End texts | `app.ts:18-23`, viewer, `DesktopTile.vue` | Viewer; separate from the web app's | Pass | The web app's are localized; a new app language touches only one |
| The host's viewer in view | tap layer, Maximize | Hosted screen | Pass | Both reach `showHosted("view")` |
| The style element | chat, viewer | `page-style.ts` | Pass | |
| The colour around the picture | noVNC's default, the viewer | Whoever opens the screen | Pass | |

## Dependency Graph Verdict

Module graph: `scripts/module-cycles` (type-only imports included), base `cd65def067`. The SDK has one pair that import each other today (depth 1) and keeps it. The planned files and imports, committed as stubs in a throwaway clone: **0 new pairs, exit 0** (carried from ARCH-REV-001: the base has not moved and SR-003 adds no edge between modules).

The planned graph is explicit: `Pass`. Collaborators come in as arguments; the existing `WeakMap` lookup is unchanged and `null` is a supported state.

| Common Dependency Break | Added Or Extended? | Evidence | Cause And Move | Verdict |
| --- | --- | --- | --- | --- |
| A cycle between modules | No | Check above | | Pass |
| An edge back against a spine | No | `computer-viewer/*` is imported by no screen file | | Pass |
| A lower module depending on a feature | No | `page-style.ts` imports nothing | | Pass |
| A boundary bypass | No | | | Pass |
| A hidden dependency | No | | | Pass |
| An unused or missing edge | No | | | Pass |

Claims about imports (the root and the chat stay without noVNC): `Pass`

## Interface Boundary Verdict

| Interface | Subject | Singular | Identity | Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `mountComputerViewer` | Pass | Pass | Pass | Low | Pass |
| `showComputerScreen` | Pass | Pass | Pass | Low | Pass |

Empty indirection check: `Pass`. `showComputerScreen` as a one-line function is the published boundary and narrows the type.

## Subsystem / Capability-Area Allocation Verdict

| Area | Allocation | Decision | Supports Owners | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Frontend SDK | Pass | Pass | Pass | Pass | |
| Computer Desk | Pass | Pass | Pass | Pass | Consumer only |

## Reusable Owned Structures Verdict

| Structure | Evaluated | File Sound | Owner Clear | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Style once per page | Pass | Pass | Pass | Pass | Two users, one rule |

## Shared Structure Tightness Verdict

| Structure | One Meaning | No Redundancy | No Overlap | Core Vs Variant | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `InlineComputerScreen`, `ComputerScreenForViewer` | Pass | Pass | Pass | Pass | Pass | The split is sound: a session no longer has a method about a host it does not know |

Derived consumers listed: `N/A`. One meaning per word: `Pass`. The internal `Host…` rename is right: none of the names is exported.

## File Responsibility Mapping Verdict

| File | Singular | Matches Owner | Re-Tightened | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `computer-viewer/{index,computer-viewer,computer-viewer-styles}.ts` | Pass | Pass | Pass | Pass | |
| `open-computer-screen.ts`, `computer-screen.ts` | Pass | Pass | Pass | Pass | `openComputerScreen` answers `openHostViewer()` without a host line |
| `computer-screen-session.ts`, `hosted-computer-screen.ts`, `host-computer-viewer.ts`, `page-style.ts` | Pass | Pass | Pass | Pass | |

## Subsystem / Folder / File Placement Verdict

| Path | Clear | Folder Fits | Risk | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `sdk/src/computer-viewer/` | Pass | Pass | Low | Pass | As `src/agent-chat/` |

## Removal / Decommission Completeness Verdict

| Item | Named | Replacement | Scope Explicit | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Computer Desk's buttons, state and texts | Pass | Pass | Pass | Pass | The phone cases that press them are in the file mapping and the plan |
| Old internal names | Pass | Pass | Pass | Pass | |

## Legacy / Backward-Compatibility Verdict

| Area | Wrapper Or Dual Path? | Clean Cut | Verdict | Notes |
| --- | --- | --- | --- | --- |
| SDK | No | Pass | Pass | `showComputerScreen` is a contract of its own (UC-009) |

## Change / Refactor Safety Verdict

| Area | Realistic | Seams | Cleanup | Verdict |
| --- | --- | --- | --- | --- |
| Four steps | Pass | Pass | Pass | Pass |

## Example Adequacy Verdict

| Topic | Needed | Clear | Avoided Shape | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| The Done button | Yes | Pass | Pass | Pass | |

## Design Walk Verdict

`Pass`

| Walk | Result |
| --- | --- |
| UC-001, in the three forms; removed while loading | Pass |
| UC-002; take over, type, Escape, give back | Pass |
| UC-003; Maximize, Escape, next Escape; under a transform and a fixed header | Pass |
| UC-003 with UC-002; Maximize and Take over in either order, given back by the button or by `giveBack()`, then Escape, also after a press on the picture | Pass, run in both engines |
| UC-003; the colour around the picture | Pass, run |
| UC-004; closed by the user, by Back; the page hidden meanwhile | Pass |
| UC-005; `openHostViewer` and a tap | Pass |
| UC-006; four reasons, an end while maximized, a failed load, an end in control and Try again | Pass, the last one run |
| UC-007; with control; without it on the desktop; without it while AutoByteus's viewer is open in view | Pass, the last one run |
| UC-008; while loading, hosted, maximized | Pass |
| UC-009; the bare picture asks for no `background` | Pass |

## Material Premise Validation

### `MP-001` — `giveBack()` is called while AutoByteus's viewer is open in view

- Related approved requirement or established contract: REQ-006; AC-003, "Without control: nothing happens"
- Relevant use case(s): UC-005, UC-007
- Initiating basis kind: `Contract`
- Independent trigger: UC-007, "The application's own code ends the user's turn (for example its own 'Done' button)". The button is one example; an application can also end the turn itself, for example when its agent goes on without the user
- Support evidence: the published sentence "otherwise nothing happens" tells an application that it may call it without knowing who has control, which is the point of the component
- Forward path: the user taps Maximize to watch → `showHosted("view")` → the application's code calls `giveBack()` → `setMode("view")` → `shown.kind === "hosted"` → `closeView()` (`hosted-computer-screen.ts:106-109`)
- Reality check: he watches because the picture on the page is small; the turn ends by itself meanwhile. One event, no coincidence of failures
- Consequence: the viewer he is watching closes under him
- Reachability: `Reachable`
- Review consequence: AR-002, resolved in SR-003

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Pass`. All seven findings of round 1 are resolved in the current artifacts, no new finding came up, and the design is ready for implementation.

## Findings

None open. AR-001 to AR-007 are resolved; the evidence for each is in `architecture-review-revision-record.md`, ARCH-REV-002.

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
| 9 | `Owner-To-File Mapping` | 10 | |
| 10 | `Removal And Legacy` | 10 | |
| 11 | `Design Walk` | 10 | |

- Overall: `10`

## Classification

`N/A` (Pass)

## Recommended Recipient

`/implementation_engineer`; `/solution_designer` for information

## Residual Risks

- R-001 (a real computer and a real phone) stays for API/E2E.
- Control taken with the Control button inside AutoByteus's viewer, after Maximize, is not ended by `giveBack()`; it ends when the user leaves that viewer. The contract's published sentence and the spec's Risks say so, and AC-003 is unchanged. The builder's guide should say it too.
- On the phone, a computer removed while AutoByteus's viewer shows it says "This computer can't be shown" on the page afterwards. True, and as the bare picture does today.

## Latest Authoritative Result

- Review Decision: `Pass` (ARCH-REV-002)
- Material-Premise Gate: `Pass`
- Score: overall `10`; no category below `10`
- Notes: none
