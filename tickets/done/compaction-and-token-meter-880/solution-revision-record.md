# Solution Revision Record

## Revision Index

| Revision ID | Phase | Trigger | Finding IDs | Prior Status | Current Status | Affected IDs | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Requirements | Initial coherent baseline (autobyteus-880) | N/A | N/A | Approved | UC-001 to UC-008, REQ-001 to REQ-008, AC-001 to AC-010, DEC-001 to DEC-004 | Requirements approved within the direction |
| SR-002 | Design | SR-001 approved | N/A | N/A | Ready | Same | Design complete: Large, High |
| SR-003 | Design | ARCH-REV-001, round 1, `design-review-report.md` | AR-001, AR-002, AR-003 | Ready (review: Fail, `Design Impact`) | Ready | D-6; UC-007, REQ-007, AC-009; wording of DEC-001 | Reconnect rule by projection and read state; wording about D-1 |
| SR-004 | Mixed | User in the conversation, 2026-12-19 | N/A | Ready (round 2 in review) | Approved / Ready | UC-001, REQ-001, AC-001, DEC-001; D-1 | No size limit for the summary |
| SR-005 | Design | ARCH-REV-002, round 2 (on SR-003) | AR-004, AR-005 | Ready (review: Fail, `Design Impact`) | Ready | UC-007, AC-009; removal plan | Null Team total entry; dead code listed |
| SR-006 | Requirements | User in the conversation, 2026-12-19 | N/A | Approved (SR-004) | Approved | UC-009, REQ-009, AC-011, DEC-005 | A beta release is part of the ticket |
| SR-007 | Mixed | User in the conversation, 2026-12-19 | N/A | Approved / Ready (code review passed, CRR-002) | Approved / Ready | UC-004 to UC-007, REQ-005 to REQ-008, AC-006 to AC-010, DEC-004 removed; DEC-006 added; D-4 to D-6 removed | Token Meter part and its migration removed |

## Revision Entries

### SR-001 — Requirements baseline

- Phase and classification: Requirements, `Initial Baseline`
- Trigger: the Task with its comments; `investigation-notes.md`; `probes/`
- Prior authoritative status: N/A
- Current authoritative status: requirements Approved
- Intended behavior changed: `Yes` (new baseline). It replaces the part of `token-meter-accuracy` AC-012 that accepted no note after a reload (DEC-004)
- Approval: Solution Designer within the direction, user informed in the conversation, 2026-12-19
- Supplements: `probes/`, not behavior-defining
- Design/review impact: N/A
- Remaining gaps: U-001 (why the cached replies were invalid)
- Next action: design

### SR-002 — Design

- Phase and classification: Design, `Initial Baseline` of the design
- Trigger: SR-001 approved
- Canonical sections changed: `design-spec.md` (new), architecture findings in `investigation-notes.md`, `follow-ups.md` F-001, `docs/design-cases.md` Case 61
- Intended behavior changed: `No`
- Task size and risk: `Large`, `High`: stored column, strict contracts, acceptance rule for an agent's history
- Review impact: independent architecture review before implementation
- Remaining gaps: U-001
- Next action: handoff

### SR-003 — The reconnect read follows the projection

- Phase and classification: Design, `Design Impact`
- Trigger: ARCH-REV-001, round 1 (Fail); findings AR-001, AR-002, AR-003, each confirmed in the code
- Prior status: design Ready, review failed. Current status: design Ready for round 2
- AR-001 resolved: DS-005 now lists per stream which projection it feeds and reads again; the delegated Team's member card is covered by its agent stream.
- AR-002 resolved: `requireTeamRunSummaryRefresh` sets `refresh_required` and raises the generation.
- AR-003 resolved: evidence table, Key Tradeoffs and DEC-001's reasoning corrected.
- Found while checking the same cause: a summary whose first read failed; a standalone roll-up asked for during a running read; a running read that fails after a newer ask. All three are in the same rule.
- Suggestions taken: `turn_id` on the observation; the low-trigger case in the AC-002 regression.
- Canonical sections changed: design spec Evidence, Intended Change, Production Paths, Data Contract, DS-005, Narratives, Ownership Map, Interface Mapping, Overlap Check, inventory, Tradeoffs, Walk, Guidance; requirements DEC-001 reasoning and the cards named in AC-009; investigation notes
- Intended behavior changed: `No`. AC-009 now names the cards REQ-007 already covered
- Approval: SR-001's approval stays valid
- Task size and risk: unchanged, `Large`, `High`
- Next action: architecture review, round 2

