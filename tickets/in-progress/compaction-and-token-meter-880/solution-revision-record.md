# Solution Revision Record

## Revision Index

| Revision ID | Phase | Trigger | Finding IDs | Prior Status | Current Status | Affected IDs | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Requirements | Initial coherent baseline (autobyteus-880) | N/A | N/A | Approved | UC-001 to UC-008, REQ-001 to REQ-008, AC-001 to AC-010, DEC-001 to DEC-004 | Requirements approved within the direction |
| SR-002 | Design | SR-001 approved | N/A | N/A | Ready | Same | Design complete: Large, High |
| SR-003 | Design | ARCH-REV-001, round 1, `design-review-report.md` | AR-001, AR-002, AR-003 | Ready (review: Fail, `Design Impact`) | Ready | D-6; UC-007, REQ-007, AC-009; wording of DEC-001 | Reconnect rule by projection and read state; wording about D-1 |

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
