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

### SR-003 — Design revision after CRR-001

- Trigger: code review CRR-001 (failure origin after API/E2E API-REV-001), from `/code_reviewer`:
  - CR-002 `Design Impact` (API/E2E F-2), mine;
  - CR-001 `Local Fix` (F-1), implementation's.
- Prior status: design Ready (SR-002); implementation and API/E2E round 1 done.
- Cause of CR-002: Appendix B gave Lead Radar one by-group command per `tests/e2e/<group>/` folder, written without checking each suite's own skip condition. The upgrade suite (needs `AUTOBYTEUS_BASE_SERVER_DIR` and `LEAD_RADAR_110_RELEASE_FILE`) and the phone suite (needs the phone bundle) skip, and the command still exits 0. The `page` folder also ran two heavy suites at once, against Rules. Checked against the files: `harness.ts:22`, `upgrade-from-1.1.0.e2e.test.ts:47` and header 15–17, `lead-radar.phone.e2e.test.ts:67`, `lead-radar.ui.e2e.test.ts:168`, `search-deletion.e2e.test.ts:367`; `--no-file-parallelism` in Vitest 3.2.7's options.
- Changed:
  - `design-spec.md` Appendix B "What Runs, Lead Radar": a new word-for-word text, a table of each suite's inputs, "a skipped suite or case has not run", and one file at a time;
  - Design Walk rows;
  - the website's `apps-page` group and "Changes that reach other features" item 11, recording CR-001's group so the design stays the inventory's authority;
  - `follow-ups.md` FU-002, absorbed (not sent).
- Approval impact: none. REQ-005 and AC-004 are unchanged; this is how the run rule is worded.
- Classification: unchanged, Medium / Low (the code reviewer agrees).
- Route: `/implementation_engineer`, with CR-001 in the same round.
- Lesson: L23, seen 3 (my lessons file).
