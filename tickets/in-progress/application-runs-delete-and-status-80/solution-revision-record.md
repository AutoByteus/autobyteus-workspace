# Solution Revision Record

## Revision Index

| Revision ID | Phase | Trigger / Report / Round | Finding IDs | Prior Status | Current Status | Affected Behavior / Requirement IDs | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Requirements | Initial coherent baseline (Task autobyteus-80) | N/A | N/A | Approved (within the direction; DEC-004 open with the user) | BEH-001…007, REQ-001…009, AC-001…011 | Requirements approved; design next |
| SR-002 | Design | Architecture design complete | N/A | Requirements approved, no design | Design Ready; Architecture Design Complete (Large / High) | All; evidence-only updates to ASM-001 and UNK-001/002 | Sent to architecture review |
| SR-003 | Requirements + Design | User scope change DEC-007: one run machinery for app and user runs | N/A | SR-002 Ready, in review (paused) | Requirements Approved (REQ-010, REQ-011, AC-012…018, SCN-007…014, DEC-008); design Ready; Architecture Design Complete (Large / High) | UC-006; REQ-005, REQ-006 realization; REQ-010, REQ-011 | Sent to architecture review with `handoff-sr-003.md` |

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

### SR-003 — One run machinery for application and user runs

- Phase and classification: Requirement change by the user (scope) → Design Impact; Architecture Design Complete
- Triggering evidence: conversation 2026-12-09 07:30 CET (DEC-007: "if you're able to see a cleaner architecture, why not?", "in this ticket, right?"); after the benefits of the copy and its git history were discussed, the user's go-ahead (2026-12-09, about 08:10 CET): "Go ahead with the merge design", asking for a separate use-case data-flow spines file with ownership, dependencies and file mapping validated end to end
- Triggering finding IDs: N/A
- Prior authoritative status: SR-002 design Ready, sent to `/architecture_reviewer`; review paused by message (2026-12-09 07:30 CET)
- Current status: requirements Approved at SR-003; `design-spec.md` Ready at SR-003; `use-case-spines.md` added
- IDs affected: UC-006; REQ-010, REQ-011 (new); AC-012…AC-018 (new); SCN-007…SCN-014 (new); DEC-007 (verified, go-ahead recorded), DEC-008 (new: a run keeps its starter's rules after its app is removed); REQ-005/006 now realized by the one machinery plus app-run sessions (SR-002's `NodeLiveRuns` dropped); deletion (REQ-001…004, 008, 009) unchanged
- Scenario basis: SCN-007…SCN-013 Supported Normal (SCN-011 Supported Explicit Edge: run-ID messaging contract), SCN-014 Supported Explicit Edge (732 DEC-016)
- Why recorded: scope change completed through requirements and design
- Canonical sections: `requirements-doc.md` (REQ-010/011, ACs, scenarios, DEC-007/008); `investigation-notes.md` (A-21…A-28, second and third passes: origin of the split, profile-specific pieces, readers of live runs, UNK-003); `design-spec.md` (all sections, SR-003); `use-case-spines.md` (spines, ownership, overlap, dependencies, mapping, validation)
- Supplements: `use-case-spines.md` (design supplement); SD-01, SD-02 probes
- Product design evidence: N/A
- Intended behavior changed: Yes (UC-006 added by the user; REQ-011 preserves today's isolation; DEC-008 changes one edge: a removed app's run continued by the user keeps the app's rules, so no integrations)
- Approval: REQ-010/011 and DEC-008 written within the user's decision DEC-007 and approved by the Solution Designer within that direction; the user is informed in the conversation (2026-12-09, message after this record)
- Behavior-defining supplements: None
- Design/review basis: `design-spec.md` at SR-003 with `use-case-spines.md`
- Classification: task_size Large, architectural_risk High (core run machinery shared by every run; security boundary moved from copy to profile; SDK capability; destructive cross-database operation)
- Handoff: `/architecture_reviewer` (rule: Large or High) with `handoff-sr-003.md`
- Downstream impact: SR-002's review is superseded; the reviewer reviews SR-003
- Remaining gaps: DEC-004 (release order) open with the user, delivery only; UNK-003 confirmed by a test in implementation
- Next action: architecture review
