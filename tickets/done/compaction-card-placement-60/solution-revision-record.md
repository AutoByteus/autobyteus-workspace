# Solution Revision Record — compaction-card-placement-60 (autobyteus-60)

## Revision Index

| Revision ID | Phase | Trigger / Report / Round | Finding IDs | Prior Status | Current Status | Affected Behavior / Requirement IDs | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Mixed | Initial baseline (Task autobyteus-60) | N/A | N/A | Requirements Approved; Design Ready | BEH-001..006, REQ-001..004 | ARCH-REV-001 Fail (AR-001) |
| SR-002 | Mixed | ARCH-REV-001 (`design-review-report.md`, commit `069150b946`) | AR-001 | Design Needs Revision | Requirements Approved (SR-002, no behavior change); Design Ready | BEH-002, REQ-002, AC-009 (new), SCN-007 (new) | ARCH-REV-002 Pass (`bc7b54de93`); the reviewer handed off to `/implementation_engineer` |

## Revision Entries

### SR-001 — a compaction ends the agent's block

- Phase and classification: `Initial Baseline` (requirements and design).
- Trigger: Project Task autobyteus-60 from `/project_task_manager`, and autobyteus-68's root-cause analysis.
- Triggering finding IDs: N/A.
- Prior authoritative status: N/A.
- Current status: requirements `Approved` (Solution Designer within the direction, user informed); design `Ready`.
- IDs affected: BEH-001..006, REQ-001..004, AC-001..008, SCN-001..006, DEC-001, D-1..D-3.
- Scenario-basis changes: N/A.
- Why recorded: first coherent baseline.
- Canonical sections: `requirements-doc.md`, `investigation-notes.md` (evidence E-0..E-10, census A–D), `design-spec.md`.
- Supplements: `probes/ab68CompactionOrder.probe.spec.ts.txt`, `probes/ab60ReloadOrder.probe.spec.ts.txt`.
- Product design evidence: N/A (no visual change; FU-001 for the card's look).
- Intended behavior changed: `Yes`. The card returns to its place. This is the Task's required outcome.
- Approval impact: approved within the direction; reference Task autobyteus-60.
- Supplement versions: N/A.
- Design or review basis invalidated: N/A.
- Task size and risk: `Small` / `High`. The changed rule has seven callers, and its last change caused this regression. The Task requires independent review and no shortened route.
- Handoff: `handoff-architecture-review.md`, to `/architecture_reviewer` (Large or High).
- Downstream impact: none yet.
- Remaining gaps: ASM-001 (equal times), to be confirmed in the rendered check.
- Next action: architecture review.

### SR-002 — the reconnect snapshot fold starts like a first open

- Phase and classification: `Design Impact` (the requirements gain an explicit scenario and criterion within REQ-002; intended behavior is unchanged).
- Trigger: ARCH-REV-001 (`design-review-report.md`, `architecture-review-revision-record.md`, commit `069150b946`), from `/architecture_reviewer`.
- Triggering finding IDs: AR-001 (High). After a reconnect, the stored compaction does not end the block, because `applyAgentStreamSnapshot` folds into the same context and keeps `compactionStatus`, and the stored frames carry the live operation id.
- Prior status: requirements Approved at SR-001; design Needs Revision.
- Current status: requirements Approved at SR-002 (within the direction; user informed); design Ready.
- IDs affected: BEH-002 (path widened), REQ-002 (wording: "a first open or a reconnect"), new SCN-007 and AC-009, D-4 (new), DS-004 (new), census §E (new), evidence E-11..E-14.
- Scenario-basis changes: SCN-007 added, a Supported Normal Scenario. A reconnect happens on a hidden page (≥30 s), a lost connection or an expired history cursor.
- Why recorded: the finding was verified (`probes/ab60SnapshotOrder.probe.spec.ts.txt`: red on base and with SR-001 alone, green with D-4). The R-probes' stored frames were corrected to the server's real shape, two frames with the live operation id (E-13).
- Sections changed:
  - requirements: Document Status, BEH-002, UC-002, REQ-002, AC-009, SCN-007, Traceability, Supplemental Artifacts;
  - investigation: E-3 note, E-11..E-14, census §E, Consequence;
  - design: Basis, Current-State Read, Size rationale, Evidence, Intended Change, Change Scope, Behavior Map, D-4, the rejected alternative "skip the identity check during a snapshot", DS-004, spines, ownership, file mapping, Change Sequence 3a and 4, Guidance.
- Supplements: `probes/ab60ReloadOrder.probe.spec.ts.txt` corrected; `probes/ab60SnapshotOrder.probe.spec.ts.txt` added.
- Project documents: `docs/design-cases.md`, where autobyteus-681 → autobyteus-60 is added to Case 34 and Case 41 is new (AR-001's shape). DESIGN.md asks the Solution Designer to record these cases; no rule file changed.
- Intended behavior changed: `No` (REQ-002 already required "after a reload"; AC-009 makes the reconnect form explicit).
- Approval impact: none beyond SR-001's basis; Solution Designer within the direction.
- Design or review basis invalidated: ARCH-REV-001's BEH-002 row and DS-001's input; the other verdicts stand per the reviewer.
- Task size and risk: unchanged, `Small` / `High` (four production files instead of three).
- Effect on the token meter: as on a first open, which is also what today's reconnect does for Claude (E-14).
- Collision note: still no change to `agentRunStreamReconnection.ts` or its spec. The fourth file, `agentStreamSnapshotApplication.ts`, is reported to `/project_task_manager`.
- Handoff: `handoff-architecture-review.md` (updated), to `/architecture_reviewer`.
- Remaining gaps: ASM-001 (equal times), for the rendered check.
- Next action: architecture re-review. Result: ARCH-REV-002 Pass, 10/10, AR-001 resolved (`design-review-report.md`, commit `bc7b54de93`); implementation by `/implementation_engineer`.
