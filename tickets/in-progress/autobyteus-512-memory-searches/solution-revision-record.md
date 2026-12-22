# Solution Revision Record

| Revision | Phase | Trigger | Prior | Current | Affected | Result |
| --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Requirements | autobyteus-512, FU-004 authorized 2026-12-22 | N/A | Ready for Approval | UC-001 to UC-004, REQ-001 to REQ-007 | Proposal for Ryan; superseded by SR-002 |
| SR-002 | Requirements and design | Ryan, 2026-12-22: "let's use one tool" | SR-001 | Requirements Approved; design ready for Ryan's review | All UC, REQ, AC, DEC; `design-spec.md` | Waiting for Ryan |
| SR-003 | Requirements and design | Ryan, 2026-12-22, on the SR-002 design | SR-002 | Requirements and design approved by Ryan | UC-004, REQ-004, REQ-005, AC-004 to AC-006, DEC-006, DEC-007; the contract | To the architecture reviewer |

## SR-001: two memory searches, proposal

- Evidence: the 2026-12-19 case traced in the runs' own records; read-only measurements of scope and of semantic word matching.
- Main finding: the predecessor's journals were found by the existing search and not opened, so the descriptions matter more than a path.
- Approval: pending on DEC-001 to DEC-004. No design and no code until then.
- Open: AC-004 (do the new descriptions change behavior) and meaning-match quality are unproven.

## SR-002: one tool, two labelled groups

- Why: after Ryan's question I withdrew my two-tool recommendation. The label prevents confusing lessons with past work, and an agent cannot pick the wrong tool.
- Approval: Ryan, 2026-12-22 (quoted in the requirements document).
- New evidence: meaning matching is worth having for lessons (L-1); the new description made agents search and open (X-2); the approved filter was not used (X-2), so DEC-006 asks Ryan whether to leave it out.
- Design: `design-spec.md`. Ryan reviews it before the architecture reviewer gets it.

## SR-003: no past-work filter; an optional memory category

- Ryan: "So we give it a memory category […] So we remove this past work of".
- The groups are now named `semantic` and `episodic`, the same words as the category and the agents' prompt.
- New evidence: EXP-03 (the category does no harm; no run used it), S-1 (many documents).
- The filter's parts are gone from the design: about 16 source files instead of 25.
- Approved by Ryan, 2026-12-22 (quoted in `design-spec.md`). Validated as a whole: `evidence/contract-walk/`.
- After the handoff, Ryan preferred the name `memory_type` to `memory` (2026-12-22). Only the parameter's name changed; the contract walk was run again with it.
