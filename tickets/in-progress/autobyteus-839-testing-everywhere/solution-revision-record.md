# Solution Revision Record — autobyteus-839

### SR-001 — First requirements baseline and proposal

- Trigger: Task autobyteus-839 (the founder, 2026-12-14: unify how testing is done in Lead Radar, Proofline and the website).
- Prior status: N/A.
- Evidence: investigation-notes.md R1–R10 (layer times measured on this Mac, CI run times, test-file counts, the role skills' catalog condition).
- Changed: `requirements-doc.md` (UC-001–006, REQ-001–008, AC-001–007, DEC-001–005), `investigation-notes.md`, `testing-approach-proposal.md`.
- Approval: the founder approved SR-001 and the proposal on 2026-12-14 ("I trust your solution go ahead"; requirements-doc.md Approval). DEC-002 to DEC-005 decided by the Solution Designer within his direction.
- Design: not started; follows approval.
- Remaining gaps: per-file times of the website's browser layer (design); each repository's merge route (delivery).

### SR-002 — Architecture design

- Trigger: SR-001 approved.
- Prior status: requirements Approved; design not started.
- Evidence: investigation-notes.md R11–R20 (the main check's core, each runner's selection, a Node glob probe, `vitest list` collection of slow suites, the documents naming moved paths, the release guides, the validators, why a tree walk and not `git`).
- Changed:
  - `design-spec.md` (new; Ready);
  - `investigation-notes.md` (R3 corrected: 5 website validators, not 7; R11–R20; supplement inventory);
  - `requirements-doc.md` Scope Guardrail "In scope", which names the document, runner and website `RELEASE.md` lines that realizing REQ-002 and REQ-005 takes. Evidence-only; intended behavior unchanged;
  - `follow-ups.md` (new; FU-001, FU-002).
- Approval impact: none. Within SR-001's approval: no use case, requirement or acceptance criterion changed.
- Classification: `task_size` Medium, `architectural_risk` Low (design-spec.md).
- Remaining gaps: Node 24 support for Proofline's `!(live)` glob is not probed (CI and the engines use Node 22).