### SR-004 — The summary has no size limit

- Phase and classification: Mixed, `Refinement` by the user
- Trigger: the user asked why a summary is limited at all: "Whatever summary you get then just put it together, right? Whatever summary you get then you just use that summary."
- Prior status: SR-003, in architecture review round 2. Current status: requirements Approved, design Ready
- Change: REQ-001 accepted a result only below the trigger. Now its size rejects it only when the context does not get smaller, which is the existing `partial` rule. One check and one code (`compaction_no_progress`) serve both shapes; the target check is removed.
- Unchanged: the planner's formulas, the `no_recent` limit (above the model's input budget the next request cannot be sent), the growth wait, D-2 to D-6
- Canonical sections changed: requirements UC-001, REQ-001, AC-001, DEC-001, approval; design D-1 wherever it is named, Tradeoffs, Risks, removal plan
- Intended behavior changed: `Yes`, REQ-001. Approval: the user's words above
- Evidence: the trial ran with the stricter limit; the wider rule is not run yet
- Review impact: round 2 must cover SR-004
- Task size and risk: unchanged, `Large`, `High`

### SR-005 — Null Team total entry, dead code in the removal plan

- Phase and classification: Design, `Design Impact`
- Trigger: ARCH-REV-002, round 2 (Fail), reviewed on SR-003, before SR-004
- AR-004 resolved: the entry is created with `summary: null`; its display joins the AC-009 spec.
- AR-005 resolved: the six unused names are in the removal plan. Each was checked by name in the whole repository; an export scan of the main changed files found no more.
- Suggestion taken: F-002 in `follow-ups.md`
- Intended behavior changed: `No`
- Task size and risk: unchanged, `Large`, `High`
- Next action: architecture review, round 3, covering SR-004 and SR-005

### SR-006 — A beta release is part of the ticket

- Phase and classification: Requirements, `Refinement` by the user
- Trigger: the user: "We need to release a new beta for this ticket."
- Change: UC-009, REQ-009, AC-011 and DEC-005 added. The Task's rule "no release without separate approval" is met for one beta release
- Intended behavior of the software changed: `No`. Design, its review (ARCH-REV-003), the implementation and the code review are not affected
- Task size and risk: unchanged, `Large`, `High`
- Next action: the delivery engineer releases the beta after the merge

### SR-007 — No token changes and no migration

- Phase and classification: Mixed, scope reduction by the user
- Trigger: the user asked why this ticket has a migration. The migration came from D-5 (DEC-004), a decision of the Solution Designer that should have been the user's. The user: "I don't want to change any of the token stuff and there shouldn't be any migration in this ticket." Token statistics are refactored in another ticket
- Prior status: requirements Approved (SR-006), design Ready (SR-005), implementation IR-002, code review Pass (CRR-002), API/E2E started
- Change: UC-004 to UC-007, REQ-005 to REQ-008, AC-006 to AC-010, DEC-004 and D-4 to D-6 removed; DEC-006 added; Case 61 removed from `docs/design-cases.md`; F-004 hands the finding to the token statistics ticket
- Unchanged: D-1, D-2, D-3 and their code, REQ-001 to REQ-004, REQ-009
- Canonical sections changed: requirements (all that named the removed IDs); `design-spec.md` rewritten for the native part only; investigation notes and follow-ups
- Intended behavior changed: `Yes`, reduced. Approval: the user's words above
- Task size and risk: was `Large`, `High`; now `Medium`, `Low` (`design-spec.md`)
- Review impact: ARCH-REV-003 and CRR-002 stay valid for D-1 to D-3, whose design and code do not change. The removal returns every other file to the base revision, which a diff proves
- Next action: the implementation engineer removes the token part
