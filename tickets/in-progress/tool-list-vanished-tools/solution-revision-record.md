# Solution Revision Record — autobyteus-741

## Revision Index

| Revision ID | Phase | Trigger / Report / Round | Finding IDs | Prior Status | Current Status | Affected Behavior / Requirement IDs | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Mixed (Requirements + Design) | Initial baseline from the Task and the investigation | N/A | N/A | Requirements Approved; Design Ready | BEH-001…BEH-005; REQ-001…REQ-008 | Architecture Design Complete; Medium / High → `/architecture_reviewer` |

## Revision Entries

### SR-001 — Re-resolve running agents when configured MCP tools change; hold unconfirmed removals

- Phase and classification: `Initial Baseline`
- Trigger: Task autobyteus-741 (PM run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`) and the founder's comment of 2026-12-06
- Triggering finding IDs: N/A
- Prior authoritative requirements/design status: N/A
- Current status: requirements `Approved`, design `Ready`
- IDs affected: BEH-001…BEH-005, REQ-001…REQ-008, AC-001…AC-009, SCN-001…SCN-006, DEC-001…DEC-004
- Scenario basis: SCN-001…SCN-005 Supported Normal; SCN-006 Technically Possible but Unsupported/Contrived (no machinery of its own)
- Why recorded: the first coherent baseline
- Canonical sections: all of `requirements-doc.md`, `investigation-notes.md`, `design-spec.md`
- Supplements: `evidence/repro-741.test.ts` added; `follow-ups.md` (FU-001…FU-003) added
- Product design evidence: N/A
- Intended behavior changed: `No` prior baseline. This baseline defines the behavior.
- Approval: the Solution Designer approved the requirements within the direction (the Task asks for exactly this fix, with no `Needs user` decision). The user was informed in this conversation on 2026-12-06.
- Behavior-defining supplement versions: None
- Affected design/review basis: N/A
- Classification: `task_size=Medium`, `architectural_risk=High`. The change adds a new event source and a settled state across startup and user operations. It changes the `replaceForRun` contract and removes an early return on all five runtimes.
- Applied handoff rule: "Architecture Design Complete with … architectural_risk=High" → `/architecture_reviewer`; handoff file `solution-handoff.md`
- Downstream impact: independent architecture review, then implementation
- Remaining gaps: FU-001 (browser-tool notices, cause unknown), FU-002, FU-003; RSK-001 accepted
- Next action: architecture review
