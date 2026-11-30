# Solution Revision Record — autobyteus-18 (`peer-runtime-switch`)

## Revision Index

| Revision ID | Phase | Trigger / Report / Round | Finding IDs | Prior Status | Current Status | Affected Behavior / Requirement IDs | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Mixed (Requirements + Design) | Project Task autobyteus-18 (user's direction, 2026-11-30) | N/A | N/A | Requirements Approved; Design Ready | BEH-001…005; REQ-001…005; AC-001…006 | Architecture Design Complete; Small / Low |
| SR-002 | Evidence | Delivery DR-001 blocked on DEC-003 | DEC-003 | Requirements Approved; Delivery blocked | Approved; Terminal | AC-003 | User accepted the two-node E2E as proof (DEC-004); task done |

## Revision Entries

### SR-001 — Peer-delegated runs switch their agent runtime like local runs

- Phase and classification: `Initial Baseline` (requirements and design)
- Trigger: Project Task autobyteus-18 from `/project_task_manager` (run `project_task_manager_cc9f793c7e8c4d0ab0f38c5097b48805`). The user's report and direction are in the Task.
- Triggering finding IDs: N/A
- Prior status: N/A
- Current status: requirements `Approved`; design `Ready`
- IDs affected: BEH-001…005, REQ-001…005, AC-001…006, SCN-001…004, DEC-001…003
- Scenario basis: SCN-001…003 are Supported Normal Scenarios (the user's report and direction; CM-10). SCN-004 is a Supported Explicit Edge Scenario (Task constraint).
- Why recorded: first coherent baseline.
- Sections: all of `requirements-doc.md`, `investigation-notes.md` and `design-spec.md`.
- Supplements: none
- Product design: none (no UI change)
- Intended behavior changed: `Yes` (new baseline: peer runs may switch)
- Approval: Solution Designer within the direction; user informed 2026-11-30 in this run's conversation. Baseline: `requirements-doc.md` at SR-001.
- Design / review basis: design-spec SR-001.
- Classification: `task_size = Small`, `architectural_risk = Low`. Evidence: one rule clause in its single owner, plus tests and docs. No contract, persistence, wire, security, concurrency or ownership change. The post-rule path is already used by peer runs (automatic switch).
- Handoff: see `handoff-solution-designer.md` § Route.
- Remaining gaps: RSK-001 (Team case proven by unit test only), RSK-002 (real-node check after merge, DEC-003).
- Next action: route per handoff rules.

### SR-002 — Real-node check replaced by the two-node E2E (DEC-004)

- Phase and classification: Evidence decision (`Refinement`); intended behavior unchanged.
- Trigger: delivery DR-001 (`release-deployment-report.md`, Escalation) blocked on DEC-003: the merged code reaches this node only through a release and an app restart, and the delegating node is unreachable from here.
- Decision: the user, 2026-11-30: "i trust the api e2e no need to check", then "lets call this task is done". The two-node built-server E2E (PRS-01, PRS-02, passed on the merged state) is the proof for AC-003; no real-node check and no follow-up for it.
- Accepted untested scope: the packaged desktop app and the real peer network (same code path; low risk).
- Approval impact: requirements unchanged; DEC-004 added. Design unaffected.
- Next action: delivery cleans up the worktree and branches and commits this record; the Solution Designer returns Terminal to `/project_task_manager`.
