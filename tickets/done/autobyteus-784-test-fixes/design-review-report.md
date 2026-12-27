# Design Review Report: autobyteus-784, parts B, C, D

**Decision: Pass** (round 2, SR-003). All six findings of round 1 are resolved. Two `Low` findings go to implementation: AR-007 and AR-008.

## Review Round Meta

- Upstream Requirements Doc: [requirements-doc.md](requirements-doc.md) (SR-003)
- Upstream Investigation Notes: [investigation-notes.md](investigation-notes.md)
- Upstream Solution Revision Record: [solution-revision-record.md](solution-revision-record.md)
- Reviewed Design Spec: [design-spec.md](design-spec.md) (SR-003, commit `e4bf5b87e3`)
- Supplemental Task Artifacts Reviewed: `evidence/background-step/` (all three), `evidence/probes/` (with the new `app-shell-requests.mjs` and `.txt`), `evidence/full-screen/check.mjs`
- Relevant Solution Revision IDs: SR-001, SR-002, SR-003
- Architecture Review Revision Record: [architecture-review-revision-record.md](architecture-review-revision-record.md)
- Current Architecture Review Revision ID: `ARCH-REV-002`
- Current Review Round: 2
- Trigger: SR-003, answering ARCH-REV-001
- Prior Review Round Reviewed: 1 (`Fail`)
- Latest Authoritative Round: 2
- Current-State Evidence Basis: worktree at `e4bf5b87e3`, base `86f6cdb73d`. `origin/personal` is 2 commits ahead, documents only. Code read at the lines cited below; two small browser checks run by me in round 1. Verdicts not touched by SR-003 are carried from ARCH-REV-001.

Paths below: `S/` is `autobyteus-server-ts/src/`, `W/` is `autobyteus-web/`.

## Routing Classification Review

