# Solution Revision Record

## Revision Index

| Revision ID | Phase | Trigger / Report / Round | Finding IDs | Prior Status | Current Status | Affected Behavior / Requirement IDs | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Requirements | Initial coherent baseline (Task autobyteus-80) | N/A | N/A | Approved (within the direction; DEC-004 open with the user) | BEH-001…007, REQ-001…009, AC-001…011 | Requirements approved; design next |
| SR-002 | Design | Architecture design complete | N/A | Requirements approved, no design | Design Ready; Architecture Design Complete (Large / High) | All; evidence-only updates to ASM-001 and UNK-001/002 | Sent to architecture review |
| SR-003 | Requirements + Design | User scope change DEC-007: one run machinery for app and user runs | N/A | SR-002 Ready, in review | Requirements Draft (REQ-010 pending); SR-002 design Needs Revision; review paused | UC-006 (new); REQ-005, REQ-006 realization | In progress |

## Revision Entries

### SR-001 — Delete what an application leaves behind; real status for application runs

- Phase and classification: Requirements, Initial Baseline
- Triggering evidence: Task autobyteus-80 (Ryan, 2026-12-09, two screenshots); probe SD-01 (reproduced the frozen "offline" run view and the refused delete)
- Triggering finding IDs: N/A
- Prior authoritative status: N/A
- Current status: requirements Approved; design not yet written
- IDs affected: all (baseline)
- Scenario basis: SCN-001…SCN-006, all Supported Normal Scenario
- Why recorded: first coherent baseline
- Canonical sections: all of `requirements-doc.md`, `investigation-notes.md`
- Supplements: `probes/sd01-application-run-status.e2e.test.ts` (evidence)
- Product design evidence: N/A
- Intended behavior changed: N/A (baseline)
- Approval: Solution Designer within the direction, user informed in this conversation on 2026-12-09; baseline = SR-001 requirements. DEC-004 (release order: AutoByteus beta → SDK 0.1.3 → Lead Radar merge) is a delivery decision asked of the user in parallel.
- Behavior-defining supplements: None
- Design/review basis: N/A
- Classification: N/A
- Handoff: none yet
- Downstream impact: none yet
- Remaining gaps: ASM-001 (team runs), UNK-002 (refresh after delete), DEC-004 (user)
- Next action: architecture design

### SR-002 — Architecture design

- Phase and classification: Design, Architecture Design Complete
- Triggering evidence: architecture investigation A-01…A-20; prototype SD-02 (`probes/sd02-application-run-deletion.e2e.test.ts`, `probes/sd02-run.log`)
- Triggering finding IDs: N/A
- Prior authoritative status: requirements Approved (SR-001); no design
- Current status: `design-spec.md` Ready
- IDs affected: all; evidence-only: ASM-001 now Read (High), UNK-001 resolved by reading (verify in validation), UNK-002 resolved
- Scenario basis: SCN-001…SCN-006 unchanged
- Why recorded: design complete
- Canonical sections: `design-spec.md`; `investigation-notes.md` Architecture Investigation Findings
- Supplements: SD-01, SD-02 probes
- Product design evidence: N/A
- Intended behavior changed: No (the refusal message wording for REQ-008 is set in the design; it realizes REQ-008 as written)
- Approval: SR-001 approval applies unchanged; design approval not required by the Task
- Behavior-defining supplements: None
- Design/review basis: `design-spec.md` at SR-002
- Classification: task_size Large, architectural_risk High (new SDK capability, destructive cross-database operation, studio↔application scope ownership boundary, shared stream handler)
- Handoff: `/architecture_reviewer` (handoff rule: Large or High), with `handoff-sr-002.md`
- Downstream impact: none yet
- Remaining gaps: DEC-004 (release order) open with the user; it governs delivery only
- Next action: architecture review

### SR-003 — One run machinery for application and user runs (in progress)

- Phase and classification: Requirement change by the user (scope) → Design Impact
- Triggering evidence: conversation 2026-12-09 07:30 CET; the user, after my assessment that the separate copy is heavier than needed: "if you're able to see a cleaner architecture, why not?", "in this ticket, right? … Why as a follow-up?"
- Prior authoritative status: SR-002 design Ready, sent to `/architecture_reviewer`
- Current status: review paused (message to `/architecture_reviewer`, 2026-12-09 07:30 CET); requirements Draft for the added scope; SR-002's status part (NodeLiveRuns) to be replaced; deletion contract (SDK, Lead Radar) expected unchanged
- Next action: investigate the single-copy design (per-run backend settings, Stop of one app, platform restart/update and recovery, the user's runs unaffected), write REQ-010 and ACs, revise the design, reclassify, hand off as SR-003
