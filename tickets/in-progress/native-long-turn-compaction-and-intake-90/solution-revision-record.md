# Solution Revision Record

## Revision Index

| Revision ID | Phase | Trigger / Report / Round | Finding IDs | Prior Status | Current Status | Affected Behavior / Requirement IDs | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Requirements | Initial coherent baseline (Task autobyteus-90, its three comments, the user's robustness emphasis) | N/A | N/A | Approved | UC-001..UC-016, REQ-001..REQ-012, AC-001..AC-011, DEC-001..DEC-009 | Approved within the direction; user informed 2026-12-10 |

## Revision Entries

### SR-001 — Native long-turn compaction, failure recovery and in-turn message intake

- Phase and classification: Requirements, `Initial Baseline`
- Triggering user feedback, Product package, investigation evidence, or role/report/round: the Task description (case 1, the designer's `target_unattainable` loop), comments 1-2 (case 2, the engineer's "prompt is too long" twice), comment 3 (merged scope: messages during a running native turn), the user's messages in this conversation (test vault available; compaction "as robust as possible"). Evidence: `investigation-notes.md`, `probes/`.
- Triggering finding IDs: N/A
- Prior authoritative requirements/design status: N/A
- Current authoritative requirements/design status: requirements `Approved`; design not yet created
- Requirement, behavior, acceptance-criteria, scenario or decision IDs affected: all (baseline)
- Scenario-basis or scenario-validity changes: rejected scenarios recorded (interrupting a tool for a message; stopping the turn to take a message in; persisting recovery state across restore; retuning the trigger)
- Why this baseline was recorded: first coherent basis for design
- Canonical requirements, investigation and design sections changed: `requirements-doc.md` (new), `investigation-notes.md` (new)
- Supplemental artifacts added: `probes/estimate.ts`, `probes/plan-at-failure.ts`, `probes/thinking-probe.ts` (evidence only; the designer's snapshot is read from the run's folder at run time and is not committed)
- Product design evidence or product decisions incorporated: the user's two named intake options and "like the other runtimes" (DEC-001)
- Intended behavior changed: `Yes` (baseline)
- Approval impact: approved by the Solution Designer within the direction; no decision needs the user; user informed in the Solution Designer's conversation, 2026-12-10
- Behavior-defining supplement versions and approval references: None
- Affected design/review basis invalidated or rebuilt: N/A
- Post-design task-size/risk classification and rationale changes: N/A before design completion
- Applied handoff-rule outcome / result-file reference: N/A
- Downstream and architecture-review impact: architecture to verify RISK-001 per native provider and settle the boundary step, calibration, fallback ladder, intake gate and size-refusal classification
- Remaining gaps, assumptions or blocked decisions: RISK-001..RISK-003, UNK-001 (design); UNK-002 is covered by REQ-009/REQ-011
- Next action: architecture design
