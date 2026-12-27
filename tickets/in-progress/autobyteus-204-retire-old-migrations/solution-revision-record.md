# Solution Revision Record — autobyteus-204

| Revision | Phase | Trigger | Prior | Current | Affected | Result |
|---|---|---|---|---|---|---|
| SR-001 | Requirements | Task reopened 2026-12-27 | N/A | Ready for Approval | UC-001..005, REQ-001..007 | First baseline; DEC-001, DEC-002 asked of the user |
| SR-002 | Requirements | The user's answer, 2026-12-27 | Ready for Approval | Approved | DEC-001, DEC-002, DEC-003; UC-003, UC-004; REQ-003 to REQ-006 | v1.5.14, hard cut |
| SR-003 | Design | Architecture investigation | N/A | Ready | All REQ | Design complete; Large / High |

## SR-001 — first requirements baseline

- Classification: Initial Baseline. The October records (SR-001..005 of the cancelled ticket) are history and linked from the investigation notes.
- Evidence: sizes recomputed; five probes on synthesized data.
- Changed from October: the recommendation for older data is to keep using the folder, not to move it and start empty.
- Approval: none yet. Design, classification and handoff: N/A.
- Next: the user's answer to DEC-001 and DEC-002, then architecture design.

## SR-002 — the user's decision: v1.5.14, hard cut

- Classification: Refinement; intended behavior changed from SR-001's recommendation.
- Trigger: the user, 2026-12-27: "You will decide which version is the best. So then we will do this hard cut ... If you think of 5.14 is the best version, then let's go for it." and "For people who haven't upgraded, we don't care about them."
- Changed: no notice, no seven kept migrations, no history-list fix for very old data. The waiting states of four features are removed (DEC-003, within the direction).
- The Task's older line "loses no data" for older data is replaced by this decision: the way in is v1.5.21.
- Approval: the user, SR-002 requirements.

## SR-003 — architecture design

- Classification: Initial design. Intended behavior changed: No.
- Evidence: the 72 IDs equal the order file of the v1.5.14 tag exactly; gate consumers and test users traced (investigation notes, Architecture Investigation).
- Result: `design-spec.md`; task size Large, architectural risk High.
- Follow-up recorded: FU-001.
- Next: independent architecture review.
