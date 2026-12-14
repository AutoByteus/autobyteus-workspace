# Solution Revision Record

## Revision Index

| Revision ID | Phase | Trigger / Report / Round | Finding IDs | Prior Status | Current Status | Affected Behavior / Requirement IDs | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Requirements | Initial coherent baseline (Task autobyteus-102) | N/A | N/A | Approved | UC-001..UC-009, REQ-001..REQ-008, AC-001..AC-009 | Approved by the Solution Designer within the direction, user informed |
| SR-002 | Mixed | Architecture investigation (AF-002) and the design | AF-002 | SR-001 Approved | Approved; design Ready | REQ-002 | REQ-002 narrowed; design-spec.md written |

## Revision Entries

### SR-001 — Requirements baseline: pin media and recover from the reasoning refusal

- Phase and classification: Requirements, `Initial Baseline`.
- Trigger: Task autobyteus-102 from `/project_task_manager`; the founder's run's 400 "Invalid `signature` in `thinking` block … bound to a different conversation".
- Triggering finding IDs: N/A.
- Prior status: N/A. Current status: requirements `Approved`; design not yet created.
- IDs affected: UC-001..UC-009, REQ-001..REQ-008, AC-001..AC-009, QR-001..QR-003, DEC-001..DEC-005.
- Scenario basis: the founder's run (structure only) and probe run3 (Reproduced); rejected: remote URL media changing later (Unclear), the model wanting the current content of an old path (Unsupported).
- Why recorded: the first coherent baseline.
- Canonical sections: `requirements-doc.md` (all), `investigation-notes.md` (all but Architecture Investigation Findings).
- Supplements: `probes/turn-replay-probe.ts`, `probes/shape.py`, `probes/apimap.py`, `evidence/probe-run2-no-overwrite-green.json`, `evidence/probe-run3-overwrite-red.json` (evidence only).
- Product design: N/A.
- Intended behavior changed: N/A (baseline).
- Approval: SR-001 approved by the Solution Designer within the direction (the Task: "Decide the design yourselves"); user informed in my conversation, 2026-12-14.
- Supplement approvals: none needed (evidence only).
- Design/review basis invalidated: N/A.
- Classification changes: N/A.
- Handoff: none (the cause and a workaround were reported to the manager; no route handoff).
- Downstream impact: N/A.
- Remaining gaps: U-001 (resolved in SR-002's investigation).
- Next action: architecture design.

### SR-002 — REQ-002 narrowed; architecture design Ready

- Phase and classification: Mixed (evidence + design), `Refinement`.
- Trigger: architecture investigation AF-002: the media sanitizer drops media the model does not accept per request, on a copy; the history itself is model-neutral.
- Triggering finding IDs: AF-002.
- Prior status: requirements SR-001 Approved. Current status: requirements SR-002 Approved; `design-spec.md` Ready.
- IDs affected: REQ-002 only. Before: "Media that today is not sent inline (over 25 MB, unreadable, or unsupported by the model) keeps today's handling and is not copied." After: over 25 MB or unreadable is not copied; media the current model does not accept is still pinned and, as today, left out of each request for that model. AC-005 is unchanged (it tests over 25 MB and unreadable).
- Scenario validity: unchanged.
- Why recorded: pinning cannot know the model (the memory layer is model-neutral, and the model of a run can change); the stated "not copied" for unsupported media would have needed the memory layer to know model capabilities.
- Canonical sections changed: `requirements-doc.md` (Document Status, REQ-002, Readiness); `investigation-notes.md` (U-001 resolved: only the founder's run has the failure, 2 `turn_failure` rows; Architecture Investigation Findings AF-001..AF-008); `design-spec.md` created.
- Supplements: none changed.
- Intended behavior changed: `Yes`, narrowly (unsupported media is kept in the history; requests are unchanged).
- Approval: approved by the Solution Designer within the direction; user informed in the result to the manager.
- Design/review basis invalidated: none (first design).
- Post-design classification: Task size `Medium`; architectural risk `High` (new persisted media folder with deletion of unreferenced files; a new resend outcome in the turn loop). See design-spec, Task Size And Architectural Risk.
- Handoff: per `get_handoff_rules` at this round's end.
- Downstream impact: architecture review of `design-spec.md`.
- Remaining gaps: none.
- Next action: route by the handoff rules.
