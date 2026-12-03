# Implementation Revision Record

The current code and `implementation-handoff.md` are authoritative.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Solution Designer, design spec SR-001 (direct); Round 1 per the designer's split of 2026-12-03 | FU-707-01, FU-707-03 | `Initial Baseline` | SR-001 | Case 1 green; case 2 (A), a product defect, reported and left red for Round 2; FU-707-03 done |
| IR-002 | Architecture reviewer, ARCH-REV-003 (Pass); the designer's Round 2 notes; Round 2 | R2-a…R2-d, FU-001; new DI-R2-1 | `Requirement/Design Revision` | SR-003…SR-005, ARCH-REV-003 | Runner and repair done; AC-R2-1…3 green; audit 48 pairs decided; four predecessors lost when late (DI-R2-1), routed as Design Impact |

## Revision Entries

### IR-001 — Round 1: case 1 on the current model; case 2 traced to a migration-order defect; FU-707-03

- Triggering role, report path, and round: Solution Designer, `design-spec.md` (SR-001), direct route; Round 1.
- Triggering finding IDs: FU-707-01, FU-707-03.
- Classification: `Initial Baseline`.
- Prior authoritative result: N/A.
- Current authoritative result:
  - **Case 1:** green. Its copy is staged in the released shape; its retained task is served as its own run; it waits for the restart's run resumption.
  - **Case 2:** red, a known product defect, Round 2. An interrupted `20260926` followed by `20261111` within its lease leaves old locators unconverted.
  - **FU-707-03:** done.
- Related solution revision IDs: SR-001.
- Related architecture-review, code-review, API/E2E and delivery revision IDs: N/A.
- Why this baseline or implementation revision is recorded: the initial implementation (Round 1).
- Approved behavior or requirement IDs affected: FU-707-01, FU-707-03.
- Implementation delta: two test files.
- Changed files or areas: see `implementation-handoff.md`, Key Files Or Areas.
- Local validation and result: `implementation-handoff.md`, Checks Run.
- Next recipient or routing: `/api_e2e_engineer` (Round 1); Round 2 after its design.
- Remaining limitations or risks: `implementation-handoff.md`, Known Risks.

### IR-002 — Round 2: interrupted migrations resume first; the old Team member link repair; the late-predecessor audit

- Triggering role, report path, and round: the architecture reviewer, `architecture-review-revision-record.md` (ARCH-REV-003, Pass with R2-a…R2-d); the Solution Designer's notes on FU-001 and on merging origin/personal; Round 2.
- Triggering finding IDs: R2-a, R2-b, R2-c, R2-d, FU-001.
- Classification: `Requirement/Design Revision`.
- Prior authoritative result: IR-001. Case 2 red (a known product defect).
- Current authoritative result:
  - R2-a and R2-b are implemented; case 2 passes as written; the repair and byte-identical cases pass and are red on the base.
  - The audit decides all 48 pairs. `20260823`, `20260824`, `20260901` and `20260905` are lost when they run late, because `20261111` rewrites their input trees: **DI-R2-1**, routed to the Solution Designer as Design Impact.
- Related solution revision IDs: SR-003, SR-004, SR-005.
- Related architecture-review, code-review, API/E2E and delivery revision IDs: ARCH-REV-003; delivery FU-001.
- Why this implementation revision is recorded: Round 2's implementation.
- Approved behavior or requirement IDs affected: REQ-R2-1…5, AC-R2-1…5.
- Implementation delta:
  - the runner (time window removed, resume first);
  - a new frozen migration `20261203_old_team_member_attachment_links_v1` (five files), registered last;
  - guideline §8;
  - the runner spec; the repair spec; the audit spec; two E2E cases and short evidence keys;
  - Round 1's seven long log names shortened; origin/personal merged.
- Changed files or areas: `implementation-handoff.md`, Key Files Or Areas. Commits `c5d1d9562d`, `5e3c05c0a9` (merge), `c38e933483`, `fc549d793d`, `c198aff3e9` (the audit no longer leaves empty roots in the temp folder).
- Local validation and result: `implementation-handoff.md`, Checks Run; `evidence/implementation-r2/IMP-R2-00-summary.md`.
- Next recipient or routing: `/solution_designer` (Design Impact, DI-R2-1); then `/code_reviewer`.
- Remaining limitations or risks: `implementation-handoff.md`, Known Risks. They are DI-R2-1; the repair covers traces only; `20261017`'s inert residue; an unchecked in-order link form; the `memory/episodic/` exclusion.