- Task size: `Medium`. Architectural risk: `High`.
- Rationale reviewed: Part B changes what the owner of live runs answers during a stop; about 30 callers read it.
- Independent Architecture Review required by the classification: `Yes`
- Correction required: none

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`
- Scope guardrail confirmed: yes, with the preserved boundary "the model menu's search, keyboard, hover, side placement …"
- Every blocking finding is traceable to a requirement, criterion or use case: `Yes`
- Remaining material ambiguity: none
- Use cases missing from the design: none. The pointer's way into the side menu is now walked and written as DS-004.
- Statements about existing code: opened. All hold. The list of what the shell asks agrees with `app-shell-requests.txt`.

| UC ID | UC Status | Alignment | Trigger And Evidence | Spines Coherent | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 | Changed | Pass | Pass | Pass | Confirmed | — |
| UC-002 | Passing through | Pass | Pass | Pass | Confirmed | — |
| UC-003 | Passing through | Pass | Pass | Pass | Confirmed | — |
| UC-004 | Changed | Pass | Pass | Pass | Confirmed | — |
| UC-005 | Changed | Pass | Pass | Pass | Confirmed | AR-007, AR-008 (`Low`) |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose Clear | Linked | Complete | Consistent | Status Clear | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `evidence/background-step/*` | Pass | Pass | Pass | Pass | Pass | — |
| `evidence/probes/*` | Pass | Pass | Pass | Pass | Pass | — |
| `evidence/full-screen/check.mjs` | Pass | Pass | Pass | Pass | Pass | — |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Present for the posture | Pass | Bug fix | — |
| Root cause explicit and backed | Pass | `prune.txt`; `agent-run-activation-registry.ts:189-199` | — |
| Refactor decision explicit | Pass | Only the shell helper | — |
| Decision supported | Pass | DEC-004 | — |

## Data Contract Verdict

`N/A`: no stored shape, frame or API shape changes.

## Persisted-Data Transition Verdict

`N/A`: not affected.

## Spine Inventory Verdict

| Spine ID | Scope | Readable | Narrative | Facade Vs Owner | Naming | One Owner Per Node | Off-Spine | Attached | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary, UC-001 | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-002 | A read beside it | Pass | Pass | Pass | Pass | Pass | Pass | Pass: the registry | Pass |
| DS-003 | UC-003 | Pass | Pass | Pass | Pass | Pass | Pass | Pass: `AgentRunTermination.finish` | Pass |
| DS-004 | UC-004 | Pass | Pass | N/A | Pass | Pass | Pass | N/A | Pass |
| DS-005 | UC-005 | Pass | Pass | N/A | Pass | Pass | Pass | N/A | Pass |

## Boundary Encapsulation Verdict

| Boundary | Entry Point Clear | Internals Stay Internal | Bypass Controlled | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `AgentRunTermination` behind `AgentRun` | Pass | Pass | Pass | Pass | The registry asks `AgentRun.isTerminating()`, not the termination |
| Registry behind `AgentRunManager` | Pass | Pass | Pass | Pass | No new caller |
| `ChatModelMenu` | Pass | Pass | Pass | Pass | The side menu stays inside `menuRef`: outside click (`useAnchoredPopover.ts:66-71`) and keys keep working |

## Existing Capability / Subsystem Reuse Verdict

| Need | Checked | Decision Sound | New Piece Justified | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Finish under way | Pass | Pass | Pass | Pass | `finishing` stays set after an accepted stop (`agent-run-termination.ts:174-184`), so its own flag is right |
| Owes its release | Pass | Pass | N/A | Pass | |
| Shell answers | Pass | Pass | Pass | Pass | No existing holder in `W/tests/e2e/fixtures` |
| Full screen | Pass | Pass | Pass | Pass | `fullScreenDouble.ts` reports at once; checked |

## Ownership Overlap Verdict

| Item | Owners | Design's Verdict | Holds | Problem |
| --- | --- | --- | --- | --- |
| "A stop is under way" | `AgentRunTermination` | One owner | Pass | — |
| "Went offline, owes its release" | Registry: `retired`, and a published run being stopped | One owner, one answer | Pass | — |
| "Nobody knows this request" | The shell helper, asked last | One owner | Pass | For the one probe with its own server, one branch isn't named: AR-008 |
| Shell answers | Helper; copies removed from repaired probes | One owner for those | Pass | Copies in passing probes are a recorded choice (DEC-004) |

## Dependency Graph Verdict

Production code gets no new import edge: the registry already imports `AgentRun` as a type, `AgentRun` already holds its termination, and the menu imports nothing new. So no module graph was built. The two probe helpers are leaves used by the probes the design names.

- The planned graph is explicit: `Pass`
- Common dependency breaks: none added or extended. `Pass` in all six rows (no cycle, no edge against a spine, no shared module on a feature, no bypass, no hidden dependency, no unused edge).
- Import claims in the design: `N/A`

## Interface Boundary Verdict

| Interface | Subject Clear | Singular | Identity Explicit | Generic Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `AgentRun.isTerminating()` | Pass | Pass | N/A | Low | Pass |
| `getActiveRun`, `claim`, `snapshotForStop` | Pass | Pass | Pass | Low | Pass |
| `getRetiredRun` | Pass | Pass | Pass | Low | Pass |
| `answerAppShell` | Pass | Pass | N/A | Low | Pass |
| `provideFullScreen` | Pass | Pass | N/A | Low | Pass |

Empty indirection check: `Pass`

A blank page works for the full-screen question: Chrome 159 refuses there, Chromium 145 allows (my check).

## Subsystem / Capability-Area Allocation Verdict

All `Pass`: the three server files, the menu, and `tests/e2e/fixtures/` for the helpers.

## Reusable Owned Structures Verdict

`Pass`: the shell's answers get one file; the copies in repaired probes go. Which probes those are reads two ways: AR-007 (`Low`).

## Shared Structure Tightness Verdict

`Pass`. Derived consumers: `N/A`. Vocabulary: `Pass`.

## File Responsibility Mapping Verdict

All `Pass`.

## Subsystem / Folder / File Placement Verdict

All `Pass`.

## Removal / Decommission Completeness Verdict

All `Pass`: probe copies, `HEADING_TOP`, the side menu in each row.

## Legacy / Backward-Compatibility Verdict

`Pass`: none kept.

## Change / Refactor Safety Verdict

`Pass`: the four steps are independent and each ends with its proof.

## Example Adequacy Verdict

`Pass`.

## Design Walk Verdict

`Pass`. My walks, the changed ones done again:

| Walk | Result |
| --- | --- |
| UC-001: read while the runtime ends, after it ended, after the finish | Pass. The flag is set synchronously before `backend.terminate()`, and the last events are delivered inside `finishCommittedTerminationOnce` (`agent-run-termination.ts:186-202`) |
| UC-001 for a Team or Org member: `releaseRuntimeForUserStop` → `releaseExactRun` → the same finish | Pass, repaired by the same change |
| UC-001: stop not accepted or throws | Pass. No runtime goes inactive and then active again (Claude, Codex, native, Antigravity, ACP read), so a run is either still active or let go by the next read, as today |
| UC-001: the node shuts down meanwhile | Pass. Today such a run is missing from that one list (`agent-run-activation-registry.ts:264-280`); then it is listed and joined |
| UC-002 | Pass |
| UC-003: send while the runtime has ended and the stop still runs | Pass. `getActiveRun` and `releaseRetiredRun` are asked in the same step (`standalone-agent-run-lifecycle-service.ts:201-210`); the release joins the finish, its attachments go only after the last events |
| UC-003: the joined stop fails | Pass, "release pending", as today |
| UC-004: scroll, keyboard, click, search, drill-in, phone | Pass |
| UC-004: point at a runtime, then go to one of its models | Pass. Entering the side menu clears the wait of a crossed row |
| UC-005: U03 on the target menu | Pass. Both contradicting checks are changed in the approved table, and none is weaker |
| UC-005: a new question of the shell or of a component | Pass. The probe's route passes it on, the helper names it in `unanswered`, and the closing check fails |
| UC-003: a send during a stop that then fails | Pass. The run is given for release only when its runtime has ended |
| UC-005: full screen in both kinds of browser; the older SDK (`v0.1.1` is the newest without `ui.open-link`); the phone probe's teardown | Pass |

## Material Premise Validation

### MP-1 — `releaseRetiredRun` meets a run whose stop is under way and whose runtime is still active

- Related requirement: AC-002
- Use cases: UC-003
- Initiating basis kind: `User` (sends during a stop)
- Trigger: a message to a run that is being stopped
- Forward path: `resolveInsideTransition` asks `getActiveRun` first and returns the run while it is active. `releaseRetiredRun` is called in the same step only when that answer was none. It is the only caller.
- Reachability: `Not Reachable`
- Consequence: AR-005, resolved in SR-003: the row answers "none"

### MP-2 — The pointer crosses another runtime's row on its way to a model

- Related requirement: REQ-003, preserved behavior "hover"
- Use cases: UC-004
- Initiating basis kind: `User`
- Trigger: a person points at a runtime and moves to a model. The side menu grows upward from its row (`ChatModelMenu.vue:224-231`), so most models lie above the row, and the straight way there crosses the rows above. The 90 ms delay is there for this.
- Reachability: `Reachable`
- Consequence: AR-001, resolved in SR-003

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Pass`

## Findings

AR-001 to AR-006 are resolved; the evidence is in [architecture-review-revision-record.md](architecture-review-revision-record.md), ARCH-REV-002.

### AR-007 — "The probes repaired here" reads two ways

- Type: `Design Impact`. Severity: `Low`, category 8. Protects: REQ-006. Scope: `Within Approved Scope`. Changes approved behavior: `No`.
- **Problem.** REQ-006 and the helper's rules ("Used by: the probes repaired here", "Copies … are removed") mean every repaired probe. The table "Single probes" names the helper for nine. `task-agent-sibling-sidebar`, for example, has its own copies for health and two sockets, and its row says only "`application` in its run data".
- **Required update.** REQ-006 is the approved text, so it decides: a repaired probe that answers the window's own questions itself takes the helper for them, also where its row doesn't say so. To be done in passing by implementation.

### AR-008 — One probe's server has a second branch for what it doesn't know

- Type: `Design Impact`. Severity: `Low`, category 5. Protects: REQ-005, AC-005. Scope: `Within Approved Scope`. Changes approved behavior: `No`.
- **Problem.** For `agent-org-draft-retention` the design lets the server's "not found" branch report. An unknown query never gets there: `graphQlData` ends in `return {}` and the server answers 200 (`agent-org-draft-retention-probe.mjs:160-175`, `:229`). The design's rule and its example of what to avoid already decide the matter; only the place is incomplete.
- **Required update.** That last branch reports the operation's name too, instead of answering empty. To be done in passing by implementation.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Use Cases And Behavior Basis` | 10 | |
| 2 | `Data Contract And Persisted Data` | N/A | |
| 3 | `Data-Flow Spines` | 10 | |
| 4 | `Boundary Encapsulation` | 10 | |
| 5 | `Ownership Overlap And Reuse` | 9.5 | AR-008 |
| 6 | `Dependency Graph` | 10 | |
| 7 | `Interface Boundaries` | 10 | |
| 8 | `Shared Structures` | 9.5 | AR-007 |
| 9 | `Owner-To-File Mapping` | 10 | |
| 10 | `Removal And Legacy` | 10 | |
| 11 | `Design Walk` | 10 | |

Overall: 9.9. Categories 4, 6, 9 and 10 are carried from ARCH-REV-001.

## Classification

`Pass`: no failure classification.

## Recommended Recipient

`/implementation_engineer`, then a notice to `/solution_designer`

## Residual Risks

- Hint: an absolute box is placed against the inside of its parent's border. The menu root has a 1 px border, so the side menu's `bottom` must leave that border out, or its edge is 1 px off the 5 px that U03 measures. The component test, which has no borders, doesn't show it.
- The side menu's place is measured once, when it opens (recorded as a tradeoff in the design).
- R-1 of the notes stands: five probes may show a later failure.
- U06 needs a Claude sign-in for tests.

## Latest Authoritative Result

- Review Decision: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 9.9; category 5: 9.5 (AR-008), category 8: 9.5 (AR-007)
- Notes: both `Low` findings are fixed in passing by implementation.
